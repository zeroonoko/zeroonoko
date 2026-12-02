/* 北魏枭雄 · 六镇风起 — 启动 */
(function () {
  'use strict';
  const BW = window.BW;
  const U = BW.Utils;

  async function boot() {
    try {
      await BW.Utils.pogglo.restore();
    } catch (e) { /* local/static fallback */ }
    BW.UI.init();
    BW.UI.showTitle();
    document.body.classList.add('app-ready');
    // 开发调试入口：?autostart=1 可直接进入一局
    if (U.query('autostart') === '1') {
      try {
        BW.debug.start({
          name: U.query('name') || '李敢',
          townId: U.query('town') || 'huaishuo',
          originId: U.query('origin') || 'soldier',
          units: U.query('units') === '1',
          troops: Number(U.query('troops')) || 0,
          join: U.query('join') || null,
          revealAll: U.query('reveal') === '1',
          skipIntro: U.query('intro') !== '1',
        });
        if (U.query('event') === '1') setTimeout(() => BW.debug.event(), 700);
      } catch (e) {
        console.error('autostart failed', e);
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { boot(); }, { once: true });
  } else {
    boot();
  }

  window.addEventListener('beforeunload', () => {
    if (BW.state && BW.state.phase === 'play' && !BW.Battle.isActive()) {
      try { BW.State.save(BW.state); } catch (e) { /* ignore */ }
    }
  });
})();
