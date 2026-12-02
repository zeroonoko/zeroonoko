'use strict';
/* 在 Node 中装载无 DOM 的游戏核心，用于数据校验与逻辑测试。 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');

function createStorage() {
  const store = Object.create(null);
  return {
    store,
    localStorage: {
      getItem(key) { return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null; },
      setItem(key, value) { store[key] = String(value); },
      removeItem(key) { delete store[key]; },
      clear() { Object.keys(store).forEach((k) => delete store[k]); },
    },
  };
}

function loadWorld() {
  const storage = createStorage();
  global.window = global.window || {};
  global.window.localStorage = storage.localStorage;
  global.window.BW = undefined;

  const files = ['js/version.js', 'js/utils.js', 'js/data.js', 'js/state.js', 'js/director.js'];
  for (const file of files) {
    const full = path.join(ROOT, file);
    const code = fs.readFileSync(full, 'utf8');
    vm.runInThisContext(code, { filename: file });
  }
  return { BW: global.window.BW, store: storage.store, storage };
}

module.exports = { ROOT, loadWorld, createStorage };
