/* Pogglo platform bridge: install a safe local no-op only when the platform object is absent. */
if (typeof globalThis.pogglo === 'undefined') {
  try {
    globalThis.pogglo = new Proxy(function () {}, {
      get: (t, k) => k === 'then' ? undefined : globalThis.pogglo,
      apply: () => Promise.resolve([]),
    });
    globalThis.__poggloStub = true;
  } catch (e) { /* ignore */ }
}

/* 产品版本与构建标记；发布脚本会覆盖 release 构建里的 build/channel 字段。 */
(function () {
  'use strict';
  const BW = (window.BW = window.BW || {});
  BW.BUILD = {
    version: '0.38.0',
    channel: 'dev',
    build: 'local',
    date: '2026-12-01',
  };
})();

