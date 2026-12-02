'use strict';
/* 生成纯静态 web 构建：index.html + styles + js + 构建标记。 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'build', 'web');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const channel = process.env.BUILD_CHANNEL || 'dev';
const buildId = process.env.BUILD_ID || `local-${new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 14)}`;
const buildDate = process.env.BUILD_DATE || new Date().toISOString().slice(0, 10);

function fail(message) {
  console.error('WEB BUILD FAILED: ' + message);
  process.exit(1);
}

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dst = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(src, dst);
    else fs.copyFileSync(src, dst);
  }
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
copyDir(path.join(ROOT, 'styles'), path.join(OUT, 'styles'));
copyDir(path.join(ROOT, 'js'), path.join(OUT, 'js'));
fs.copyFileSync(path.join(ROOT, 'index.html'), path.join(OUT, 'index.html'));

const versionFile = path.join(OUT, 'js', 'version.js');
let versionCode = fs.readFileSync(versionFile, 'utf8');
versionCode = versionCode
  .replace(/version:\s*'[^']+'/, `version: '${pkg.version}'`)
  .replace(/channel:\s*'[^']+'/, `channel: '${channel}'`)
  .replace(/build:\s*'[^']+'/, `build: '${buildId}'`)
  .replace(/date:\s*'[^']+'/, `date: '${buildDate}'`);
fs.writeFileSync(versionFile, versionCode, 'utf8');

fs.writeFileSync(path.join(OUT, '.nojekyll'), '', 'utf8');
fs.writeFileSync(path.join(OUT, 'build-info.json'), JSON.stringify({
  name: pkg.name,
  version: pkg.version,
  channel,
  build: buildId,
  date: buildDate,
  target: 'web',
}, null, 2) + '\n', 'utf8');

fs.writeFileSync(path.join(OUT, 'README.txt'), [
  '北魏枭雄 · 六镇风起 — Web 静态构建',
  '',
  '这是纯静态网页构建，必须通过 HTTP/HTTPS 访问，不能直接双击 index.html 运行。',
  '部署：把本目录全部文件上传到任意静态托管（Cloudflare Pages / GitHub Pages / Netlify / Nginx）。',
  '本地预览：在目录中运行 `python -m http.server 8080`，访问 http://127.0.0.1:8080/。',
  '',
  '数据：存档在浏览器 localStorage；无后端、无账号系统。',
  '注意：当前 UI 为桌面优先，手机浏览器尚未完成触控/竖屏适配。',
  '远程大模型接口不包含静态构建，默认使用本地天机导演。',
  '',
  `版本：v${pkg.version}  build ${buildId}`,
].join('\n') + '\n', 'utf8');

console.log(`Web build -> ${path.relative(ROOT, OUT)} (v${pkg.version}, ${channel}, ${buildId})`);
