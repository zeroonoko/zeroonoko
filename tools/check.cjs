'use strict';
/* 轻量工程检查：语法、版本一致性、入口与静态数据。 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { ROOT, loadWorld } = require('./lib/load.cjs');
const { validateData } = require('./validate-data.cjs');

const errors = [];

function checkSyntax(dir) {
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith('.js')) continue;
    const file = path.join(dir, name);
    const code = fs.readFileSync(file, 'utf8');
    try {
      new vm.Script(code, { filename: path.relative(ROOT, file) });
    } catch (e) {
      errors.push(`语法错误 ${path.relative(ROOT, file)}: ${e.message}`);
    }
  }
}
checkSyntax(path.join(ROOT, 'js'));

const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const versionSource = fs.readFileSync(path.join(ROOT, 'js', 'version.js'), 'utf8');
const versionMatch = versionSource.match(/version:\s*'([^']+)'/);
const buildVersion = versionMatch ? versionMatch[1] : '';
if (pkg.version !== buildVersion) {
  errors.push(`package.json (${pkg.version}) 与 js/version.js (${buildVersion || '缺失'}) 版本不一致`);
}

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
for (const required of ['js/version.js', 'js/utils.js', 'js/data.js', 'js/state.js', 'js/director.js', 'js/ui.js', 'js/main.js']) {
  if (!html.includes(required)) errors.push(`index.html 缺少入口：${required}`);
}
for (const file of ['index.html', 'styles/base.css', 'styles/main.css', 'js/version.js', 'js/ui.js', 'js/state.js', 'desktop/MainForm.cs']) {
  if (!fs.existsSync(path.join(ROOT, file))) errors.push(`缺少工程文件：${file}`);
}

try {
  const { BW } = loadWorld();
  errors.push(...validateData(BW));
} catch (e) {
  errors.push(`装载世界数据失败：${e.message}`);
}

if (errors.length) {
  console.error(`检查失败：${errors.length} 项`);
  errors.forEach((e) => console.error(' - ' + e));
  process.exit(1);
}
console.log(`检查通过：v${pkg.version}，语法/入口/版本/世界数据均正常。`);
