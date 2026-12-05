/* 北魏枭雄 · 六镇风起 — 战阵与围城
 * 数值化的部曲对战：兵种、士气、忠心、训练、天气、地形和城防共同决定胜负。
 */
(function () {
  'use strict';
  const BW = (window.BW = window.BW || {});
  const U = BW.Utils;
  const S = BW.State;
  const B = (BW.Battle = {});

  let field = null;
  let siege = null;
  const root = () => document.getElementById('battle-root');
  const esc = U.escapeHTML;

  B.isActive = function () {
    return !!(field || siege);
  };

  /* ------------------------------------------------------------------ */
  /* 视觉零件                                                           */
  /* ------------------------------------------------------------------ */
  function generalSVG(color, side, name) {
    const seed = U.hashString(name || side);
    const plume = seed % 2 === 0;
    return `
      <svg class="general-portrait-svg" viewBox="0 0 120 150" aria-hidden="true">
        <circle cx="60" cy="55" r="45" fill="${U.hexToRgba(color, 0.10)}"/>
        <circle cx="60" cy="55" r="45" fill="none" stroke="${U.hexToRgba(color, 0.34)}" stroke-width="1"/>
        <path d="M14 150 C18 116 34 102 52 96 L68 96 C86 102 102 116 106 150 Z" fill="#1e221b" stroke="${U.hexToRgba(color, 0.42)}"/>
        <path d="M28 150 L38 111 L60 100 L82 111 L92 150 Z" fill="#34362b"/>
        <path d="M35 116 L60 104 L85 116" fill="none" stroke="${U.hexToRgba(color, 0.72)}" stroke-width="2"/>
        <path d="M42 150 L48 122 L60 116 L72 122 L78 150 Z" fill="#282b22" stroke="${U.hexToRgba(color, 0.22)}"/>
        <path d="M46 84 L74 84 L77 110 C70 118 64 120 60 120 C56 120 50 118 43 110 Z" fill="#6f5544"/>
        <path d="M46 68 C46 53 52 45 60 44 C68 45 74 53 74 68 L71 91 C68 100 64 103 60 103 C56 103 52 100 49 91 Z" fill="#48473c"/>
        <path d="M46 68 C49 55 54 49 60 49 C66 49 71 55 74 68 L72 77 L48 77 Z" fill="#1d1a15"/>
        <path d="M49 83 C54 90 66 90 71 83 L69 94 C65 100 61 102 59 102 C56 102 52 99 49 94 Z" fill="#302f27" opacity="0.86"/>
        <path d="M51 84 Q60 89 69 84 L68 93 Q60 98 52 93 Z" fill="#38372d" stroke="#83704a" stroke-opacity="0.4" stroke-width="0.8"/>
        <path d="M60 78 L60 92" stroke="#1c1a15" stroke-width="0.9"/>
        <path d="M43 63 C40 79 43 96 51 108 L57 99 L53 73 Z" fill="#22271f" stroke="${U.hexToRgba(color, 0.35)}" stroke-width="0.8"/>
        <path d="M77 63 C80 79 77 96 69 108 L63 99 L67 73 Z" fill="#22271f" stroke="${U.hexToRgba(color, 0.35)}" stroke-width="0.8"/>
        <path d="M38 64 C38 43 47 28 60 25 C73 28 82 43 82 64 L78 74 L73 63 L47 63 L42 74 Z" fill="#2b3027" stroke="${U.hexToRgba(color, 0.5)}" stroke-width="1.1"/>
        <path d="M44 54 C49 41 54 35 60 34 C66 35 71 41 76 54" fill="none" stroke="${U.hexToRgba(color, 0.62)}" stroke-width="1.2"/>
        <path d="M60 25 C57 16 61 7 70 2 C66 14 68 21 75 25" fill="none" stroke="${U.hexToRgba(color, 0.6)}" stroke-width="5" stroke-linecap="round"/>
        ${plume ? `<path d="M60 25 C54 17 53 8 59 1 C61 12 64 18 69 23" fill="none" stroke="${U.hexToRgba(color, 0.75)}" stroke-width="2" stroke-linecap="round"/>` : ''}
        <path d="M47 68 Q60 61 73 68 L72 77 Q60 71 48 77 Z" fill="#121711"/>
        <path d="M52 79 Q56 77 60 79" fill="none" stroke="#c6ae76" stroke-width="1.1" opacity=".75"/>
        <path d="M63 79 Q67 77 70 79" fill="none" stroke="#b49662" stroke-width="0.9" opacity=".42"/>
        <path d="M60 82 L58 91 L62 92" fill="none" stroke="#5c4637" stroke-width="1.1"/>
        <path d="M54 97 C57 99 63 99 66 97" fill="none" stroke="#513b2e" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M52 99 C54 109 57 114 60 117 C63 114 66 109 68 99 C64 103 56 103 52 99 Z" fill="#2c251e"/>
        <path d="M38 113 C29 119 25 128 29 137 C43 129 52 125 60 125 C68 125 77 129 91 137 C95 128 91 119 82 113 Z" fill="#242820" stroke="${U.hexToRgba(color, 0.3)}" stroke-width="1"/>
        <path d="M37 109 C44 101 52 96 60 96 C68 96 76 101 83 109 C76 105 69 106 63 110 C58 107 51 105 46 109 Z" fill="${U.hexToRgba(color, 0.24)}"/>
        <path d="M22 146 C26 126 36 116 48 111" fill="none" stroke="${U.hexToRgba(color, 0.25)}" stroke-width="1.4"/>
        <path d="M98 146 C94 126 84 116 72 111" fill="none" stroke="${U.hexToRgba(color, 0.25)}" stroke-width="1.4"/>
      </svg>`;
  }

  function formationHTML(unit, side) {
    const count = U.clamp(Math.ceil(unit.hp / 4.5), 7, 34);
    let spans = '';
    for (let i = 0; i < count; i++) {
      const seed = U.hashString((unit.name || '') + side + i);
      const delay = ((seed % 140) / 100).toFixed(2);
      const left = (seed % 11) - 5;
      spans += `<span class="soldier ${unit.type === '骑' ? 'horse' : ''}" style="--i:${i};--d:${delay}s;--j:${left}px"></span>`;
    }
    return `<div class="formation formation-${side} type-${unit.type}" data-hp="${unit.hp}">${spans}</div>`;
  }

  function weatherOverlay(weather) {
    if (!weather) return '';
    let parts = '';
    const seed = U.rng(weather.id + 'particles');
    if (weather.id === 'rain' || weather.id === 'storm') {
      for (let i = 0; i < 34; i++) {
        parts += `<span class="rain-streak" style="left:${(seed() * 100).toFixed(1)}%;animation-delay:${(seed() * 2).toFixed(2)}s;animation-duration:${(0.5 + seed() * 0.5).toFixed(2)}s"></span>`;
      }
    } else if (weather.id === 'snow') {
      for (let i = 0; i < 30; i++) {
        parts += `<span class="snow-flake" style="left:${(seed() * 100).toFixed(1)}%;animation-delay:${(seed() * 4).toFixed(2)}s;animation-duration:${(4 + seed() * 4).toFixed(2)}s;font-size:${(5 + seed() * 8).toFixed(1)}px"></span>`;
      }
    } else if (weather.id === 'wind') {
      for (let i = 0; i < 8; i++) {
        parts += `<span class="wind-line" style="top:${(seed() * 80 + 8).toFixed(1)}%;animation-delay:${(seed() * 3).toFixed(2)}s"></span>`;
      }
    } else if (weather.id === 'fog') {
      parts = '<span class="fog-band band-1"></span><span class="fog-band band-2"></span><span class="fog-band band-3"></span>';
    }
    return `<div class="battle-weather fx-${weather.id}">${parts}</div>`;
  }

  function typeBadge(type) {
    const t = BW.UNIT_TYPES[type] || BW.UNIT_TYPES['步'];
    return `<span class="type-badge type-${type}" style="--type-color:${t.color}">${type}</span>`;
  }

  function bar(value, max, cls = '') {
    const pct = U.clamp((value / Math.max(1, max)) * 100, 0, 100);
    return `<span class="bar ${cls}"><i style="width:${pct}%"></i></span>`;
  }

  function unitCardHTML(unit, side, active) {
    if (!unit) return '';
    const t = BW.UNIT_TYPES[unit.type] || BW.UNIT_TYPES['步'];
    const hpPct = Math.round((unit.hp / Math.max(1, unit.maxHp)) * 100);
    const loyaltyState = unit.loyalty < 30 ? 'low' : unit.loyalty < 55 ? 'mid' : 'high';
    return `
      <div class="battle-unit-card ${side} ${active ? 'active' : ''}" data-unit="${esc(unit.name)}">
        <div class="unit-card-head">
          ${typeBadge(unit.type)}
          <div class="unit-card-title">
            <b>${esc(unit.name)}</b>
            <span>${side === 'player' ? '我军' : '敌军'} · ${t.name} · ${unit.training}训</span>
          </div>
          <div class="unit-hp-num">${U.fmtInt(unit.hp)}<small>/${U.fmtInt(unit.maxHp)}</small></div>
        </div>
        <div class="unit-health">
          ${bar(unit.hp, unit.maxHp, hpPct < 30 ? 'danger' : hpPct < 60 ? 'warn' : 'good')}
        </div>
        <div class="unit-mini-stats">
          <span title="士气">气 <b>${unit.morale}</b></span>
          <span title="忠心" class="loy-${loyaltyState}">忠 <b>${unit.loyalty}</b></span>
          <span title="气力">力 <b>${unit.stamina}</b></span>
          <span title="披甲率">甲 <b>${unit.armor || 0}%</b></span>
          <span title="攻击">攻 <b>${unit.atk}</b></span>
          <span title="防御">防 <b>${unit.def}</b></span>
        </div>
      </div>`;
  }

  /* ------------------------------------------------------------------ */
  /* 野战                                                               */
  /* ------------------------------------------------------------------ */
  function autoResolveField(b) {
    const st = b.st;
    const unitPower = (u) => Math.max(1, (u.hp || u.maxHp || u.size || 1) * (u.atk || 10)
      * (0.55 + (u.morale || 50) / 200) * (0.75 + (u.armor || 0) / 300));
    const pPower = U.sum(b.unitsP, unitPower);
    const ePower = U.sum(b.unitsE, unitPower);
    const ratio = pPower / Math.max(1, ePower);
    const winChance = U.clamp(Math.round(18 + (ratio - 1) * 55), 5, 95);
    const victory = U.chance(winChance);
    const playerLoss = victory ? U.rand(0.08, 0.2) : U.rand(0.25, 0.45);
    const enemyLoss = victory ? 1 : U.rand(0.15, 0.35);
    b.unitsP.forEach((u) => {
      u.hp = Math.max(1, Math.round((u.maxHp || u.hp || u.size || 1) * (1 - playerLoss)));
    });
    b.unitsE.forEach((u) => {
      u.hp = victory ? 0 : Math.max(1, Math.round((u.maxHp || u.hp || u.size || 1) * (1 - enemyLoss)));
    });
    b.surrendered = false;
    finishField(b, victory ? 'victory' : 'defeat');
    const captured = b.captives || 0;
    b.captives = 0;
    st.player.captivesTaken = Math.max(0, (st.player.captivesTaken || 0) - captured);
    if (b.result) {
      b.result.captives = 0;
      b.result.captivesHandled = true;
      b.result.lines = (b.result.lines || []).filter((line) => !line.includes('俘获') && !line.includes('俘虜'));
      b.result.auto = true;
      b.result.winChance = winChance;
      b.result.playerPower = pPower;
      b.result.enemyPower = ePower;
    }
    const result = b.result;
    field = null;
    B.active = !!siege;
    const el = root();
    if (el) el.innerHTML = '';
    if (siege) renderSiege(siege);
    if (BW.UI) {
      BW.UI.refresh();
      const autoText = result
        ? `自动结算：${result.victory ? '我军得胜' : '我军失利'}，我军折损 ${U.fmtInt(result.playerLoss)} 人，敌军折损 ${U.fmtInt(result.enemyLoss)} 人。`
        : '此战由军府自动结算。';
      BW.UI.toast(autoText, result?.victory ? 'success' : 'warn', 4600);
    }
    return Promise.resolve(result);
  }

  B.openField = function (st, spec = {}) {
    if (field) return Promise.resolve(null);
    const allUnits = st.army.units.filter((u) => u.size > 0);
    const totalAvailable = allUnits.reduce((sum, u) => sum + u.size, 0);
    const forceSize = spec.playerForceSize != null
      ? U.clamp(Math.round(Number(spec.playerForceSize) || 0), 1, Math.max(1, totalAvailable))
      : totalAvailable;
    const units = [];
    let remaining = forceSize;
    for (const unit of allUnits) {
      if (remaining <= 0) break;
      const take = Math.min(unit.size, remaining);
      if (take <= 0) continue;
      units.push({
        ...U.deepClone(unit),
        size: take,
        realId: unit.id,
        realSize: unit.size,
        hp: take,
        maxHp: take,
        stamina: 100,
        guard: 0,
        nextBoost: 0,
        dealt: 0,
        taken: 0,
        side: 'player',
        wallBonus: spec.playerWall || 0,
      });
      remaining -= take;
    }
    const generalBonus = S.generalBonus(st);
    if (generalBonus.general) {
      units.forEach((u) => {
        u.atk = Math.round(u.atk * (1 + generalBonus.attack + (u.type === '骑' ? generalBonus.cavalry : 0)));
        u.def = Math.round(u.def * (1 + generalBonus.defense));
        u.morale = U.clamp(u.morale + generalBonus.morale, 0, 100);
        u.training = U.clamp(u.training + generalBonus.training, 0, 100);
      });
    }
    if (!units.length) {
      if (BW.UI) BW.UI.toast('你没有可战的部曲。', 'warn');
      return Promise.resolve({ victory: false, noArmy: true });
    }
    const enemyUnits = buildEnemyUnits(st, spec);
    const weather = resolveWeather(st, spec);
    const terrain = spec.terrain || (S.currentCity(st)?.terrain || '平原');
    const b = {
      st,
      spec,
      unitsP: units,
      unitsE: enemyUnits,
      activeP: 0,
      activeE: 0,
      round: 1,
      phase: 'intro',
      weather,
      terrain,
      title: spec.name || '遭遇战',
      mode: spec.mode || 'field',
      log: [],
      result: null,
      captivesHandled: false,
      captives: 0,
      initialPlayer: U.sum(units, (u) => u.hp),
      initialEnemy: U.sum(enemyUnits, (u) => u.hp),
      createdAt: Date.now(),
    };
    field = b;
    B.active = true;
    if (spec.auto || (st.ui?.autoBattle !== false && BW.UI?.settings?.autoBattle !== false)) {
      return autoResolveField(b);
    }
    addLog(b, `两军列阵。${spec.enemyLeader ? '敌军主将' + spec.enemyLeader + '。' : ''}${weather.name}，${terrain}。`, 'system');
    addLog(b, `你军 ${U.fmtInt(b.initialPlayer)} 人，敌军 ${U.fmtInt(b.initialEnemy)} 人。`, 'system');
    renderField(b);
    window.setTimeout(() => {
      if (!field || field !== b) return;
      b.phase = 'choose';
      renderField(b);
    }, 900);
    return new Promise((resolve) => {
      b.resolvePromise = resolve;
    });
  };

  function buildEnemyUnits(st, spec) {
    const total = Math.max(8, Math.round(spec.enemySize || 45));
    const count = U.clamp(spec.enemyCount || 1, 1, 3);
    const type = BW.UNIT_TYPES[spec.enemyType] ? spec.enemyType : '步';
    const faction = st.factions[spec.enemyFaction] || st.factions.liuzhen || st.factions.wei;
    const city = spec.cityId ? S.getCity(st, spec.cityId) : null;
    const sizes = [];
    let remaining = total;
    for (let i = 0; i < count; i++) {
      const size = i === count - 1 ? remaining : Math.round(total / count * (i === 0 ? 1.12 : 0.88));
      sizes.push(Math.max(1, size));
      remaining -= size;
    }
    return sizes.map((size, i) => {
      const seed = U.rng(`${Date.now()}:${i}:${spec.enemyLeader || ''}`);
      const tension = st.world.tension || 20;
      const base = BW.UNIT_TYPES[type].base;
      const aiBoost = spec.enemyFaction && spec.enemyFaction !== st.player.faction ? 1.14 : 1;
      const training = U.clamp(35 + Math.round(tension * 0.3) + (spec.enemyTraining || 0) + Math.round(seed() * 12) + (aiBoost > 1 ? 7 : 0), 10, 92);
      const atk = U.clamp(Math.round((base.atk + training * 0.14 + (spec.enemyBonus || 0) + seed() * 3) * aiBoost), 8, 96);
      const def = U.clamp(Math.round((base.def + training * 0.1 + (spec.enemyBonus || 0) + seed() * 3) * aiBoost), 5, 96);
      const armor = U.clamp(Math.round((16 + training * 0.28 + (city ? city.wall * 0.1 : 0) + (spec.enemyArmor || 0) + seed() * 8) * aiBoost), 0, 96);
      const morale = U.clamp(Math.round((spec.enemyMorale != null ? spec.enemyMorale : (city ? city.morale : 60)) + seed() * 6 - (spec.enemyWeakened ? 8 : 0)), 8, 100);
      const leader = spec.enemyLeader || (faction ? faction.liege : '敌军');
      const names = count > 1 ? ['前部', '左翼', '中军'] : ['军'];
      return {
        id: 'e' + i,
        name: `${type === '骑' ? '敌骑' : type === '弓' ? '敌弓手' : '敌军'}·${names[i] || '别部'}`,
        type,
        hp: size,
        maxHp: size,
        atk,
        def,
        armor,
        speed: base.speed + Math.round(seed() * 3),
        morale,
        loyalty: 58 + Math.round(seed() * 18),
        training,
        stamina: 100,
        guard: 0,
        nextBoost: 0,
        dealt: 0,
        taken: 0,
        side: 'enemy',
        leader,
        factionName: faction ? faction.name : '敌军',
        wallBonus: spec.enemyWall || 0,
      };
    });
  }

  function resolveWeather(st, spec) {
    if (spec.weather && typeof spec.weather === 'object' && spec.weather.id) return spec.weather;
    if (spec.weatherId && BW.WEATHERS[spec.weatherId]) return { ...BW.WEATHERS[spec.weatherId] };
    const city = S.currentCity(st);
    return st.weather || S.rollWeatherForCity(city, st.date);
  }

  function addLog(b, text, kind = 'combat') {
    b.log.push({ text, kind, round: b.round });
    if (b.log.length > 60) b.log.shift();
  }

  function currentP(b) { return b.unitsP[b.activeP]; }
  function currentE(b) { return b.unitsE[b.activeE]; }
  function aliveP(b) { return b.unitsP.filter((u) => u.hp > 0); }
  function aliveE(b) { return b.unitsE.filter((u) => u.hp > 0); }

  function ensureActive(b) {
    if (!currentP(b) || currentP(b).hp <= 0) {
      const idx = b.unitsP.findIndex((u) => u.hp > 0);
      if (idx >= 0) b.activeP = idx;
    }
    if (!currentE(b) || currentE(b).hp <= 0) {
      const idx = b.unitsE.findIndex((u) => u.hp > 0);
      if (idx >= 0) b.activeE = idx;
    }
  }

  function renderField(b) {
    if (!b) return;
    const el = root();
    if (!el) return;
    ensureActive(b);
    const p = currentP(b);
    const e = currentE(b);
    if (!p || !e) {
      finishField(b, p ? 'victory' : 'defeat');
      return;
    }
    const weather = b.weather || BW.WEATHERS.clear;
    const st = b.st;
    const factionP = S.faction(st, st.player.faction) || BW.FACTIONS.wei;
    const factionE = S.faction(st, b.spec.enemyFaction) || BW.FACTIONS.liuzhen || BW.FACTIONS.wei;
    const moves = playerMoves(b, p, e);
    const phaseName = b.phase === 'choose' ? '择策' : b.phase === 'resolving' ? '交锋' : b.phase === 'over' ? '战毕' : '列阵';
    const logHTML = b.log.slice(-14).map((l) => `<p class="log-${l.kind}">${esc(l.text)}</p>`).join('');
    const terrainClass = terrainCssClass(b.terrain, b.spec);
    const weatherClass = `weather-${weather.id || 'clear'}`;
    const playerOther = b.unitsP.filter((u) => u.hp > 0 && u.id !== p.id);
    const resultHTML = b.phase === 'over' && b.result ? resultPanelHTML(b) : '';
    el.innerHTML = `
      <section class="battle-screen battle-field ${weatherClass} ${terrainClass}">
        <div class="battle-sky"></div>
        <div class="battle-landscape">
          <div class="ridge ridge-back"></div>
          <div class="ridge ridge-front"></div>
          <div class="battle-ground"></div>
          ${b.spec.cityId ? '<div class="distant-city"><i></i><i></i><i></i><i></i></div>' : ''}
        </div>
        ${weatherOverlay(weather)}
        <header class="battle-top">
          <div class="battle-title">
            <span class="eyebrow">${b.mode === 'defense' ? '守城野战' : b.mode === 'assault' ? '攻城战' : '野战'} · ${esc(phaseName)}</span>
            <h2>${esc(b.title)}</h2>
            <p>第 ${b.round} 阵 · ${esc(weather.name)} · ${esc(b.terrain)} · ${weather.text ? esc(weather.text) : ''}</p>
          </div>
          <div class="battle-badges">
            <span class="wbadge">${weather.icon || '☁'} ${esc(weather.name)}</span>
            <span class="wbadge">${esc(b.terrain)}</span>
            <span class="wbadge">${S.dateText(st)}</span>
          </div>
          <button class="battle-close" data-action="retreat" title="鸣金收兵">收兵</button>
        </header>
        <div class="battle-field-mark" aria-hidden="true">
          <span class="field-rule"></span><b>${b.mode === 'defense' ? '守' : b.mode === 'assault' ? '攻' : '战'}</b><span class="field-rule"></span>
          <small>${esc(b.title)}</small>
        </div>
        <div class="battle-stage">
          <div class="battle-force player" data-side="player">
            <div class="force-commander">
              <div class="commander-portrait" style="--faction:${factionP.color}">
                ${generalSVG(factionP.color, 'player', st.player.name)}
                <span class="commander-seal">${esc(factionP.seal || '我')}</span>
              </div>
              <div class="commander-meta">
                <b>${esc(st.player.name)}</b>
                <span>${esc(st.player.title)} · ${esc(factionP.name)}</span>
              </div>
            </div>
            <div class="force-banner player-banner" style="--faction:${factionP.color}">
              <span>${esc(factionP.seal || '我')}</span><i></i>
            </div>
            ${formationHTML(p, 'player')}
            <div class="force-label"><b>${U.fmtInt(b.initialPlayer)}</b> 人 · ${S.avgLoyalty(st)} 忠</div>
          </div>
          <div class="battle-center">
            <div class="battle-spectre" aria-hidden="true">${b.mode === 'defense' ? '守' : b.mode === 'assault' ? '攻' : '战'}</div>
            <div class="round-orb"><span>${b.round}</span><small>阵</small></div>
            <div class="fx-layer"></div>
            <div class="terrain-note">${terrainNote(b, p, e)}</div>
          </div>
          <div class="battle-force enemy" data-side="enemy">
            <div class="force-commander">
              <div class="commander-portrait" style="--faction:${factionE.color}">
                ${generalSVG(factionE.color, 'enemy', b.spec.enemyLeader || factionE.liege)}
                <span class="commander-seal">${esc(factionE.seal || '敌')}</span>
              </div>
              <div class="commander-meta">
                <b>${esc(b.spec.enemyLeader || factionE.liege || '敌军主将')}</b>
                <span>${esc(factionE.name)} · ${esc(e.name)}</span>
              </div>
            </div>
            <div class="force-banner enemy-banner" style="--faction:${factionE.color}">
              <span>${esc(factionE.seal || '敌')}</span><i></i>
            </div>
            ${formationHTML(e, 'enemy')}
            <div class="force-label"><b>${U.fmtInt(b.initialEnemy)}</b> 人 · ${e.morale} 气</div>
          </div>
        </div>
        <div class="battle-console">
          ${unitCardHTML(p, 'player', true)}
          <div class="battle-command">
            <div class="command-head">
              <div><span class="cmd-eyebrow">择一策</span><b>${b.phase === 'choose' ? '两军已将接战' : b.phase === 'resolving' ? '刀锋相交' : '战后余烬'}</b></div>
              <div class="initiative-note">${p.speed >= e.speed ? '我军先动' : '敌军先动'} · 气力 ${p.stamina}</div>
            </div>
            <div class="moves">
              ${moves.map((m) => `
                <button class="move-btn ${m.disabled ? 'disabled' : ''} ${m.highlight ? 'highlight' : ''}" data-move="${m.id}" ${m.disabled || b.phase !== 'choose' ? 'disabled' : ''} title="${esc(m.desc)}">
                  <span class="move-seal">${m.icon}</span>
                  <span class="move-name">${m.name}</span>
                  <span class="move-cost">${m.cost ? m.cost + '力' : '—'}</span>
                </button>`).join('')}
              ${playerOther.length ? `<button class="move-btn sub" data-switch="1" ${b.phase !== 'choose' ? 'disabled' : ''}><span class="move-seal">换</span><span class="move-name">换阵</span><span class="move-cost">${playerOther.length}部</span></button>` : ''}
            </div>
            <div class="battle-log" id="battle-log">${logHTML || '<p class="log-muted">风从旷野上吹过。</p>'}</div>
          </div>
          ${unitCardHTML(e, 'enemy', true)}
        </div>
        ${resultHTML}
      </section>`;
    const logEl = el.querySelector('#battle-log');
    if (logEl) logEl.scrollTop = logEl.scrollHeight;
    el.querySelectorAll('[data-move]').forEach((btn) => {
      btn.addEventListener('click', () => B.playerMove(btn.dataset.move));
    });
    const switchBtn = el.querySelector('[data-switch]');
    if (switchBtn) switchBtn.addEventListener('click', () => B.playerSwitch());
    const retreat = el.querySelector('[data-action="retreat"]');
    if (retreat) retreat.addEventListener('click', () => B.retreatField());
    bindResultActions(b);
  }

  function terrainCssClass(terrain, spec) {
    if (!terrain) return 'terrain-plain';
    if (/水|河|江|湖|泽/.test(terrain)) return 'terrain-water';
    if (/山|关|岭|谷/.test(terrain)) return 'terrain-mountain';
    if (/雪|漠/.test(terrain)) return 'terrain-snow';
    if (/城|堡|墙/.test(terrain)) return 'terrain-fort';
    if (/草原|川/.test(terrain)) return 'terrain-grass';
    return 'terrain-plain';
  }

  function terrainNote(b, p, e) {
    const typeP = p.type;
    const descriptions = [];
    if (/水|河|江|泽/.test(b.terrain)) descriptions.push('水网泥泞，骑兵难展');
    if (/山|岭|关/.test(b.terrain)) descriptions.push('山势逼仄，弓步得利');
    if (/草原|川|平原/.test(b.terrain)) descriptions.push('旷野无遮，骑兵可驰');
    if (b.spec.enemyWall) descriptions.push(`敌据坚城，城防 ${b.spec.enemyWall}`);
    const weather = b.weather;
    if (weather && weather.id === 'rain') descriptions.push('雨湿弓弦，箭失其利');
    if (weather && weather.id === 'snow') descriptions.push('雪深没膝，行军迟缓');
    if (weather && weather.id === 'fog') descriptions.push('大雾弥野，敌我难辨');
    return `<span>${esc(descriptions.slice(0, 2).join(' · ') || '地势平旷，胜负在人')}</span>`;
  }

  function playerMoves(b, p, e) {
    const all = [
      { ...BW.MOVES.charge, highlight: p.type === '骑' },
      { ...BW.MOVES.guard },
      { ...BW.MOVES.volley, disabled: p.type !== '弓' && p.type !== '械', desc: '只有弓手或器械可以齐射。' },
      { ...BW.MOVES.inspire },
      { ...BW.MOVES.feint },
    ];
    if (p.morale < 45) all.push({ ...BW.MOVES.desperate, highlight: true });
    all.push({ ...BW.MOVES.surrender, disabled: e.morale >= 55, desc: e.morale >= 55 ? '敌军士气尚盛，不会听你一句话就放下兵器。' : BW.MOVES.surrender.desc });
    return all.map((m) => ({
      ...m,
      disabled: m.disabled || p.stamina < m.cost || p.hp <= 0,
    }));
  }

  B.playerMove = async function (moveId) {
    try {
      const b = field;
      if (!b || b.phase !== 'choose') return;
      const p = currentP(b);
      const e = currentE(b);
      if (!p || !e) return;
      const move = BW.MOVES[moveId];
      if (!move) return;
      if (p.stamina < move.cost) return;
      if (moveId === 'volley' && p.type !== '弓' && p.type !== '械') return;
      if (moveId === 'desperate' && p.morale >= 45) return;
      b.phase = 'resolving';
      renderField(b);
      const playerFirst = p.speed + U.rand(0, 6) >= e.speed + U.rand(0, 6);
      if (moveId === 'surrender') {
        const success = trySurrender(b);
        if (success) return;
        await sleep(500);
        await enemyAct(b);
        endRound(b);
        return;
      }
      if (moveId === 'reinforce') {
        B.playerSwitch(true);
        return;
      }
      const acts = [];
      if (playerFirst) {
        acts.push('player', 'enemy');
      } else {
        acts.push('enemy', 'player');
      }
      for (const side of acts) {
        ensureActive(b);
        if (!currentP(b) || !currentE(b)) break;
        if (side === 'player' && p.hp > 0) {
          await executeMove(b, 'player', moveId);
        } else if (side === 'enemy' && currentE(b) && currentE(b).hp > 0) {
          await enemyAct(b, moveId);
        }
        if (checkOver(b)) return;
      }
      endRound(b);
    } catch (err) {
      console.error('battle move failed', err);
      const b = field;
      if (b) {
        addLog(b, '阵中忽起一阵混乱，两军暂退半步。', 'system');
        b.phase = 'choose';
        renderField(b);
      }
      if (BW.UI) BW.UI.toast('战阵一时凝滞，已稳住阵脚。', 'warn');
    }
  };

  function endRound(b) {
    if (b.phase === 'over') return;
    b.round += 1;
    ensureActive(b);
    const p = currentP(b);
    const e = currentE(b);
    if (p) {
      p.stamina = U.clamp(p.stamina + 9, 0, 100);
      p.guard = 0;
    }
    if (e) {
      e.stamina = U.clamp(e.stamina + 9, 0, 100);
      e.guard = 0;
    }
    b.phase = 'choose';
    renderField(b);
  }

  function executeMove(b, side, moveId) {
    return side === 'player'
      ? resolvePlayerMove(b, moveId)
      : enemyAct(b);
  }

  async function resolvePlayerMove(b, moveId) {
    const p = currentP(b);
    const e = currentE(b);
    if (!p || !e) return;
    const move = BW.MOVES[moveId];
    p.stamina = U.clamp(p.stamina - move.cost, 0, 100);
    if (moveId === 'inspire') {
      p.morale = U.clamp(p.morale + 11, 0, 100);
      p.stamina = U.clamp(p.stamina + 16, 0, 100);
      p.nextBoost = U.clamp(p.nextBoost + 0.22, 0, 0.5);
      addLog(b, `${p.name}擂鼓扬旗，士气 +11，下一击更重。`, 'buff');
      await animateBuff('player');
      return;
    }
    if (moveId === 'guard') {
      p.guard = 1;
      p.stamina = U.clamp(p.stamina + 12, 0, 100);
      p.morale = U.clamp(p.morale + 2, 0, 100);
      const dmg = computeDamage(p, e, { ...move, power: 11 }, b);
      applyDamage(b, p, e, dmg, move);
      addLog(b, `${p.name}收拢阵型，固守待敌。`, 'buff');
      await animateStrike('player', move, dmg, b);
      return;
    }
    let dmg = computeDamage(p, e, move, b);
    if (moveId === 'feint') {
      e.morale = U.clamp(e.morale - 8, 0, 100);
      addLog(b, `${p.name}佯败诱敌，敌军阵脚微乱。`, 'buff');
    }
    if (moveId === 'desperate') {
      const recoil = Math.max(1, Math.round(p.hp * 0.04));
      p.hp = Math.max(1, p.hp - recoil);
      addLog(b, `${p.name}焚舟死战，折损 ${recoil} 人。`, 'danger');
    }
    dmg = applyDamage(b, p, e, dmg, move, true);
    addLog(b, `${p.name}以${move.name}击敌，${e.name}折损 ${dmg} 人。${dmg >= e.hp * 0.3 ? '敌阵动摇。' : ''}`, 'player');
    await animateStrike('player', move, dmg, b);
    if (e.hp <= 0) {
      addLog(b, `${e.name}溃散！`, 'victory');
      p.morale = U.clamp(p.morale + 4, 0, 100);
    }
    p.nextBoost = 0;
    ensureActive(b);
  }

  function enemyAct(b) {
    const e = currentE(b);
    const p = currentP(b);
    if (!e || !p) return Promise.resolve();
    if (e.morale < 8 && U.chance(35)) {
      addLog(b, `${e.name}不战自溃。`, 'victory');
      e.hp = 0;
      ensureActive(b);
      return Promise.resolve();
    }
    const moveId = chooseEnemyMove(b, e, p);
    const move = BW.MOVES[moveId] || BW.MOVES.charge;
    e.stamina = U.clamp(e.stamina - move.cost, 0, 100);
    if (moveId === 'inspire') {
      e.morale = U.clamp(e.morale + 10, 0, 100);
      e.stamina = U.clamp(e.stamina + 14, 0, 100);
      e.nextBoost = 0.18;
      addLog(b, `${e.name}鼓噪而进，士气一振。`, 'enemy');
      return animateBuff('enemy');
    }
    if (moveId === 'guard') {
      e.guard = 1;
      e.stamina = U.clamp(e.stamina + 10, 0, 100);
      const dmg = computeDamage(e, p, { ...move, power: 10 }, b);
      const actual = applyDamage(b, e, p, dmg, move);
      addLog(b, `${e.name}结阵而守，反伤我军 ${actual} 人。`, 'enemy');
      return animateStrike('enemy', move, actual, b);
    }
    let dmg = computeDamage(e, p, move, b);
    const actual = applyDamage(b, e, p, dmg, move, true);
    addLog(b, `${e.name}以${move.name}攻来，我军折损 ${actual} 人。`, 'enemy');
    p.morale = U.clamp(p.morale - (actual > p.maxHp * 0.2 ? 5 : 2), 0, 100);
    return animateStrike('enemy', move, actual, b);
  }

  function chooseEnemyMove(b, e, p) {
    if (e.stamina < 12) return 'guard';
    const options = [
      ['charge', 30 + (e.type === '骑' ? 15 : 0) + (p.type === '弓' ? 15 : 0)],
      ['guard', 8 + (e.morale < 35 ? 18 : 0)],
      ['inspire', 8 + (e.morale < 25 ? 16 : 0)],
      ['feint', 12],
      ['volley', e.type === '弓' ? 24 : 0],
    ];
    if (e.morale < 32) options.push(['desperate', 12]);
    const available = options.filter((x) => x[1] > 0 && e.stamina >= (BW.MOVES[x[0]]?.cost || 0));
    if (!available.length) return 'guard';
    return U.weightedPick(available, (x) => x[1])[0];
  }

  function computeDamage(attacker, defender, move, b) {
    const atkType = BW.UNIT_TYPES[attacker.type] || BW.UNIT_TYPES['步'];
    const defType = BW.UNIT_TYPES[defender.type] || BW.UNIT_TYPES['步'];
    let typeMult = 1;
    if (atkType.strong === defender.type) typeMult = 1.26;
    if (atkType.weak === defender.type) typeMult = 0.8;
    const weather = b.weather || BW.WEATHERS.clear;
    const key = { 骑: 'cavalry', 步: 'infantry', 弓: 'archer', 械: 'siege' }[attacker.type] || 'infantry';
    const weatherMult = (weather.effects && weather.effects[key]) || 1;
    let terrainMult = 1;
    const t = b.terrain || '';
    if (attacker.type === '骑' && /平原|草原|川|漠/.test(t)) terrainMult += 0.12;
    if (attacker.type === '骑' && /山|城|水|河|关/.test(t)) terrainMult -= 0.14;
    if (attacker.type === '弓' && /山|岭|关|城/.test(t)) terrainMult += 0.08;
    if (attacker.type === '弓' && /水|雨|泽/.test(t)) terrainMult -= 0.08;
    if (attacker.type === '步' && /城|关|山/.test(t)) terrainMult += 0.06;
    if (attacker.type === '械' && b.spec.enemyWall) terrainMult += 0.16;
    if (attacker.type === '械' && !b.spec.cityId) terrainMult -= 0.15;
    const wallPenalty = defender.wallBonus ? 1 - U.clamp(defender.wallBonus, 0, 100) * 0.0028 : 1;
    const guardPenalty = defender.guard ? 0.58 : 1;
    const atkArmor = S.armorAttackMultiplier(attacker.armor);
    const defArmor = S.armorDefenseMultiplier(defender.armor);
    const atk = attacker.atk * (1 + (attacker.nextBoost || 0)) * atkArmor;
    const def = defender.def * (defender.guard ? 1.24 : 1) * defArmor;
    const weatherMorale = 1 + ((weather.effects && weather.effects.morale) || 0) * 0.015;
    const sizeFactor = 0.62 + Math.sqrt(Math.max(1, attacker.hp)) / 12;
    let dmg =
      move.power *
      0.55 *
      (atk / (def + 32)) *
      (0.74 + attacker.morale / 200) *
      (0.76 + attacker.loyalty / 280) *
      (0.82 + attacker.training / 240) *
      typeMult *
      weatherMult *
      terrainMult *
      weatherMorale *
      wallPenalty *
      guardPenalty *
      sizeFactor *
      U.rand(0.82, 1.16);
    if (U.chance(9)) dmg *= 1.45;
    dmg = Math.round(dmg);
    return U.clamp(dmg, 2, Math.max(3, Math.round(defender.hp * 0.58)));
  }

  function applyDamage(b, attacker, defender, dmg, move, isPlayerAttacker) {
    const actual = Math.min(defender.hp, Math.max(0, Math.round(dmg)));
    defender.hp -= actual;
    defender.taken += actual;
    attacker.dealt += actual;
    defender.morale = U.clamp(defender.morale - (actual > defender.maxHp * 0.25 ? 6 : 3), 0, 100);
    attacker.morale = U.clamp(attacker.morale + 1, 0, 100);
    return actual;
  }

  function checkOver(b) {
    ensureActive(b);
    if (aliveE(b).length === 0) {
      finishField(b, 'victory');
      return true;
    }
    if (aliveP(b).length === 0) {
      finishField(b, 'defeat');
      return true;
    }
    return false;
  }

  function trySurrender(b) {
    const e = currentE(b);
    const p = currentP(b);
    if (!e || !p) return false;
    const chance = U.clamp(
      18 + (55 - e.morale) * 1.55 + b.st.player.charisma * 0.35 - e.loyalty * 0.2 + (b.st.player.fame || 0) * 0.15,
      3,
      92
    );
    if (U.chance(chance)) {
      addLog(b, `${e.name}中军动摇，放下兵器。`, 'victory');
      e.captured = true;
      e.hp = 0;
      b.surrendered = true;
      finishField(b, 'victory');
      return true;
    }
    addLog(b, `你喝令敌军弃械，${e.name}却以箭雨回应。招降失败。`, 'danger');
    e.morale = U.clamp(e.morale + 5, 0, 100);
    p.morale = U.clamp(p.morale - 2, 0, 100);
    return false;
  }

  B.playerSwitch = function (free) {
    const b = field;
    if (!b || b.phase !== 'choose') return;
    const others = b.unitsP.map((u, i) => ({ u, i })).filter((x) => x.u.hp > 0 && x.i !== b.activeP);
    if (!others.length) {
      if (BW.UI) BW.UI.toast('没有可以替换的部曲。', 'warn');
      return;
    }
    const idx = others[0].i;
    b.phase = 'resolving';
    b.activeP = idx;
    addLog(b, `${currentP(b).name}接替上阵。`, 'system');
    const e = currentE(b);
    if (e) {
      e.stamina = U.clamp(e.stamina + 8, 0, 100);
      addLog(b, '敌军趁换阵之际逼近。', 'enemy');
    }
    renderField(b);
    window.setTimeout(async () => {
      if (!field || field !== b) return;
      if (currentE(b)) await enemyAct(b);
      if (checkOver(b)) return;
      const p = currentP(b);
      if (p) {
        p.stamina = U.clamp(p.stamina + 12, 0, 100);
        p.morale = U.clamp(p.morale + 1, 0, 100);
      }
      b.round += 1;
      b.phase = 'choose';
      renderField(b);
    }, 520);
  };

  B.retreatField = async function () {
    const b = field;
    if (!b || b.phase === 'over') return;
    if (BW.UI && BW.UI.confirm) {
      const ok = await BW.UI.confirm({
        title: '鸣金收兵',
        text: '此时收兵，会被视为败退。部曲会损失一部分，声望与军心也会受损。',
        confirmText: '收兵',
        cancelText: '再战',
        danger: true,
      });
      if (!ok) return;
    }
    finishField(b, 'retreat');
  };

  async function animateStrike(side, move, dmg, b) {
    const el = root();
    if (!el) return;
    const attacker = el.querySelector(`.battle-force.${side}`);
    const defender = el.querySelector(`.battle-force.${side === 'player' ? 'enemy' : 'player'}`);
    if (!attacker || !defender) return;
    attacker.classList.add('is-attacking', move.tags && move.tags.includes('远程') ? 'is-ranged' : 'is-melee');
    if (move.tags && move.tags.includes('远程')) {
      spawnProjectile(el, side);
    }
    await sleep(280);
    defender.classList.add('is-hit');
    spawnDamage(el, side === 'player' ? 'enemy' : 'player', dmg);
    el.querySelector('.battle-screen')?.classList.add('battle-shake');
    await sleep(360);
    el.querySelector('.battle-screen')?.classList.remove('battle-shake');
    attacker.classList.remove('is-attacking', 'is-melee', 'is-ranged');
    defender.classList.remove('is-hit');
    if (b && b.phase !== 'over') renderField(b);
  }

  async function animateBuff(side) {
    const el = root();
    if (!el) return;
    const force = el.querySelector(`.battle-force.${side}`);
    if (force) force.classList.add('is-buffed');
    spawnBuff(el, side);
    await sleep(500);
    if (field) renderField(field);
  }

  function spawnProjectile(el, side) {
    const layer = el.querySelector('.fx-layer');
    if (!layer) return;
    const p = document.createElement('span');
    p.className = 'projectile ' + side;
    layer.appendChild(p);
    setTimeout(() => p.remove(), 700);
  }
  function spawnDamage(el, targetSide, dmg) {
    const layer = el.querySelector('.fx-layer');
    if (!layer) return;
    const span = document.createElement('span');
    span.className = 'damage-number ' + targetSide;
    span.textContent = `-${dmg}`;
    layer.appendChild(span);
    setTimeout(() => span.remove(), 900);
  }
  function spawnBuff(el, side) {
    const layer = el.querySelector('.fx-layer');
    if (!layer) return;
    const span = document.createElement('span');
    span.className = 'buff-word ' + side;
    span.textContent = '士气振';
    layer.appendChild(span);
    setTimeout(() => span.remove(), 900);
  }

  function finishField(b, outcome) {
    if (b.phase === 'over') return;
    b.phase = 'over';
    b.outcome = outcome;
    const st = b.st;
    const victory = outcome === 'victory';
    const retreat = outcome === 'retreat';
    const enemyInitial = b.initialEnemy;
    const enemyRemaining = aliveE(b).reduce((a, u) => a + u.hp, 0);
    const playerRemaining = aliveP(b).reduce((a, u) => a + u.hp, 0);
    const playerLoss = b.initialPlayer - playerRemaining;
    const enemyLoss = enemyInitial - enemyRemaining;
    let captives = victory ? Math.round(enemyLoss * (b.surrendered ? 0.45 : 0.28)) : 0;
    if (retreat) captives = 0;
    // 同步真实部曲
    b.unitsP.forEach((u) => {
      const real = st.army.units.find((x) => x.id === u.realId);
      if (real) {
        const lost = Math.max(0, (u.maxHp || u.size) - u.hp);
        real.size = Math.max(0, (real.size || 0) - lost);
        real.morale = U.clamp(u.morale, 0, 100);
        real.loyalty = U.clamp(u.loyalty - (victory ? 0 : 3), 0, 100);
      }
    });
    st.army.units = st.army.units.filter((u) => u.size > 0);
    st.player.health = U.clamp(st.player.health - (victory ? U.randInt(0, 3) : U.randInt(8, 16)), 0, st.player.healthMax);
    if (victory) {
      st.army.victories += 1;
      st.stats.battlesWon += 1;
      S.adjustUnitMorale(st, 6);
      S.adjustUnitLoyalty(st, 2);
      st.player.fame = U.clamp(st.player.fame + 2, 0, 100);
    } else {
      st.army.defeats += 1;
      st.stats.battlesLost += 1;
      S.adjustUnitMorale(st, -8);
      st.player.fame = Math.max(0, st.player.fame - (retreat ? 2 : 3));
    }
    const loot = { silver: 0, grain: 0 };
    if (victory) {
      loot.silver = Math.round(enemyInitial * 0.12 + (b.spec.stakes?.win?.silver || 0));
      loot.grain = Math.round(enemyInitial * 0.16 + (b.spec.stakes?.win?.grain || 0));
      st.resources.silver += loot.silver;
      st.resources.grain += loot.grain;
      st.stats.moneyEarned += loot.silver;
      st.stats.grainEarned += loot.grain;
    }
    const stakes = victory ? b.spec.stakes?.win : (retreat ? null : b.spec.stakes?.lose);
    const effectLines = [];
    if (stakes) {
      const effects = { ...stakes };
      delete effects.silver;
      delete effects.grain;
      try { effectLines.push(...S.applyEffects(st, effects)); } catch (e) { /* ignore */ }
    }
    st.player.captivesTaken += captives;
    b.captives = captives;
    b.result = {
      victory,
      retreat,
      playerLoss,
      enemyLoss,
      captives,
      loot,
      outcome,
      title: victory ? (b.surrendered ? '受降' : '克敌') : retreat ? '退兵' : '败阵',
      text: victory
        ? b.surrendered
          ? '敌军放下兵器，阵列像退潮一样散开。你让人收拢降卒，清点战场。'
          : '敌军终于支撑不住，阵线崩散。你命人收拢降卒、清点伤亡，战场上只剩下风与伤者的呻吟。'
        : retreat
          ? '你命后队先退，自己断后。敌军没有追远，也许是怕埋伏，也许只是不屑。'
          : '阵线被敌军冲开。你带着残部且战且退，直到天色暗下来，才收住脚步。',
      lines: [
        `我军折损 ${playerLoss} 人，敌军折损 ${enemyLoss} 人`,
        victory ? `缴获银 ${loot.silver} 两、粮 ${loot.grain} 石` : '军械粮秣损失惨重',
        captives ? `俘获 ${captives} 人` : '未获俘虏',
        ...effectLines,
      ],
      mode: b.mode,
      enemyFaction: b.spec.enemyFaction,
      cityId: b.spec.cityId,
      enemyLeader: b.spec.enemyLeader,
      captivesHandled: false,
      spec: b.spec,
    };
    S.addLog(st, `【战阵】${b.title}：${victory ? '我军胜' : retreat ? '我军退' : '我军败'}，折损 ${playerLoss} 人。`, victory ? 'war' : 'danger');
    S.addChronicle(st, `${b.title}——${victory ? '胜' : retreat ? '退' : '败'}，折损 ${playerLoss} 人，斩俘 ${enemyLoss} 人。`, 'battle');
    S.save(st);
    renderField(b);
  }

  function resultPanelHTML(b) {
    const r = b.result;
    const canCaptives = r && r.captives > 0 && !b.captivesHandled;
    return `
      <div class="battle-result-layer">
        <div class="battle-result ${r.victory ? 'victory' : 'defeat'}">
          <div class="result-seal">${r.victory ? '胜' : r.retreat ? '退' : '败'}</div>
          <span class="eyebrow">${esc(b.title)} · ${b.round} 阵</span>
          <h2>${esc(r.title)}</h2>
          <p class="result-text">${esc(r.text)}</p>
          <div class="result-lines">${r.lines.map((l) => `<span>${esc(l)}</span>`).join('')}</div>
          ${canCaptives ? `
            <div class="captive-choice">
              <h3>降卒处置</h3>
              <p>战场上收拢了 ${r.captives} 名降卒。整编可保留一队完整的降兵，但忠心低、易生变；打散可补入各营，却会折损一部分人。</p>
              <div class="captive-buttons">
                <button data-captive="integrate" class="btn btn-ghost">整建制收编 <small>保留 ${Math.round(r.captives * 0.7)} 人</small></button>
                <button data-captive="split" class="btn btn-ghost">打散补入各营 <small>补充约 ${Math.round(r.captives * 0.65)} 人</small></button>
                <button data-captive="release" class="btn btn-ghost">释放归乡 <small>声望 +</small></button>
              </div>
            </div>` : ''}
          <div class="result-actions">
            <button class="btn btn-primary" data-result="close">${r.mode === 'assault' ? '回营' : '收兵'}</button>
          </div>
          <p class="result-foot">此战已记入纪事。</p>
        </div>
      </div>`;
  }

  function bindResultActions(b) {
    const el = root();
    if (!el) return;
    el.querySelectorAll('[data-captive]').forEach((btn) => {
      btn.addEventListener('click', () => handleCaptives(b, btn.dataset.captive));
    });
    el.querySelectorAll('[data-result="close"]').forEach((btn) => {
      btn.addEventListener('click', () => closeField());
    });
  }

  function handleCaptives(b, mode) {
    const r = b.result;
    if (!r || b.captivesHandled) return;
    const type = b.unitsE[0]?.type || '步';
    let message = '';
    if (mode === 'integrate') {
      const res = BW.Actions.integrateCaptives(b.st, r.captives, type);
      if (!res.ok) { BW.UI?.toast(res.reason, 'warn'); return; }
      message = `你把这支降卒编成一军，共 ${res.size} 人。他们暂时听命，但眼中的敌意还没有散去。`;
    } else if (mode === 'split') {
      const res = BW.Actions.splitCaptives(b.st, r.captives);
      if (!res.ok) { BW.UI?.toast(res.reason, 'warn'); return; }
      message = `你把降卒拆散补入各营，实际补入 ${res.added} 人。${res.discarded > 0 ? `另有 ${res.discarded} 人发往屯田。` : ''}`;
    } else if (mode === 'release') {
      const res = BW.Actions.releaseCaptives(b.st, r.captives, b.spec.enemyLeader || '敌军');
      message = `你让人给降卒发了干粮，放他们归乡。${res.fame} 点声望不日便在边镇传开。`;
    }
    b.captivesHandled = true;
    r.captivesHandled = true;
    r.text = message;
    S.save(b.st);
    if (BW.UI) BW.UI.refresh();
    renderField(b);
  }

  function closeField() {
    const b = field;
    const result = b ? b.result : null;
    if (!b) return;
    field = null;
    B.active = !!siege;
    const el = root();
    if (el) el.innerHTML = '';
    if (siege) {
      renderSiege(siege);
    }
    if (b.resolvePromise) b.resolvePromise(result);
    if (BW.UI) {
      BW.UI.refresh();
      BW.UI.onBattleClosed?.(result);
    }
  }

  function sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }

  /* ------------------------------------------------------------------ */
  /* 围城                                                               */
  /* ------------------------------------------------------------------ */
  B.openSiege = function (st, cityId, opts = {}) {
    if (field || siege) return;
    const city = S.getCity(st, cityId);
    if (!city) return;
    if (city.faction === st.player.faction || city.governor === 'player') {
      if (BW.UI) BW.UI.toast('这是你自己的城池。', 'warn');
      return;
    }
    const requestedArmy = opts.armyId ? S.armyById(st, opts.armyId) : null;
    const isDetachment = requestedArmy && requestedArmy.kind === 'detachment';
    let armyBackup = null;
    if (isDetachment) {
      const det = requestedArmy.detachment;
      if (!det || !(det.units || []).length || det.status === '行军') {
        if (BW.UI) BW.UI.toast('这支军队无法出征。', 'warn');
        return;
      }
      armyBackup = {
        units: st.army.units,
        generalId: st.army.generalId,
        locationId: st.locationId,
      };
      st.army.units = det.units;
      st.army.generalId = det.generalId || null;
    }
    const totalAvailable = S.totalTroops(st);
    if (totalAvailable <= 0) {
      if (armyBackup) {
        st.army.units = armyBackup.units;
        st.army.generalId = armyBackup.generalId;
        st.locationId = armyBackup.locationId;
      }
      if (BW.UI) BW.UI.toast('没有可出征的部曲。', 'warn');
      return;
    }
    const forceSize = U.clamp(
      Math.round(Number(opts.forceSize) || totalAvailable),
      1,
      totalAvailable
    );
    const siegeCheck = S.siegeForceCheck(city, forceSize);
    const underStrength = !siegeCheck.ok;
    const s = {
      st, city, cityId,
      mode: 'attack',
      attackerFaction: st.player.faction,
      defenderFaction: city.faction,
      days: 0,
      log: [],
      busy: false,
      phase: 'choose',
      subpanel: null,
      waterPrepared: false,
      waterAttempts: 0,
      reliefWarned: false,
      result: null,
      startWall: city.wall,
      startGranary: city.granary,
      startMorale: city.morale,
      startGarrison: city.garrison,
      captives: 0,
      captivesHandled: false,
      forceSize,
      reserveSize: isDetachment ? 0 : Math.max(0, totalAvailable - forceSize),
      armyId: requestedArmy?.id || 'main',
      armyName: requestedArmy?.name || st.army.name || '主力',
      siegeGear: st.army.siegeGear || 0,
      underStrength,
      _detachment: isDetachment ? requestedArmy.detachment : null,
      _armyBackup: armyBackup,
    };
    siege = s;
    B.active = true;
    city.siege = { attacker: st.player.faction, mode: underStrength ? 'cut' : 'attack', days: 0, since: S.dayIndex(st) };
    addSiegeLog(s, `${s.armyName}围住${city.name}。城上守军 ${U.fmtInt(city.garrison)} 人，城内存粮约 ${S.citySupplyDays(city)} 日。`, 'system');
    if (underStrength) {
      addSiegeLog(s, `我军 ${U.fmtInt(s.forceSize)} 人，不足守军两倍（${U.fmtInt(city.garrison * 2)} 人），不能合围，只能断粮道。`, 'danger');
    }
    addSiegeLog(s, `出征 ${U.fmtInt(s.forceSize)} 人${s.reserveSize ? `（留守 ${U.fmtInt(s.reserveSize)} 人）` : ''}，攻城器械 ${s.siegeGear}%，军粮 ${U.fmtInt(st.resources.grain)} 石，士气 ${S.armyMorale(st)}。`, 'system');
    renderSiege(s);
  };

  B.openDefense = function (st, cityId, opts = {}) {
    if (field || siege) return;
    const city = S.getCity(st, cityId);
    if (!city) return;
    const attackerFaction = opts.attackerFaction || findBesieger(st, city);
    if (!attackerFaction) {
      if (BW.UI) BW.UI.toast('敌军已经退去。', 'info');
      return;
    }
    const s = {
      st, city, cityId,
      mode: 'defense',
      attackerFaction,
      defenderFaction: st.player.faction,
      enemyTroops: opts.enemySize || Math.max(300, Math.round(S.factionStats(st, attackerFaction).troops * 0.22)),
      enemyLeader: opts.enemyLeader || S.faction(st, attackerFaction)?.liege || '敌军主将',
      days: 0,
      log: [],
      busy: false,
      phase: 'choose',
      subpanel: null,
      reliefAttempts: 0,
      sortieAttempts: 0,
      result: null,
      startWall: city.wall,
      startGranary: city.granary,
      startMorale: city.morale,
      startGarrison: city.garrison,
      captives: 0,
    };
    siege = s;
    B.active = true;
    const reliefCapacity = S.independentReliefCapacity(st);
    if (reliefCapacity > s.enemyTroops && S.spendReliefResources(st, s.enemyTroops)) {
      independentReliefWithdraw(s, reliefCapacity);
      return;
    }
    city.siege = { attacker: attackerFaction, mode: 'defense', days: 0, since: S.dayIndex(st) };
    addSiegeLog(s, `敌军围城。${S.faction(st, attackerFaction)?.name || '敌军'}约 ${U.fmtInt(s.enemyTroops)} 人，围住${city.name}。`, 'danger');
    addSiegeLog(s, `城中守军 ${U.fmtInt(city.garrison)} 人，存粮可支 ${S.citySupplyDays(city)} 日。`, 'system');
    renderSiege(s);
  };

  function independentReliefWithdraw(s, capacity) {
    const st = s.st;
    const city = s.city;
    s.busy = false;
    city.siege = null;
    addSiegeLog(s, `你以钱粮募得 ${U.fmtInt(capacity)} 人。${S.faction(st, s.attackerFaction)?.name || '围城敌军'}见城中援军骤增，连夜拔营退去。`, 'victory');
    s.subpanel = {
      type: 'message', eyebrow: '募 兵 · 解 围', title: '敌军自退',
      text: `府库钱粮尽出，城中一夜之间竖起无数新旗。${S.faction(st, s.attackerFaction)?.name || '围城敌军'}探知城中募兵已多于围城之众，不愿硬拼，收兵退去。${city.name}保住了。`,
      lines: [`募兵 ${U.fmtInt(capacity)} 人`, '围城敌军退去', `钱粮支出 ${U.fmtInt(Math.ceil(s.enemyTroops * 2))}`],
      closeLabel: '收兵回城',
    };
    s.subpanel.afterClose = () => closeSiege(s, { ended: true });
    S.addChronicle(st, `${city.name}以钱粮募兵，${S.faction(st, s.attackerFaction)?.name || '围城敌军'}退兵。`, 'defense');
    S.save(st);
    renderSiege(s);
  }

  function findBesieger(st, city) {
    const neighbours = BW.ROAD_ADJ[city.id] || [];
    for (const edge of neighbours) {
      const c = S.getCity(st, edge.to);
      if (c && c.faction !== st.player.faction && S.isAtWar(st, st.player.faction, c.faction)) return c.faction;
    }
    return st.player.faction === 'wei' ? 'liuzhen' : 'wei';
  }

  function addSiegeLog(s, text, kind = 'system') {
    s.log.unshift({ text, kind, day: s.days });
    if (s.log.length > 40) s.log.length = 40;
  }

  function siegeRainOverlay(s) {
    const w = s.st.weather || BW.WEATHERS.clear;
    return weatherOverlay(w);
  }

  function citySilhouette(s) {
    const f = S.faction(s.st, s.city.faction) || BW.FACTIONS.wei;
    return `
      <div class="siege-city-visual" style="--city-color:${f.color};--city-deep:${f.deep}">
        <div class="siege-mountain m1"></div>
        <div class="siege-mountain m2"></div>
        <div class="siege-city-glow"></div>
        <div class="siege-wall back"></div>
        <div class="siege-tower t1"><i></i></div>
        <div class="siege-tower t2"><i></i></div>
        <div class="siege-gate"><span></span></div>
        <div class="siege-wall front">
          <div class="wall-crenels"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
        </div>
        <div class="siege-water"></div>
        <div class="siege-camp left">
          <span class="tent t1"></span><span class="tent t2"></span><b>${esc(S.faction(s.st, s.mode === 'attack' ? s.attackerFaction : s.defenderFaction)?.seal || '我')}</b>
        </div>
        <div class="siege-camp right">
          <span class="tent t1"></span><span class="tent t2"></span><b>${esc(S.faction(s.st, s.mode === 'attack' ? s.defenderFaction : s.attackerFaction)?.seal || '敌')}</b>
        </div>
      </div>`;
  }

  function siegeStat(label, value, sub = '') {
    return `<div class="siege-stat"><span>${esc(label)}</span><b>${value}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div>`;
  }

  function factorBar(label, value, max, kind = '') {
    const pct = U.clamp((value / Math.max(1, max)) * 100, 0, 100);
    return `<div class="factor-row"><span>${esc(label)}</span><i class="factor-track ${kind}"><b style="width:${pct}%"></b></i><em>${value > 0 ? '+' : ''}${value}</em></div>`;
  }

  function renderSiege(s) {
    if (!s || !root()) return;
    const st = s.st;
    const city = s.city;
    const isAttack = s.mode === 'attack';
    const myFaction = S.faction(st, st.player.faction);
    const enemyFaction = S.faction(st, isAttack ? s.defenderFaction : s.attackerFaction);
    const attackerFaction = S.faction(st, isAttack ? st.player.faction : s.attackerFaction);
    const defenderFaction = S.faction(st, isAttack ? s.defenderFaction : st.player.faction);
    const weather = st.weather || BW.WEATHERS.clear;
    const water = S.waterConditions(st, city, weather);
    const supplyDays = S.citySupplyDays(city);
    const wallPct = U.clamp(city.wall, 0, 100);
    const granaryPct = U.clamp((city.granary / Math.max(1, city.maxGranary)) * 100, 0, 100);
    const moralePct = U.clamp(city.morale, 0, 100);
    const attackTroops = isAttack ? (s.forceSize || 0) : s.enemyTroops;
    const defenseTroops = isAttack ? city.garrison : city.garrison;
    const days = s.days;
    const actions = isAttack ? siegeAttackActions(s, water) : siegeDefenseActions(s);
    const logHTML = s.log.slice(0, 14).map((l) => `<p class="log-${l.kind}"><span>${l.day > 0 ? '第' + l.day + '日' : '围城'}</span>${esc(l.text)}</p>`).join('');
    let subHTML = '';
    if (s.subpanel) subHTML = siegeSubpanelHTML(s);
    const el = root();
    el.innerHTML = `
      <section class="siege-screen ${s.mode === 'defense' ? 'is-defense' : ''} weather-${weather.id}">
        <div class="siege-sky"></div>
        ${siegeRainOverlay(s)}
        <header class="siege-header">
          <div class="siege-heading">
            <span class="eyebrow">${isAttack ? '攻城' : '守城'} · ${esc(S.dateText(st))}</span>
            <h2>${esc(city.name)}<small>${esc(city.level)} · ${esc(city.region)}</small></h2>
            <p>${esc(weather.name)} · ${esc(city.terrain)} · ${esc(city.river ? '临' + city.river : '无大河')} · 围城 ${days} 日</p>
          </div>
          <div class="siege-header-stats">
            <span>城防 <b>${U.fmtInt(city.wall)}</b></span>
            <span>存粮 <b>${U.fmtInt(city.granary)}</b>石</span>
            <span>守军 <b>${U.fmtInt(city.garrison)}</b></span>
            <span>器械 <b>${s.siegeGear || 0}%</b></span>
            <span>民心 <b>${U.fmtInt(city.support)}</b></span>
          </div>
          <button class="battle-close" data-siege="withdraw">${isAttack ? '撤围' : '收兵弃城'}</button>
        </header>
        <div class="siege-scene">
          ${citySilhouette(s)}
          <div class="siege-banner attacker" style="--faction:${attackerFaction?.color || '#c4553f'}"><b>${esc(attackerFaction?.seal || '攻')}</b><span>${esc(attackerFaction?.name || '攻方')}</span></div>
          <div class="siege-banner defender" style="--faction:${defenderFaction?.color || '#cda854'}"><b>${esc(defenderFaction?.seal || '守')}</b><span>${esc(defenderFaction?.name || '守方')}</span></div>
          <div class="siege-status-strip">
            <div class="siege-meter wall"><span>城防 ${Math.round(city.wall)}</span><i><b style="width:${wallPct}%"></b></i></div>
            <div class="siege-meter granary"><span>仓廪 ${U.fmtInt(city.granary)} 石 · 可支 ${supplyDays} 日</span><i><b style="width:${granaryPct}%"></b></i></div>
            <div class="siege-meter morale"><span>守军士气 ${Math.round(city.morale)}</span><i><b style="width:${moralePct}%"></b></i></div>
          </div>
          <div class="siege-waterlevel ${s.waterPrepared ? 'prepared' : ''}">
            <span>水势 ${water.score}</span>
            <i><b style="width:${water.allowed ? Math.min(100, water.score) : Math.min(60, water.score)}%"></b></i>
            <small>${water.allowed ? '可水攻' : '水势不足'}</small>
          </div>
          ${s.mode === 'defense' ? '<div class="siege-alarm">城在人在</div>' : ''}
        </div>
        <div class="siege-dashboard">
          <aside class="siege-camp-panel attacker">
            <div class="panel-eyebrow">${isAttack ? '我 军' : '敌 军'}</div>
            <h3>${esc(attackerFaction?.name || '攻方')} <small>${isAttack ? st.player.title : '围城之主'}</small></h3>
            <div class="siege-stat-grid">
              ${siegeStat('兵 力', U.fmtInt(attackTroops) + ' 人')}
              ${siegeStat('士 气', isAttack ? S.armyMorale(st) : (S.faction(st, s.attackerFaction) ? 65 : 50))}
              ${siegeStat('军 粮', U.fmtInt(st.resources.grain) + ' 石')}
              ${siegeStat('围城日', days + ' 日')}
            </div>
            <div class="siege-camp-log">
              <span>军中消息</span>
              ${isAttack ? '<p>营中传令：城破之后，先封府库，再论功赏。</p>' : '<p>敌营灯火彻夜不熄，似乎在打造攻城器械。</p>'}
              ${s.reliefWarned ? '<p class="warn">斥候报：敌军援兵将至。</p>' : ''}
              ${s.waterPrepared ? '<p class="water">堰已筑成，只待决口。</p>' : ''}
            </div>
          </aside>
          <main class="siege-center">
            <div class="siege-city-summary">
              <span class="eyebrow">${esc(city.faction === st.player.faction ? '我 城' : '敌 城')}</span>
              <h3>${esc(city.name)}</h3>
              <p>${esc(city.note)}</p>
              <div class="city-stat-row">
                <div><span>户口</span><b>${U.fmtNum(city.households)}</b></div>
                <div><span>人口</span><b>${U.fmtNum(city.population)}</b></div>
                <div><span>守军</span><b>${U.fmtInt(city.garrison)}</b></div>
                <div><span>士气</span><b>${Math.round(city.morale)}</b></div>
                <div><span>城墙</span><b>${Math.round(city.wall)}</b></div>
              </div>
              <div class="city-stat-row secondary">
                <div><span>世家</span><b>${city.gentry} 家</b></div>
                <div><span>青壮</span><b>${U.fmtNum(city.ablebodied)}</b></div>
                <div><span>粮产</span><b>${U.fmtNum(city.grainOutput)}石</b></div>
                <div><span>水势</span><b>${water.score}</b></div>
              </div>
              <div class="city-traits">
                <span>${esc(city.hydro || '地势')}</span>
                <span>${esc(city.climate)}</span>
                ${city.floodRisk >= 2 ? '<span class="danger">临水低地</span>' : ''}
                ${city.gentryInfluence > 50 ? '<span>世家势大</span>' : ''}
              </div>
            </div>
            <div class="siege-actions">
              ${s.underStrength ? '<p class="siege-warning">兵力不足守军两倍：不能合围、强攻、水攻或劝降，只能断粮道。</p>' : ''}
              <div class="siege-action-head">
                <span class="eyebrow">${isAttack ? '攻城方略' : '守城方略'}</span>
                <b>${s.busy ? '军令已下，候报。' : isAttack ? '围、攻、水、间，择一而行' : '守、袭、援、走，择一而行'}</b>
              </div>
              <div class="siege-buttons">
                ${actions.map((a) => `
                  <button class="siege-btn ${a.enabled ? '' : 'disabled'} ${a.kind || ''}" data-siege="${a.id}" ${!a.enabled || s.busy ? 'disabled' : ''} title="${esc(a.reason || a.desc)}">
                    <span class="siege-btn-seal">${a.seal}</span>
                    <span class="siege-btn-body"><b>${a.label}</b><small>${a.desc}</small></span>
                    <span class="siege-btn-meta">${a.days ? a.days + '日' : ''}</span>
                  </button>`).join('')}
              </div>
              <div class="siege-help">${esc(isAttack ? '粮尽则守军或开城野战，或献城投降。水攻需临水低地、雨季水涨。' : '城中粮尽之前，或可等到援军。若城破，你未必能全身而退。')}</div>
            </div>
          </main>
          <aside class="siege-camp-panel defender">
            <div class="panel-eyebrow">${isAttack ? '敌 城' : '我 城'}</div>
            <h3>${esc(defenderFaction?.name || city.faction)} <small>${esc(city.governor === 'player' ? '你的治下' : '守将')}</small></h3>
            <div class="siege-stat-grid">
              ${siegeStat('守 军', U.fmtInt(defenseTroops) + ' 人')}
              ${siegeStat('士 气', Math.round(city.morale))}
              ${siegeStat('存 粮', U.fmtInt(city.granary) + ' 石')}
              ${siegeStat('可 支', supplyDays + ' 日')}
              ${s.mode === 'defense' ? siegeStat('我 部 曲', U.fmtInt(S.totalTroops(st)) + ' 人') : ''}
              ${s.mode === 'defense' ? siegeStat('城 防', Math.round(city.wall)) : ''}
            </div>
            <div class="siege-supply-note ${supplyDays < 15 ? 'danger' : ''}">
              <span>${supplyDays < 15 ? '仓廪将尽' : '仓廪尚可支撑'}</span>
              <p>${supplyDays < 15 ? '城中已开始杀马为食。若粮尽，守军将不得不开城野战或投降。' : '城中每日耗粮 ' + U.fmtInt(S.cityDailyConsumption(city)) + ' 石。围城越久，粮越少。'}</p>
            </div>
            <div class="siege-gentry-note">
              <span>城中世家</span>
              <p>${esc(city.gentryClans.join('、'))} 等 ${city.gentry} 家，影响 ${city.gentryInfluence}。他们对守城的态度，可能决定城门的开合。</p>
            </div>
          </aside>
        </div>
        <div class="siege-bottom">
          <div class="siege-log">
            <div class="siege-log-head"><span>围城纪事</span><b>第 ${days} 日</b></div>
            <div class="siege-log-list">${logHTML || '<p class="log-muted">四野无声。</p>'}</div>
          </div>
          <div class="siege-weather-card">
            <span class="eyebrow">天 时</span>
            <div class="big-weather">${weather.icon || '☁'} <b>${esc(weather.name)}</b></div>
            <p>${esc(weather.text)}</p>
            <div class="weather-detail">
              <span>${esc(city.river || '无临近大河')}</span>
              <span>水势 ${water.score}</span>
              <span>${S.floodSeason(st.date) ? '汛期' : '非汛期'}</span>
            </div>
          </div>
        </div>
        ${subHTML}
      </section>`;
    el.querySelectorAll('[data-siege]').forEach((btn) => {
      btn.addEventListener('click', () => siegeAction(s, btn.dataset.siege));
    });
    el.querySelectorAll('[data-surrender]').forEach((btn) => {
      btn.addEventListener('click', () => trySiegeSurrender(s, btn.dataset.surrender));
    });
    el.querySelectorAll('[data-water]').forEach((btn) => {
      btn.addEventListener('click', () => tryWaterAttack(s, btn.dataset.water));
    });
    el.querySelectorAll('[data-capture]').forEach((btn) => {
      btn.addEventListener('click', () => chooseCapture(s, btn.dataset.capture));
    });
    el.querySelectorAll('[data-captive-siege]').forEach((btn) => {
      btn.addEventListener('click', () => chooseSiegeCaptives(s, btn.dataset.captiveSiege));
    });
    el.querySelectorAll('[data-subclose]').forEach((btn) => {
      btn.addEventListener('click', () => closeSubpanel(s));
    });
    el.querySelectorAll('[data-siege-result-close]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (s.subpanel && s.subpanel.afterClose) closeSubpanel(s);
        else closeSiege(s);
      });
    });
    const logList = el.querySelector('.siege-log-list');
    if (logList) logList.scrollTop = 0;
  }

  function siegeAttackActions(s, water) {
    const st = s.st;
    const troops = s.forceSize || 0;
    const hasIntel = !!S.getFlag(st, `intel_${s.cityId}`);
    if (s.underStrength) {
      return [
        { id: 'cut', seal: '断', label: '断粮道', desc: `兵力不足守军两倍，不能合围；轻骑截断粮道，迫使守军先饿。`, days: 4, enabled: !s.busy && !s.cutSupply, kind: 'primary' },
        { id: 'withdraw', seal: '退', label: '撤走', desc: '解围而去，保存兵力。', days: 0, enabled: !s.busy },
      ];
    }
    return [
      { id: 'encircle', seal: '围', label: '围困', desc: '断其外援，耗其仓廪。约五日。', days: 5, enabled: !s.busy, kind: 'primary' },
      { id: 'cut', seal: '断', label: '断粮道', desc: '遣轻骑截断城外粮道，加速守军崩溃。', days: 4, enabled: !s.busy && !s.cutSupply, kind: 'primary' },
      { id: 'assault', seal: '攻', label: '强攻', desc: `以 ${U.fmtInt(troops)} 人攻城，城防 ${Math.round(s.city.wall)}，器械 ${s.siegeGear || 0}%。伤亡必重。`, days: 1, enabled: !s.busy && !s.assaulting && troops > 0, kind: 'danger' },
      { id: 'water', seal: '水', label: '水攻', desc: water.allowed ? '筑堰蓄水，决堤灌城。' : water.reason, days: 5, enabled: !s.busy && water.allowed, kind: 'water' },
      { id: 'surrender', seal: '降', label: '劝降', desc: hasIntel ? '城中有内应，成算大增。' : '以兵势、粮尽、士气与重赏劝守将开城。', days: 2, enabled: !s.busy, kind: 'gold' },
      { id: 'withdraw', seal: '退', label: '撤围', desc: '解围而去，保存兵力。', days: 0, enabled: !s.busy },
    ];
  }

  function siegeDefenseActions(s) {
    return [
      { id: 'hold', seal: '守', label: '坚守', desc: '闭门死守，等敌军粮尽或援兵到来。', days: 5, enabled: !s.busy, kind: 'primary' },
      { id: 'sortie', seal: '袭', label: '出城夜袭', desc: '趁夜出城劫营，以攻代守。', days: 1, enabled: !s.busy && S.totalTroops(s.st) > 0, kind: 'danger' },
      { id: 'relief', seal: '援', label: '求援', desc: '遣使向主上或邻郡求援，需银 40。', days: 3, enabled: !s.busy && s.st.resources.silver >= 40, kind: 'gold' },
      { id: 'recover-supply', seal: '粮', label: '恢复粮道', desc: '遣护粮兵出城接应粮车，重新打通被截断的粮道。', days: 3, enabled: !s.busy && !!s.cutSupply, kind: 'primary' },
      { id: 'breakout', seal: '突', label: '突围', desc: '拼死突围，城必失，人或可存。', days: 1, enabled: !s.busy, kind: 'danger' },
      { id: 'withdraw', seal: '收', label: '收兵弃城', desc: '召回守军，放弃城池；城归攻方，部曲退往邻城。', days: 0, enabled: !s.busy, kind: 'danger' },
      { id: 'open', seal: '开', label: '开城', desc: '开城出降，保全部下与百姓。', days: 0, enabled: !s.busy },
    ];
  }

  function siegeSubpanelHTML(s) {
    const p = s.subpanel;
    const st = s.st;
    if (!p) return '';
    if (p.type === 'surrender') {
      const a = p.assessment;
      return `<div class="siege-sub-overlay"><div class="siege-subpanel surrender-panel">
        <button class="sub-close" data-subclose="1">×</button>
        <span class="eyebrow">兵 不 血 刃</span>
        <h2>遣使劝降</h2>
        <p class="sub-copy">${esc(s.city.name)}守军已围 ${s.days} 日。你可以遣使入城，权衡兵势、士气、存粮与身后势力，劝守将开城。许诺可以加码，欺骗则可能反噬。</p>
        <div class="surrender-score">
          <div class="score-ring" style="--score:${a.chance}">
            <b>${a.chance}%</b><span>成算</span>
          </div>
          <div class="score-breakdown">
            ${factorBar('兵力对比', a.factors.troops, 42, 'troops')}
            ${factorBar('守军士气', a.factors.morale, 26, 'morale')}
            ${factorBar('城中存粮', a.factors.food, 20, 'food')}
            ${factorBar('守将猜忌', a.factors.suspicion, 15, 'suspicion')}
            ${factorBar('势力威慑', a.factors.size, 12, 'size')}
            ${factorBar('你的声望', a.factors.reputation, 12, 'rep')}
            ${factorBar('许诺重赏', a.factors.reward, 16, 'gold')}
            ${factorBar('诈术', a.factors.deception, 9, 'spy')}
            ${a.factors.spy ? factorBar('内应', a.factors.spy, 10, 'spy') : ''}
            ${factorBar('坚城', a.factors.wall, 6, 'wall')}
          </div>
        </div>
        <div class="surrender-facts">
          <span>攻方兵力 <b>${U.fmtInt(a.fieldPower)}</b></span>
          <span>守方战力 <b>${U.fmtInt(a.defensePower)}</b></span>
          <span>守将 <b>${esc(a.commander?.name || '未知')} · 猜忌 ${a.commander?.suspicion || 0}</b></span>
          <span>粮尽 <b>${a.starved ? '是' : '否'}</b></span>
          <span>势力之比 <b>${a.factionRatio}</b></span>
          <span>降意 <b>${a.score}/100</b></span>
          <span>阈值 <b>${a.threshold}</b></span>
          <span>状态 <b>${a.starved ? '粮尽' : a.suspected ? '守将见疑' : '守备尚固'}</b></span>
        </div>
        <div class="surrender-options">
          <button class="btn btn-ghost" data-surrender="plain">遣使陈说利害 <small>不额外花费</small></button>
          <button class="btn btn-ghost" data-surrender="reward" ${st.resources.silver < 120 ? 'disabled' : ''}>许以厚赏 <small>银 120 · 加成</small></button>
          <button class="btn btn-ghost" data-surrender="deceive" ${S.getFlag(st, 'deceitful') ? 'disabled' : ''}>诈称援军已至 <small>${S.getFlag(st, 'deceitful') ? '你已有背信之名' : '机谋判定 · 失败则反噬'}</small></button>
          <button class="btn btn-ghost" data-surrender="bribe" ${st.resources.silver < 90 ? 'disabled' : ''}>收买守将 <small>银 90 · 加成</small></button>
          <button class="btn btn-ghost" data-surrender="spy" ${!S.getFlag(st, `intel_${s.cityId}`) ? 'disabled' : ''}>以内应为号 <small>${S.getFlag(st, `intel_${s.cityId}`) ? '策动内应开城' : '尚无内应'}</small></button>
        </div>
        <p class="sub-foot">许诺若事后不认，声望与信用都会受损。诈术若被识破，守军士气反会一振。</p>
      </div></div>`;
    }
    if (p.type === 'water') {
      const w = S.waterConditions(st, s.city, st.weather);
      return `<div class="siege-sub-overlay"><div class="siege-subpanel water-panel">
        <button class="sub-close" data-subclose="1">×</button>
        <span class="eyebrow">因 水 而 攻</span>
        <h2>决水灌城</h2>
        <p class="sub-copy">${esc(w.reason)}</p>
        <div class="water-conditions">
          <div><span>城池水文</span><b>${esc(s.city.hydro)}</b></div>
          <div><span>临近河流</span><b>${esc(s.city.river || '无')}</b></div>
          <div><span>地势</span><b>${s.city.floodRisk >= 3 ? '极低，水易漫城' : s.city.floodRisk >= 2 ? '低洼，可成水势' : '较高，难以灌城'}</b></div>
          <div><span>水势</span><b>${w.score} / 100</b></div>
          <div><span>季候</span><b>${S.floodSeason(st.date) ? '汛期' : '非汛期'} · ${esc(st.weather?.name || '')}</b></div>
          <div><span>军资</span><b>银 ${st.resources.silver} 两</b></div>
        </div>
        <div class="water-warning">水攻不分军民。城破之后，城中户口、仓廪与民心都会大损。若城中有你的亲族或故旧，这便是无法回头的一步。</div>
        <div class="surrender-options">
          ${!s.waterPrepared ? `<button class="btn btn-ghost" data-water="prepare" ${st.resources.silver < 60 ? 'disabled' : ''}>筑堰蓄水 <small>银 60 · 5日</small></button>` : `<button class="btn btn-danger" data-water="release">决堤灌城 <small>水势 ${w.score} · 成算约 ${U.clamp(Math.round(w.score * 0.9 + st.player.cunning * 0.2), 15, 94)}%</small></button>`}
        </div>
        <p class="sub-foot">水攻需要城池临水低洼，且正值汛期或连日暴雨。成功后城墙、仓廪与守军士气都会受重创。</p>
      </div></div>`;
    }
    if (p.type === 'capture') {
      const choiceHTML = captureChoicesHTML(s);
      return `<div class="siege-sub-overlay"><div class="siege-subpanel capture-panel">
        <span class="eyebrow">城 已 破</span>
        <h2>${esc(s.city.name)}，如何处置？</h2>
        <p class="sub-copy">${esc(s.captureText || '城门已开。城中府库、仓廪、百姓与降卒都在等你的下一句话。')}</p>
        <div class="capture-summary">
          <div><span>城中存粮</span><b>${U.fmtNum(s.city.granary)} 石</b></div>
          <div><span>降卒</span><b>${U.fmtInt(s.captives)}</b></div>
          <div><span>世家</span><b>${s.city.gentry} 家</b></div>
          <div><span>民心</span><b>${U.fmtInt(s.city.support)}</b></div>
        </div>
        ${s.captives > 0 && !s.captivesHandled ? `
          <div class="captive-inline">
            <span>先处置降卒：</span>
            <button class="btn btn-ghost" data-captive-siege="integrate">整编</button>
            <button class="btn btn-ghost" data-captive-siege="split">打散</button>
            <button class="btn btn-ghost" data-captive-siege="release">释放</button>
          </div>` : ''}
        ${choiceHTML}
      </div></div>`;
    }
    if (p.type === 'captureResult') {
      return `<div class="siege-sub-overlay"><div class="siege-subpanel result-simple">
        <span class="eyebrow">入 城</span>
        <h2>${esc(s.city.name)}已定</h2>
        <p class="sub-copy">${esc(p.text || '城门已开，你的旗号挂上了城楼。')}</p>
        <div class="result-lines">${(p.lines || []).map((x) => `<span>${esc(x)}</span>`).join('')}</div>
        <div class="result-actions"><button class="btn btn-primary" data-siege-result-close="1">入城</button></div>
      </div></div>`;
    }
    if (p.type === 'message') {
      return `<div class="siege-sub-overlay"><div class="siege-subpanel result-simple">
        <span class="eyebrow">${esc(p.eyebrow || '军 报')}</span>
        <h2>${esc(p.title || '围城')}</h2>
        <p class="sub-copy">${esc(p.text || '')}</p>
        <div class="result-lines">${(p.lines || []).map((x) => `<span>${esc(x)}</span>`).join('')}</div>
        <div class="result-actions">${p.closeLabel ? `<button class="btn btn-primary" data-subclose="1">${esc(p.closeLabel)}</button>` : `<button class="btn btn-primary" data-siege-result-close="1">收兵</button>`}</div>
      </div></div>`;
    }
    return '';
  }

  function captureChoicesHTML(s) {
    const st = s.st;
    const hasLiege = !!st.court.liege;
    const claimCheck = S.claimCityCheck(st, s.city);
    const claimTitle = hasLiege ? '自领此城' : '自领此城';
    const claimDesc = hasLiege
      ? '请主上将此城交给你治理。须有声望、银钱与足够部曲，且领城未满。'
      : `你无主可献，索性自己接下这座城。城池仍挂${S.playerFactionName(st)}旗号，实际上由你说了算。`;
    const choices = [];
    if (s.captiveGeneral) {
      const addCheck = S.canAddGeneral(st, s.captiveGeneral);
      choices.push({
        id: 'general', seal: '将', title: `收降${s.captiveGeneral.name}`,
        desc: `${s.captiveGeneral.title} · 统 ${s.captiveGeneral.command} · 武 ${s.captiveGeneral.might} · 智 ${s.captiveGeneral.intellect}。${s.captiveGeneral.traitDesc}`,
        lines: addCheck.ok ? [`特性：${s.captiveGeneral.traitName}`, '可任领兵大将', '忠心较低'] : [addCheck.reason],
        disabled: !addCheck.ok,
      });
    }
    if (hasLiege) {
      choices.push({
        id: 'offer', seal: '献', title: '献城于主上',
        desc: '将城池与府库献给主上，换取军功与恩宠。城仍归旧主势力，你得到嘉奖。',
        lines: ['军功 +8', '恩宠 +8', '猜疑 -3'],
      });
      choices.push({
        id: 'claim', seal: '领', title: claimTitle,
        desc: claimDesc,
        lines: claimCheck.ok
          ? [`耗银 ${claimCheck.cost} 两`, '成为城主', '恩宠 -4', '猜疑 +10']
          : [claimCheck.reasons.join('；')],
        disabled: !claimCheck.ok,
      });
    } else {
      choices.push({
        id: 'claim', seal: '领', title: claimTitle,
        desc: claimDesc,
        lines: claimCheck.ok
          ? [`耗银 ${claimCheck.cost} 两`, '成为城主', '声望 +2']
          : [claimCheck.reasons.join('；')],
        disabled: !claimCheck.ok,
      });
    }
    choices.push({
      id: 'sack', seal: '掠', title: '纵兵掠城',
      desc: '放任士卒劫掠三日。可得大量银粮，但民心、声望与世家关系会一落千丈。',
      lines: ['银粮大增', '民心 -18', '声望 -6', '世家 -20'],
    });
    if (S.canIndependence(st).ok) {
      choices.push({
        id: 'independent', seal: '立', title: '据城自立',
        desc: '扯下旧旗，自立为镇北将军。自此不再奉任何人的号令。',
        lines: ['自立势力', '与旧主开战', '天下之变加速'],
      });
    }
    return `<div class="capture-choices">${choices.map((c) => `
      <button class="capture-choice ${c.disabled ? 'is-disabled' : ''}" data-capture="${c.id}" ${c.disabled ? 'disabled' : ''}>
        <span class="capture-seal">${c.seal}</span>
        <span class="capture-copy"><b>${c.title}</b><small>${c.desc}</small><em>${c.lines.join(' · ')}</em></span>
      </button>`).join('')}</div>`;
  }

  async function siegeAction(s, action) {
    if (!s || s.busy) return;
    if (action === 'withdraw') {
      if (s.mode === 'attack') return withdrawSiege(s);
      return defenseWithdraw(s);
    }
    if (s.subpanel) return;
    if (s.mode === 'attack') {
      if (action === 'encircle') return siegeEncircle(s);
      if (action === 'cut') return siegeCut(s);
      if (action === 'assault') return siegeAssault(s);
      if (action === 'water') return openWaterPanel(s);
      if (action === 'surrender') return openSurrenderPanel(s);
    } else {
      if (action === 'hold') return defenseHold(s);
      if (action === 'sortie') return defenseSortie(s);
      if (action === 'relief') return defenseRelief(s);
      if (action === 'recover-supply') return defenseRecoverSupply(s);
      if (action === 'breakout') return defenseBreakout(s);
      if (action === 'open') return defenseOpen(s);
    }
  }

  function refreshSiegeForce(s) {
    if (s.mode !== 'attack') {
      s.forceSize = S.totalTroops(s.st);
      s.reserveSize = 0;
      return;
    }
    const reserve = s.reserveSize || 0;
    s.forceSize = Math.max(0, S.totalTroops(s.st) - reserve);
  }

  function advanceSiegeDays(s, days) {
    const st = s.st;
    const city = s.city;
    const attackerTroops = s.mode === 'attack' ? (s.forceSize || 0) : s.enemyTroops;
    const campConsume = Math.ceil((s.mode === 'attack' ? (s.forceSize || 0) : 0) * 0.03 * days + days * 2);
    if (s.mode === 'attack') {
      st.resources.grain = Math.max(0, st.resources.grain - campConsume);
    }
    const cityConsume = S.cityDailyConsumption(city) * days;
    city.granary = Math.max(0, city.granary - cityConsume);
    city.morale = U.clamp(city.morale - (1.5 + days * 0.22) - (S.citySupplyDays(city) < 12 ? 2 : 0), 0, 100);
    city.support = U.clamp(city.support - days * 0.2, 0, 100);
    // 守军不是只能挨饿：他们会派护粮兵出城接应，重新打通被截断的粮道。
    if (s.cutSupply && ((s.mode === 'defense' && U.chance(34)) || (s.mode === 'attack' && U.chance(28)))) {
      s.cutSupply = false;
      const restored = Math.max(350, Math.round(city.grainOutput * 0.22));
      city.granary = Math.min(city.maxGranary || city.granary + restored, city.granary + restored);
      city.morale = U.clamp(city.morale + 4, 0, 100);
      addSiegeLog(s, '守军护粮兵杀出城门，接应粮车入城，粮道恢复。', 'danger');
    }
    if (s.mode === 'attack' && !s.subpanel && city.morale <= 12 && U.chance(48)) {
      S.setCityFaction(st, city.id, s.attackerFaction);
      city.governor = null;
      city.siege = null;
      city.garrison = Math.max(120, Math.round(city.garrison * 0.25));
      city.support = U.clamp(city.support - 4, 0, 100);
      addSiegeLog(s, `城头忽然响起收兵号。守军连夜收兵，${city.name}城门洞开——守城方放弃了这座城。`, 'victory');
      endSiegeWithMessage(s, '守军收兵', `${city.name}守军不愿再战，收兵弃城。城头换上了${S.faction(st, s.attackerFaction)?.name || '攻方'}的旗帜。`, '入城');
      return { forced: true };
    }
    s.days += days;
    city.siege.days = s.days;
    if (s.mode === 'attack') {
      S.adjustUnitMorale(st, days > 5 ? -1 : 0);
    }
    const adv = S.advanceDays(st, days, { reason: 'siege' });
    s.lastAdvance = adv;
    s.st.weather = S.rollWeatherForCity(city, st.date);
    if (s.mode === 'attack' && st.resources.grain <= 0) {
      endSiegeWithMessage(s, '军中粮尽', '营中最后一袋粟米也见底了。你再围下去，先饿死的是自己。', '被迫撤围');
      return { forced: true };
    }
    return { forced: false };
  }

  async function siegeEncircle(s) {
    if (s.underStrength) {
      if (BW.UI) BW.UI.toast('兵力不足守军两倍，不能合围，只能断粮道。', 'warn', 5000);
      return;
    }
    s.busy = true; renderSiege(s);
    const res = advanceSiegeDays(s, 5);
    if (res.forced) return;
    addSiegeLog(s, `围城五日。城内存粮尚可支撑 ${S.citySupplyDays(s.city)} 日，守军士气 ${Math.round(s.city.morale)}。`, 'system');
    s.busy = false;
    if (await maybeCityCollapse(s)) return;
    if (await maybeReliefAttack(s)) return;
    renderSiege(s);
  }

  async function siegeCut(s) {
    s.busy = true; renderSiege(s);
    s.cutSupply = true;
    const res = advanceSiegeDays(s, 4);
    if (res.forced) return;
    const extra = Math.round(s.city.granary * 0.16);
    s.city.granary -= extra;
    s.city.morale = U.clamp(s.city.morale - 5, 0, 100);
    addSiegeLog(s, `轻骑截断了城西粮道，焚毁运粮车数十乘。城中损失约 ${extra} 石存粮。`, 'victory');
    s.busy = false;
    if (await maybeCityCollapse(s)) return;
    if (U.chance(22)) {
      addSiegeLog(s, '守军开城突袭，试图夺回粮道。', 'danger');
      const result = s.forceSize > 0 ? await B.openField(s.st, {
        name: '护粮道之战',
        enemyFaction: s.defenderFaction,
        enemyLeader: '守军突骑',
        enemySize: Math.max(40, Math.round(s.city.garrison * 0.36)),
        enemyType: '骑',
        enemyCount: 1,
        enemyMorale: Math.max(20, s.city.morale - 10),
        cityId: s.cityId,
        terrain: '平原',
        mode: 'field',
        playerForceSize: s.forceSize,
      }) : null;
      refreshSiegeForce(s);
      if (result && result.victory) {
        s.city.garrison = Math.max(80, s.city.garrison - result.enemyLoss);
        addSiegeLog(s, '我军击退突袭，城池更加孤立。', 'victory');
      } else if (result) {
        s.city.garrison = Math.max(80, s.city.garrison - result.enemyLoss);
        s.city.morale = U.clamp(s.city.morale + 6, 0, 100);
        s.st.resources.grain = Math.max(0, s.st.resources.grain - 20);
        addSiegeLog(s, '守军突袭得手，焚毁部分营粮。', 'danger');
      }
    }
    renderSiege(s);
  }

  async function siegeAssault(s) {
    if (s.underStrength) {
      if (BW.UI) BW.UI.toast('兵力不足守军两倍，不能强攻合围；先断粮道。', 'warn', 5000);
      return;
    }
    s.busy = true; s.assaulting = true; renderSiege(s);
    addSiegeLog(s, `你下令强攻。云梯、撞车与弓手一齐压上${s.city.name}城头。`, 'danger');
    const gear = S.siegeGearFactor(s.siegeGear || 0);
    const result = await B.openField(s.st, {
      name: `强攻${s.city.name}`,
      enemyFaction: s.defenderFaction,
      enemyLeader: '守城校尉',
      enemySize: Math.max(100, Math.round(s.city.garrison * (0.7 + s.city.morale / 260) / gear)),
      enemyType: '步',
      enemyCount: 2,
      enemyMorale: Math.max(20, s.city.morale - 4),
      cityId: s.cityId,
      enemyWall: Math.max(0, s.city.wall - (s.siegeGear || 0) * 0.35),
      terrain: '城',
      mode: 'assault',
      playerForceSize: s.forceSize,
      stakes: { win: { merit: 6, fame: 2 }, lose: { morale: -6, fame: -1 } },
    });
    refreshSiegeForce(s);
    s.busy = false; s.assaulting = false;
    if (!result) { renderSiege(s); return; }
    if (result.victory) {
      s.city.garrison = 0;
      s.captureText = '城门被撞开，守军溃散。你踏着门槛上的血走进城中，府库与仓廪就在眼前。';
      openCapturePanel(s, Math.round(result.captives * 1.2));
    } else {
      s.city.garrison = Math.max(0, s.city.garrison - Math.round(result.enemyLoss * 0.7));
      s.city.morale = U.clamp(s.city.morale + 6, 0, 100);
      s.city.wall = U.clamp(s.city.wall - 2, 0, 100);
      if (s.city.garrison <= 0) {
        addSiegeLog(s, '守军死伤殆尽，城头再无人举旗。你军踏着尸首攻入城中。', 'victory');
        openCapturePanel(s, Math.round(result.captives * 0.8));
        return;
      }
      addSiegeLog(s, '攻城失利，我军退回营垒。城头守军欢呼，士气反而一振。', 'danger');
      renderSiege(s);
    }
  }

  async function openSurrenderPanel(s) {
    if (s.underStrength) {
      if (BW.UI) BW.UI.toast('兵力不足守军两倍，不能合围劝降；只能先断粮道。', 'warn', 5000);
      return;
    }
    const st = s.st;
    const assessment = S.surrenderAssessment(st, s.city, {
      reward: 0,
      spy: !!S.getFlag(st, `intel_${s.cityId}`),
      forceSize: s.forceSize,
      siegeGear: s.siegeGear || 0,
    });
    s.subpanel = { type: 'surrender', assessment };
    renderSiege(s);
  }

  async function trySiegeSurrender(s, mode) {
    const st = s.st;
    const city = s.city;
    let reward = 0;
    let bribe = 0;
    let deceive = false;
    let cost = 0;
    if (mode === 'reward') { reward = 120; cost = 120; }
    if (mode === 'bribe') { bribe = 90; cost = 90; }
    if (mode === 'deceive') deceive = true;
    if (cost > st.resources.silver) {
      if (BW.UI) BW.UI.toast('银钱不足。', 'warn');
      return;
    }
    // 收买与内应会制造“守将被上面猜忌”的假象，否则普通劝降成算很低。
    if (mode === 'bribe') S.adjustCityCommanderSuspicion(st, city, 18);
    if (mode === 'spy') S.adjustCityCommanderSuspicion(st, city, 24);
    const a = S.surrenderAssessment(st, city, {
      reward,
      bribe,
      deceive,
      spy: !!S.getFlag(st, `intel_${s.cityId}`),
      forceSize: s.forceSize,
      siegeGear: s.siegeGear || 0,
    });
    s.subpanel = null;
    const chance = mode === 'deceive' ? Math.min(92, a.chance + 4) : a.chance;
    if (mode === 'spy') {
      s.busy = true; renderSiege(s);
      advanceSiegeDays(s, 2);
      s.busy = false;
      if (U.chance(68)) {
        addSiegeLog(s, '城中内应举火为号，北门悄然打开。', 'victory');
        openCapturePanel(s, Math.round(city.garrison * 0.12));
        return;
      }
      addSiegeLog(s, '城中内应事泄，守将尽杀同谋，北门又关上。', 'danger');
      city.morale = U.clamp(city.morale + 7, 0, 100);
      S.setFlag(st, `intel_${s.cityId}`, false);
      renderSiege(s);
      return;
    }
    s.busy = true;
    renderSiege(s);
    advanceSiegeDays(s, 2);
    if (U.chance(chance)) {
      st.resources.silver -= cost;
      st.stats.moneySpent += cost;
      if (mode === 'reward') {
        S.setFlag(st, `promise_${s.cityId}`, true);
        S.remember(st, `你许下重赏，换得${city.name}开城。`);
      }
      if (mode === 'deceive') {
        S.setFlag(st, 'deceitful', true);
        st.player.betrayals += 1;
      }
      addSiegeLog(s, `${city.name}北门缓缓打开，守将亲至辕门请降。`, 'victory');
      openCapturePanel(s, Math.round(city.garrison * (mode === 'deceive' ? 0.16 : 0.22)));
      return;
    }
    if (cost > 0) {
      st.resources.silver -= Math.round(cost * 0.3);
      st.stats.moneySpent += Math.round(cost * 0.3);
    }
    if (mode === 'deceive') {
      st.player.fame = Math.max(0, st.player.fame - 2);
      city.morale = U.clamp(city.morale + 12, 0, 100);
      addSiegeLog(s, '守将识破了你的诈术，将使者首级悬于城头。城中守军反而同仇敌忾。', 'danger');
    } else {
      city.morale = U.clamp(city.morale + 5, 0, 100);
      addSiegeLog(s, '守将拒绝了你的条件。使者回营时，城头传来一阵哄笑。', 'danger');
    }
    s.busy = false;
    if (await maybeCityCollapse(s)) return;
    renderSiege(s);
  }

  async function openWaterPanel(s) {
    if (s.underStrength) {
      if (BW.UI) BW.UI.toast('兵力不足守军两倍，不能筑堰合围；只能先断粮道。', 'warn', 5000);
      return;
    }
    s.subpanel = { type: 'water' };
    renderSiege(s);
  }

  async function tryWaterAttack(s, action) {
    const st = s.st;
    if (action === 'prepare') {
      if (st.resources.silver < 60) {
        if (BW.UI) BW.UI.toast('筑堰需银 60 两。', 'warn');
        return;
      }
      st.resources.silver -= 60;
      st.stats.moneySpent += 60;
      s.busy = true; renderSiege(s);
      advanceSiegeDays(s, 5);
      s.waterPrepared = true;
      addSiegeLog(s, '民夫与士卒在河上筑起长堰，河水一寸寸漫过旧堤。', 'water');
      s.busy = false;
      s.subpanel = { type: 'water' };
      renderSiege(s);
      return;
    }
    if (action === 'release') {
      s.subpanel = null;
      s.busy = true; s.waterAttempts += 1;
      renderSiege(s);
      addSiegeLog(s, '堰口被掘开。浑黄的水头先是缓慢，随后像一堵墙压向城墙。', 'water');
      const scene = root()?.querySelector('.siege-scene');
      if (scene) scene.classList.add('is-flooding');
      await sleep(1200);
      const w = S.waterConditions(st, s.city, st.weather);
      const chance = U.clamp(Math.round(w.score * 0.82 + st.player.cunning * 0.22 + st.player.governance * 0.12), 15, 94);
      const success = U.chance(chance);
      if (success) {
        s.city.wall = U.clamp(s.city.wall - U.randInt(30, 46), 0, 100);
        s.city.granary = Math.round(s.city.granary * U.rand(0.42, 0.58));
        s.city.garrison = Math.round(s.city.garrison * U.rand(0.82, 0.9));
        s.city.morale = U.clamp(s.city.morale - U.randInt(18, 28), 0, 100);
        s.city.support = U.clamp(s.city.support - U.randInt(12, 18), 0, 100);
        s.city.population = Math.round(s.city.population * 0.985);
        addSiegeLog(s, '水从缺口灌入，街巷变成河渠。城墙大片坍塌，仓廪与民宅尽没。', 'water');
        if (BW.UI) BW.UI.toast('水势破城，城中大乱。', 'success');
      } else {
        s.city.wall = U.clamp(s.city.wall - 8, 0, 100);
        s.city.morale = U.clamp(s.city.morale + 5, 0, 100);
        s.st.resources.grain = Math.round(s.st.resources.grain * 0.83);
        S.adjustUnitMorale(st, -5);
        addSiegeLog(s, '堰口崩得太早，洪水反而淹了自家营寨。城未破，军中先乱了。', 'danger');
        if (BW.UI) BW.UI.toast('水攻失败，营寨受损。', 'danger');
      }
      advanceSiegeDays(s, 2);
      s.busy = false;
      if (scene) scene.classList.remove('is-flooding');
      if (await maybeCityCollapse(s)) return;
      renderSiege(s);
    }
  }

  async function maybeCityCollapse(s) {
    const st = s.st;
    const city = s.city;
    if (city.granary <= 0) {
      addSiegeLog(s, '城中存粮已尽。守军把最后一批战马牵上城头，杀了分食。', 'danger');
      if (city.morale < 32 || U.chance(58)) {
        addSiegeLog(s, '守将遣人缒城而下，请开城投降。', 'victory');
        s.captures = Math.round(city.garrison * 0.22);
        openCapturePanel(s, Math.round(city.garrison * 0.22));
        return true;
      }
      addSiegeLog(s, '守军开城列阵，准备拼死一战。', 'danger');
      if (!s.forceSize) {
        endSiegeWithMessage(s, '守军出城', '守军开城杀出，你无力再战，只能退去。', '被迫撤围');
        return true;
      }
      const result = await B.openField(st, {
        name: `${city.name}城门野战`,
        enemyFaction: city.faction,
        enemyLeader: '守城校尉',
        enemySize: Math.max(80, Math.round(city.garrison * 0.62)),
        enemyType: '步',
        enemyCount: 1,
        enemyMorale: Math.max(12, city.morale - 18),
        enemyWeakened: true,
        cityId: city.id,
        terrain: '城',
        mode: 'field',
        playerForceSize: s.forceSize,
      });
      refreshSiegeForce(s);
      if (result && result.victory) {
        openCapturePanel(s, Math.round(result.captives * 1.3));
      } else {
        endSiegeWithMessage(s, '野战失利', '守军拼死一击，你的围城阵脚被冲散。只能暂且退兵，另寻战机。', '撤围');
      }
      return true;
    }
    if (city.morale <= 4) {
      addSiegeLog(s, '城头挂出了白旗。', 'victory');
      openCapturePanel(s, Math.round(city.garrison * 0.3));
      return true;
    }
    return false;
  }

  async function maybeReliefAttack(s) {
    if (s.mode !== 'attack') return false;
    const st = s.st;
    const enemyStats = S.factionStats(st, s.defenderFaction);
    const ownStats = S.factionStats(st, st.player.faction);
    const ratio = enemyStats.power / Math.max(1, ownStats.power);
    if (!U.chance(U.clamp(6 + ratio * 6, 4, 24))) return false;
    const reliefSize = Math.max(50, Math.round(enemyStats.troops * 0.09));
    s.reliefWarned = true;
    s.subpanel = {
      type: 'message',
      eyebrow: '援 军',
      title: '尘头起于东南',
      text: `斥候来报：${S.faction(st, s.defenderFaction)?.name || '敌军'}援兵约 ${U.fmtInt(reliefSize)} 人，正向${s.city.name}开来。若被内外夹击，围城大军将腹背受敌。`,
      lines: ['须先击退援军，否则只能撤围。', '守军士气正在回升。'],
      closeLabel: '列阵迎敌',
    };
    s.subpanel.afterClose = async () => {
      s.subpanel = null;
      s.busy = true;
      s.city.morale = U.clamp(s.city.morale + 5, 0, 100);
      renderSiege(s);
      const result = await B.openField(st, {
        name: `${s.city.name}援军之战`,
        enemyFaction: s.defenderFaction,
        enemyLeader: '援军都将',
        enemySize: reliefSize,
        enemyType: '骑',
        enemyCount: 2,
        cityId: s.cityId,
        mode: 'field',
        playerForceSize: s.forceSize,
        stakes: { win: { merit: 5, fame: 2 }, lose: { morale: -8, fame: -2 } },
      });
      refreshSiegeForce(s);
      s.busy = false;
      if (result && result.victory) {
        addSiegeLog(s, '援军被击退，城中守军最后的希望也断了。', 'victory');
        s.city.morale = U.clamp(s.city.morale - 10, 0, 100);
        renderSiege(s);
      } else {
        endSiegeWithMessage(s, '腹背受敌', '援军与守军内外夹击，你不得不解围退走。', '撤围');
      }
    };
    renderSiege(s);
    return true;
  }

  async function openCapturePanel(s, captives) {
    s.captives = Math.max(0, Math.round(captives || 0));
    s.captivesHandled = false;
    if (!s.captiveGeneral && s.captives >= 80 && U.chance(42)) {
      s.captiveGeneral = S.generateGeneral(s.st, { captured: true, title: '守城降将' });
    }
    s.subpanel = { type: 'capture' };
    s.city.garrison = Math.max(40, Math.round(s.city.garrison * 0.12));
    s.city.morale = 22;
    s.busy = false;
    addSiegeLog(s, '城破。你站在门洞里，身后是攻了多日的兵，面前是仍在冒烟的街市。', 'victory');
    renderSiege(s);
  }

  function chooseSiegeCaptives(s, mode) {
    if (s.captivesHandled || s.captives <= 0) return;
    let text = '';
    if (mode === 'integrate') {
      const res = BW.Actions.integrateCaptives(s.st, s.captives, '步');
      if (!res.ok) { BW.UI?.toast(res.reason, 'warn'); return; }
      text = `你把这批降卒编入后营，共 ${res.size} 人。`;
    } else if (mode === 'split') {
      const res = BW.Actions.splitCaptives(s.st, s.captives);
      if (!res.ok) { BW.UI?.toast(res.reason, 'warn'); return; }
      text = `降卒被拆散补入诸营，补入 ${res.added} 人。`;
    } else {
      const res = BW.Actions.releaseCaptives(s.st, s.captives, s.city.name + '守军');
      text = `你放归了 ${s.captives} 名降卒。`;
    }
    s.captivesHandled = true;
    s.captureText = (s.captureText || '') + ' ' + text;
    renderSiege(s);
  }

  function chooseCapture(s, mode) {
    if (!s || s.subpanel?.type !== 'capture') return;
    const st = s.st;
    const city = s.city;
    const playerFaction = st.player.faction;
    if (mode === 'general') {
      if (!s.captiveGeneral) return;
      const added = S.addGeneral(st, s.captiveGeneral);
      if (!added.ok) { BW.UI?.toast(added.reason, 'warn'); return; }
      S.addLog(st, `【收将】你收降了${added.general.name}，授${added.general.title}。`, 'army');
      s.captureText = `${s.captureText || ''} ${added.general.name}解甲入帐，愿为你执鞭。`;
      s.captiveGeneral = null;
      s.subpanel = { type: 'capture' };
      S.save(st);
      renderSiege(s);
      return;
    }
    let lootSilver = Math.round(20 + city.garrison * 0.08 + city.gentry * 10);
    let lootGrain = Math.round(city.granary * 0.18);
    let text = '';
    if (mode === 'claim') {
      const claimCheck = S.claimCityCheck(st, city);
      if (!claimCheck.ok) {
        BW.UI?.toast(claimCheck.reasons.join('；'), 'warn');
        return;
      }
      st.resources.silver -= claimCheck.cost;
      st.stats.moneySpent += claimCheck.cost;
    }
    if (mode === 'sack') {
      lootSilver = Math.round(lootSilver * 2.8 + city.population * 0.02);
      lootGrain = Math.round(city.granary * 0.5);
      city.support = U.clamp(city.support - 18, 0, 100);
      S.adjustGentryRelation(st, city, -20);
      st.player.fame = Math.max(0, st.player.fame - 6);
      st.player.corruption = U.clamp(st.player.corruption + 8, 0, 100);
      text = '你默许了劫掠。三日之内，城中富户被搜掠一空，街巷里到处是哭声与火光。你得到了很多，也失去了更多。';
      S.addChronicle(st, `纵兵掠${city.name}。`, 'scandal');
    } else if (mode === 'offer') {
      lootSilver = Math.round(lootSilver * 0.6);
      lootGrain = 0;
      st.player.merit += 8;
      st.court.merit = st.player.merit;
      st.court.favor = U.clamp(st.court.favor + 8, 0, 100);
      st.court.suspicion = U.clamp(st.court.suspicion - 3, 0, 100);
      city.governor = null;
      text = `你命人把府库封存，快马报捷。三日后，主上的嘉奖到了，随嘉奖一起来的，还有一道“忠谨可嘉”的手书。`;
      S.addChronicle(st, `克${city.name}，献于主上。`, 'war');
    } else if (mode === 'claim') {
      lootSilver = Math.round(lootSilver * 0.8);
      st.court.suspicion = U.clamp(st.court.suspicion + (st.court.liege ? 10 : 0), 0, 100);
      if (st.court.liege) st.court.favor = U.clamp(st.court.favor - 4, 0, 100);
      st.player.fame = U.clamp(st.player.fame + 2, 0, 100);
      city.governor = 'player';
      text = `你把城印握在手里，命人把旧的守将请出府衙。从今日起，这座城的粮册、讼状与城门钥匙都归你管。`;
      S.addChronicle(st, `自领${city.name}。`, 'governor');
    } else if (mode === 'independent') {
      if (!S.canIndependence(st).ok) {
        BW.UI?.toast(S.canIndependence(st).reasons.join('；') || '不能自立。', 'warn');
        return;
      }
      city.faction = 'player';
      city.governor = 'player';
      const r = S.declareIndependence(st);
      if (!r.ok) {
        // 至少先把城拿在手里
        S.installGovernor(st, city.id, 'player');
      }
      lootSilver = Math.round(lootSilver * 0.7);
      text = `你在城头烧了旧旗，自立为镇北将军。城中的兵先是一静，随后有人带头跪了下去。`;
    }
    st.resources.silver += lootSilver;
    st.resources.grain += lootGrain;
    st.stats.moneyEarned += lootSilver;
    st.stats.grainEarned += lootGrain;
    const captured = S.captureCity(st, city.id, {
      faction: mode === 'independent' ? 'player' : st.player.faction,
      governor: mode === 'claim' || mode === 'independent' ? 'player' : null,
      loot: { silver: 0, grain: 0 },
      sacked: mode === 'sack',
      playerLed: true,
    });
    city.support = U.clamp(city.support - (mode === 'sack' ? 12 : 3), 0, 100);
    city.morale = U.clamp(25 + st.player.charisma * 0.2, 15, 80);
    if (mode === 'claim') S.installGovernor(st, city.id, 'player');
    const cascade = captured.commanderyCascade;
    if (cascade) {
      if (cascade.same.length) {
        text += ` ${cascade.seatName}治所既下，${cascade.same.join('、')}等属县开城归附。`;
      }
      const joined = cascade.neighbors.filter((n) => n.toPlayer).length;
      const other = cascade.neighbors.length - joined;
      if (joined || other) {
        text += ` 邻郡城池中，${joined} 座降你，${other} 座改投邻郡。`;
      }
    }
    s.subpanel = {
      type: 'captureResult',
      text,
      lines: [
        `银钱 +${lootSilver} 两`,
        `粮秣 +${lootGrain} 石`,
        `治下城池 ${S.territories(st).length} 座`,
        cascade ? `州郡属县归附 ${cascade.same.length} 座` : '未触发州郡归附',
        s.captivesHandled ? '降卒已处置' : `尚有 ${s.captives} 名降卒待处置`,
      ],
    };
    S.addLog(st, `【克城】${city.name}已下。`, 'war');
    S.addChronicle(st, `克${city.name}。`, 'war');
    S.save(st);
    renderSiege(s);
    if (BW.UI) BW.UI.refresh();
  }

  async function defenseHold(s) {
    s.busy = true; renderSiege(s);
    const res = advanceSiegeDays(s, 5);
    if (res.forced) return;
    addSiegeLog(s, '城中闭门坚守。城外敌军昼夜鼓噪，试图动摇守军。', 'system');
    const moraleGain = U.chance(25) ? 2 : 0;
    s.city.morale = U.clamp(s.city.morale + moraleGain, 0, 100);
    s.busy = false;
    if (await defenseCollapseCheck(s)) return;
    if (U.chance(34)) {
      addSiegeLog(s, '敌军发起攻城，云梯搭上城头！', 'danger');
      const result = await B.openField(s.st, {
        name: `守${s.city.name}`,
        enemyFaction: s.attackerFaction,
        enemyLeader: s.enemyLeader,
        enemySize: Math.round(s.enemyTroops * 0.45),
        enemyType: '步',
        enemyCount: 2,
        cityId: s.cityId,
        playerWall: s.city.wall,
        terrain: '城',
        mode: 'defense',
      });
      if (result && result.victory) {
        s.enemyTroops = Math.max(20, s.enemyTroops - result.enemyLoss);
        s.city.morale = U.clamp(s.city.morale + 7, 0, 100);
        addSiegeLog(s, '攻城敌军被击退，城头欢声雷动。', 'victory');
        if (s.enemyTroops < 50) {
          endSiegeWithMessage(s, '敌军退去', '敌军伤亡惨重，终于拔营退走。', '解围');
          return;
        }
      } else {
        s.city.garrison = Math.max(30, s.city.garrison - Math.round(result?.enemyLoss || 0));
        s.city.wall = U.clamp(s.city.wall - 5, 0, 100);
        addSiegeLog(s, '敌军攻上城头，又被赶了下去。城防受损，守军也疲惫不堪。', 'danger');
      }
    }
    if (!s.busy) renderSiege(s);
  }

  async function defenseSortie(s) {
    s.busy = true; renderSiege(s);
    addSiegeLog(s, '入夜，你率精锐缒城而下，摸向敌营。', 'system');
    const result = await B.openField(s.st, {
      name: '夜袭敌营',
      enemyFaction: s.attackerFaction,
      enemyLeader: s.enemyLeader,
      enemySize: Math.round(s.enemyTroops * 0.32),
      enemyType: '骑',
      enemyCount: 1,
      cityId: s.cityId,
      terrain: '草原',
      mode: 'field',
      stakes: { win: { merit: 4, fame: 2 }, lose: { morale: -6 } },
    });
    s.busy = false;
    if (!result) { renderSiege(s); return; }
    if (result.victory) {
      s.enemyTroops = Math.max(20, s.enemyTroops - result.enemyLoss);
      s.city.morale = U.clamp(s.city.morale + 8, 0, 100);
      addSiegeLog(s, '夜袭得手，敌军粮车被焚，营中一片混乱。', 'victory');
      if (s.enemyTroops < 80) {
        endSiegeWithMessage(s, '解围', '敌军粮草被焚，连夜拔营退去。', '解围');
        return;
      }
    } else {
      s.city.morale = U.clamp(s.city.morale - 6, 0, 100);
      addSiegeLog(s, '夜袭失败，出城士卒折损不少。', 'danger');
    }
    renderSiege(s);
    if (await defenseCollapseCheck(s)) return;
  }

  async function defenseRecoverSupply(s) {
    const st = s.st;
    const city = s.city;
    s.busy = true;
    renderSiege(s);
    const res = advanceSiegeDays(s, 3);
    if (res.forced) return;
    if (st.resources.silver < 25) {
      s.busy = false;
      if (BW.UI) BW.UI.toast('护粮需银 25 两。', 'warn');
      renderSiege(s);
      return;
    }
    st.resources.silver -= 25;
    s.cutSupply = false;
    const grain = Math.max(500, Math.round(city.grainOutput * 0.35));
    city.granary = Math.min(city.maxGranary || city.granary + grain, city.granary + grain);
    city.morale = U.clamp(city.morale + 5, 0, 100);
    addSiegeLog(s, `护粮兵出城接应，粮车重新入城。粮道恢复，存粮 +${U.fmtInt(grain)} 石。`, 'victory');
    s.busy = false;
    renderSiege(s);
  }

  async function defenseRelief(s) {
    const st = s.st;
    if (S.isIndependentFaction(st)) {
      const capacity = S.independentReliefCapacity(st);
      if (capacity > s.enemyTroops && S.spendReliefResources(st, s.enemyTroops)) {
        independentReliefWithdraw(s, capacity);
        return;
      }
    }
    if (st.resources.silver < 40) return;
    st.resources.silver -= 40;
    st.stats.moneySpent += 40;
    s.reliefAttempts += 1;
    s.busy = true; renderSiege(s);
    advanceSiegeDays(s, 3);
    const ownPower = S.factionPower(st, st.player.faction);
    const enemyPower = S.factionPower(st, s.attackerFaction);
    const capacity = S.independentReliefCapacity(st);
    const chance = S.isIndependentFaction(st)
      ? U.clamp(10 + (capacity / Math.max(1, s.enemyTroops)) * 58, 8, 72)
      : U.clamp(22 + (ownPower / Math.max(1, enemyPower)) * 18 + (st.court.favor || 0) * 0.2, 12, 72);
    if (U.chance(chance)) {
      s.city.morale = U.clamp(s.city.morale + 18, 0, 100);
      addSiegeLog(s, '援军到了！尘头从东面升起，敌军开始后撤。', 'victory');
      s.subpanel = {
        type: 'message', eyebrow: '解 围', title: '援军至',
        text: `你派出的信使带回了援军。${S.faction(st, st.player.faction)?.name || '我军'}旗帜出现在地平线上，围城敌军被迫拔营。`,
        lines: ['城池保全', '民心 +', '守军士气 +18'],
        closeLabel: '出城劳军',
      };
      s.subpanel.afterClose = () => {
        s.city.support = U.clamp(s.city.support + 6, 0, 100);
        closeSiege(s);
      };
      s.busy = false;
      renderSiege(s);
      return;
    }
    s.city.morale = U.clamp(s.city.morale - 4, 0, 100);
    addSiegeLog(s, '求援的信使走了三日，没有带回一兵一卒。', 'danger');
    s.busy = false;
    if (await defenseCollapseCheck(s)) return;
    renderSiege(s);
  }

  async function defenseBreakout(s) {
    const st = s.st;
    const city = s.city;
    const troops = S.totalTroops(st);
    const loss = Math.round(troops * U.rand(0.2, 0.4));
    st.army.units.forEach((u) => {
      u.size = Math.max(1, Math.round(u.size * U.rand(0.55, 0.75)));
    });
    st.player.health = U.clamp(st.player.health - U.randInt(10, 20), 0, st.player.healthMax);
    S.adjustUnitMorale(st, -8);
    city.garrison = Math.max(50, Math.round(city.garrison * 0.35));
    city.support = U.clamp(city.support - 10, 0, 100);
    city.siege = null;
    city.faction = s.attackerFaction;
    city.governor = null;
    S.factionDestroyed(st, st.player.faction, city);
    const escaped = S.escapePlayerToNearestBorder(st, city);
    const retreat = escaped.city || null;
    S.addChronicle(st, `自${city.name}突围，折损 ${loss} 人。`, 'battle');
    s.subpanel = {
      type: 'message', eyebrow: '突 围', title: '城破之前',
      text: `你带着残部从南门杀出。回头时，${city.name}的城头已经换了旗。${retreat ? `你退往${retreat.name}，收拢散兵。` : '你带着人消失在旷野里。'}`,
      lines: [`折损约 ${loss} 人`, '城池失守', retreat ? `退往${retreat.name}` : '流亡'],
      closeLabel: '收拢残部',
    };
    s.subpanel.afterClose = () => closeSiege(s);
    s.busy = false;
    renderSiege(s);
  }

  async function defenseWithdraw(s) {
    const st = s.st;
    const city = s.city;
    s.mode = 'surrender';
    city.faction = s.attackerFaction;
    city.governor = null;
    city.siege = null;
    city.garrison = Math.max(100, Math.round(city.garrison * 0.2));
    city.support = U.clamp(city.support - 6, 0, 100);
    st.player.fame = Math.max(0, st.player.fame - 2);
    S.adjustUnitMorale(st, -4);
    S.factionDestroyed(st, st.player.faction, city);
    const escaped = S.escapePlayerToNearestBorder(st, city);
    const retreat = escaped.city || null;
    S.addChronicle(st, `自${city.name}收兵，弃城而走。`, 'defeat');
    s.subpanel = {
      type: 'message', eyebrow: '收 兵', title: '收兵弃城',
      text: `你下令收兵。${city.name}的城门在身后合拢，守军沿驿道退往${retreat ? retreat.name : '边境'}。城头很快换上了敌旗。`,
      lines: ['城池失守', '部曲保存', retreat ? `退往${retreat.name}` : '退往边境'],
      closeLabel: '收拢部曲',
    };
    s.subpanel.afterClose = () => closeSiege(s, { defeated: true });
    s.busy = false;
    S.save(st);
    renderSiege(s);
  }

  async function defenseOpen(s) {
    const st = s.st;
    const city = s.city;
    s.mode = 'surrender';
    city.faction = s.attackerFaction;
    city.governor = null;
    city.garrison = 300;
    city.siege = null;
    S.factionDestroyed(st, st.player.faction, city);
    const fate = st.player.health < 25 ? '你被押入囚车。' : '你带着亲随出城，被软禁在营中。';
    s.subpanel = {
      type: 'message', eyebrow: '开 城', title: '城门开了',
      text: `你命人打开城门。${S.faction(st, s.attackerFaction)?.name || '敌军'}的兵涌进街巷，城头很快换了旗。${fate}`,
      lines: ['城池失守', '你的势力受到重创', '声望 -8'],
      closeLabel: '听天由命',
    };
    st.player.fame = Math.max(0, st.player.fame - 8);
    st.player.health = U.clamp(st.player.health - 15, 0, st.player.healthMax);
    S.addChronicle(st, `开${city.name}城出降。`, 'defeat');
    s.subpanel.afterClose = () => closeSiege(s, { defeated: true });
    s.busy = false;
    S.save(st);
    renderSiege(s);
  }

  async function defenseCollapseCheck(s) {
    if (s.city.granary <= 0) {
      addSiegeLog(s, '城中粮尽。百姓开始易子而食，守军也撑不住了。', 'danger');
      if (s.city.morale < 30 || U.chance(50)) {
        s.subpanel = {
          type: 'message', eyebrow: '粮 尽', title: '最后一口粮',
          text: `${s.city.name}已无粮可食。守军与百姓聚在府门前，等你给一个决断。`,
          lines: ['坚守：城破人亡', '突围：弃城保人', '开城：献城保民'],
          closeLabel: '再作决断',
        };
        renderSiege(s);
        return true;
      }
    }
    if (s.enemyTroops <= 30) {
      endSiegeWithMessage(s, '解围', '敌军终于退去。城头飘着的旗还在，城里却已听不见几声鸡鸣。', '解围');
      return true;
    }
    return false;
  }

  function closeSubpanel(s) {
    if (!s || !s.subpanel) return;
    const after = s.subpanel.afterClose;
    s.subpanel = null;
    renderSiege(s);
    if (typeof after === 'function') {
      window.setTimeout(() => { if (siege === s) after(); }, 60);
    }
  }

  function endSiegeWithMessage(s, title, text, closeLabel) {
    s.subpanel = {
      type: 'message', eyebrow: '围 城 结 束', title,
      text,
      lines: [title === '解围' ? '城池保全' : '围城结束'],
      closeLabel: closeLabel || '收兵',
    };
    s.subpanel.afterClose = () => closeSiege(s, { ended: true });
    s.busy = false;
    renderSiege(s);
  }

  async function withdrawSiege(s) {
    const st = s.st;
    st.player.fame = Math.max(0, st.player.fame - 1);
    S.adjustUnitMorale(st, -3);
    S.addLog(st, `【撤围】你解围而去，${s.city.name}仍在敌手。`, 'war');
    s.subpanel = {
      type: 'message', eyebrow: '撤 围', title: '拔营',
      text: `你下令撤围。营帐一顶顶收起，火头军在最后。城头有人欢呼，也有人只是默默看着。`,
      lines: ['声望 -1', '军心 -3', '城池未下'],
      closeLabel: '回营',
    };
    s.subpanel.afterClose = () => closeSiege(s, { retreated: true });
    renderSiege(s);
  }

  function closeSiege(s, opts = {}) {
    if (!s) return;
    if (s.city && s.city.siege) s.city.siege = null;
    siege = null;
    if (!field) B.active = false;
    const el = root();
    if (el) el.innerHTML = '';
    if (s._detachment && s._armyBackup) {
      const d = s._detachment;
      const captured = s.city && (s.city.faction === s.st.player.faction || s.city.governor === 'player');
      d.units = s.st.army.units;
      d.generalId = s.st.army.generalId;
      d.locationId = captured ? s.cityId : s._armyBackup.locationId;
      d.destinationId = null;
      d.status = d.units.length ? (captured ? '驻守' : '败退') : '溃散';
      s.st.army.units = s._armyBackup.units;
      s.st.army.generalId = s._armyBackup.generalId;
      s.st.locationId = s._armyBackup.locationId;
    }
    S.save(s.st);
    if (s.mode === 'defense' && (opts.defeated || (s.city && s.city.faction !== s.st.player.faction))) {
      s.st.phase = s.st.player.health <= 0 ? 'dead' : 'play';
    }
    if (BW.UI) {
      BW.UI.refresh();
      BW.UI.onSiegeClosed?.(opts);
    }
  }

  /* ------------------------------------------------------------------ */
  /* 外部调用                                                           */
  /* ------------------------------------------------------------------ */
  B.openCampaignMenu = function (st) {
    const hasTargets = BW.State.armyList(st).some((army) => BW.State.armyAttackTargets(st, army).length);
    if (!hasTargets) {
      if (BW.UI) BW.UI.toast('没有军队控制着通往邻城的粮道。先驻军、控路，再图进攻。', 'warn');
      return;
    }
    if (BW.UI) BW.UI.openCampaign(st);
  };

  B.closeAll = function () {
    if (field) closeField();
    if (siege) closeSiege(siege);
  };

  // 处理围城子面板的“继续”按钮（如援军、解围等）
  document.addEventListener('click', function (e) {
    const el = e.target.closest && e.target.closest('.siege-subpanel');
    if (!el) return;
    // 单独处理消息面板上的“列阵迎敌”等按钮：由上面的 data-subclose 绑定时替换
  });
})();

