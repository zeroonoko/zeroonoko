/* 北魏枭雄 · 六镇风起 — 世界状态与规则 */
(function () {
  'use strict';
  const BW = (window.BW = window.BW || {});
  const U = BW.Utils;
  const S = (BW.State = {});

  S.VERSION = 1;
  S.SAVE_BACKUP_KEY = 'beiwei_xiaoxiong_save_backup';

  /* ------------------------------------------------------------------ */
  /* 基础索引                                                           */
  /* ------------------------------------------------------------------ */
  S.getCity = function (st, id) {
    return st && st.cityIndex ? st.cityIndex[id] : null;
  };
  S.faction = function (st, id) {
    return st && st.factions ? st.factions[id] : null;
  };
  S.currentCity = function (st) {
    return S.getCity(st, st.locationId);
  };
  S.playerFaction = function (st) {
    return st.player.faction;
  };
  S.playerFactionName = function (st) {
    const f = S.faction(st, st.player.faction);
    return f ? f.name : '无所属';
  };
  S.rankData = function (st) {
    return BW.RANKS[U.clamp(st.player.rank, 0, BW.RANKS.length - 1)];
  };
  S.nextRank = function (st) {
    return BW.RANKS[U.clamp(st.player.rank + 1, 0, BW.RANKS.length - 1)];
  };
  S.chineseYear = function (n) {
    const chars = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
    if (n <= 10) return chars[n];
    if (n < 20) return '十' + chars[n - 10];
    return String(n);
  };
  S.era = function (year) {
    if (year <= 524) return { name: '正光', year: year - 519 };
    if (year <= 527) return { name: '孝昌', year: year - 524 };
    if (year === 528) return { name: '武泰', year: year - 527 };
    if (year <= 530) return { name: '永安', year: year - 528 };
    if (year === 531) return { name: '普泰', year: year - 530 };
    if (year === 532) return { name: '中兴', year: year - 531 };
    if (year <= 534) return { name: '永熙', year: year - 531 };
    return { name: '', year: year - 534 };
  };
  S.eraYear = function (year) {
    const e = S.era(year);
    return e.name ? `${e.name}${S.chineseYear(e.year)}年` : `${year}年`;
  };
  S.monthSeasonWord = function (month) {
    return ['孟春', '仲春', '季春', '孟夏', '仲夏', '季夏', '孟秋', '仲秋', '季秋', '孟冬', '仲冬', '季冬'][month - 1] || '';
  };
  S.dateText = function (st, withDay = false) {
    const d = st.date;
    return `${S.eraYear(d.year)} · ${S.monthSeasonWord(d.month)}${withDay ? ' · ' + U.monthNames[d.month - 1] + U.dayName(d.day) : ''}`;
  };
  S.dateShort = function (st) {
    const d = st.date;
    return `${S.eraYear(d.year)} ${U.monthNames[d.month - 1]}`;
  };
  S.dateStamp = function (st) {
    const d = st.date;
    return `${S.eraYear(d.year)}${U.monthNames[d.month - 1]}${U.dayName(d.day)}`;
  };
  S.dayIndex = function (st) {
    const d = st.date;
    return (d.year - 500) * 360 + (d.month - 1) * 30 + d.day;
  };
  S.daysBetween = function (a, b) {
    return (b.year - a.year) * 360 + (b.month - a.month) * 30 + (b.day - a.day);
  };
  S.season = function (st) {
    return U.getSeason(st.date.month);
  };
  S.isWinter = function (st) {
    return st.date.month >= 10 || st.date.month <= 1;
  };

  S.addLog = function (st, text, type = 'misc') {
    st.log.unshift({
      id: 'log' + Date.now() + Math.random().toString(36).slice(2, 6),
      text,
      type,
      stamp: S.dateStamp(st),
      day: S.dayIndex(st),
    });
    if (st.log.length > 100) st.log.length = 100;
    U.bus.emit('log', { st, text, type });
  };
  S.addChronicle = function (st, text, kind = 'event') {
    st.chronicle.unshift({
      id: 'chr' + Date.now() + Math.random().toString(36).slice(2, 6),
      text,
      kind,
      stamp: S.dateStamp(st),
    });
    if (st.chronicle.length > 160) st.chronicle.length = 160;
  };
  S.addWorldLog = function (st, text) {
    st.world.log.unshift({ text, stamp: S.dateStamp(st) });
    if (st.world.log.length > 80) st.world.log.length = 80;
    S.addLog(st, text, 'world');
  };
  S.setFlag = function (st, key, value = true) {
    st.story.flags[key] = value;
  };
  S.getFlag = function (st, key, fallback = false) {
    return Object.prototype.hasOwnProperty.call(st.story.flags, key) ? st.story.flags[key] : fallback;
  };
  S.remember = function (st, text) {
    if (!text) return;
    st.story.memory.unshift({ text, stamp: S.dateStamp(st) });
    if (st.story.memory.length > 40) st.story.memory.length = 40;
  };

  /* ------------------------------------------------------------------ */
  /* 新局                                                               */
  /* ------------------------------------------------------------------ */
  S.newGame = function (opts = {}) {
    const town = BW.TOWNS[opts.townId] || BW.TOWNS.huaishuo;
    const origin = BW.ORIGINS[opts.originId] || BW.ORIGINS.soldier;
    const home = BW.CITY_BY_ID[town.cityId];
    const name = (opts.name || '无名').trim().slice(0, 12) || '无名';
    const baseStats = { martial: 44, cunning: 42, commerce: 36, governance: 38, charisma: 42 };
    const stats = { ...baseStats };
    Object.keys(origin.stats || {}).forEach((k) => {
      if (typeof stats[k] === 'number') stats[k] += origin.stats[k] || 0;
    });
    Object.keys(town.mods || {}).forEach((k) => {
      if (typeof stats[k] === 'number') stats[k] += town.mods[k] || 0;
    });
    Object.keys(stats).forEach((k) => { stats[k] = U.clamp(Math.round(stats[k]), 1, 100); });

    const silver = (origin.resources.silver || 0) + (town.mods.silver || 0);
    const grain = (origin.resources.grain || 0) + (town.mods.grain || 0) + 5;
    const healthMax = 100 + (town.mods.health || 0);

    const cities = U.deepClone(BW.CITIES);
    const cityIndex = {};
    cities.forEach((c) => { cityIndex[c.id] = c; });

    const factions = U.deepClone(BW.FACTIONS);
    const homeFaction = BW.FACTIONS[home.faction] && !BW.FACTIONS[home.faction].hidden ? home.faction : 'wei';
    const initialFaction = homeFaction;
    const isJiangnanHome = initialFaction === 'liang' && ['江东', '淮南', '荆襄', '巴蜀'].includes(home.region);

    const player = {
      name,
      originId: origin.id,
      originName: origin.name,
      townId: town.cityId,
      townName: town.name,
      southernOrigin: isJiangnanHome || origin.id === 'jiangnan',
      age: 19,
      health: healthMax,
      healthMax,
      martial: stats.martial,
      cunning: stats.cunning,
      commerce: stats.commerce,
      governance: stats.governance,
      charisma: stats.charisma,
      fame: 4 + (town.mods.fame || 0) + (origin.id === 'jiangnan' ? 1 : 0),
      corruption: 0,
      rank: 0,
      merit: 0,
      title: origin.id === 'jiangnan' ? '江左士人' : isJiangnanHome ? '梁地布衣' : '边镇戍卒',
      faction: initialFaction,
      trait: origin.trait.name,
      traitDesc: origin.trait.desc,
      ambition: 0,
      battles: 0,
      victories: 0,
      kills: 0,
      captivesTaken: 0,
      betrayals: 0,
      promisesKept: 0,
      promisesBroken: 0,
      joinedOnce: false,
    };

    const known = isJiangnanHome ? [] : [...BW.INITIAL_KNOWN];
    if (!known.includes(town.cityId)) known.push(town.cityId);
    if (isJiangnanHome) {
      const neighborIds = (BW.ROAD_ADJ[home.id] || []).map((e) => e.to);
      const local = BW.CITIES.filter((c) => c.faction === initialFaction
        && (c.region === home.region || neighborIds.includes(c.id)));
      local.forEach((c) => { if (!known.includes(c.id)) known.push(c.id); });
    }

    const st = {
      version: S.VERSION,
      buildVersion: BW.BUILD?.version || '0.10.0',
      createdAt: new Date().toISOString(),
      createdStamp: U.nowStamp(),
      phase: 'play',
      date: { ...BW.START_DATE },
      locationId: town.cityId,
      previousLocationId: null,
      cities,
      cityIndex,
      factions,
      player,
      resources: {
        silver: Math.max(0, silver),
        grain: Math.max(0, grain),
        horses: (origin.resources.horses || 0) + (town.mods.horses || 0),
      },
      court: {
        liege: null,
        liegeFaction: null,
        liegeName: '',
        favor: 0,
        suspicion: 0,
        merit: 0,
        cooldownDay: 0,
        lastAudienceDay: -999,
        adviceCount: 0,
        bribeCount: 0,
        summons: 0,
      },
      army: {
        units: [],
        generalId: null,
        supply: 82,
        training: 18,
        victories: 0,
        defeats: 0,
        arrears: 0,
        lastPayDay: 0,
        lastDrillDay: 0,
        name: `${town.name.replace('镇', '')}部曲`,
        siegeGear: 10,
      },
      generals: [],
      detachments: [],
      knownCities: known,
      story: {
        chapter: isJiangnanHome ? '江左风尘' : '边镇风尘',
        stage: 0,
        flags: {},
        memory: [],
        consequences: [],
        focusCities: known.slice(),
        lastEventDay: -999,
        eventCount: 0,
        lastAction: '',
        recentActions: [],
        introDone: false,
        pendingScene: null,
      },
      world: {
        tension: 22,
        chaos: 0,
        turn: 0,
        rebellionTriggered: false,
        hebeiTriggered: false,
        guanlongTriggered: false,
        erzhuTriggered: false,
        erzhuCouncilDone: false,
        erzhuChoices: {},
        factionFallQueue: [],
        unified: false,
        liangNorthTriggered: false,
        liangChenTriggered: false,
        liangHoujingTriggered: false,
        liangSiegeTriggered: false,
        northernSplit: false,
        northernSplitEvent: false,
        shayuanTriggered: false,
        mangshanTriggered: false,
        yubiTriggered: false,
        qiFounded: false,
        zhouFounded: false,
        northUnified: false,
        liuzhenActive: false,
        hebeiActive: false,
        guanlongActive: false,
        erzhuActive: false,
        pendingMajor: null,
        pendingDefense: null,
        coalitions: [],
        capitalOriginal: { luoyang: 'wei', jiankang: 'liang' },
        capitalFall: {},
        banditry: {},
        wars: [
          ['wei', 'liang'],
          ['rouan', 'gaoche'],
        ],
        activeFactions: ['wei', 'rouan', 'gaoche', 'liang', 'tugu'],
        log: [],
        lastSimMonth: 0,
        lastWorldAction: '',
        majorHistory: [],
        suppression: null,
      },
      weather: null,
      log: [],
      chronicle: [],
      stats: {
        daysPlayed: 0,
        monthsPlayed: 0,
        actions: 0,
        battlesWon: 0,
        battlesLost: 0,
        citiesCaptured: 0,
        siegesWon: 0,
        surrendersWon: 0,
        moneyEarned: 0,
        moneySpent: 0,
        grainEarned: 0,
      },
      ui: {
        lastSaveAt: 0,
        tutorialSeen: false,
      },
      versionLabel: '北魏枭雄·六镇风起',
    };

    // 初始世界状态
    st.weather = S.rollWeatherForCity(cityIndex[town.cityId], st.date);
    if (isJiangnanHome) {
      S.addLog(st, `${town.name}的江风带着潮气。你叫${name}，今年十九岁，身上只有${st.resources.silver}两银、${st.resources.grain}石粮。`, 'life');
      S.addLog(st, `台城的钟声照常响起，江左的士族却都在悄悄打量北方。你还没有一兵一卒。`, 'story');
      S.addChronicle(st, `${name}起家于${town.name}，时为${S.eraYear(st.date.year)}。`, 'start');
    } else {
      S.addLog(st, `${town.name}的晨鼓刚响。你叫${name}，今年十九岁，身上只有${st.resources.silver}两银、${st.resources.grain}石粮。`, 'life');
      S.addLog(st, `六镇的天要变了。你还没有一兵一卒。`, 'story');
      S.addChronicle(st, `${name}在${town.name}从军，时为${S.eraYear(st.date.year)}。`, 'start');
    }
    S.ensureWorldExtras(st);
    S.syncFactionState(st);
    return st;
  };

  S.ensureCityAdministration = function (st) {
    if (!st || !st.cities) return;
    st.cities.forEach((c) => {
      const src = BW.CITY_BY_ID?.[c.id];
      if (src) {
        if (c.seat == null) c.seat = !!src.seat;
        if (!c.commandery) c.commandery = src.commandery;
        if (!c.commanderyName) c.commanderyName = src.commanderyName;
        if (!c.province) c.province = src.province;
      }
      if (c.seat) {
        c.commandery = c.id;
        c.commanderyName = c.name;
        c.province = c.province || c.region;
      }
      if (['镇', '关', '牙帐'].includes(c.level)) {
        c.commandery = c.id;
        c.commanderyName = c.name;
        c.province = c.province || c.region;
      }
    });
    const seats = st.cities.filter((c) => c.seat);
    st.cities.forEach((c) => {
      if (c.commandery) return;
      let best = null;
      seats.forEach((s) => {
        if (s.region !== c.region) return;
        const d = Math.hypot((s.lon || 0) - (c.lon || 0), (s.lat || 0) - (c.lat || 0));
        if (!best || d < best.d) best = { seat: s, d };
      });
      c.commandery = best ? best.seat.id : c.region;
      c.commanderyName = best ? best.seat.name : c.region;
      c.province = c.province || c.region;
    });
  };

  S.ensureWorldExtras = function (st) {
    if (!st) return;
    S.ensureCityAdministration(st);
    st.generals = st.generals || [];
    st.detachments = st.detachments || [];
    st.detachments.forEach((d) => S.detachmentCommander(st, d));
    S.ensureNorthernFactions(st);
    st.army = st.army || {};
    st.army.generalId = st.army.generalId || null;
    if (st.army.siegeGear == null) st.army.siegeGear = 10;
    S.syncCityGarrisons(st);
    st.world = st.world || {};
    st.world.coalitions = st.world.coalitions || [];
    st.world.capitalOriginal = st.world.capitalOriginal || { luoyang: 'wei', jiankang: 'liang' };
    st.world.capitalFall = st.world.capitalFall || {};
    st.world.banditry = st.world.banditry || {};
    const regions = U.uniq(BW.CITIES.map((c) => c.region));
    regions.forEach((region) => {
      if (!st.world.banditry[region]) {
        const count = BW.CITIES.filter((c) => c.region === region).length;
        st.world.banditry[region] = {
          total: U.clamp(1 + Math.ceil(count / 4), 2, 5),
          cleared: 0,
        };
      }
    });
    st.court = st.court || { liege: null, favor: 0, suspicion: 0, merit: 0 };
    S.revealAllCities(st);
    if (!st.court.liegeFaction && st.court.liege) st.court.liegeFaction = st.player.faction;
    if (st.story?.flags?.joined_liuzhen && st.player.faction !== 'liuzhen') {
      st.player.faction = 'liuzhen';
      st.court.liege = '破六韩拔陵';
      st.court.liegeFaction = 'liuzhen';
      st.court.liegeName = '破六韩拔陵';
      st.player.title = '幢主';
      st.player.joinedOnce = true;
    }
    if (st.world.suppression?.active && (S.isSouthernOrigin(st) || !S.isSuppressionCourt(st))) {
      S.failSuppression(st, '你已不在可平叛的朝廷麾下，平叛诏书作废。');
    }
  };

  S.ensureClanRelations = function (city) {
    if (!city) return {};
    city.clanRelations = city.clanRelations || {};
    (city.gentryClans || []).forEach((clan, i) => {
      if (city.clanRelations[clan] == null) {
        city.clanRelations[clan] = U.clamp((city.gentryRelation || 0) + (i % 2 ? -6 : 5), -100, 100);
      }
    });
    return city.clanRelations;
  };

  S.clanRelation = function (st, city, clan) {
    if (!city) return 0;
    S.ensureClanRelations(city);
    return city.clanRelations?.[clan] ?? city.gentryRelation ?? 0;
  };

  S.adjustClanRelation = function (st, city, clan, amount) {
    if (!city) return 0;
    S.ensureClanRelations(city);
    const next = U.clamp((city.clanRelations[clan] || 0) + amount, -100, 100);
    city.clanRelations[clan] = next;
    return next;
  };

  S.gentryGrainFactor = function (city) {
    if (!city) return 1;
    S.ensureClanRelations(city);
    const vals = (city.gentryClans || []).map((c) => city.clanRelations[c] ?? city.gentryRelation ?? 0);
    const clanAvg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : (city.gentryRelation || 0);
    const blended = clanAvg * 0.7 + (city.gentryRelation || 0) * 0.3;
    return U.clamp(0.7 + blended / 200, 0.45, 1.3);
  };

  S.maxFarmOutput = function (city) {
    if (!city) return 0;
    return Math.max(100, Math.round((city.population || 0) * 0.7));
  };

  S.maxCityWall = function (city) {
    if (!city) return 0;
    const caps = { 县: 84, 镇: 86, 关: 88, 郡: 92, 州: 96, 都: 99, 牙帐: 80 };
    return caps[city.level] || 90;
  };

  S.maxCityGarrison = function (city) {
    if (!city) return 0;
    const ratios = { 县: 0.04, 镇: 0.17, 关: 0.22, 郡: 0.06, 州: 0.07, 都: 0.08, 牙帐: 0.35 };
    return Math.max(40, Math.round((city.population || 0) * (ratios[city.level] || 0.06)));
  };

  S.syncCityGarrisons = function (st, opts = {}) {
    if (!st || !st.cities) return;
    st.cities.forEach((city) => {
      const max = S.maxCityGarrison(city);
      if (city.siege && !opts.force) {
        city.garrison = Math.min(city.garrison, max);
        return;
      }
      city.garrison = max;
    });
  };

  S.siegeGearCap = 100;
  S.siegeGearCost = function (st) {
    const gear = st.army?.siegeGear || 0;
    return Math.max(45, Math.round(55 + gear * 3.2));
  };
  S.siegeGearFactor = function (gear) {
    return 1 + U.clamp(Number(gear) || 0, 0, 100) / 200;
  };
  S.upgradeSiegeGear = function (st) {
    const gear = st.army?.siegeGear || 0;
    if (gear >= S.siegeGearCap) return { ok: false, reason: '攻城器械已至极限。' };
    const cost = S.siegeGearCost(st);
    if (st.resources.silver < cost) return { ok: false, reason: `打造攻城器械需银 ${cost} 两。` };
    st.resources.silver -= cost;
    st.stats.moneySpent += cost;
    const before = gear;
    st.army.siegeGear = U.clamp(gear + 10, 0, S.siegeGearCap);
    S.addLog(st, `【器械】军中打造云梯、撞车与砲石，攻城器械装备度 ${before}% → ${st.army.siegeGear}%，耗银 ${cost} 两。`, 'army');
    return { ok: true, before, after: st.army.siegeGear, cost, gain: st.army.siegeGear - before };
  };

  S.clampCityDevelopment = function (city) {
    if (!city) return city;
    city.grainOutput = Math.min(city.grainOutput, S.maxFarmOutput(city));
    city.wall = Math.min(city.wall, S.maxCityWall(city));
    return city;
  };

  S.adjustGentryRelation = function (st, city, amount) {
    if (!city) return;
    city.gentryRelation = U.clamp((city.gentryRelation || 0) + amount, -100, 100);
    S.ensureClanRelations(city);
    (city.gentryClans || []).forEach((clan) => {
      city.clanRelations[clan] = U.clamp((city.clanRelations[clan] || 0) + amount, -100, 100);
    });
  };

  S.banditInfo = function (st, region) {
    const info = st.world?.banditry?.[region] || { total: 0, cleared: 0 };
    return {
      total: Math.max(0, info.total || 0),
      cleared: Math.max(0, info.cleared || 0),
      remaining: Math.max(0, (info.total || 0) - (info.cleared || 0)),
    };
  };

  S.isRegionBanditryCleared = function (st, region) {
    if (!region) return false;
    const info = S.banditInfo(st, region);
    return info.total > 0 && info.remaining <= 0;
  };

  S.clearBandit = function (st, region) {
    const info = st.world?.banditry?.[region];
    if (!info) return { ok: false, reason: '此地没有匪患记录。' };
    const remaining = Math.max(0, (info.total || 0) - (info.cleared || 0));
    if (remaining <= 0) return { ok: false, reason: '此地匪患已清，不会再生。' };
    info.cleared = Math.min(info.total, (info.cleared || 0) + 1);
    const after = info.total - info.cleared;
    if (after === 0) {
      S.addLog(st, `【肃清】${region}匪患已尽，辖内不再刷新小规模交战任务；商路畅通，城中税入提高。`, 'milestone');
      S.addWorldLog(st, `【治安】${region}匪寨尽平，行旅暂安，商税渐复。`);
    } else {
      S.addLog(st, `【剿匪】${region}匪患渐平，商路稍通，税入略增。`, 'war');
    }
    return { ok: true, remaining: after, info };
  };

  const GENERAL_SURNAMES = ['高', '贺拔', '侯', '段', '斛律', '王', '李', '萧', '陈', '周', '韦', '裴', '沈', '顾', '陆', '张', '杨', '独孤', '宇文', '于', '元', '崔', '郑', '卢', '窦', '刘', '尉'];
  const GENERAL_GIVEN = ['阿六', '虎', '豹', '显', '和', '山', '寿', '洛', '肱', '欢', '泰', '荣', '景', '嵩', '绍', '纂', '侃', '度', '律', '归', '真', '钦', '穆', '昭', '玄', '庆', '延', '伏', '念', '伯'];
  const GENERAL_TRAITS = [
    { id: 'vanguard', name: '陷阵', desc: '亲冒矢石，所部攻势更盛。', attack: 0.08, morale: 2 },
    { id: 'strategist', name: '持重', desc: '用兵谨慎，守御与训练更稳。', defense: 0.07, training: 2 },
    { id: 'cavalry', name: '骁骑', desc: '善将骑兵，骑军冲击更锐。', attack: 0.05, cavalry: 0.08 },
    { id: 'veteran', name: '老卒', desc: '久历战阵，部曲不易溃散。', morale: 3, loyalty: 2 },
    { id: 'drillmaster', name: '练兵', desc: '平日操练严整，行军更有章法。', training: 3, defense: 0.03 },
  ];

  S.maxGenerals = function (st) {
    return 2 + Math.min(4, Math.floor((st.player?.rank || 0) / 1.5)) + (st.player?.fame >= 40 ? 1 : 0);
  };

  S.generalBonus = function (st, generalId) {
    let general = null;
    if (generalId) general = (st.generals || []).find((g) => g.id === generalId);
    else general = S.armyGeneral(st);
    if (!general) return { attack: 0, defense: 0, morale: 0, training: 0, cavalry: 0, power: 0, general: null };
    const trait = BW.GENERAL_TRAITS?.[general.traitId] || GENERAL_TRAITS.find((t) => t.id === general.traitId) || {};
    const attack = 0.035 + (general.command || 50) / 520 + (trait.attack || 0);
    const defense = 0.025 + (general.command || 50) / 760 + (trait.defense || 0);
    const morale = Math.round((general.command || 50) / 28) + (trait.morale || 0);
    const training = Math.round((general.command || 50) / 36) + (trait.training || 0);
    return {
      attack,
      defense,
      morale,
      training,
      cavalry: trait.cavalry || 0,
      power: attack + defense * 0.55,
      general,
    };
  };

  S.generateGeneral = function (st, opts = {}) {
    let seed = opts.seed || `${st.createdStamp || 'g'}:${(st.generals || []).length}:${S.dayIndex(st)}:${U.randInt(0, 999999)}`;
    const rng = U.rng('general:' + seed);
    let name = '';
    for (let tries = 0; tries < 20; tries++) {
      const sur = GENERAL_SURNAMES[Math.floor(rng() * GENERAL_SURNAMES.length)];
      const given = GENERAL_GIVEN[Math.floor(rng() * GENERAL_GIVEN.length)];
      name = sur + given;
      if (!(st.generals || []).some((g) => g.name === name)) break;
    }
    const trait = opts.traitId
      ? GENERAL_TRAITS.find((t) => t.id === opts.traitId) || GENERAL_TRAITS[0]
      : GENERAL_TRAITS[Math.floor(rng() * GENERAL_TRAITS.length)];
    const base = opts.captured ? 42 : 48;
    const command = U.clamp(Math.round(base + rng() * 30 + (st.player.rank || 0) * 1.5), 35, 92);
    const might = U.clamp(Math.round(40 + rng() * 42), 30, 95);
    const intellect = U.clamp(Math.round(38 + rng() * 42), 30, 95);
    const loyalty = U.clamp(Math.round((opts.captured ? 32 : 58) + rng() * 20), 20, 90);
    return {
      id: `gen_${Date.now().toString(36)}_${Math.floor(rng() * 9999).toString(36)}`,
      name,
      seal: name.replace(/[·\s]/g, '').slice(0, 1),
      title: opts.title || (opts.captured ? '降将' : '军中司马'),
      command,
      might,
      intellect,
      loyalty,
      traitId: trait.id,
      traitName: trait.name,
      traitDesc: trait.desc,
      origin: opts.captured ? 'captured' : 'recruited',
      joinedDay: S.dayIndex(st),
    };
  };

  S.canAddGeneral = function (st, general = null) {
    if ((st.generals || []).length >= S.maxGenerals(st)) {
      return { ok: false, reason: `将位已满（${S.maxGenerals(st)} 人）。` };
    }
    if (general && (st.generals || []).some((g) => g.id === general.id || g.name === general.name)) {
      return { ok: false, reason: '此人已在军中。' };
    }
    return { ok: true };
  };

  S.addGeneral = function (st, general) {
    const check = S.canAddGeneral(st, general);
    if (!check.ok) return check;
    const g = general || S.generateGeneral(st);
    st.generals.push(g);
    return { ok: true, general: g };
  };

  S.armyGeneral = function (st) {
    if (!st.army?.generalId) return null;
    return (st.generals || []).find((g) => g.id === st.army.generalId) || null;
  };

  S.detachmentCommander = function (st, d) {
    if (!d) return null;
    if (d.generalId) {
      const g = (st.generals || []).find((x) => x.id === d.generalId);
      if (g) {
        d.commanderName = g.name;
        return g;
      }
    }
    if (!d.commanderName) {
      const seed = `officer:${st.createdStamp || 'save'}:${d.id || d.name || 'det'}`;
      d.commanderName = S.generateGeneral(st, { seed, title: '代领' }).name;
    }
    return { name: d.commanderName, title: d.commanderTitle || '代领', acting: true };
  };

  S.successionCandidate = function (st) {
    const general = S.armyGeneral(st);
    if (!general) return null;
    return general;
  };

  S.succeedWithGeneral = function (st, generalId = null) {
    const general = generalId
      ? (st.generals || []).find((g) => g.id === generalId)
      : S.successionCandidate(st);
    if (!general) return { ok: false, reason: '没有可继任的主将。' };
    const oldName = st.player.name;
    st.player.formerNames = st.player.formerNames || [];
    st.player.formerNames.push(oldName);
    st.player.predecessor = oldName;
    st.player.successions = (st.player.successions || 0) + 1;
    st.player.name = general.name;
    st.player.title = general.title || '主帅';
    st.player.martial = U.clamp(Math.round(general.might || st.player.martial), 30, 100);
    st.player.cunning = U.clamp(Math.round(general.intellect || st.player.cunning), 30, 100);
    st.player.governance = U.clamp(Math.round(((general.command || 50) + (general.intellect || 50)) / 2), 30, 100);
    st.player.charisma = U.clamp(Math.round((general.command || 50) * 0.8 + (general.loyalty || 50) * 0.2), 30, 100);
    st.player.healthMax = Math.max(100, st.player.healthMax || 100);
    st.player.health = Math.round(st.player.healthMax * 0.88);
    st.army.generalId = null;
    st.generals = (st.generals || []).filter((g) => g.id !== general.id);
    if (!S.factionControlsCity(st, st.locationId)) {
      const home = S.territories(st).find((c) => c.id !== st.locationId) || S.territories(st)[0];
      if (home) st.locationId = home.id;
    }
    st.phase = 'play';
    st.ui = st.ui || {};
    st.ui.autoTimeline = false;
    S.addLog(st, `【继任】${oldName}战死，主将${general.name}接掌部曲与旗号。`, 'milestone');
    S.addChronicle(st, `${oldName}卒，${general.name}继领其众。`, 'major');
    S.remember(st, `${oldName}倒下后，${general.name}接过了你的旗。`);
    U.bus.emit('succession', { st, general, oldName });
    return { ok: true, general, oldName };
  };

  S.assignGeneral = function (st, generalId) {
    if (!generalId) {
      st.army.generalId = null;
      return { ok: true };
    }
    const general = (st.generals || []).find((g) => g.id === generalId);
    if (!general) return { ok: false, reason: '军中无此将。' };
    if (st.army.generalId === generalId) return { ok: true };
    (st.detachments || []).forEach((d) => {
      if (d.generalId === generalId) {
        d.generalId = null;
        d.commanderName = null;
        S.detachmentCommander(st, d);
      }
    });
    st.army.generalId = generalId;
    general.assignedTo = 'main';
    return { ok: true };
  };

  S.detachmentTroops = function (st) {
    return (st.detachments || []).reduce((sum, d) => sum + (d.units || []).reduce((n, u) => n + (u.size || 0), 0), 0);
  };

  S.allTroops = function (st) {
    return S.totalTroops(st) + S.detachmentTroops(st);
  };

  S.splitArmy = function (st, count, opts = {}) {
    const total = S.totalTroops(st);
    count = U.clamp(Math.round(Number(count) || 0), 1, total);
    if (!total) return { ok: false, reason: '没有可分的部曲。' };
    let left = count;
    const moved = [];
    st.army.units = st.army.units.filter((unit) => {
      if (left <= 0) return true;
      const take = Math.min(unit.size, left);
      if (take <= 0) return true;
      if (take >= unit.size) {
        moved.push(unit);
        left -= unit.size;
        return false;
      }
      const clone = U.deepClone(unit);
      clone.id = `${unit.id}_d${Date.now().toString(36)}${Math.floor(Math.random() * 99)}`;
      clone.size = take;
      clone.name = `${unit.name}·别部`;
      unit.size -= take;
      moved.push(clone);
      left -= take;
      return true;
    });
    if (!moved.length) return { ok: false, reason: '未能分出部曲。' };
    let generalId = opts.generalId || null;
    let general = generalId ? (st.generals || []).find((g) => g.id === generalId) : null;
    if (generalId && !general) generalId = null;
    // 主力主帅始终保留；不能把同一名主将同时调去别部。
    if (generalId && st.army.generalId === generalId) {
      generalId = null;
      general = null;
    }
    if (generalId) {
      (st.detachments || []).forEach((d) => {
        if (d.generalId === generalId) d.generalId = null;
      });
    }
    if (general) general.assignedTo = 'detachment';
    const d = {
      id: `army_${Date.now().toString(36)}_${Math.floor(Math.random() * 999)}`,
      name: opts.name || `${st.army.name || '部曲'}·别部`,
      units: moved,
      generalId,
      commanderName: general ? general.name : S.generateGeneral(st, {
        seed: `officer:${st.createdStamp || 'save'}:${Date.now()}`,
        title: '代领',
      }).name,
      commanderTitle: general ? (general.title || '别部主将') : '代领',
      locationId: st.locationId,
      homeId: st.locationId,
      destinationId: null,
      daysLeft: 0,
      status: '驻守',
      createdDay: S.dayIndex(st),
    };
    st.detachments.push(d);
    S.addLog(st, `【分兵】你命${general ? general.name : '一名队主'}领 ${moved.reduce((n, u) => n + u.size, 0)} 人，另立一军。`, 'army');
    return { ok: true, detachment: d, size: moved.reduce((n, u) => n + u.size, 0), general };
  };

  S.mergeArmiesForCampaign = function (st, detachmentIds) {
    const ids = U.uniq(detachmentIds || []);
    if (!ids.length) return { ok: true, merged: 0, troops: 0 };
    let merged = 0;
    let troops = 0;
    const mergedNames = [];
    ids.forEach((id) => {
      const d = (st.detachments || []).find((x) => x.id === id);
      if (!d || d.status === '行军') return;
      const size = d.units.reduce((n, u) => n + u.size, 0);
      if (!size) return;
      d.units.forEach((u) => {
        u.id = `${u.id}_m${Date.now().toString(36)}${Math.floor(Math.random() * 99)}`;
        st.army.units.push(u);
      });
      if (d.generalId && !st.army.generalId) {
        st.army.generalId = d.generalId;
        const g = (st.generals || []).find((x) => x.id === d.generalId);
        if (g) g.assignedTo = 'main';
      }
      st.detachments = st.detachments.filter((x) => x.id !== d.id);
      merged += 1;
      troops += size;
      mergedNames.push(d.name);
    });
    if (merged) {
      S.addLog(st, `【出征】${mergedNames.join('、')}并入主力，共 ${U.fmtInt(troops)} 人随军出征。`, 'army');
    }
    return { ok: merged > 0, merged, troops, names: mergedNames };
  };

  S.sendDetachment = function (st, detachmentId, cityId) {
    const d = (st.detachments || []).find((x) => x.id === detachmentId);
    if (!d) return { ok: false, reason: '找不到这支别部。' };
    if (d.status === '行军') return { ok: false, reason: '这支别部正在行军。' };
    const city = S.getCity(st, cityId);
    if (!city) return { ok: false, reason: '没有这座城。' };
    if (!st.knownCities.includes(city.id)) return { ok: false, reason: '尚未探明此城。' };
    const friendly = city.faction === st.player.faction || city.governor === 'player' || city.faction === 'player';
    if (!S.isNearFactionTerritory(st, city.id)) {
      return { ok: false, reason: '只能前往本势力控制城池或与其邻近的城池。' };
    }
    if (!friendly && !S.controlsGrainRoute(st, d.locationId, city.id)) {
      return { ok: false, reason: '只能进攻本势力控制范围附近的相邻敌城。' };
    }
    const path = S.findPath(st, d.locationId, city.id);
    if (!path || !S.pathWithinFactionReach(st, path.path)) {
      return { ok: false, reason: '粮道不通：行军路线必须经过本势力控制的邻近城池。' };
    }
    if (!friendly && !S.isAtWar(st, st.player.faction, city.faction)) {
      const war = S.declareWarByPlayer(st, city.faction);
      if (!war.ok) return war;
    }
    d.destinationId = city.id;
    d.daysLeft = Math.max(1, path.days);
    d.status = '行军';
    d.pathDays = d.daysLeft;
    S.addLog(st, `【调兵】${d.name}自${S.getCity(st, d.locationId)?.name || '驻地'}开拔，前往${city.name}，约 ${d.daysLeft} 日${friendly ? '' : '（敌境）'}。`, 'army');
    return { ok: true, detachment: d, days: d.daysLeft, hostile: !friendly };
  };

  S.resolveDetachmentAssault = function (st, d, city) {
    const troops = (d.units || []).reduce((n, u) => n + u.size, 0);
    const morale = (d.units || []).length
      ? U.sum(d.units, (u) => u.morale) / d.units.length
      : 40;
    const bonus = S.generalBonus(st, d.generalId);
    const power = Math.round(troops * (0.62 + morale / 240) * (1 + bonus.attack + bonus.defense * 0.4));
    const defense = S.cityDefensePower(city);
    const won = power > defense * 1.02 && U.chance(68);
    const lossPct = won ? U.rand(0.08, 0.2) : U.rand(0.2, 0.42);
    let loss = Math.max(1, Math.round(troops * lossPct));
    (d.units || []).forEach((u) => {
      if (loss <= 0) return;
      const take = Math.min(u.size, loss);
      u.size -= take;
      loss -= take;
    });
    d.units = (d.units || []).filter((u) => u.size > 0);
    if (won) {
      const old = city.faction;
      S.captureCity(st, city.id, {
        faction: st.player.faction,
        governor: st.player.faction === 'player' ? 'player' : null,
        sacked: false,
        playerLed: false,
      });
      city.garrison = Math.max(120, city.garrison + Math.round(d.units.reduce((n, u) => n + u.size, 0) * 0.15));
      d.locationId = city.id;
      d.status = '驻守';
      return {
        won: true,
        text: `${d.name}在${city.name}城下击溃守军，${S.faction(st, old)?.name || old}的旗号被砍落。别部折损 ${Math.round(troops * lossPct)} 人，余部入城。`,
      };
    }
    d.locationId = d.homeId || st.locationId;
    d.status = '败退';
    if (!d.units.length) d.status = '溃散';
    return {
      won: false,
      text: `${d.name}强攻${city.name}失利，折损 ${Math.round(troops * lossPct)} 人，退回${S.getCity(st, d.locationId)?.name || '驻地'}。`,
    };
  };

  S.advanceDetachments = function (st, days) {
    const reports = [];
    (st.detachments || []).forEach((d) => {
      if (d.status !== '行军') return;
      d.daysLeft = Math.max(0, d.daysLeft - Math.max(0, days));
      if (d.daysLeft > 0) return;
      const dest = S.getCity(st, d.destinationId);
      d.locationId = d.destinationId;
      d.destinationId = null;
      const friendly = dest && (dest.faction === st.player.faction || dest.governor === 'player' || dest.faction === 'player');
      if (dest && !friendly) {
        const attack = S.resolveDetachmentAssault(st, d, dest);
        S.addLog(st, `【别部】${attack.text}`, attack.won ? 'war' : 'danger');
        S.addWorldLog(st, `【别部】${attack.text}`);
        reports.push(attack.text);
        return;
      }
      d.status = friendly ? '驻守' : '待命';
      const text = `${d.name}抵达${dest ? dest.name : '目的地'}，${friendly ? '就地驻守' : '在城外待命'}。`;
      S.addLog(st, `【行军】${text}`, 'army');
      S.addWorldLog(st, `【军报】${text}`);
      reports.push(text);
    });
    return reports;
  };

  S.detachmentAt = function (st, cityId) {
    return (st.detachments || []).filter((d) => d.locationId === cityId && d.status !== '行军');
  };

  S.detachmentGeneral = function (st, d) {
    if (!d || !d.generalId) return null;
    return (st.generals || []).find((g) => g.id === d.generalId) || null;
  };

  S.assignDetachmentGeneral = function (st, detachmentId, generalId) {
    const d = (st.detachments || []).find((x) => x.id === detachmentId);
    if (!d) return { ok: false, reason: '找不到这支军队。' };
    if (!generalId) {
      d.generalId = null;
      d.commanderName = null;
      d.commanderTitle = '代领';
      return { ok: true, commander: S.detachmentCommander(st, d) };
    }
    const general = (st.generals || []).find((g) => g.id === generalId);
    if (!general) return { ok: false, reason: '军中无此将。' };
    if (st.army.generalId === generalId) {
      return { ok: false, reason: '此将已是主力主帅；请另选一将，或让别部由代领统带。' };
    }
    (st.detachments || []).forEach((x) => {
      if (x.id !== d.id && x.generalId === generalId) {
        x.generalId = null;
        x.commanderName = null;
        x.commanderTitle = '代领';
        S.detachmentCommander(st, x);
      }
    });
    d.generalId = generalId;
    d.commanderName = general.name;
    general.assignedTo = 'detachment';
    return { ok: true, general, commander: general };
  };

  S.armyList = function (st) {
    const armies = [];
    const mainGeneral = (st.generals || []).find((g) => g.id === st.army?.generalId) || null;
    armies.push({
      id: 'main',
      kind: 'main',
      name: st.army?.name || '主力',
      units: st.army?.units || [],
      generalId: st.army?.generalId || null,
      general: mainGeneral,
      locationId: st.locationId,
      status: '驻守',
    });
    (st.detachments || []).forEach((d) => {
      if (!(d.units || []).length) return;
      armies.push({
        id: d.id,
        kind: 'detachment',
        name: d.name,
        units: d.units,
        generalId: d.generalId || null,
        general: S.detachmentGeneral(st, d),
        locationId: d.locationId,
        status: d.status,
        detachment: d,
      });
    });
    return armies;
  };

  S.armyById = function (st, armyId) {
    return S.armyList(st).find((a) => a.id === armyId) || null;
  };

  S.armyFieldPower = function (st, army) {
    if (!army || !(army.units || []).length) return 0;
    const troops = army.units.reduce((n, u) => n + (u.size || 0), 0);
    if (!troops) return 0;
    const morale = army.units.reduce((n, u) => n + (u.morale || 0), 0) / army.units.length;
    const armor = army.units.reduce((n, u) => n + (u.armor || 0) * (u.size || 0), 0) / troops;
    const bonus = S.generalBonus(st, army.generalId);
    return Math.round(troops * (0.62 + morale / 240) * (1 + bonus.attack + bonus.defense * 0.4)
      * (1 + armor / 280));
  };

  S.factionControlsCity = function (st, cityId) {
    const city = S.getCity(st, cityId);
    if (!city) return false;
    return city.faction === st.player.faction || city.governor === 'player';
  };

  S.isNearFactionTerritory = function (st, cityId) {
    const city = S.getCity(st, cityId);
    if (!city) return false;
    if (S.factionControlsCity(st, city.id)) return true;
    return (BW.ROAD_ADJ[city.id] || []).some((e) => S.factionControlsCity(st, e.to));
  };

  S.pathWithinFactionReach = function (st, path) {
    return !!path && path.length > 0 && path.every((id) => S.isNearFactionTerritory(st, id));
  };

  S.canTravelToNearTerritory = function (st, cityId, opts = {}) {
    const city = S.getCity(st, cityId);
    if (!city) return { ok: false, reason: '未知城池。' };
    if (!st.knownCities.includes(cityId)) return { ok: false, reason: '你尚未探明此地。' };
    if (!S.isNearFactionTerritory(st, cityId)) {
      return { ok: false, reason: '只能行军到本势力控制城池，或与其驿道相邻的城池。' };
    }
    const path = S.findPath(st, st.locationId, cityId);
    if (!path) return { ok: false, reason: '没有一条可走的驿道。' };
    if (!S.pathWithinFactionReach(st, path.path)) {
      return { ok: false, reason: '粮道不通：路线必须经过本势力控制的邻近城池。' };
    }
    return { ok: true, city, path };
  };

  S.isFrontierCity = function (st, city) {
    if (!city) return false;
    return (BW.ROAD_ADJ[city.id] || []).some((edge) => {
      const other = S.getCity(st, edge.to);
      return other && other.faction !== city.faction;
    });
  };

  S.nearestBorderCity = function (st, fromCity) {
    if (!st || !fromCity) return null;
    const known = st.cities.filter((c) => c.id !== fromCity.id
      && st.knownCities.includes(c.id)
      && !c.siege);
    const playerFaction = st.player.faction;
    const friendly = known.filter((c) => c.faction === playerFaction || c.governor === 'player');
    const friendlyBorder = friendly.filter((c) => S.isFrontierCity(st, c));
    const safeBorder = known.filter((c) => S.isFrontierCity(st, c)
      && !S.isAtWar(st, playerFaction, c.faction));
    const safeAny = known.filter((c) => !S.isAtWar(st, playerFaction, c.faction));
    const pool = friendlyBorder.length ? friendlyBorder
      : friendly.length ? friendly
        : safeBorder.length ? safeBorder
          : safeAny.length ? safeAny : known;
    if (!pool.length) return null;
    return pool.slice().sort((a, b) => U.distanceKm(fromCity.lon, fromCity.lat, a.lon, a.lat)
      - U.distanceKm(fromCity.lon, fromCity.lat, b.lon, b.lat))[0] || null;
  };

  S.escapePlayerToNearestBorder = function (st, fallenCity) {
    if (!st || !fallenCity || st.locationId !== fallenCity.id) return { ok: false, reason: '你不在城中。' };
    const destination = S.nearestBorderCity(st, fallenCity);
    if (!destination) return { ok: false, reason: '附近没有可退的边境城池。' };
    st.previousLocationId = fallenCity.id;
    st.locationId = destination.id;
    st.player.health = U.clamp(st.player.health - 2, 1, st.player.healthMax);
    S.adjustUnitMorale(st, -4);
    S.revealCities(st, [destination.id], { silent: true });
    S.addLog(st, `【突围】${fallenCity.name}失守，你带着残部退往${destination.name}。`, 'war');
    S.addChronicle(st, `自${fallenCity.name}突围，退往${destination.name}。`, 'battle');
    U.bus.emit('playerEscaped', { st, fromCity: fallenCity, toCity: destination });
    return { ok: true, city: destination };
  };

  S.isFactionBorderCity = function (st, cityId) {
    const city = S.getCity(st, cityId);
    if (!city || S.factionControlsCity(st, city.id)) return false;
    return (BW.ROAD_ADJ[city.id] || []).some((e) => S.factionControlsCity(st, e.to));
  };

  S.revealFactionBorder = function (st) {
    const ids = st.cities
      .filter((c) => S.isFactionBorderCity(st, c.id) && !st.knownCities.includes(c.id))
      .map((c) => c.id);
    if (ids.length) S.revealCities(st, ids, { silent: true });
    return ids;
  };

  S.controlsGrainRoute = function (st, fromId, toId) {
    const from = S.getCity(st, fromId);
    const to = S.getCity(st, toId);
    if (!from || !to) return false;
    if (!st.knownCities.includes(to.id)) return false;
    if (!S.factionControlsCity(st, from.id)) return false;
    return S.isFactionBorderCity(st, to.id);
  };

  S.canArmyAttack = function (st, army, city) {
    const reasons = [];
    if (!army) reasons.push('没有这支军队');
    else {
      if (army.status === '行军') reasons.push('军队正在行军');
      if (!(army.units || []).some((u) => u.size > 0)) reasons.push('这支军队已无兵');
      const from = S.getCity(st, army.locationId);
      if (!from) reasons.push('军队没有驻地');
      else if (from.faction !== st.player.faction && from.governor !== 'player' && from.id !== city?.id) {
        reasons.push('军队既不在本势力治下，也不在目标城下');
      }
    }
    if (!city) reasons.push('没有这座城');
    else {
      if (!st.knownCities.includes(city.id)) reasons.push('尚未探明此城');
      if (city.faction === st.player.faction || city.governor === 'player') reasons.push('这是你自己的城池');
      if (army && army.locationId === city.id) {
        // 已行军到城下，可以直接攻城。
        if (!S.isFactionBorderCity(st, city.id)) reasons.push('此处不在本势力边境');
      } else if (army && !S.controlsGrainRoute(st, army.locationId, city.id)) {
        reasons.push('目标不在本势力控制的邻近范围内，不能进攻');
      }
    }
    return { ok: reasons.length === 0, reasons };
  };

  S.armyAttackTargets = function (st, army) {
    if (!army) return [];
    return st.cities
      .filter((c) => c && S.canArmyAttack(st, army, c).ok)
      .map((c) => ({
        city: c,
        defense: S.cityDefensePower(c),
        supplyDays: S.citySupplyDays(c),
        power: S.armyFieldPower(st, army),
        distance: Math.hypot((c.lon || 0) - (S.getCity(st, army.locationId)?.lon || 0), (c.lat || 0) - (S.getCity(st, army.locationId)?.lat || 0)),
      }))
      .sort((a, b) => a.defense - b.defense || a.distance - b.distance);
  };

  S.resolveArmyAttack = function (st, army, city) {
    const check = S.canArmyAttack(st, army, city);
    if (!check.ok) return { ok: false, reason: check.reasons.join('；') };
    const isMain = army.kind === 'main';
    const units = isMain ? st.army.units : army.detachment.units;
    const troops = units.reduce((n, u) => n + (u.size || 0), 0);
    const morale = units.reduce((n, u) => n + (u.morale || 0), 0) / Math.max(1, units.length);
    const armor = units.reduce((n, u) => n + (u.armor || 0) * (u.size || 0), 0) / Math.max(1, troops);
    const bonus = S.generalBonus(st, army.generalId);
    const power = Math.max(1, Math.round(troops * (0.62 + morale / 240)
      * (1 + bonus.attack + bonus.defense * 0.4) * (1 + armor / 280) * 1.02));
    const defense = Math.max(1, S.cityDefensePower(city));
    const ratio = power / defense;
    const winChance = U.clamp(Math.round(12 + (ratio - 0.6) * 52), 8, 92);
    const won = U.chance(winChance);
    const lossPct = won ? U.rand(0.08, 0.2) : U.rand(0.2, 0.42);
    let loss = Math.max(1, Math.round(troops * lossPct));
    units.forEach((u) => {
      if (loss <= 0) return;
      const take = Math.min(u.size, loss);
      u.size -= take;
      loss -= take;
    });
    const survivors = units.filter((u) => u.size > 0);
    if (isMain) st.army.units = survivors;
    else army.detachment.units = survivors;
    const oldFaction = city.faction;
    let captured = null;
    if (won) {
      captured = S.captureCity(st, city.id, {
        faction: st.player.faction,
        governor: st.player.faction === 'player' ? 'player' : null,
        sacked: false,
        playerLed: false,
      });
      city.garrison = Math.max(120, city.garrison + Math.round(survivors.reduce((n, u) => n + u.size, 0) * 0.15));
      if (isMain) {
        st.locationId = city.id;
        st.army.units = survivors;
      } else {
        army.detachment.locationId = city.id;
        army.detachment.destinationId = null;
        army.detachment.status = '驻守';
      }
    } else {
      city.garrison = Math.max(80, Math.round(city.garrison * 0.94));
      city.wall = U.clamp(city.wall - 1, 0, 100);
      city.morale = U.clamp(city.morale + 4, 0, 100);
      if (isMain) {
        st.army.units = survivors;
      } else {
        army.detachment.units = survivors;
        army.detachment.locationId = army.detachment.homeId || st.locationId;
        army.detachment.destinationId = null;
        army.detachment.status = survivors.length ? '败退' : '溃散';
      }
    }
    const lossText = Math.round(troops * lossPct);
    const text = won
      ? `${army.name}在${city.name}城下击溃守军，${S.faction(st, oldFaction)?.name || oldFaction}的旗号被砍落。折损 ${lossText} 人，余部入城。`
      : `${army.name}强攻${city.name}失利，折损 ${lossText} 人，${isMain ? '退回驻地' : `退回${S.getCity(st, army.detachment.locationId)?.name || '驻地'}`}。`;
    S.addLog(st, `【交战】${text}`, won ? 'war' : 'danger');
    S.addWorldLog(st, `【战报】${text}`);
    return {
      ok: true, won, city, army, power, defense, ratio, winChance,
      loss: lossText, survivors: survivors.reduce((n, u) => n + u.size, 0),
      text, cascade: captured?.commanderyCascade || null,
    };
  };

  S.syncFactionState = function (st) {
    Object.values(st.factions).forEach((f) => {
      if (!f.hidden && f.active) {
        if (!st.world.activeFactions.includes(f.id)) st.world.activeFactions.push(f.id);
      }
    });
    st.world.activeFactions = U.uniq(st.world.activeFactions).filter((id) => st.factions[id]);
    st.player.faction = st.player.faction || 'wei';
    S.updateAmbition(st);
  };

  S.updateAmbition = function (st) {
    let level = 0;
    for (let i = 0; i < BW.AMBITIONS.length; i++) {
      try {
        if (BW.AMBITIONS[i].test(st)) level = i;
      } catch (e) { /* 忽略叙事解锁失败 */ }
    }
    if (level > st.player.ambition) {
      st.player.ambition = level;
      const a = BW.AMBITIONS[level];
      S.addLog(st, `【志向】${a.name} —— ${a.desc}`, 'milestone');
      S.addChronicle(st, `你走到了“${a.name}”这一步。`, 'milestone');
      U.bus.emit('ambition', { st, level, ambition: a });
    }
  };

  S.currentAmbition = function (st) {
    return BW.AMBITIONS[U.clamp(st.player.ambition, 0, BW.AMBITIONS.length - 1)];
  };
  S.nextAmbition = function (st) {
    return BW.AMBITIONS[U.clamp(st.player.ambition + 1, 0, BW.AMBITIONS.length - 1)];
  };

  /* ------------------------------------------------------------------ */
  /* 天气、市场                                                         */
  /* ------------------------------------------------------------------ */
  S.rollWeatherForCity = function (city, date) {
    if (!city) return { ...BW.WEATHERS.clear };
    const climate = BW.CLIMATES[city.climate] || BW.CLIMATES['华北'];
    const season = U.getSeason(date.month).key;
    const table = climate[season] || climate.spring;
    const entries = Object.entries(table).map(([id, weight]) => ({ id, weight }));
    const chosen = U.weightedPick(entries);
    const base = BW.WEATHERS[chosen.id] || BW.WEATHERS.clear;
    return { ...base, id: chosen.id, cityId: city.id };
  };
  S.refreshWeather = function (st) {
    const city = S.currentCity(st);
    st.weather = S.rollWeatherForCity(city, st.date);
    return st.weather;
  };
  S.floodSeason = function (date) {
    return date.month >= 4 && date.month <= 9;
  };
  S.waterConditions = function (st, city, weather) {
    const w = weather || st.weather || BW.WEATHERS.clear;
    if (!city) return { allowed: false, score: 0, reason: '无城可攻。' };
    if (city.floodRisk <= 0) {
      return { allowed: false, score: 0, reason: `${city.name}地势高亢，不近大河，无法水攻。` };
    }
    const season = S.floodSeason(st.date);
    const rainBonus = (w.effects && w.effects.floodGain) || 0;
    let score = city.floodRisk * 18 + (season ? 22 : 0) + rainBonus * 3 + city.population / 40000;
    score = U.clamp(Math.round(score), 0, 100);
    const allowed = city.floodRisk >= 2 && (season || w.id === 'storm' || w.id === 'rain') && score >= 45;
    let reason;
    if (allowed) {
      reason = `${city.name}${city.river ? '临' + city.river : '地势低洼'}，${S.isWinter(st) ? '时值寒冬' : '正当水涨'}，水势可用。`;
    } else if (city.floodRisk < 2) {
      reason = `${city.name}虽近水，但地势较高、河道深窄，难以形成灌城之势。`;
    } else if (!season) {
      reason = `眼下不是汛期，${city.name}的水势不足以灌城。待到夏秋霖雨，再作打算。`;
    } else {
      reason = `水势尚弱，需等连日大雨或再筑堰蓄水。`;
    }
    return { allowed, score, reason, season };
  };

  S.market = function (st, city) {
    if (!city) return {};
    const region = BW.REGIONS[city.region] || BW.REGIONS['河南'];
    const result = {};
    Object.values(BW.GOODS).forEach((good) => {
      const rng = U.rng(`${city.id}:${st.date.year}:${st.date.month}:${good.id}`);
      let mod = (region.market && region.market[good.id]) || 1;
      if (city.tags && city.tags.includes('盐场') && good.id === 'salt') mod *= 0.72;
      if (city.tags && city.tags.includes('马场') && good.id === 'horse') mod *= 0.75;
      if (city.tags && city.tags.includes('粮仓') && good.id === 'grain') mod *= 0.82;
      if (city.tags && city.tags.includes('商路')) mod *= 0.94;
      const season = U.getSeason(st.date.month).key;
      if (good.id === 'grain' && (season === 'spring' || season === 'winter')) mod *= 1.12;
      if (good.id === 'hide' && season === 'winter') mod *= 0.9;
      const buy = Math.max(1, Math.round(good.base * mod * (0.9 + rng() * 0.24) * 10) / 10);
      const sell = Math.max(1, Math.round(buy * (0.78 + city.trade / 1000) * 10) / 10);
      result[good.id] = { buy, sell };
    });
    return result;
  };

  S.grainMarket = function (st, city) {
    if (!city) return null;
    const quote = S.market(st, city).grain || { buy: 3, sell: 2.4 };
    const buyPrice = Math.max(0.1, quote.buy);
    const sellPrice = Math.max(0.1, quote.sell);
    const buyMax = Math.max(0, Math.min(
      Math.floor(st.resources.silver / buyPrice),
      Math.floor(city.granary)
    ));
    const sellMax = Math.max(0, Math.min(
      Math.floor(st.resources.grain),
      Math.floor(city.maxGranary - city.granary)
    ));
    return {
      cityId: city.id,
      cityName: city.name,
      buyPrice,
      sellPrice,
      buyMax,
      sellMax,
      cityGrain: Math.round(city.granary),
      cityCapacity: Math.round(city.maxGranary),
      personalGrain: Math.round(st.resources.grain * 10) / 10,
      silver: Math.round(st.resources.silver * 10) / 10,
      here: st.locationId === city.id,
    };
  };

  S.tradeGrain = function (st, cityId, mode = 'buy', qty = 10) {
    const city = S.getCity(st, cityId);
    if (!city) return { ok: false, reason: '没有这座城。' };
    if (st.locationId !== city.id) return { ok: false, reason: '须在此城才能入市。' };
    if (city.siege) return { ok: false, reason: '围城之中，城门不开，粮市已闭。' };
    const info = S.grainMarket(st, city);
    const amount = Math.max(0, Math.floor(Number(qty) || 0));
    if (!amount) return { ok: false, reason: '交易数量须大于零。' };
    if (mode === 'buy') {
      if (!info.buyMax) return { ok: false, reason: '银钱不足，或城中已无可售之粮。' };
      if (amount > info.buyMax) return { ok: false, reason: `本城最多可买 ${info.buyMax} 石。` };
      const cost = U.round(amount * info.buyPrice, 1);
      st.resources.silver = Math.max(0, U.round(st.resources.silver - cost, 1));
      st.resources.grain = U.round(st.resources.grain + amount, 1);
      city.granary = Math.max(0, U.round(city.granary - amount, 1));
      st.stats.moneySpent += cost;
      st.stats.grainEarned += amount;
      S.addLog(st, `【粮市】你在${city.name}买粮 ${amount} 石，付银 ${cost} 两（${info.buyPrice} 两/石）。`, 'trade');
      return { ok: true, mode, amount, cost, info: S.grainMarket(st, city) };
    }
    if (mode === 'sell') {
      if (!info.sellMax) return { ok: false, reason: '城中仓廪已满，或你手上无粮可卖。' };
      if (amount > info.sellMax) return { ok: false, reason: `本城最多可收 ${info.sellMax} 石。` };
      const revenue = U.round(amount * info.sellPrice, 1);
      st.resources.grain = Math.max(0, U.round(st.resources.grain - amount, 1));
      st.resources.silver = U.round(st.resources.silver + revenue, 1);
      city.granary = Math.min(city.maxGranary, U.round(city.granary + amount, 1));
      st.stats.moneyEarned += revenue;
      S.addLog(st, `【粮市】你在${city.name}卖粮 ${amount} 石，得银 ${revenue} 两（${info.sellPrice} 两/石）。`, 'trade');
      return { ok: true, mode, amount, revenue, info: S.grainMarket(st, city) };
    }
    return { ok: false, reason: '未知的粮市交易。' };
  };

  /* ------------------------------------------------------------------ */
  /* 军队                                                               */
  /* ------------------------------------------------------------------ */
  S.totalTroops = function (st) {
    if (!st || !st.army) return 0;
    return Math.round(U.sum(st.army.units, (u) => Math.max(0, u.size || 0)));
  };
  S.maxUnits = function (st) {
    return 3 + Math.floor((st.player.rank || 0) / 2);
  };
  S.armyCapacity = function (st) {
    const rank = S.rankData(st);
    const bonus = (st.court.liege ? 1.0 : 0.7) + (st.player.faction === 'player' ? 0.35 : 0);
    return Math.round(rank.troops * bonus);
  };
  S.avgLoyalty = function (st) {
    const units = st.army.units.filter((u) => u.size > 0);
    if (!units.length) return 0;
    return Math.round(U.sum(units, (u) => (u.loyalty || 50) * u.size) / S.totalTroops(st));
  };
  S.avgUnitMorale = function (st) {
    const units = st.army.units.filter((u) => u.size > 0);
    if (!units.length) return 0;
    return Math.round(U.sum(units, (u) => (u.morale || 50) * u.size) / S.totalTroops(st));
  };
  S.avgTraining = function (st) {
    const units = st.army.units.filter((u) => u.size > 0);
    if (!units.length) return Math.round(st.army.training || 0);
    return Math.round(U.sum(units, (u) => (u.training || 40) * u.size) / S.totalTroops(st));
  };
  S.armyMorale = function (st) {
    const units = st.army.units.filter((u) => u.size > 0);
    if (!units.length) return 0;
    const loyalty = S.avgLoyalty(st);
    const unitMorale = S.avgUnitMorale(st);
    const supply = st.army.supply || 0;
    const leader = (st.player.charisma + st.player.martial) * 0.05;
    const victory = Math.min(10, st.army.victories * 2);
    const penalty = (st.army.arrears || 0) * 4 + (st.army.supply < 30 ? 8 : 0);
    return U.clamp(Math.round(loyalty * 0.34 + unitMorale * 0.34 + supply * 0.18 + leader + victory - penalty), 0, 100);
  };
  S.moraleBreakdown = function (st) {
    return {
      morale: S.armyMorale(st),
      loyalty: S.avgLoyalty(st),
      unitMorale: S.avgUnitMorale(st),
      supply: st.army.supply,
      training: S.avgTraining(st),
      arrears: st.army.arrears,
      victories: st.army.victories,
    };
  };
  S.unitDisplayName = function (type, city) {
    const base = city ? city.name.replace(/(镇|城|郡|州|县|关)$/, '') : '边镇';
    if (type === '骑') return `${base}铁骑`;
    if (type === '步') return `${base}子弟`;
    if (type === '弓') return `${base}弩手`;
    return `${base}攻城卒`;
  };
  S.makeUnit = function (st, opts = {}) {
    const type = BW.UNIT_TYPES[opts.type] ? opts.type : '步';
    const t = BW.UNIT_TYPES[type];
    const city = opts.cityId ? S.getCity(st, opts.cityId) : S.currentCity(st);
    const training = U.clamp(
      opts.training != null ? opts.training : Math.round((city ? city.training : 40) * 0.7 + (st.army.training || 18) * 0.3),
      0,
      100
    );
    const size = Math.max(1, Math.round(opts.size || 20));
    const base = t.base;
    const atk = Math.round(base.atk + training * 0.16 + (city ? city.garrison / 1400 : 0) + U.rand(-1.5, 1.5));
    const def = Math.round(base.def + training * 0.13 + (city ? city.wall / 25 : 0) + U.rand(-1.5, 1.5));
    const speed = Math.round(base.speed + (type === '骑' ? 3 : type === '弓' ? 1 : 0) + U.rand(0, 2));
    const maxSize = type === '骑' ? 520 : type === '步' ? 760 : type === '弓' ? 560 : 320;
    const loyalty = U.clamp(
      Math.round(opts.loyalty != null ? opts.loyalty : 45 + st.player.charisma * 0.25 + (opts.captive ? -18 : 0)),
      10,
      100
    );
    const morale = U.clamp(
      Math.round(opts.morale != null ? opts.morale : (city ? city.morale : 50) * 0.7 + 20 + (opts.captive ? -12 : 0)),
      5,
      100
    );
    const typeArmor = type === '骑' ? 7 : type === '步' ? 4 : type === '弓' ? 2 : 5;
    const armor = U.clamp(
      Math.round(opts.armor != null
        ? opts.armor
        : 20 + typeArmor + (city ? city.wall * 0.11 : 0) + training * 0.1
          + (st.player.rank || 0) * 1.5 + (opts.captive ? -10 : 0)),
      0,
      95
    );
    return {
      id: opts.id || 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name: opts.name || S.unitDisplayName(type, city),
      type,
      size,
      maxSize: opts.maxSize || maxSize,
      atk: U.clamp(atk, 5, 95),
      def: U.clamp(def, 3, 95),
      armor,
      speed: U.clamp(speed, 2, 40),
      loyalty,
      morale,
      training,
      exp: 0,
      captive: !!opts.captive,
      originCity: city ? city.id : null,
      traits: opts.traits || [],
      wage: 0,
    };
  };
  S.addUnit = function (st, opts = {}) {
    const units = st.army.units;
    if (units.length >= S.maxUnits(st)) return { ok: false, reason: '部曲已满，须先整编或遣散。' };
    const available = S.armyCapacity(st) - S.allTroops(st);
    if (available <= 0) return { ok: false, reason: '官身所限，已无法再统更多兵马。' };
    const size = Math.min(opts.size || 20, available);
    if (size <= 0) return { ok: false, reason: '兵力已至上限。' };
    const unit = S.makeUnit(st, { ...opts, size });
    st.army.units.push(unit);
    S.addLog(st, `【军府】${unit.name}成军，共 ${U.fmtInt(unit.size)} 人。`, 'army');
    S.updateAmbition(st);
    return { ok: true, unit };
  };
  S.armorUpgradeCost = function (unit) {
    if (!unit) return 0;
    return Math.max(12, Math.round((unit.size || 0) * 0.8 + (unit.armor || 0) * 0.4));
  };

  S.isWeiBloc = function (st, factionId) {
    if (!factionId) return false;
    if (factionId === 'wei') return true;
    const faction = st.factions?.[factionId];
    return !!(faction && (faction.culture === 'wei' || factionId.startsWith('league_')));
  };

  S.isLiangBloc = function (st, factionId) {
    if (!factionId) return false;
    if (factionId === 'liang') return true;
    const faction = st.factions?.[factionId];
    return !!(faction && (faction.culture === 'liang' || factionId.startsWith('league_liang')));
  };

  S.puppetActive = function (st) {
    return !!(st.world?.puppetEmperor?.active && !st.world.puppetEmperor.broken);
  };

  S.puppetRealm = function (st) {
    return st.world?.puppetEmperor?.realm || 'wei';
  };

  S.puppetRealmLabel = function (st) {
    return S.puppetRealm(st) === 'liang' ? '梁' : '魏';
  };

  S.isPuppetBloc = function (st, factionId) {
    return S.puppetRealm(st) === 'liang' ? S.isLiangBloc(st, factionId) : S.isWeiBloc(st, factionId);
  };

  S.isBlocForRealm = function (st, realm, factionId) {
    return realm === 'liang' ? S.isLiangBloc(st, factionId) : S.isWeiBloc(st, factionId);
  };

  S.availablePuppetSeats = function (st) {
    return [
      { id: 'luoyang', name: '洛阳', realm: 'wei', label: '北魏', names: ['元氏宗室', '元钊', '元子攸', '元修'] },
      { id: 'jiankang', name: '建康', realm: 'liang', label: '梁', names: ['萧氏宗室', '萧纲', '萧绎', '萧纪'] },
    ].filter((seat) => {
      const city = S.getCity(st, seat.id);
      return city && (city.faction === 'player' || city.governor === 'player');
    });
  };

  S.canInstallPuppet = function (st) {
    const reasons = [];
    if (st.player.faction !== 'player') reasons.push('须先据城自立');
    if (st.player.empire) reasons.push('你已称帝，无须再立傀儡');
    if (S.puppetActive(st)) reasons.push('你已奉傀儡皇帝');
    const seats = S.availablePuppetSeats(st);
    if (!seats.length) reasons.push('须先占据洛阳或建康');
    return { ok: reasons.length === 0, reasons, seats };
  };

  S.installPuppet = function (st, puppetName, seatId) {
    const check = S.canInstallPuppet(st);
    if (!check.ok) return { ok: false, reason: check.reasons.join('；') };
    const seat = check.seats.find((s) => s.id === seatId) || check.seats[0];
    if (!seat) return { ok: false, reason: '须先占据洛阳或建康' };
    const fallbackName = seat.realm === 'liang' ? '萧氏宗室' : '元氏宗室';
    const name = S.normalizeDynastyName(puppetName, fallbackName);
    st.world.puppetEmperor = {
      active: true,
      broken: false,
      name,
      seatId: seat.id,
      seatName: seat.name,
      realm: seat.realm,
      realmLabel: seat.label,
      installedDay: S.dayIndex(st),
      edicts: 0,
      lastEdictDay: -999,
    };
    st.world.wars = (st.world.wars || []).filter((w) => {
      const playerVsBloc = (w[0] === 'player' && S.isBlocForRealm(st, seat.realm, w[1]))
        || (w[1] === 'player' && S.isBlocForRealm(st, seat.realm, w[0]));
      return !playerVsBloc;
    });
    S.addLog(st, `【奉迎】你在${seat.name}奉${name}为帝，以${seat.label}天子名义号令旧臣。`, 'major');
    S.addChronicle(st, `${st.player.name}奉${name}为傀儡皇帝，据${seat.name}。`, 'puppet');
    S.addWorldLog(st, `【奉迎】${st.player.name}在${seat.name}奉${name}为帝，${seat.label}旧臣暂息兵戈。`);
    S.updateAmbition(st);
    return { ok: true, name, seatId: seat.id, realm: seat.realm };
  };

  S.canIssueEdict = function (st, cityId) {
    const reasons = [];
    if (!S.puppetActive(st)) reasons.push('尚未奉傀儡皇帝');
    const city = S.getCity(st, cityId);
    if (!city) reasons.push('没有这座城');
    else {
      if (!S.isPuppetBloc(st, city.faction)) reasons.push(`此城不奉${S.puppetRealmLabel(st)}正朔`);
      if (city.faction === 'player' || city.governor === 'player') reasons.push('此城已在你治下');
      if (!st.knownCities.includes(city.id)) reasons.push('尚未探明此城');
    }
    if ((st.world.puppetEmperor?.edicts || 0) > 0
      && S.dayIndex(st) - (st.world.puppetEmperor.lastEdictDay ?? -999) < 20) {
      reasons.push('圣旨须隔二十日再下');
    }
    if (st.resources.silver < 40) reasons.push('需银 40 两');
    return { ok: reasons.length === 0, reasons, city };
  };

  S.edictChance = function (st, city) {
    if (!city) return 0;
    return U.clamp(Math.round(
      30 + (city.support || 0) * 0.42 + (city.gentryRelation || 0) * 0.28
      + (st.player.fame || 0) * 0.18 - (city.wall || 0) * 0.12
      + (S.puppetActive(st) ? 8 : 0)
    ), 8, 94);
  };

  S.ensureAntiPuppetFaction = function (st, city) {
    let faction = st.factions.anti_puppet;
    if (!faction) {
      faction = {
        id: 'anti_puppet', name: '讨逆军', short: '讨', seal: '讨',
        color: '#b84c3c', deep: '#6d2d24', capital: city.id,
        ruler: '讨逆诸将', liege: '讨逆诸将', court: '讨逆军大营',
        desc: '不愿奉傀儡天子的旧将，拥兵讨伐挟天子者。',
        starter: '讨逆军', join: { rank: 2, troops: 420, silver: 40, grain: 35, unitType: '步', title: '讨逆司马', minFame: 10 },
        hidden: false, active: true, culture: 'rebel',
      };
      st.factions.anti_puppet = faction;
      if (!st.world.activeFactions.includes('anti_puppet')) st.world.activeFactions.push('anti_puppet');
    }
    if (faction.capital && !S.getCity(st, faction.capital)) faction.capital = city.id;
    return faction;
  };

  S.issueEdicts = function (st, cityIds) {
    const ids = [...new Set((cityIds || []).filter(Boolean))];
    if (!ids.length) return { ok: false, reason: '未选择要下诏的城池。' };
    const firstCheck = S.canIssueEdict(st, ids[0]);
    if (!firstCheck.ok) return { ok: false, reason: firstCheck.reasons.join('；') };
    const checks = ids.map((id) => S.canIssueEdict(st, id));
    const bad = checks.find((c) => !c.ok);
    if (bad) return { ok: false, reason: bad.reasons.join('；') };
    const cost = ids.length * 40;
    if (st.resources.silver < cost) return { ok: false, reason: `一次下诏 ${ids.length} 城需银 ${cost} 两。` };
    st.resources.silver -= cost;
    st.stats.moneySpent += cost;
    st.world.puppetEmperor.edicts = (st.world.puppetEmperor.edicts || 0) + ids.length;
    st.world.puppetEmperor.lastEdictDay = S.dayIndex(st);
    const results = [];
    ids.forEach((cityId) => {
      const city = S.getCity(st, cityId);
      if (!city) return;
      const chance = S.edictChance(st, city);
      const success = U.chance(chance);
      if (success) {
        S.setCityFaction(st, city.id, 'player');
        city.governor = 'player';
        city.support = U.clamp(city.support + 4, 0, 100);
        city.morale = U.clamp(city.morale + 3, 0, 100);
        if (city.seat) S.triggerCommanderySurrender(st, city);
        S.addLog(st, `【圣旨】${city.name}奉诏归顺，开城迎入王师。`, 'major');
        S.addChronicle(st, `${city.name}奉傀儡天子诏归顺。`, 'edict');
        S.addWorldLog(st, `【圣旨】${city.name}奉诏归顺${st.player.name}。`);
      } else {
        city.support = U.clamp(city.support - 4, 0, 100);
        city.morale = U.clamp(city.morale + 5, 0, 100);
        S.addLog(st, `【圣旨】${city.name}守将斥诏书为伪，闭门拒命。`, 'danger');
        S.addWorldLog(st, `【抗旨】${city.name}拒奉${st.world.puppetEmperor.name}诏书。`);
      }
      results.push({ city, chance, success });
    });
    // 挟天子以令诸侯，也会逼反不愿奉诏的旧将。
    const rebels = [];
    const rebelPool = st.cities.filter((c) => !ids.includes(c.id)
      && S.isPuppetBloc(st, c.faction)
      && c.faction !== 'player'
      && c.governor !== 'player');
    const rebelCount = Math.min(2, 1 + Math.floor((ids.length - 1) / 3));
    for (let i = 0; i < rebelCount && rebelPool.length; i++) {
      const rebel = U.weightedPick(rebelPool, (c) => (c.support < 45 ? 2.2 : 1));
      const idx = rebelPool.findIndex((c) => c.id === rebel.id);
      if (idx >= 0) rebelPool.splice(idx, 1);
      const faction = S.ensureAntiPuppetFaction(st, rebel);
      S.setCityFaction(st, rebel.id, faction.id);
      rebel.garrison = Math.max(600, Math.round(rebel.garrison * 0.9 + 250));
      rebel.morale = U.clamp(rebel.morale + 5, 0, 100);
      S.declareWar(st, faction.id, 'player', `${faction.name}以讨伐挟天子者为名，与${st.player.name}开战。`);
      S.addLog(st, `【逼反】${rebel.name}守将拒奉伪诏，拥兵自立为讨逆军。`, 'danger');
      S.addWorldLog(st, `【讨逆】${rebel.name}举兵讨伐${st.player.name}，旧将观望。`);
      rebels.push(rebel);
    }
    return { ok: true, results, rebels, cost, count: ids.length };
  };

  S.issueEdict = function (st, cityId) {
    const batch = S.issueEdicts(st, [cityId]);
    if (!batch.ok) return batch;
    const first = batch.results[0] || {};
    return {
      ok: true,
      success: !!first.success,
      chance: first.chance || 0,
      city: first.city,
      rebel: batch.rebels[0] || null,
      results: batch.results,
      rebels: batch.rebels,
    };
  };

  S.armorAttackMultiplier = function (armor) {
    return 1 + U.clamp(armor || 0, 0, 100) / 185;
  };

  S.armorDefenseMultiplier = function (armor) {
    return 1 + U.clamp(armor || 0, 0, 100) / 145;
  };

  S.upgradeUnitArmor = function (st, unitId) {
    const unit = st.army.units.find((u) => u.id === unitId);
    if (!unit) return { ok: false, reason: '军中无此部曲。' };
    if ((unit.armor || 0) >= 95) return { ok: false, reason: '此部甲胄已至极限。' };
    const cost = S.armorUpgradeCost(unit);
    if (st.resources.silver < cost) return { ok: false, reason: `打造甲胄需银 ${cost} 两。` };
    st.resources.silver -= cost;
    st.stats.moneySpent += cost;
    const before = unit.armor || 0;
    unit.armor = U.clamp(before + 5, 0, 95);
    S.addLog(st, `【甲胄】${unit.name}披甲率 ${before}% → ${unit.armor}%，耗银 ${cost} 两。`, 'army');
    return { ok: true, unit, cost, before, after: unit.armor, gain: unit.armor - before };
  };

  S.armyArmor = function (st) {
    const units = (st.army?.units || []).filter((u) => u.size > 0);
    const total = units.reduce((n, u) => n + u.size, 0);
    if (!total) return 0;
    return Math.round(units.reduce((n, u) => n + (u.armor || 0) * u.size, 0) / total);
  };

  S.allArmyUnits = function (st) {
    const units = [...(st.army?.units || [])];
    (st.detachments || []).forEach((d) => units.push(...(d.units || [])));
    return units.filter((u) => u && u.size > 0);
  };

  S.armyArmorUpgradeQuote = function (st) {
    const units = S.allArmyUnits(st).filter((u) => (u.armor || 0) < 95);
    const troops = units.reduce((n, u) => n + u.size, 0);
    const cost = units.reduce((n, u) => n + S.armorUpgradeCost(u), 0);
    return { ok: units.length > 0, units, troops, cost, count: units.length };
  };

  S.upgradeArmyArmor = function (st) {
    const quote = S.armyArmorUpgradeQuote(st);
    if (!quote.ok) return { ok: false, reason: '全军甲胄已至极限。' };
    if (st.resources.silver < quote.cost) return { ok: false, reason: `全军补甲需银 ${quote.cost} 两。` };
    st.resources.silver -= quote.cost;
    st.stats.moneySpent += quote.cost;
    quote.units.forEach((u) => { u.armor = U.clamp((u.armor || 0) + 5, 0, 95); });
    S.addLog(st, `【甲胄】全军 ${quote.troops} 人一次补甲，披甲率 +5%，耗银 ${quote.cost} 两。`, 'army');
    return { ok: true, cost: quote.cost, troops: quote.troops, count: quote.count };
  };

  S.removeUnit = function (st, unitId) {
    st.army.units = st.army.units.filter((u) => u.id !== unitId);
  };
  S.adjustUnitLoyalty = function (st, delta, opts = {}) {
    let total = 0;
    st.army.units.forEach((u) => {
      if (opts.unitId && u.id !== opts.unitId) return;
      const before = u.loyalty;
      u.loyalty = U.clamp(u.loyalty + delta, 0, 100);
      total += u.loyalty - before;
    });
    return total;
  };
  S.adjustUnitMorale = function (st, delta) {
    st.army.units.forEach((u) => {
      u.morale = U.clamp((u.morale || 50) + delta, 0, 100);
    });
  };
  S.payBonus = function (st, amount) {
    if (st.resources.silver < amount) return { ok: false, reason: '银钱不足。' };
    if (!st.army.units.length) return { ok: false, reason: '你没有可赏的部曲。' };
    st.resources.silver -= amount;
    st.stats.moneySpent += amount;
    const gain = U.clamp(Math.round(4 + amount / Math.max(30, S.totalTroops(st) / 8)), 3, 18);
    S.adjustUnitLoyalty(st, gain);
    st.army.arrears = Math.max(0, st.army.arrears - 1);
    st.army.lastPayDay = S.dayIndex(st);
    S.addLog(st, `【犒赏】你在营中散发 ${amount} 两银，部曲忠心 +${gain}。`, 'army');
    return { ok: true, gain };
  };
  S.desertionCheck = function (st) {
    const reports = [];
    st.army.units.forEach((u) => {
      if (u.size <= 0) return;
      if (u.loyalty < 24 && U.chance((24 - u.loyalty) * 1.2)) {
        const lost = Math.max(1, Math.round(u.size * U.rand(0.08, 0.22)));
        u.size -= lost;
        u.morale = U.clamp(u.morale - 8, 0, 100);
        reports.push(`${u.name}有 ${lost} 人趁夜逃散。`);
      } else if (u.loyalty < 12 && U.chance(30)) {
        const lost = u.size;
        u.size = 0;
        reports.push(`${u.name}哗变散去，部曲不再听命。`);
      }
    });
    st.army.units = st.army.units.filter((u) => u.size > 0);
    reports.forEach((r) => S.addLog(st, `【军变】${r}`, 'danger'));
    return reports;
  };

  /* ------------------------------------------------------------------ */
  /* 势力、领地                                                         */
  /* ------------------------------------------------------------------ */
  S.isAtWar = function (st, a, b) {
    if (!a || !b) return false;
    if (a === b) return false;
    if (S.puppetActive(st)) {
      const playerVsBloc = (a === 'player' && S.isPuppetBloc(st, b))
        || (b === 'player' && S.isPuppetBloc(st, a));
      if (playerVsBloc) return false;
    }
    return st.world.wars.some((w) => (w[0] === a && w[1] === b) || (w[1] === a && w[0] === b));
  };
  S.warAuthorization = function (st, targetFaction) {
    if (!targetFaction) return { ok: false, reason: '没有可宣战的目标。' };
    if (targetFaction === st.player.faction) return { ok: false, reason: '不能向自己的势力宣战。' };
    if (S.isAtWar(st, st.player.faction, targetFaction)) return { ok: true, already: true };
    if (!st.court.liege) return { ok: true, independent: true };
    const courtFaction = st.court.liegeFaction || st.player.faction;
    if (!courtFaction) return { ok: false, reason: '你尚未归入任何势力。' };
    const favorNeed = 10;
    const meritNeed = 6;
    if (st.court.favor < favorNeed) {
      return { ok: false, reason: `主上尚未认可此战（恩宠 ${Math.round(st.court.favor)} / ${favorNeed}）。` };
    }
    if (st.player.merit < meritNeed) {
      return { ok: false, reason: `你的军功不足以请战（军功 ${st.player.merit} / ${meritNeed}）。` };
    }
    return { ok: true, court: true, favorCost: 4, suspicionCost: 1, courtFaction };
  };

  S.declareWarByPlayer = function (st, targetFaction) {
    const auth = S.warAuthorization(st, targetFaction);
    if (!auth.ok) return auth;
    if (auth.already) return { ok: true, already: true };
    if (auth.court) {
      st.court.favor = U.clamp(st.court.favor - auth.favorCost, 0, 100);
      st.court.suspicion = U.clamp(st.court.suspicion + auth.suspicionCost, 0, 100);
      S.addLog(st, `【请战】主上认可了对${S.faction(st, targetFaction)?.name || targetFaction}用兵。`, 'court');
    }
    const declared = S.declareWar(st, st.player.faction, targetFaction,
      `${S.playerFactionName(st)}向${S.faction(st, targetFaction)?.name || targetFaction}宣战。`);
    return { ok: declared, auth };
  };

  S.declareWar = function (st, a, b, reason = '') {
    if (!a || !b || a === b) return false;
    const playerVsBloc = (a === 'player' && S.isPuppetBloc(st, b))
      || (b === 'player' && S.isPuppetBloc(st, a));
    if (S.puppetActive(st) && playerVsBloc) {
      st.world.puppetEmperor.active = false;
      st.world.puppetEmperor.broken = true;
      S.addWorldLog(st, '【奉迎破裂】你向奉傀儡天子的旧臣动兵，诏书再也压不住刀兵。');
      S.addLog(st, '【破裂】你向奉傀儡皇帝的势力动兵，奉迎之局就此破裂。', 'danger');
    }
    if (S.isAtWar(st, a, b)) return false;
    st.world.wars.push([a, b]);
    const fa = S.faction(st, a);
    const fb = S.faction(st, b);
    const text = reason || `${fa ? fa.name : a}与${fb ? fb.name : b}交兵。`;
    S.addWorldLog(st, `【战端】${text}`);
    U.bus.emit('war', { st, a, b });
    return true;
  };
  S.checkCapitalFall = function (st, city, oldFaction, newFaction) {
    if (!city || !newFaction || oldFaction === newFaction) return [];
    const original = st.world.capitalOriginal?.[city.id];
    if (!original || newFaction === original || st.world.capitalFall?.[city.id]) return [];
    st.world.capitalFall = st.world.capitalFall || {};
    st.world.capitalFall[city.id] = { day: S.dayIndex(st), oldFaction, newFaction };
    const templates = BW.LEAGUE_TEMPLATES?.[city.id] || [];
    const created = [];
    const createdIds = [];
    templates.forEach((tpl) => {
      if (st.factions[tpl.id]?.active) return;
      const pool = st.cities.filter((c) => tpl.regions.includes(c.region)
        && c.id !== city.id
        && c.faction !== newFaction
        && c.faction !== 'player'
        && c.governor !== 'player');
      if (!pool.length) return;
      const cap = pool.find((c) => c.id === tpl.capital) || pool[0];
      const faction = U.deepClone(tpl);
      faction.active = true;
      faction.hidden = false;
      faction.capital = cap.id;
      faction.ruler = tpl.leader;
      faction.liege = tpl.leader;
      faction.league = true;
      faction.culture = 'wei';
      faction.goal = { type: 'restore', target: newFaction, capitalId: city.id };
      st.factions[faction.id] = faction;
      if (!st.world.activeFactions.includes(faction.id)) st.world.activeFactions.push(faction.id);
      const chosen = [cap];
      pool.forEach((c) => {
        if (chosen.length >= 3) return;
        if (chosen.some((x) => x.id === c.id)) return;
        chosen.push(c);
      });
      chosen.forEach((c) => {
        S.setCityFaction(st, c.id, faction.id);
        c.garrison = Math.max(c.garrison, 600 + (c.population || 0) * 0.02);
        c.support = U.clamp(c.support - 2, 0, 100);
      });
      S.declareWar(st, faction.id, newFaction, `${faction.name}以复${city.name}为名，与${S.faction(st, newFaction)?.name || newFaction}开战。`);
      st.world.coalitions.push({
        factionId: faction.id,
        targetFaction: newFaction,
        capitalId: city.id,
        createdDay: S.dayIndex(st),
      });
      created.push(faction);
      createdIds.push(faction.name);
      S.addChronicle(st, `${faction.name}据${cap.name}自立，首要之务是逐出占据${city.name}的势力。`, 'major');
    });
    if (created.length) {
      // 一部分城池在恐慌中直接投靠占据都城的强权（只限受波及区域）。
      const affectedRegions = U.uniq([...(templates.flatMap((t) => t.regions || [])), city.region]);
      const defectPool = st.cities.filter((c) => c.faction !== newFaction
        && c.faction !== 'player'
        && c.governor !== 'player'
        && c.id !== city.id
        && !['luoyang', 'jiankang'].includes(c.id)
        && affectedRegions.includes(c.region)
        && !created.some((f) => c.faction === f.id));
      if (defectPool.length && U.chance(68)) {
        const defector = U.weightedPick(defectPool, (c) => (c.support < 42 ? 2.4 : 1));
        S.setCityFaction(st, defector.id, newFaction);
        defector.support = U.clamp(defector.support - 5, 0, 100);
        S.addWorldLog(st, `【传檄】${defector.name}开城归附${S.faction(st, newFaction)?.name || newFaction}，地方豪族争相献册。`);
      }
      S.addWorldLog(st, `【鼎沸】${city.name}陷落。${createdIds.join('、')}等地方军团抱团自立，共讨占据旧都的${S.faction(st, newFaction)?.name || newFaction}。`);
      S.addLog(st, `【天下】${city.name}失守后，${createdIds.join('、')}在各地自立，天下进入诸侯割据之势。`, 'major');
    }
    return created;
  };

  S.makePeace = function (st, a, b) {
    st.world.wars = st.world.wars.filter((w) => !((w[0] === a && w[1] === b) || (w[1] === a && w[0] === b)));
    S.addWorldLog(st, `【和议】${S.faction(st, a)?.name || a}与${S.faction(st, b)?.name || b}暂息兵戈。`);
  };
  S.factionCities = function (st, factionId) {
    return st.cities.filter((c) => c.faction === factionId);
  };
  S.factionStats = function (st, factionId) {
    const cities = S.factionCities(st, factionId);
    const pop = U.sum(cities, (c) => c.population);
    const troops = U.sum(cities, (c) => c.garrison);
    const grain = U.sum(cities, (c) => c.granary);
    let power = U.sum(cities, (c) => c.garrison * 1 + c.population * 0.03 + c.granary * 0.01 + c.wall * 5);
    if (factionId === st.player.faction) power += S.totalTroops(st) * 1.5;
    else power *= 1.25;
    const faction = S.faction(st, factionId);
    if (faction?.boss) power *= faction.powerMult || 1.5;
    return {
      cities: cities.length,
      population: Math.round(pop),
      troops: Math.round(troops + (factionId === st.player.faction ? S.totalTroops(st) : 0)),
      grain: Math.round(grain),
      power: Math.round(power),
      faction,
      boss: !!faction?.boss,
      leaderStats: faction?.rulerStats || null,
    };
  };
  S.factionPower = function (st, factionId) {
    return S.factionStats(st, factionId).power;
  };
  S.playerFactionStats = function (st) {
    return S.factionStats(st, st.player.faction);
  };
  S.factionRanking = function (st) {
    return st.world.activeFactions
      .filter((id) => id !== 'player' || st.player.faction === 'player')
      .map((id) => ({ id, ...S.factionStats(st, id) }))
      .sort((a, b) => b.power - a.power);
  };
  S.territories = function (st) {
    return st.cities.filter((c) => c.faction === 'player' || c.governor === 'player');
  };
  S.territoryAdminBonus = function (st) {
    const count = S.territories(st).length;
    if (!count) return 0;
    return Math.round(count * 0.8 + Math.max(0, count - 5) * 0.35);
  };

  S.cityBanditSecurity = function (st, city) {
    if (!city) return 1;
    const info = S.banditInfo(st, city.region);
    const cleared = info.cleared || 0;
    const remaining = info.remaining || 0;
    return 1 + cleared * 0.06 + (info.total > 0 && remaining <= 0 ? 0.12 : 0);
  };

  S.TUNTIAN_LIMIT = 5;
  S.canTuntian = function (st, city) {
    if (!city) return { ok: false, used: 0, reason: '没有这座城。' };
    const used = city.tuntianCount || 0;
    if (used >= S.TUNTIAN_LIMIT) {
      return { ok: false, used, reason: `此城屯田已达 ${S.TUNTIAN_LIMIT} 次上限。` };
    }
    if (city.grainOutput >= S.maxFarmOutput(city)) {
      return { ok: false, used, reason: '田亩已至上田上限。' };
    }
    return { ok: true, used, limit: S.TUNTIAN_LIMIT, reason: '' };
  };

  S.cityFiscalIncome = function (st, city) {
    if (!city) return 0;
    const levelMult = {
      都: 1.4, 州: 1.25, 郡: 1.1, 县: 0.85, 镇: 0.75, 关: 0.6, 牙帐: 0.5,
    }[city.level] || 0.9;
    const base = (city.population / 1000) * (city.support / 100) * 0.55;
    return Math.max(0, Math.round(base * levelMult * S.cityBanditSecurity(st, city)));
  };

  S.cityPurchasePrice = function (st, city) {
    if (!city) return 0;
    const levelMult = {
      都: 2.6, 州: 1.9, 郡: 1.3, 县: 0.8, 镇: 1.0, 关: 0.9, 牙帐: 0.6,
    }[city.level] || 1;
    const size = (city.population || 0) * 0.012
      + (city.garrison || 0) * 0.12
      + (city.wall || 0) * 6
      + (city.grainOutput || 0) * 0.02
      + 60;
    return Math.round(size * levelMult * (1 + (city.support || 0) / 300));
  };

  S.canBuyCity = function (st, city) {
    if (!st || !city) return { ok: false, price: 0, reason: '没有这座城。' };
    if (!S.territories(st).length) {
      return { ok: false, price: 0, reason: '先有一座自领城池，才能以钱粮买通别家。' };
    }
    if (city.faction === st.player.faction || city.governor === 'player') {
      return { ok: false, price: 0, reason: '这已是你的城池。' };
    }
    const target = S.faction(st, city.faction);
    if (!target || !target.active) return { ok: false, price: 0, reason: '对方已无势力可谈。' };
    if (target.rebel) return { ok: false, price: 0, reason: '叛军只认刀兵，不认银钱。' };
    if (target.capital === city.id) return { ok: false, price: 0, reason: '都城不会出售。' };
    if (city.siege) return { ok: false, price: 0, reason: '此城正在围城中，无法谈判。' };
    if (!st.knownCities.includes(city.id)) return { ok: false, price: 0, reason: '尚未探明此城。' };
    if (S.isAtWar(st, st.player.faction, city.faction)) {
      return { ok: false, price: 0, reason: '交战之中，对方不会献城。' };
    }
    if (!S.isNearFactionTerritory(st, city.id)) {
      return { ok: false, price: 0, reason: '只能买与本势力接壤的城池。' };
    }
    const price = S.cityPurchasePrice(st, city);
    if (st.resources.silver < price) {
      return { ok: false, price, reason: `需银 ${price} 两，府库不足。` };
    }
    return { ok: true, price, city, target };
  };

  S.buyCity = function (st, cityId) {
    const city = S.getCity(st, cityId);
    const check = S.canBuyCity(st, city);
    if (!check.ok) return check;
    const oldFaction = city.faction;
    st.resources.silver -= check.price;
    st.stats.moneySpent += check.price;
    S.setCityFaction(st, city.id, st.player.faction);
    city.governor = 'player';
    city.generalGovernorId = null;
    city.purchasedFrom = oldFaction;
    S.addLog(st, `【购城】你以 ${check.price} 两向${check.target.name}买下${city.name}，自领其地。`, 'city');
    S.addChronicle(st, `以银 ${check.price} 两购得${city.name}。`, 'city');
    S.addWorldLog(st, `【购城】${st.player.name}以银 ${check.price} 两买下${city.name}。`);
    return { ok: true, city, price: check.price, oldFaction };
  };

  S.territoryStats = function (st) {
    const cities = S.territories(st);
    return {
      cities: cities.length,
      population: Math.round(U.sum(cities, (c) => c.population)),
      households: Math.round(U.sum(cities, (c) => c.households)),
      ablebodied: Math.round(U.sum(cities, (c) => c.ablebodied)),
      gentry: Math.round(U.sum(cities, (c) => c.gentry)),
      clans: U.uniq(cities.flatMap((c) => c.gentryClans || [])).slice(0, 14),
      grainOutput: Math.round(U.sum(cities, (c) => c.grainOutput)),
      monthlyTax: Math.round(U.sum(cities, (c) => S.cityFiscalIncome(st, c))),
      granary: Math.round(U.sum(cities, (c) => c.granary)),
      garrison: Math.round(U.sum(cities, (c) => c.garrison)),
      support: Math.round(U.avg(cities, (c) => c.support)),
      cityList: cities,
    };
  };
  S.factionDestroyed = function (st, factionId, city) {
    if (!st || !factionId) return null;
    if (st.cities.some((c) => c.faction === factionId)) return null;
    const faction = S.faction(st, factionId);
    if (!faction || faction.destroyedDay != null) return null;
    faction.active = false;
    faction.destroyedDay = S.dayIndex(st);
    st.world.activeFactions = (st.world.activeFactions || []).filter((id) => id !== factionId);
    const entry = {
      id: factionId,
      name: faction.name || factionId,
      seal: faction.seal || (faction.name || '?').slice(0, 1),
      color: faction.color || '#8a7660',
      day: faction.destroyedDay,
      date: S.dateText(st),
      city: city?.name || '',
    };
    st.world.factionFallQueue = st.world.factionFallQueue || [];
    st.world.factionFallQueue.push(entry);
    st.world.lastFactionFall = entry;
    S.addWorldLog(st, `【国灭】${entry.name}失尽城池，旗号就此断绝。`);
    S.addChronicle(st, `${entry.name}亡。`, 'major');
    U.bus.emit('factionDestroyed', { st, faction, city, entry });
    return entry;
  };

  S.checkUnification = function (st) {
    if (!st || st.world.unified) return false;
    const all = st.cities.length;
    if (!all) return false;
    const owned = st.cities.filter((c) => c.faction === 'player' || c.governor === 'player').length;
    if (owned < all) return false;
    st.world.unified = true;
    st.world.unifiedDay = S.dayIndex(st);
    st.story.flags = st.story.flags || {};
    st.story.flags.unified = true;
    st.ui.unificationShown = false;
    S.addWorldLog(st, '【一统】天下城池尽入你手，海内一统。');
    S.addChronicle(st, '天下归一，海内一统。', 'major');
    S.remember(st, '你走到了天下的尽头：所有城池都插上了你的旗。');
    U.bus.emit('unified', { st });
    return true;
  };

  S.setCityFaction = function (st, cityId, factionId) {
    const city = S.getCity(st, cityId);
    if (!city) return false;
    const old = city.faction;
    city.faction = factionId;
    city.commanderName = null;
    city.commanderSuspicion = null;
    city.commanderLoyalty = null;
    S.activateFaction(st, factionId);
    if (factionId === 'player') {
      city.governor = 'player';
    } else if (old === 'player' || (city.governor === 'player' && factionId !== 'player')) {
      city.governor = null;
    }
    S.addChronicle(st, `${city.name}易帜，归${S.faction(st, factionId)?.name || factionId}。`, 'map');
    U.bus.emit('cityChanged', { st, city, oldFaction: old });
    S.checkCapitalFall(st, city, old, factionId);
    if (old === 'erzhu') S.checkErzhuCollapse(st, city.id);
    S.checkFactionSeatFall(st, city, old, factionId);
    S.factionDestroyed(st, old, city);
    S.checkUnification(st);
    if (st.locationId === city.id && factionId !== st.player.faction) {
      S.escapePlayerToNearestBorder(st, city);
    }
    return true;
  };
  S.activateFaction = function (st, factionId) {
    const f = S.faction(st, factionId);
    if (!f) return;
    f.active = true;
    f.hidden = false;
    if (!st.world.activeFactions.includes(factionId)) st.world.activeFactions.push(factionId);
    if (f.capital) {
      const city = S.getCity(st, f.capital);
      if (city && !st.knownCities.includes(city.id)) {
        S.revealCities(st, [city.id], { silent: true });
      }
    }
  };

  S.ensureFactionWarlords = function (st, factionId) {
    const faction = S.faction(st, factionId);
    if (!faction || !faction.active || factionId === 'player') return [];
    const cities = S.factionCities(st, factionId);
    if (!cities.length) return [];
    const groups = new Map();
    cities.forEach((city) => {
      const province = city.province || city.region || '边地';
      if (!groups.has(province)) groups.set(province, []);
      groups.get(province).push(city);
    });
    const provinces = [...groups.keys()];
    const sameProvinces = Array.isArray(faction.warlords)
      && faction.warlords.length === provinces.length
      && faction.warlords.every((w) => w.province && groups.has(w.province));
    if (!sameProvinces) {
      const used = new Set();
      faction.warlords = provinces.map((province, i) => {
        const sample = groups.get(province)[0];
        const commander = S.cityCommander(st, sample);
        let name = commander?.name || `部帅${i + 1}`;
        if (used.has(name)) name = `${name}${i + 1}`;
        used.add(name);
        return {
          id: `warlord_${factionId}_${i + 1}`,
          name,
          title: `${province}军阀`,
          province,
          factionId,
          color: faction.color,
          cities: [],
        };
      });
    }
    const byProvince = new Map(faction.warlords.map((w) => [w.province, w]));
    cities.forEach((city) => {
      S.cityCommander(st, city);
      const province = city.province || city.region || '边地';
      const w = byProvince.get(province) || faction.warlords[0];
      city.warlordId = w ? w.id : null;
    });
    faction.warlords.forEach((w) => {
      w.cities = cities.filter((c) => c.warlordId === w.id).map((c) => c.id);
    });
    return faction.warlords;
  };

  S.factionWarlords = function (st, factionId) {
    const faction = S.faction(st, factionId);
    if (!faction) return [];
    if (factionId === 'player') {
      return S.territories(st).map((city) => {
        const commander = S.cityCommander(st, city);
        return {
          id: `city_${city.id}`,
          name: commander?.name || city.name,
          title: '城守',
          factionId: 'player',
          cities: [city.id],
          cityCount: 1,
        };
      }).sort((a, b) => a.name.localeCompare(b.name));
    }
    const list = S.ensureFactionWarlords(st, factionId);
    return list.map((w) => ({
      ...w,
      cityCount: (w.cities || []).length,
      power: Math.round(U.sum((w.cities || []).map((id) => S.getCity(st, id)).filter(Boolean),
        (c) => c.garrison + c.wall * 4 + c.population * 0.01)),
    })).sort((a, b) => b.cityCount - a.cityCount || b.power - a.power);
  };

  S.allFactionWarlords = function (st) {
    const rows = [];
    (st.world.activeFactions || []).forEach((id) => {
      const f = S.faction(st, id);
      if (!f || !f.active) return;
      S.factionWarlords(st, id).forEach((w) => rows.push({ ...w, factionName: f.name }));
    });
    return rows.sort((a, b) => b.cityCount - a.cityCount || b.power - a.power);
  };

  S.cityWarlord = function (st, city) {
    if (!city || city.faction === 'player') return null;
    const warlords = S.factionWarlords(st, city.faction);
    return warlords.find((w) => (w.cities || []).includes(city.id)) || null;
  };

  S.canAssignCityGovernor = function (st, city) {
    if (!st || !city) return { ok: false, reason: '没有这座城。' };
    if (!S.isIndependentFaction(st)) return { ok: false, reason: '只有自立势力可以自行任命城守。' };
    if (!S.factionControlsCity(st, city.id)) return { ok: false, reason: '这不是你的城池。' };
    if (city.siege) return { ok: false, reason: '围城中不能换将。' };
    if (!(st.generals || []).length) return { ok: false, reason: '麾下还没有可用的将领。' };
    return { ok: true };
  };

  S.assignCityGovernor = function (st, cityId, generalId) {
    const city = S.getCity(st, cityId);
    const check = S.canAssignCityGovernor(st, city);
    if (!check.ok) return check;
    if (!generalId) {
      city.generalGovernorId = null;
      city.commanderName = st.player.name;
      city.commanderTitle = '亲镇';
      return { ok: true, general: null };
    }
    const general = (st.generals || []).find((g) => g.id === generalId);
    if (!general) return { ok: false, reason: '军中无此将。' };
    st.cities.forEach((c) => {
      if (c.generalGovernorId === generalId) c.generalGovernorId = null;
    });
    city.generalGovernorId = generalId;
    city.commanderName = general.name;
    city.commanderTitle = '城守';
    general.assignedCity = city.id;
    return { ok: true, general };
  };

  S.isFactionSeat = function (st, city, factionId) {
    const faction = S.faction(st, factionId);
    if (!faction || !city) return false;
    if (faction.capital === city.id) return true;
    return !faction.capital && city.seat;
  };

  S.splitFactionWarlords = function (st, oldFactionId, capturedCity) {
    const old = S.faction(st, oldFactionId);
    if (!old || oldFactionId === 'player') return [];
    if (oldFactionId === 'erzhu' && st.world.erzhuSplit) return [];
    if (old.successorWarlord) return [];
    const remaining = st.cities.filter((c) => c.faction === oldFactionId && c.governor !== 'player');
    const warlords = S.ensureFactionWarlords(st, oldFactionId);
    // 以州为基本单位：只让最大的几个州成为独立军府，其余州并入最近的军府，
    // 避免洛阳一失守就裂出十几个一城小国。
    const groups = (warlords || []).map((w) => {
      const cities = st.cities.filter((c) => c.faction === oldFactionId
        && c.warlordId === w.id && c.governor !== 'player');
      const cx = U.avg(cities, (c) => c.lon || 0);
      const cy = U.avg(cities, (c) => c.lat || 0);
      return { w, cities, cx, cy };
    }).filter((g) => g.cities.length);
    groups.sort((a, b) => b.cities.length - a.cities.length
      || (b.w.cities?.length || 0) - (a.w.cities?.length || 0));
    const selected = groups.slice(0, 3).map((g) => ({ ...g, cities: [...g.cities] }));
    groups.slice(3).forEach((g) => {
      let best = selected[0];
      let bestDist = Infinity;
      selected.forEach((s) => {
        const d = Math.hypot((s.cx || 0) - (g.cx || 0), (s.cy || 0) - (g.cy || 0));
        if (d < bestDist) { bestDist = d; best = s; }
      });
      if (best) best.cities.push(...g.cities);
    });
    const created = [];
    selected.forEach((group, idx) => {
      const w = group.w;
      const cities = group.cities;
      if (!cities.length) return;
      const id = `warlord_${oldFactionId}_${idx + 1}`;
      if (st.factions[id] && st.factions[id].active) return;
      const f = {
        id,
        name: `${w.province || '边地'}军`,
        short: (w.province || w.name).slice(0, 2),
        seal: (w.province || w.name).slice(0, 1),
        color: old.color || '#8a6a45',
        deep: old.deep || '#4d3a27',
        capital: cities[0].id,
        ruler: w.name,
        liege: w.name,
        court: `${w.province || '边地'}军府`,
        desc: `${old.name}治所失守后，${w.name}以${w.province || '边地'}为核心，收拢附近州部自立。`,
        starter: '州部旧军',
        culture: old.culture || 'wei',
        rebel: !!old.rebel,
        successorWarlord: true,
        active: true,
        hidden: false,
        warlords: [],
        join: { rank: 2, troops: 260, silver: 20, grain: 15, unitType: '步', title: '军府都尉', minFame: 8 },
      };
      st.factions[id] = f;
      st.world.activeFactions.push(id);
      cities.forEach((city) => {
        city.faction = id;
        city.governor = null;
        city.warlordId = null;
        S.resetCityCommander(city);
      });
      S.declareWar(st, id, capturedCity?.faction || 'player', `${f.name}收拢${old.name}旧部，据${cities[0].name}自立。`);
      created.push(f);
    });
    if (!created.length && !remaining.length) return [];
    old.leaderDeadDay = S.dayIndex(st);
    old.active = false;
    st.world.activeFactions = (st.world.activeFactions || []).filter((id) => id !== oldFactionId);
    if (capturedCity) S.factionDestroyed(st, oldFactionId, capturedCity);
    S.addWorldLog(st, `【军阀】${old.name}治所失守，主帅战死，旧部裂为${created.map((f) => f.name).join('、') || '残部'}。`);
    S.addChronicle(st, `${old.name}主帅战死，麾下军阀自立。`, 'major');
    return created;
  };

  S.checkFactionSeatFall = function (st, city, oldFactionId, newFactionId) {
    if (!city || !oldFactionId || oldFactionId === newFactionId || oldFactionId === 'player') return null;
    const old = S.faction(st, oldFactionId);
    if (!old || !old.active || old.seatFallenDay != null) return null;
    if (old.successorWarlord) return null;
    if (!S.isFactionSeat(st, city, oldFactionId)) return null;
    old.seatFallenDay = S.dayIndex(st);
    const commander = S.cityCommander(st, city);
    const escaped = U.chance(U.clamp(8 + (commander?.loyalty || 50) * 0.32, 8, 46));
    if (escaped) {
      old.capitalEscapedDay = S.dayIndex(st);
      S.addWorldLog(st, `【突围】${old.name}主帅在${city.name}城破前率亲军突围，旧部未散。`);
      return { escaped: true };
    }
    old.leaderDeadDay = S.dayIndex(st);
    S.addWorldLog(st, `【主帅战死】${old.name}治所${city.name}失守，主帅${old.ruler || old.liege || ''}未能突围。`);
    S.splitFactionWarlords(st, oldFactionId, city);
    return { escaped: false };
  };

  S.ensureNorthernFactions = function (st) {
    const templates = {
      eastern_wei: {
        id: 'eastern_wei', name: '东魏', short: '东魏', seal: '东', color: '#b76a48', deep: '#6c3828',
        capital: 'yecheng', ruler: '孝静帝元善见', liege: '高欢', court: '邺城霸府',
        desc: '高欢挟孝静帝迁都邺城，据河北、河南与山东，与关中的西魏分庭抗礼。',
        starter: '东魏六镇兵', culture: 'wei', hidden: false, active: false,
        join: { rank: 2, troops: 420, silver: 50, grain: 40, unitType: '骑', title: '东魏都督', minFame: 10 },
      },
      western_wei: {
        id: 'western_wei', name: '西魏', short: '西魏', seal: '西', color: '#4d7182', deep: '#2b4451',
        capital: 'changan', ruler: '文帝元宝炬', liege: '宇文泰', court: '长安霸府',
        desc: '宇文泰奉元宝炬都长安，据关陇与河西，行府兵、整吏治，与东魏争天下。',
        starter: '关陇府兵', culture: 'wei', hidden: false, active: false,
        join: { rank: 2, troops: 420, silver: 45, grain: 45, unitType: '步', title: '西魏都督', minFame: 10 },
      },
      northern_qi: {
        id: 'northern_qi', name: '北齐', short: '齐', seal: '齐', color: '#c06b3f', deep: '#73351f',
        capital: 'yecheng', ruler: '文宣帝高洋', liege: '高洋', court: '邺城皇宫',
        desc: '高洋代东魏称帝，国号齐，都邺城。六镇鲜卑与河北豪强并立，国力一时冠于北方。',
        starter: '北齐百保鲜卑', culture: 'wei', hidden: false, active: false,
        join: { rank: 2, troops: 460, silver: 55, grain: 40, unitType: '骑', title: '北齐开府', minFame: 14 },
      },
      northern_zhou: {
        id: 'northern_zhou', name: '北周', short: '周', seal: '周', color: '#3f6577', deep: '#233d4b',
        capital: 'changan', ruler: '孝闵帝宇文觉', liege: '宇文护', court: '长安宫城',
        desc: '宇文氏代西魏建周，都长安。府兵制与关陇集团并肩而起，终成吞并北齐的根基。',
        starter: '北周府兵', culture: 'wei', hidden: false, active: false,
        join: { rank: 2, troops: 460, silver: 50, grain: 45, unitType: '步', title: '北周开府', minFame: 14 },
      },
    };
    Object.entries(templates).forEach(([id, tpl]) => {
      if (!st.factions[id]) st.factions[id] = tpl;
      const f = st.factions[id];
      f.hidden = false;
    });
  };

  S.northernSideOfCity = function (city) {
    if (!city) return 'east';
    const westRegions = ['关中', '陇右', '河西', '巴蜀', '荆襄'];
    return (city.lon || 0) < 112 || westRegions.includes(city.region) ? 'west' : 'east';
  };

  S.splitNorthernWei = function (st, preferredSide = null) {
    if (!st || st.world.northernSplit) return { ok: false, reason: '北方已经分治。' };
    S.ensureNorthernFactions(st);
    const weiCities = st.cities.filter((c) => c.faction === 'wei');
    if (!weiCities.length) return { ok: false, reason: '大魏已无城池可分。' };
    st.world.northernSplit = true;
    st.world.northernSplitDay = S.dayIndex(st);
    const playerCity = S.currentCity(st);
    const playerSide = preferredSide || S.northernSideOfCity(playerCity);
    weiCities.forEach((city) => {
      const side = S.northernSideOfCity(city);
      city.faction = side === 'west' ? 'western_wei' : 'eastern_wei';
      if (city.governor !== 'player') city.governor = null;
    });
    S.activateFaction(st, 'eastern_wei');
    S.activateFaction(st, 'western_wei');
    if (st.factions.wei) {
      st.factions.wei.active = false;
      st.factions.wei.splitDay = S.dayIndex(st);
    }
    st.world.activeFactions = (st.world.activeFactions || []).filter((id) => id !== 'wei');
    if (st.player.faction === 'wei') {
      st.player.faction = playerSide === 'west' ? 'western_wei' : 'eastern_wei';
    }
    if (st.court.liegeFaction === 'wei') {
      const side = playerSide === 'west' ? 'western_wei' : 'eastern_wei';
      const f = S.faction(st, side);
      st.court.liegeFaction = side;
      st.court.liege = f?.liege || st.court.liege;
      st.court.liegeName = f?.liege || st.court.liegeName;
    }
    S.declareWar(st, 'eastern_wei', 'western_wei', '高欢与宇文泰分挟魏帝，东西魏自此交兵。');
    S.addWorldLog(st, '【分魏】高欢立元善见于邺城，宇文泰奉元宝炬于长安，东西魏分立。');
    S.addChronicle(st, '北魏分裂为东魏、西魏。', 'major');
    U.bus.emit('major', { st, key: 'northern_split' });
    return { ok: true, playerSide, east: weiCities.filter((c) => c.faction === 'eastern_wei').length,
      west: weiCities.filter((c) => c.faction === 'western_wei').length };
  };

  S.foundNorthernQi = function (st) {
    if (!st || st.world.qiFounded) return { ok: false, reason: '北齐已立。' };
    S.ensureNorthernFactions(st);
    const old = S.faction(st, 'eastern_wei');
    const cities = st.cities.filter((c) => c.faction === 'eastern_wei');
    if (!old || !cities.length) return { ok: false, reason: '东魏已无立国之地。' };
    st.world.qiFounded = true;
    st.world.qiFoundedDay = S.dayIndex(st);
    cities.forEach((city) => {
      city.faction = 'northern_qi';
      if (city.governor !== 'player') city.governor = null;
    });
    S.activateFaction(st, 'northern_qi');
    if (st.player.faction === 'eastern_wei') st.player.faction = 'northern_qi';
    if (st.court.liegeFaction === 'eastern_wei') {
      st.court.liegeFaction = 'northern_qi';
      st.court.liege = '高洋';
      st.court.liegeName = '高洋';
    }
    S.factionDestroyed(st, 'eastern_wei', cities[0]);
    S.addWorldLog(st, '【代魏】高洋受禅称帝，国号齐，东魏亡。');
    S.addChronicle(st, '高洋代东魏，北齐立。', 'major');
    U.bus.emit('major', { st, key: 'northern_qi' });
    return { ok: true, cities: cities.length };
  };

  S.foundNorthernZhou = function (st) {
    if (!st || st.world.zhouFounded) return { ok: false, reason: '北周已立。' };
    S.ensureNorthernFactions(st);
    const old = S.faction(st, 'western_wei');
    const cities = st.cities.filter((c) => c.faction === 'western_wei');
    if (!old || !cities.length) return { ok: false, reason: '西魏已无立国之地。' };
    st.world.zhouFounded = true;
    st.world.zhouFoundedDay = S.dayIndex(st);
    cities.forEach((city) => {
      city.faction = 'northern_zhou';
      if (city.governor !== 'player') city.governor = null;
    });
    S.activateFaction(st, 'northern_zhou');
    if (st.player.faction === 'western_wei') st.player.faction = 'northern_zhou';
    if (st.court.liegeFaction === 'western_wei') {
      st.court.liegeFaction = 'northern_zhou';
      st.court.liege = '宇文护';
      st.court.liegeName = '宇文护';
    }
    S.factionDestroyed(st, 'western_wei', cities[0]);
    S.addWorldLog(st, '【代魏】宇文觉受禅称帝，国号周，西魏亡。');
    S.addChronicle(st, '宇文氏代西魏，北周立。', 'major');
    U.bus.emit('major', { st, key: 'northern_zhou' });
    return { ok: true, cities: cities.length };
  };

  S.unifyNorthernDynasties = function (st) {
    if (!st || st.world.northUnified) return { ok: false, reason: '北方已经统一。' };
    S.ensureNorthernFactions(st);
    const qiCities = st.cities.filter((c) => c.faction === 'northern_qi');
    if (!qiCities.length) return { ok: false, reason: '北齐已无城池。' };
    st.world.northUnified = true;
    st.world.northUnifiedDay = S.dayIndex(st);
    qiCities.forEach((city) => {
      city.faction = 'northern_zhou';
      if (city.governor !== 'player') city.governor = null;
    });
    S.activateFaction(st, 'northern_zhou');
    if (st.player.faction === 'northern_qi') st.player.faction = 'northern_zhou';
    if (st.court.liegeFaction === 'northern_qi') {
      st.court.liegeFaction = 'northern_zhou';
      st.court.liege = '宇文邕';
      st.court.liegeName = '宇文邕';
    }
    S.factionDestroyed(st, 'northern_qi', qiCities[0]);
    S.addWorldLog(st, '【平齐】北周武帝宇文邕攻灭北齐，北方重归一统。');
    S.addChronicle(st, '北周灭北齐，北方一统。', 'major');
    U.bus.emit('major', { st, key: 'northern_unified' });
    return { ok: true, cities: qiCities.length };
  };

  S.ensureErzhuSuccessorFactions = function (st) {
    const templates = {
      wuchuan_clique: {
        id: 'wuchuan_clique', name: '武川派', short: '武', seal: '武',
        color: '#4f7f83', deep: '#2d4d50', capital: 'wuchuan',
        ruler: '贺拔岳', liege: '贺拔岳', court: '武川军府',
        desc: '尔朱荣死后，武川镇旧将拥兵自立，以贺拔岳为首，收拢六镇西线部众。',
        starter: '武川部曲',
        join: { rank: 2, troops: 500, silver: 60, grain: 40, unitType: '骑', title: '武川都督', minFame: 18 },
        hidden: false, active: true, culture: 'wei', successorOf: 'erzhu',
      },
      huaishuo_clique: {
        id: 'huaishuo_clique', name: '怀朔派', short: '怀', seal: '怀',
        color: '#b06a4d', deep: '#67392b', capital: 'huaishuo',
        ruler: '高欢', liege: '高欢', court: '怀朔军府',
        desc: '尔朱荣死后，怀朔镇旧部另立旗号，以高欢为首，收拢河北与代北的六镇流民。',
        starter: '怀朔部曲',
        join: { rank: 2, troops: 520, silver: 55, grain: 45, unitType: '骑', title: '怀朔都督', minFame: 18 },
        hidden: false, active: true, culture: 'wei', successorOf: 'erzhu',
      },
    };
    Object.entries(templates).forEach(([id, tpl]) => {
      if (!st.factions[id]) st.factions[id] = tpl;
      const f = st.factions[id];
      f.hidden = false;
      f.active = true;
      if (!st.world.activeFactions.includes(id)) st.world.activeFactions.push(id);
      if (f.capital && !S.getCity(st, f.capital)) f.capital = null;
    });
  };

  S.splitErzhuSuccessors = function (st) {
    if (!st || st.world.erzhuSplit) return null;
    st.world.erzhuSplit = true;
    const remaining = st.cities.filter((c) => c.faction === 'erzhu');
    S.ensureErzhuSuccessorFactions(st);
    if (st.factions.erzhu) {
      const old = st.factions.erzhu;
      old.name = '尔朱派';
      old.short = '尔';
      old.seal = '尔';
      old.ruler = '尔朱兆';
      old.liege = '尔朱兆';
      old.court = '晋阳残部';
      old.desc = '尔朱荣死后，尔朱兆收拢契胡旧部，退保晋阳与代北，仍以尔朱氏为号。';
      old.starter = '尔朱余部';
      old.boss = false;
      old.powerMult = 1;
      old.active = true;
      old.hidden = false;
      old.successorOf = null;
    }
    const wuchuanIds = new Set(['wuchuan', 'woye', 'fuming', 'shuozhou', 'shengle', 'yunzhong', 'wuyuan', 'baidao']);
    const huaishuoIds = new Set(['huaishuo', 'rouxuan', 'huaihuang', 'yuyi']);
    const wuchuanCities = remaining.filter((c) => wuchuanIds.has(c.id) || c.region === '河套');
    const huaishuoCities = remaining.filter((c) => !wuchuanCities.includes(c)
      && (huaishuoIds.has(c.id) || c.region === '代北'));
    const erzhuCities = remaining.filter((c) => !wuchuanCities.includes(c) && !huaishuoCities.includes(c));
    const groups = [
      { id: 'erzhu', cities: erzhuCities },
      { id: 'wuchuan_clique', cities: wuchuanCities },
      { id: 'huaishuo_clique', cities: huaishuoCities },
    ];
    // 至少让三个继业势力各有一城；城池不足时按剩余数量分配。
    const all = groups.flatMap((g) => g.cities);
    if (all.length >= 3) {
      groups.forEach((g) => {
        if (g.cities.length) return;
        const donor = groups.slice().sort((a, b) => b.cities.length - a.cities.length)[0];
        if (donor && donor.cities.length > 1) {
          g.cities.push(donor.cities.pop());
          if (!all.includes(g.cities[0])) all.push(g.cities[0]);
        }
      });
    }
    groups.forEach((g) => {
      const faction = S.faction(st, g.id);
      if (!faction) return;
      if (g.cities.length) {
        faction.capital = g.cities[0].id;
        g.cities.forEach((city) => S.setCityFaction(st, city.id, g.id));
      } else {
        faction.capital = null;
      }
      S.activateFaction(st, g.id);
    });
    const choices = st.world.erzhuChoices || {};
    const wuchuanFaction = S.faction(st, 'wuchuan_clique');
    const huaishuoFaction = S.faction(st, 'huaishuo_clique');
    if (choices.talent === 'trust') {
      if (wuchuanFaction) wuchuanFaction.powerMult = 1.2;
      if (huaishuoFaction) huaishuoFaction.powerMult = 1.2;
    } else if (choices.talent === 'purge') {
      if (wuchuanFaction) wuchuanFaction.powerMult = 0.75;
      if (huaishuoFaction) huaishuoFaction.powerMult = 0.75;
      S.declareWar(st, 'erzhu', 'wuchuan_clique', '尔朱氏收六镇兵权，武川旧部举兵相抗。');
      S.declareWar(st, 'erzhu', 'huaishuo_clique', '尔朱氏收六镇兵权，怀朔旧部举兵相抗。');
    }
    if (choices.heyin === 'massacre') st.world.tension = U.clamp(st.world.tension + 10, 0, 100);
    if (choices.heyin === 'restraint') st.world.tension = U.clamp(st.world.tension - 5, 0, 100);
    const splitNames = groups.map((g) => S.faction(st, g.id)?.name || g.id).join('、');
    S.addWorldLog(st, `【分化】尔朱荣既死，契胡旧部裂为${splitNames}。`);
    S.addChronicle(st, `尔朱荣败亡，部众分化为${splitNames}。`, 'major');
    S.addLog(st, `【分化】尔朱氏势力分裂为尔朱派、武川派与怀朔派，北方再添三面旗。`, 'major');
    S.revealCities(st, groups.flatMap((g) => g.cities.map((c) => c.id)), { silent: true });
    return { groups: groups.map((g) => ({ id: g.id, cities: g.cities.map((c) => c.name) })) };
  };

  S.checkErzhuCollapse = function (st, lostCityId) {
    if (!st || !st.world?.erzhuTriggered || st.world.erzhuSplit) return null;
    const remaining = st.cities.filter((c) => c.faction === 'erzhu');
    if (lostCityId !== 'jinyang' && remaining.length > 0) return null;
    return S.splitErzhuSuccessors(st);
  };
  S.revealAllCities = function (st) {
    if (!st || !st.cities) return [];
    const all = st.cities.map((c) => c.id);
    const before = new Set(st.knownCities || []);
    st.knownCities = U.uniq([...(st.knownCities || []), ...all]);
    return all.filter((id) => !before.has(id));
  };

  S.revealCities = function (st, ids, opts = {}) {
    const newly = [];
    (ids || []).forEach((id) => {
      if (!id || !st.cityIndex[id]) return;
      if (!st.knownCities.includes(id)) {
        st.knownCities.push(id);
        newly.push(id);
      }
    });
    if (newly.length) {
      newly.forEach((id) => {
        const city = S.getCity(st, id);
        if (city) {
          S.addLog(st, `【舆图】${city.name}出现在你的舆图上。`, 'map');
        }
      });
      if (!opts.silent) {
        st.story.focusCities = U.uniq([...(st.story.focusCities || []), ...newly]);
        U.bus.emit('mapReveal', { st, cities: newly });
      }
    }
    return newly;
  };
  S.revealRegion = function (st, region) {
    const ids = st.cities.filter((c) => c.region === region).map((c) => c.id);
    return S.revealCities(st, ids);
  };

  S.canRecruitAt = function (st, city) {
    if (!city) return { ok: false, reason: '不在此城。' };
    if (city.siege) return { ok: false, reason: '此城正在交战。' };
    if (city.faction !== st.player.faction && city.faction !== 'player' && city.governor !== 'player') {
      return { ok: false, reason: '此地不归你所属，不能公然募兵。' };
    }
    if (S.allTroops(st) >= S.armyCapacity(st)) return { ok: false, reason: '官身所限，兵力已满。' };
    if (city.ablebodied < 200) return { ok: false, reason: '城中青壮不足。' };
    return { ok: true };
  };

  S.recruit = function (st, count = 40, type = null, cityArg = null) {
    const city = cityArg || S.currentCity(st);
    const check = S.canRecruitAt(st, city);
    if (!check.ok) return check;
    const unitType = type || (city.terrain === '草原' || city.region === '朔漠' || city.region === '河套' ? '骑' : city.floodRisk >= 2 ? '弓' : '步');
    const costMul = city.region === '朔漠' ? 1.1 : 1;
    const countActual = Math.max(1, Math.round(count));
    const existing = st.army.units.find((u) => u.type === unitType && u.originCity === city.id && u.size < u.maxSize * 0.9);
    if (!existing && st.army.units.length >= S.maxUnits(st)) {
      return { ok: false, reason: `部曲已满（${S.maxUnits(st)} 部）。先整编或遣散一支，再募新兵。` };
    }
    const capacity = S.armyCapacity(st) - S.allTroops(st);
    const size = Math.min(countActual, capacity, existing ? Math.max(0, existing.maxSize - existing.size) : countActual);
    if (size <= 0) return { ok: false, reason: '官身所限，已不能再增一兵。' };
    const silverCost = Math.round(size * 0.9 * costMul * (1 - (BW.TOWNS[st.player.townId]?.mods?.recruitDiscount || 0)));
    const grainCost = Math.round(size * 0.25);
    if (st.resources.silver < silverCost) return { ok: false, reason: `募兵需 ${silverCost} 两银，你还差一些。` };
    if (st.resources.grain < grainCost) return { ok: false, reason: `募兵需 ${grainCost} 石粮。` };
    let result;
    if (existing) {
      existing.size = Math.min(existing.maxSize, existing.size + size);
      result = { ok: true, unit: existing, merged: true, size, silverCost, grainCost };
    } else {
      const r = S.addUnit(st, { type: unitType, size, cityId: city.id });
      if (!r.ok) return r;
      result = { ok: true, unit: r.unit, size, silverCost, grainCost };
    }
    st.resources.silver -= silverCost;
    st.resources.grain -= grainCost;
    st.stats.moneySpent += silverCost;
    city.ablebodied = Math.max(0, city.ablebodied - Math.round(size * 1.1));
    city.support = U.clamp(city.support - 1, 0, 100);
    st.army.supply = U.clamp(st.army.supply + 4, 0, 100);
    S.addLog(st, `【募兵】你在${city.name}募得 ${size} 名${BW.UNIT_TYPES[unitType].name}，耗银 ${silverCost} 两、粮 ${grainCost} 石。`, 'army');
    S.addChronicle(st, `在${city.name}募兵 ${size} 人。`, 'army');
    S.updateAmbition(st);
    return result;
  };

  S.trainArmy = function (st, opts = {}) {
    if (!st.army.units.length) return { ok: false, reason: '你尚无部曲可练。' };
    const days = opts.days || 6;
    const silver = opts.silver != null ? opts.silver : 12;
    if (st.resources.silver < silver) return { ok: false, reason: '银钱不足，无法犒赏操练的军士。' };
    st.resources.silver -= silver;
    st.stats.moneySpent += silver;
    const gain = U.clamp(Math.round(3 + st.player.martial * 0.05 + (st.player.trait === '陷阵' ? 1 : 0)), 2, 9);
    st.army.units.forEach((u) => {
      u.training = U.clamp(u.training + gain, 0, 100);
      u.exp = U.clamp((u.exp || 0) + gain, 0, 100);
      u.morale = U.clamp(u.morale + 2, 0, 100);
      u.atk = U.clamp(u.atk + (gain > 5 ? 1 : 0), 5, 95);
      u.def = U.clamp(u.def + (gain > 6 ? 1 : 0), 3, 95);
    });
    st.army.training = U.clamp((st.army.training || 0) + gain, 0, 100);
    st.army.lastDrillDay = S.dayIndex(st);
    st.player.martial = U.clamp(st.player.martial + (U.chance(28) ? 1 : 0), 0, 100);
    S.addLog(st, `【操练】${days}日军演，部曲训练 +${gain}。`, 'army');
    return { ok: true, gain, days, silver };
  };

  /* ------------------------------------------------------------------ */
  /* 行军与路程                                                         */
  /* ------------------------------------------------------------------ */
  S.findPath = function (st, fromId, toId, opts = {}) {
    if (fromId === toId) return { path: [fromId], days: 0, km: 0, risk: 0 };
    if (!fromId || !toId) return null;
    const allowed = new Set(opts.allowUnknown ? st.cities.map((c) => c.id) : st.knownCities);
    if (!allowed.has(fromId) || !allowed.has(toId)) return null;
    const speedArmy = opts.armySpeed || 34;
    const troopFactor = 1 + S.totalTroops(st) / 9000;
    const dist = {};
    const prev = {};
    const visited = new Set();
    const queue = [{ id: fromId, cost: 0 }];
    dist[fromId] = 0;
    while (queue.length) {
      queue.sort((a, b) => a.cost - b.cost);
      const cur = queue.shift();
      if (visited.has(cur.id)) continue;
      visited.add(cur.id);
      if (cur.id === toId) break;
      const city = st.cityIndex[cur.id];
      const neighbours = BW.ROAD_ADJ[cur.id] || [];
      neighbours.forEach((edge) => {
        if (!allowed.has(edge.to)) return;
        const nextCity = st.cityIndex[edge.to];
        if (!nextCity) return;
        const km = U.distanceKm(city.lon, city.lat, nextCity.lon, nextCity.lat);
        const road = BW.ROAD_TYPES[edge.type] || BW.ROAD_TYPES['驿道'];
        let routeFactor = 1;
        if (S.isWinter(st)) routeFactor += road.speed < 0.7 ? 0.25 : 0.08;
        const days = Math.max(1, Math.round((km / (speedArmy * road.speed)) * troopFactor * routeFactor));
        const cost = cur.cost + days;
        if (dist[edge.to] == null || cost < dist[edge.to]) {
          dist[edge.to] = cost;
          prev[edge.to] = cur.id;
          queue.push({ id: edge.to, cost });
        }
      });
    }
    if (dist[toId] == null) return null;
    const path = [];
    let cursor = toId;
    while (cursor) {
      path.unshift(cursor);
      if (cursor === fromId) break;
      cursor = prev[cursor];
    }
    let km = 0;
    for (let i = 1; i < path.length; i++) {
      const a = st.cityIndex[path[i - 1]];
      const b = st.cityIndex[path[i]];
      km += U.distanceKm(a.lon, a.lat, b.lon, b.lat);
    }
    const risk = S.routeRisk(st, path);
    return { path, days: dist[toId], km: Math.round(km), risk };
  };
  S.routeRisk = function (st, path) {
    if (!path || path.length < 2) return 0;
    let risk = 4;
    const playerFaction = st.player.faction;
    for (let i = 1; i < path.length; i++) {
      const city = st.cityIndex[path[i]];
      if (!city) continue;
      if (city.faction !== playerFaction) {
        if (S.isAtWar(st, playerFaction, city.faction)) risk += 24;
        else risk += 6;
      }
      if (city.siege) risk += 12;
    }
    if (st.world.tension > 50) risk += 10;
    if (st.world.rebellionTriggered) risk += 8;
    return U.clamp(Math.round(risk), 0, 95);
  };
  S.travelCost = function (st, pathInfo) {
    const troops = S.totalTroops(st);
    const grainPerDay = Math.max(1, Math.ceil(troops * 0.04 + 1));
    return { grain: pathInfo.days * grainPerDay, silver: 0, days: pathInfo.days };
  };
  S.travelTo = function (st, cityId, opts = {}) {
    const reach = S.canTravelToNearTerritory(st, cityId, opts);
    if (!reach.ok) return reach;
    const city = reach.city;
    const pathInfo = reach.path;
    const cost = S.travelCost(st, pathInfo);
    if (st.resources.grain < cost.grain) return { ok: false, reason: `路上至少需 ${cost.grain} 石粮。` };
    if (st.player.health <= 8 && S.totalTroops(st) === 0) return { ok: false, reason: '你已虚弱不堪，走不了远路。' };
    st.resources.grain -= cost.grain;
    const fromId = st.locationId;
    st.previousLocationId = fromId;
    st.locationId = cityId;
    st.player.health = U.clamp(st.player.health - (pathInfo.days > 20 ? 2 : 1), 0, st.player.healthMax);
    st.army.units.forEach((u) => {
      u.morale = U.clamp(u.morale - (pathInfo.days > 18 ? 4 : 2), 0, 100);
    });
    S.refreshWeather(st);
    // 沿途已知城池自然进入舆图
    const revealed = S.revealCities(st, [cityId, ...(BW.ROAD_ADJ[cityId] || []).map((x) => x.to)], { silent: true });
    const advance = S.advanceDays(st, pathInfo.days, { travel: true });
    S.addLog(st, `【行旅】自${st.cityIndex[fromId].name}启程，${pathInfo.days}日后抵达${city.name}。耗粮 ${cost.grain} 石。`, 'travel');
    S.addChronicle(st, `你从${st.cityIndex[fromId].name}行至${city.name}。`, 'travel');
    S.refreshWeather(st);
    U.bus.emit('mapMarch', { st, fromId, toId: cityId, days: pathInfo.days });
    U.bus.emit('travel', { st, fromId, toId: cityId, pathInfo, cost });
    return { ok: true, pathInfo, cost, advance, city, fromId };
  };

  /* ------------------------------------------------------------------ */
  /* 时间推进                                                           */
  /* ------------------------------------------------------------------ */
  S.addOneDay = function (st) {
    st.date.day += 1;
    st.stats.daysPlayed += 1;
    if (st.date.day > 30) {
      st.date.day = 1;
      st.date.month += 1;
      if (st.date.month > 12) {
        st.date.month = 1;
        st.date.year += 1;
        S.addChronicle(st, `改元${S.eraYear(st.date.year)}。`, 'era');
      }
      return true;
    }
    return false;
  };

  S.advanceDays = function (st, days, opts = {}) {
    const reports = [];
    let monthChanged = false;
    days = Math.max(0, Math.round(days));
    for (let i = 0; i < days; i++) {
      const wrapped = S.addOneDay(st);
      if (wrapped) {
        monthChanged = true;
        const monthReport = S.monthTick(st, opts);
        reports.push(...monthReport);
      }
    }
    st.world.turn += days;
    reports.push(...S.advanceDetachments(st, days));
    S.checkTimers(st);
    if (monthChanged) {
      S.refreshWeather(st);
      st.player.health = U.clamp(st.player.health + 1, 0, st.player.healthMax);
    }
    return { days, monthChanged, reports };
  };

  S.monthTick = function (st, opts = {}) {
    const reports = [];
    st.stats.monthsPlayed += 1;
    const troops = S.totalTroops(st) + S.detachmentTroops(st);
    const salary = st.court.liege ? (S.rankData(st).salary || 0) + 6 : 0;
    const liegeGrain = st.court.liege ? 36 + (st.player.rank || 0) * 8 : 0;
    const territories = S.territories(st);
    const tax = Math.round(U.sum(territories, (c) => S.cityFiscalIncome(st, c)));
    const adminBonus = S.territoryAdminBonus(st);
    const levyGrain = Math.round(U.sum(territories, (c) => c.grainOutput * 0.025 * S.gentryGrainFactor(c)));
    st.resources.silver += salary + tax + adminBonus;
    st.resources.grain += levyGrain + liegeGrain;
    st.stats.moneyEarned += salary + tax + adminBonus;
    st.stats.grainEarned += levyGrain + liegeGrain;
    if (salary + tax + adminBonus > 0) {
      reports.push(`月俸与赋税入库：银 ${salary + tax + adminBonus} 两。`);
    }
    if (adminBonus > 0) {
      reports.push(`州郡常入：${territories.length} 城，另得银 ${adminBonus} 两。`);
    }
    if (liegeGrain > 0) reports.push(`主上拨付军粮 ${liegeGrain} 石。`);
    if (levyGrain > 0) reports.push(`治下输粮 ${levyGrain} 石入军仓。`);

    // 军饷与军粮
    if (troops > 0) {
      const pay = Math.max(1, Math.round(troops * 0.014 + 2));
      const food = Math.max(1, Math.round(troops * 0.14));
      if (st.resources.silver >= pay && st.resources.grain >= food) {
        st.resources.silver -= pay;
        st.resources.grain -= food;
        st.stats.moneySpent += pay;
        st.army.arrears = Math.max(0, st.army.arrears - 1);
        st.army.supply = U.clamp(st.army.supply + 6, 0, 100);
        st.army.units.forEach((u) => {
          u.loyalty = U.clamp(u.loyalty + 1, 0, 100);
          u.morale = U.clamp(u.morale + 1, 0, 100);
        });
      } else {
        const unpaid = [];
        if (st.resources.silver < pay) unpaid.push('军饷');
        if (st.resources.grain < food) unpaid.push('军粮');
        st.resources.silver = Math.max(0, st.resources.silver - Math.min(pay, st.resources.silver));
        st.resources.grain = Math.max(0, st.resources.grain - Math.min(food, st.resources.grain));
        st.army.arrears += 1;
        st.army.supply = U.clamp(st.army.supply - 22, 0, 100);
        S.adjustUnitLoyalty(st, -4);
        S.adjustUnitMorale(st, -6);
        reports.push(`军中缺${unpaid.join('、')}，士气与忠心下滑。欠饷 ${st.army.arrears} 月。`);
        S.addLog(st, `【军需】本月缺${unpaid.join('、')}，营中怨气渐生。`, 'danger');
      }
    } else {
      st.army.supply = U.clamp(st.army.supply + 4, 0, 100);
    }

    // 部曲忠心自然回落/回升与逃亡
    st.army.units.forEach((u) => {
      const target = 48 + st.player.charisma * 0.18 + (st.army.arrears > 0 ? -12 : 4);
      if (u.loyalty > target) u.loyalty = U.clamp(u.loyalty - 1, 0, 100);
      else if (u.loyalty < target) u.loyalty = U.clamp(u.loyalty + 1, 0, 100);
      u.morale = U.clamp(u.morale + (st.army.arrears > 0 ? -1 : 1), 0, 100);
    });
    reports.push(...S.desertionCheck(st));

    // 城池民政与仓廪
    st.cities.forEach((city) => {
      if (city.siege) return;
      const growth = Math.round(city.grainOutput * 0.1 * S.gentryGrainFactor(city));
      city.granary = Math.min(city.maxGranary, city.granary + growth);
      const supportDrift = city.granary > city.grainOutput * 2 ? 0.6 : -0.8;
      city.support = U.clamp(city.support + supportDrift, 0, 100);
      if (city.support > 60) city.population = Math.round(city.population * 1.0008);
      else if (city.support < 35) city.population = Math.round(city.population * 0.9994);
      city.ablebodied = Math.round(city.population * 0.27);
      city.households = Math.round(city.population / 4.6);
      city.morale = U.clamp(city.morale + (city.support > 50 ? 1 : -1), 10, 100);
      if (city.faction === st.player.faction && city.governor === 'player') {
        S.adjustGentryRelation(st, city, -0.2);
      }
      if (city.garrison < city.population * 0.03 && city.support > 30) {
        city.garrison += Math.round(city.population * 0.001);
      }
    });
    S.syncCityGarrisons(st);

    // 天下大势
    const sim = S.simulateWorldMonth(st);
    reports.push(...sim);
    const offensive = S.enemyOffensive(st);
    if (offensive?.report) reports.push(offensive.report);
    reports.push(...S.checkSuppression(st));

    // 朝堂猜疑缓慢发酵
    if (st.court.liege) {
      const powerPressure = S.totalTroops(st) / 900 + S.territories(st).length * 0.9;
      st.court.suspicion = U.clamp(st.court.suspicion + 0.35 + powerPressure * 0.08, 0, 100);
      st.court.favor = U.clamp(st.court.favor - 0.15, 0, 100);
    }
    st.player.corruption = U.clamp(st.player.corruption - 0.2, 0, 100);
    S.updateAmbition(st);
    return [...new Set(reports)].filter(Boolean);
  };

  S.simulateWorldMonth = function (st) {
    const reports = [];
    const tensionGain = 1 + (st.world.rebellionTriggered ? 1.2 : 0) + st.world.wars.length * 0.25 + st.player.corruption * 0.03;
    st.world.tension = U.clamp(st.world.tension + tensionGain + U.rand(-1.2, 0.8), 0, 100);
    st.world.chaos = U.clamp(st.world.chaos + (st.world.rebellionTriggered ? 1 : 0.2), 0, 100);

    // 边境摩擦与战报：只改变守军/仓廪，不直接吞并玩家治下
    st.world.wars.forEach((war) => {
      if (!U.chance(38)) return;
      const a = war[0];
      const b = war[1];
      const borderA = st.cities.filter((c) => c.faction === a && (BW.ROAD_ADJ[c.id] || []).some((e) => st.cityIndex[e.to]?.faction === b));
      const borderB = st.cities.filter((c) => c.faction === b && (BW.ROAD_ADJ[c.id] || []).some((e) => st.cityIndex[e.to]?.faction === a));
      const attacker = U.chance(50) ? a : b;
      let targets = attacker === a ? borderB : borderA;
      if (!targets.length) return;
      const league = (st.world.coalitions || []).find((l) => l.factionId === attacker);
      let target = null;
      if (league && league.targetFaction === (attacker === a ? b : a)) {
        const goal = S.getCity(st, league.capitalId);
        const canReachGoal = goal && goal.faction === league.targetFaction
          && st.cities.some((c) => c.faction === attacker && (BW.ROAD_ADJ[c.id] || []).some((e) => e.to === goal.id));
        if (canReachGoal && targets.some((c) => c.id === goal.id)) target = goal;
      }
      target = target || U.pick(targets);
      if (target.governor === 'player' || target.faction === 'player') {
        // 玩家治下的城池不做静默易帜：在城则转为守城战，不在城则只损兵折粮。
        target.garrison = Math.max(100, Math.round(target.garrison * 0.94));
        target.granary = Math.max(0, Math.round(target.granary * 0.94));
        target.morale = U.clamp(target.morale - 2, 0, 100);
        S.addWorldLog(st, `【军情】${S.faction(st, attacker)?.name || attacker}游骑袭扰${target.name}外围，守军闭门拒守。`);
        return;
      }
      const defPower = target.garrison * (0.8 + target.wall / 180) * (0.5 + target.morale / 160);
      const atkFaction = S.factionStats(st, attacker);
      const atkPower = Math.max(300, atkFaction.troops * 0.11);
      if (atkPower > defPower * 1.2 && U.chance(32)) {
        const old = target.faction;
        target.garrison = Math.max(150, Math.round(target.garrison * 0.45));
        target.granary = Math.round(target.granary * 0.7);
        target.support = U.clamp(target.support - 8, 0, 100);
        target.morale = U.clamp(target.morale - 10, 0, 100);
        S.setCityFaction(st, target.id, attacker);
        S.addWorldLog(st, `【战报】${S.faction(st, attacker)?.name || attacker}袭取${target.name}，${S.faction(st, old)?.name || old}守军溃退。`);
        reports.push(`${target.name}易帜。`);
      } else {
        target.garrison = Math.max(120, Math.round(target.garrison * U.rand(0.88, 0.98)));
        target.granary = Math.max(0, Math.round(target.granary * 0.96));
        target.morale = U.clamp(target.morale - 2, 0, 100);
        if (U.chance(40)) {
          S.addWorldLog(st, `【边报】${S.faction(st, attacker)?.name || attacker}与${target.name}守军接战，未分胜负。`);
        }
      }
    });

    // 盟军的首要目标：把占据旧都的势力逐出旧都
    (st.world.coalitions || []).forEach((c) => {
      if (c.completedDay) return;
      const league = S.faction(st, c.factionId);
      const goal = S.getCity(st, c.capitalId);
      const target = S.faction(st, c.targetFaction);
      if (!league || !league.active || !goal || !target) return;
      if (goal.faction !== c.targetFaction) return;
      if (goal.governor === 'player') return;
      const reachable = st.cities.some((city) => city.faction === c.factionId
        && (BW.ROAD_ADJ[city.id] || []).some((e) => e.to === goal.id));
      if (!reachable || !U.chance(28)) return;
      const attack = S.factionStats(st, c.factionId).troops * U.rand(0.12, 0.2);
      const defense = S.cityDefensePower(goal);
      if (attack > defense * 1.05 && U.chance(36)) {
        const old = goal.faction;
        S.setCityFaction(st, goal.id, c.factionId);
        goal.garrison = Math.max(200, Math.round(goal.garrison * 0.35));
        goal.support = U.clamp(goal.support + 6, 0, 100);
        c.completedDay = S.dayIndex(st);
        S.addWorldLog(st, `【旧都】${league.name}攻入${goal.name}，${S.faction(st, old)?.name || old}的守军溃散。盟军终于踏进了旧都。`);
        reports.push(`${league.name}收复${goal.name}。`);
      } else {
        goal.garrison = Math.max(100, Math.round(goal.garrison * 0.92));
        goal.morale = U.clamp(goal.morale - 3, 0, 100);
        if (U.chance(45)) S.addWorldLog(st, `【旧都】${league.name}猛攻${goal.name}，城头火光彻夜不息。`);
      }
    });

    // 叛乱蔓延：义军会攻取邻近小城
    if (st.world.liuzhenActive) {
      if (U.chance(42)) {
        const candidates = st.cities.filter((c) => c.faction === 'wei' && c.region === '朔漠' && c.id !== st.locationId && c.governor !== 'player');
        if (candidates.length) {
          const city = U.weightedPick(candidates, (c) => (c.support < 42 ? 2 : 1));
          const chance = city.support < 40 ? 55 : 28;
          if (U.chance(chance)) {
            S.setCityFaction(st, city.id, 'liuzhen');
            city.garrison = Math.round(city.garrison * 0.8 + 400);
            city.support = U.clamp(city.support - 4, 0, 100);
            S.addWorldLog(st, `【烽火】六镇义军攻入${city.name}，镇中军户响应。`);
            reports.push(`六镇义军攻入${city.name}。`);
          } else if (U.chance(30)) {
            city.garrison = Math.max(120, Math.round(city.garrison * 0.9));
            S.addWorldLog(st, `【烽火】义军攻打${city.name}，守军勉力击退。`);
          }
        }
      }
    }
    if (st.world.hebeiActive && U.chance(30)) {
      const candidates = st.cities.filter((c) => c.faction === 'wei' && ['河北', '幽燕'].includes(c.region));
      if (candidates.length) {
        const city = U.pick(candidates);
        S.addWorldLog(st, `【河北】葛荣部众剽掠${city.name}四郊，城中戒严。`);
        city.support = U.clamp(city.support - 3, 0, 100);
      }
    }

    // 敌军围我城池：只有玩家身处治下城池时，才转入可交互的守城战。
    if (!st.world.pendingDefense && U.chance(13)) {
      const city = S.currentCity(st);
      if (city && (city.governor === 'player' || city.faction === 'player')) {
        const enemies = (BW.ROAD_ADJ[city.id] || [])
          .map((e) => S.getCity(st, e.to))
          .filter((c) => c && c.faction !== st.player.faction && S.isAtWar(st, st.player.faction, c.faction));
        if (enemies.length) {
          const enemyCity = U.pick(enemies);
          const stats = S.factionStats(st, enemyCity.faction);
          st.world.pendingDefense = {
            cityId: city.id,
            attackerFaction: enemyCity.faction,
            enemySize: Math.max(240, Math.round(stats.troops * U.rand(0.12, 0.22))),
            enemyLeader: S.faction(st, enemyCity.faction)?.liege || '敌军主将',
          };
          S.addWorldLog(st, `【告急】${S.faction(st, enemyCity.faction)?.name || '敌军'}自${enemyCity.name}出动，向${city.name}压来。`);
        }
      }
    }
    S.checkTimers(st);
    return reports;
  };

  S.isIndependentFaction = function (st) {
    return !!(st && st.player?.faction === 'player' && !st.court?.liege);
  };

  S.aidCommander = function (factionId) {
    const pools = {
      liang: ['陈庆之', '韦睿', '曹景宗', '羊侃', '王僧辩', '陈霸先'],
      wei: ['元英', '邢峦', '李崇', '崔延伯', '萧宝夤', '源子恭'],
      erzhu: ['高欢', '贺拔岳', '侯景', '斛律金', '尔朱兆'],
      liuzhen: ['破六韩拔陵', '卫可孤', '鲜于修礼', '葛荣'],
      hebei: ['葛荣', '鲜于修礼', '杜洛周'],
      guanlong: ['莫折念生', '万俟丑奴', '胡琛'],
      rouan: ['阿那瓌', '婆罗门', '铁伐'],
      gaoche: ['阿伏至罗', '弥俄突'],
    };
    const pool = pools[factionId] || ['部帅', '别将', '帐前校尉'];
    const name = U.pick(pool);
    return { name, title: factionId === 'liuzhen' || factionId === 'hebei' ? '义军将领' : '援军主将' };
  };

  S.aidChance = function (st, factionId) {
    const faction = S.faction(st, factionId);
    if (!faction || !faction.active) return 0;
    if (factionId === st.player.faction) return 0;
    if (S.isAtWar(st, st.player.faction, factionId)) return 0;
    const relation = st.player.relations?.[factionId] || 0;
    const ownEnemies = (st.world.wars || [])
      .filter((w) => w[0] === st.player.faction || w[1] === st.player.faction)
      .map((w) => (w[0] === st.player.faction ? w[1] : w[0]));
    const commonEnemy = ownEnemies.find((enemy) => S.isAtWar(st, factionId, enemy));
    const chance = 22 + relation * 0.55 + (st.player.fame || 0) * 0.8 + (commonEnemy ? 16 : 0);
    return U.clamp(Math.round(chance), 5, 88);
  };

  S.independentReliefCapacity = function (st) {
    if (!S.isIndependentFaction(st)) return 0;
    const total = Math.max(0, (st.resources.silver || 0) + (st.resources.grain || 0));
    return Math.floor(total / 2);
  };

  S.spendReliefResources = function (st, soldiers) {
    const need = Math.max(1, Math.ceil((Number(soldiers) || 0) * 2));
    const silver = Math.max(0, st.resources.silver || 0);
    const grain = Math.max(0, st.resources.grain || 0);
    const total = silver + grain;
    if (total < need) return false;
    const silverCost = Math.min(silver, Math.ceil(need * (silver / total)));
    const grainCost = Math.max(0, need - silverCost);
    st.resources.silver = Math.max(0, silver - silverCost);
    st.resources.grain = Math.max(0, grain - grainCost);
    return true;
  };

  S.aidCandidates = function (st) {
    if (!S.isIndependentFaction(st)) return [];
    return Object.values(st.factions || {})
      .filter((f) => f && f.active && !f.hidden && f.id !== st.player.faction)
      .map((faction) => ({
        faction,
        relation: Math.round(st.player.relations?.[faction.id] || 0),
        chance: S.aidChance(st, faction.id),
      }))
      .filter((x) => x.chance > 0)
      .sort((a, b) => b.chance - a.chance);
  };

  S.requestAid = function (st, factionId, opts = {}) {
    if (!S.isIndependentFaction(st)) {
      return { ok: false, reason: '只有独立势力才能自行遣使求援；臣属应通过主上请援。' };
    }
    const target = S.aidCandidates(st).find((x) => x.faction.id === factionId);
    if (!target) return { ok: false, reason: '此势力不愿或不能与你通使。' };
    st.player.relations = st.player.relations || {};
    const day = S.dayIndex(st);
    const last = st.world.aidLastDay;
    if (last != null && day - last < 60) {
      return { ok: false, reason: `上一批使者尚未归来，还需 ${60 - (day - last)} 日。` };
    }
    const silverCost = 70;
    const grainCost = 40;
    if (st.resources.silver < silverCost || st.resources.grain < grainCost) {
      return { ok: false, reason: `求援需备礼银 ${silverCost} 两、粮 ${grainCost} 石。` };
    }
    st.resources.silver -= silverCost;
    st.resources.grain -= grainCost;
    st.stats.moneySpent += silverCost;
    st.world.aidLastDay = day;
    const chance = target.chance;
    const roll = U.rand(0, 100);
    if (!opts.force && roll > chance) {
      st.player.relations[factionId] = U.clamp((st.player.relations[factionId] || 0) - 2, -100, 100);
      S.addWorldLog(st, `【求援】${target.faction.name}收下礼物，却只回了一封空泛的慰书。`);
      return { ok: false, refused: true, reason: `${target.faction.name}婉拒了你的求援。` };
    }

    const enemy = (st.world.wars || [])
      .filter((w) => w[0] === st.player.faction || w[1] === st.player.faction)
      .map((w) => (w[0] === st.player.faction ? w[1] : w[0]))
      .find((id) => !S.isAtWar(st, factionId, id));
    let kind = opts.forceAid;
    if (!kind) kind = enemy && U.chance(42) ? 'diversion' : (U.chance(38) ? 'supplies' : 'troops');

    st.player.relations[factionId] = U.clamp((st.player.relations[factionId] || 0) + 3, -100, 100);
    if (kind === 'diversion' && enemy) {
      S.declareWar(st, factionId, enemy, `${target.faction.name}应你之请，出兵牵制${S.faction(st, enemy)?.name || enemy}。`);
      S.addWorldLog(st, `【援兵】${target.faction.name}应你之请，向${S.faction(st, enemy)?.name || enemy}用兵。`);
      return { ok: true, kind: 'diversion', faction: target.faction, enemy };
    }
    if (kind === 'supplies') {
      const silver = 90 + Math.round((st.player.fame || 0) * 0.8);
      const grain = 80 + Math.round((st.player.fame || 0) * 0.6);
      st.resources.silver += silver;
      st.resources.grain += grain;
      S.addWorldLog(st, `【援粮】${target.faction.name}送来银 ${silver} 两、粮 ${grain} 石。`);
      return { ok: true, kind: 'supplies', faction: target.faction, silver, grain };
    }

    const size = U.clamp(Math.round(180 + (st.player.fame || 0) * 2.2 + target.relation * 0.6), 160, 420);
    const commander = S.aidCommander(factionId);
    const unit = S.makeUnit(st, {
      type: '步',
      size,
      name: `${commander.name}所部`,
      loyalty: 56,
      training: 48,
      morale: 58,
      armor: 18,
      cityId: st.locationId,
    });
    const d = {
      id: `aid_${Date.now().toString(36)}_${Math.floor(Math.random() * 999)}`,
      name: `${commander.name} · ${target.faction.name}援军`,
      units: [unit],
      generalId: null,
      commanderName: commander.name,
      commanderTitle: commander.title,
      aidFrom: factionId,
      aidFactionName: target.faction.name,
      locationId: st.locationId,
      homeId: st.locationId,
      destinationId: null,
      daysLeft: 0,
      status: '驻守',
      createdDay: day,
    };
    st.detachments.push(d);
    S.addWorldLog(st, `【援军】${target.faction.name}${commander.title}${commander.name}率 ${size} 人入援，驻于${S.currentCity(st)?.name || '你处'}。`);
    return { ok: true, kind: 'troops', faction: target.faction, detachment: d, size, commander };
  };

  S.enemyOffensive = function (st, opts = {}) {
    const factionId = st.player.faction;
    if (!factionId || st.world.pendingDefense) return null;
    const wars = (st.world.wars || []).filter((w) => w[0] === factionId || w[1] === factionId);
    if (!wars.length) return null;
    if (!opts.force && !U.chance(opts.chance != null ? opts.chance : 42)) return null;

    const candidates = [];
    st.cities.forEach((city) => {
      if (city.siege) return;
      if (city.faction !== factionId && city.governor !== 'player') return;
      const enemies = (BW.ROAD_ADJ[city.id] || [])
        .map((e) => S.getCity(st, e.to))
        .filter((c) => c && c.faction !== factionId && S.isAtWar(st, factionId, c.faction));
      if (!enemies.length) return;
      const enemy = U.pick(enemies);
      candidates.push({ city, enemyFaction: enemy.faction });
    });
    if (!candidates.length) return null;
    const pick = U.pick(candidates);
    const city = pick.city;
    const enemyFaction = pick.enemyFaction;
    const stats = S.factionStats(st, enemyFaction);
    const enemySize = Math.max(300, Math.round(stats.troops * U.rand(0.22, 0.38) * 1.3));
    const leader = S.faction(st, enemyFaction)?.liege || '敌军主将';

    if (st.locationId === city.id) {
      st.world.pendingDefense = {
        cityId: city.id,
        attackerFaction: enemyFaction,
        enemySize,
        enemyLeader: leader,
      };
      S.addWorldLog(st, `【告急】${S.faction(st, enemyFaction)?.name || '敌军'}自边境出动，向${city.name}压来。`);
      return { pending: true, city, enemyFaction, report: `${city.name}遭${S.faction(st, enemyFaction)?.name || '敌军'}进攻。` };
    }

    const defense = S.cityDefensePower(city);
    const ratio = enemySize / Math.max(1, defense);
    const enemyWon = ratio > 1.02 && U.chance(U.clamp(Math.round(24 + (ratio - 1) * 45), 12, 85));
    if (enemyWon) {
      const old = city.faction;
      S.setCityFaction(st, city.id, enemyFaction);
      city.garrison = Math.max(120, Math.round(city.garrison * 0.35));
      city.granary = Math.round(city.granary * 0.7);
      city.support = U.clamp(city.support - 8, 0, 100);
      city.morale = U.clamp(city.morale - 10, 0, 100);
      S.addWorldLog(st, `【失守】${S.faction(st, enemyFaction)?.name || '敌军'}攻破${city.name}，${S.faction(st, old)?.name || old}守军溃退。`);
      return { captured: true, city, enemyFaction, report: `${city.name}被${S.faction(st, enemyFaction)?.name || '敌军'}攻破。` };
    }
    city.garrison = Math.max(100, Math.round(city.garrison * U.rand(0.82, 0.95)));
    city.granary = Math.max(0, Math.round(city.granary * 0.92));
    city.morale = U.clamp(city.morale - 4, 0, 100);
    S.addWorldLog(st, `【却敌】${S.faction(st, enemyFaction)?.name || '敌军'}猛攻${city.name}，守军伤亡惨重但守住了城池。`);
    return { repelled: true, city, enemyFaction, report: `${city.name}击退${S.faction(st, enemyFaction)?.name || '敌军'}。` };
  };

  S.advanceNorthernBackground = function (st, dateNum) {
    const w = st.world;
    if (dateNum >= 52404 && !w.rebellionTriggered) {
      w.rebellionTriggered = true;
      w.liuzhenActive = true;
      S.activateFaction(st, 'liuzhen');
      ['woye', 'fuming', 'rouxuan'].forEach((id) => {
        const city = S.getCity(st, id);
        if (city && !S.playerServes(st, city.faction)) {
          city.faction = 'liuzhen';
          city.governor = null;
        }
      });
      S.addWorldLog(st, '【北报】沃野镇破六韩拔陵杀将举义，六镇乱起。建康收到的只有一封又一封的边报。');
    }
    if (dateNum >= 52502 && !w.guanlongTriggered) {
      w.guanlongTriggered = true;
      S.activateFaction(st, 'guanlong');
      const city = S.getCity(st, 'gaoping');
      if (city && !S.playerServes(st, city.faction)) {
        city.faction = 'guanlong';
        city.governor = null;
      }
      S.addWorldLog(st, '【关中】秦陇流民起事，关陇渐乱。');
    }
    if (dateNum >= 52603 && !w.hebeiTriggered) {
      w.hebeiTriggered = true;
      S.activateFaction(st, 'hebei');
      const city = S.getCity(st, 'xindu');
      if (city && !S.playerServes(st, city.faction)) {
        city.faction = 'hebei';
        city.governor = null;
      }
      S.addWorldLog(st, '【河北】葛荣聚流民于河北，北方州县多不奉洛阳号令。');
    }
    if (dateNum >= 52802 && !w.erzhuTriggered) {
      w.erzhuTriggered = true;
      S.activateFaction(st, 'erzhu');
      ['jinyang', 'pingcheng'].forEach((id) => {
        const city = S.getCity(st, id);
        if (city && !S.playerServes(st, city.faction)) {
          city.faction = 'erzhu';
          city.governor = null;
        }
      });
      S.addWorldLog(st, '【晋阳】尔朱荣据晋阳，契胡兵势大盛，北方诸镇纷纷往附。');
    }
  };

  S.checkTimers = function (st) {
    const d = st.date;
    const w = st.world;
    const dateNum = d.year * 100 + d.month;

    // 江左出身走南梁自己的史线：北方大事只作为背景，不把六镇剧情塞给南人。
    if (S.isSouthernOrigin(st)) {
      S.advanceNorthernBackground(st, dateNum);
      if (!w.pendingMajor && dateNum >= 52503 && !w.liangNorthTriggered) {
        w.pendingMajor = 'liang_northern_expedition';
      } else if (!w.pendingMajor && dateNum >= 52904 && !w.liangChenTriggered) {
        w.pendingMajor = 'liang_chen_qingzhi';
      } else if (!w.pendingMajor && dateNum >= 54702 && !w.liangHoujingTriggered) {
        w.pendingMajor = 'liang_houjing';
      } else if (!w.pendingMajor && dateNum >= 54809 && !w.liangSiegeTriggered) {
        w.pendingMajor = 'liang_taicheng';
      }
      return;
    }

    // 历史线按真实年月推进，不要求玩家开启自动史线或刷高声望。
    if (!w.rebellionTriggered && !w.pendingMajor && dateNum >= 52404) {
      w.pendingMajor = 'six_garrisons';
      S.addWorldLog(st, '【风声】沃野镇军粮断绝，镇民聚于军府之外，边帅闭门不出。');
    }
    if (w.rebellionTriggered && !w.guanlongTriggered && !w.pendingMajor && dateNum >= 52502) {
      w.pendingMajor = 'guanlong_rebellion';
    }
    if (w.rebellionTriggered && !w.hebeiTriggered && !w.pendingMajor && dateNum >= 52603) {
      w.pendingMajor = 'hebei_rebellion';
    }
    if (w.rebellionTriggered && !w.erzhuTriggered && !w.pendingMajor && dateNum >= 52802) {
      w.pendingMajor = 'erzhu_rise';
    }
    if (w.tension >= 70 && !w.rebellionTriggered && !w.pendingMajor) {
      w.pendingMajor = 'six_garrisons';
    }
    if (w.tension >= 82 && w.rebellionTriggered && !w.pendingMajor && !w.hebeiTriggered) {
      w.pendingMajor = 'hebei_rebellion';
    }
    // 只有真正投到尔朱荣麾下的玩家，才会被召入晋阳军议。
    if (w.erzhuTriggered && !w.erzhuCouncilDone && !w.pendingMajor
      && S.playerServes(st, 'erzhu') && dateNum >= 52803) {
      w.pendingMajor = 'erzhu_council';
    }

    // 北魏后期的北朝主线：东西分治、沙苑、邙山、玉壁、齐周代魏与周灭齐。
    if (!w.pendingMajor && dateNum >= 53401 && !w.northernSplitEvent) {
      w.pendingMajor = 'northern_split';
    } else if (!w.pendingMajor && dateNum >= 53710 && !w.shayuanTriggered) {
      w.pendingMajor = 'northern_shayuan';
    } else if (!w.pendingMajor && dateNum >= 54303 && !w.mangshanTriggered) {
      w.pendingMajor = 'northern_mangshan';
    } else if (!w.pendingMajor && dateNum >= 54610 && !w.yubiTriggered) {
      w.pendingMajor = 'northern_yubi';
    } else if (!w.pendingMajor && dateNum >= 55005 && !w.qiFounded) {
      w.pendingMajor = 'northern_qi';
    } else if (!w.pendingMajor && dateNum >= 55701 && !w.zhouFounded) {
      w.pendingMajor = 'northern_zhou';
    } else if (!w.pendingMajor && dateNum >= 57701 && !w.northUnified) {
      w.pendingMajor = 'northern_unified';
    }
  };

  S.consumeMajor = function (st) {
    const key = st.world.pendingMajor;
    st.world.pendingMajor = null;
    return key;
  };

  /* ------------------------------------------------------------------ */
  /* 事件效果                                                           */
  /* ------------------------------------------------------------------ */
  S.applyEffects = function (st, effects = {}) {
    const lines = [];
    if (!effects || typeof effects !== 'object') return lines;
    const p = st.player;
    const res = st.resources;

    const addRes = (key, amount) => {
      if (!amount) return;
      res[key] = Math.max(0, (res[key] || 0) + amount);
      if (key === 'silver' && amount > 0) st.stats.moneyEarned += amount;
      if (key === 'grain' && amount > 0) st.stats.grainEarned += amount;
      lines.push(`${key === 'silver' ? '银钱' : key === 'grain' ? '粮秣' : '战马'} ${U.fmtSigned(amount)}`);
    };
    if (effects.silver) addRes('silver', Math.round(effects.silver));
    if (effects.gold) addRes('silver', Math.round(effects.gold));
    if (effects.grain) addRes('grain', Math.round(effects.grain));
    if (effects.horses) addRes('horses', Math.round(effects.horses));

    if (effects.health) {
      p.health = U.clamp(p.health + Math.round(effects.health), 0, p.healthMax);
      lines.push(`体质 ${U.fmtSigned(effects.health)}`);
    }
    ['martial', 'cunning', 'commerce', 'governance', 'charisma'].forEach((attr) => {
      if (effects[attr]) {
        p[attr] = U.clamp((p[attr] || 0) + Math.round(effects[attr]), 0, 100);
        const label = { martial: '武略', cunning: '机谋', commerce: '商贾', governance: '治政', charisma: '声望气质' }[attr];
        lines.push(`${label} ${U.fmtSigned(effects[attr])}`);
      }
    });
    if (effects.fame) {
      p.fame = U.clamp(p.fame + Math.round(effects.fame), 0, 100);
      lines.push(`声望 ${U.fmtSigned(effects.fame)}`);
    }
    if (effects.merit) {
      p.merit = U.clamp(p.merit + Math.round(effects.merit), 0, 999);
      st.court.merit = p.merit;
      lines.push(`军功 ${U.fmtSigned(effects.merit)}`);
    }
    if (effects.corruption) {
      p.corruption = U.clamp(p.corruption + Math.round(effects.corruption), 0, 100);
      lines.push(`贪墨之名 ${U.fmtSigned(effects.corruption)}`);
    }
    if (effects.favor) {
      st.court.favor = U.clamp(st.court.favor + Math.round(effects.favor), 0, 100);
      lines.push(`主上恩宠 ${U.fmtSigned(effects.favor)}`);
    }
    if (effects.suspicion) {
      st.court.suspicion = U.clamp(st.court.suspicion + Math.round(effects.suspicion), 0, 100);
      lines.push(`主上猜疑 ${U.fmtSigned(effects.suspicion)}`);
    }
    if (effects.morale) {
      S.adjustUnitMorale(st, Math.round(effects.morale));
      lines.push(`军心 ${U.fmtSigned(effects.morale)}`);
    }
    if (effects.loyalty) {
      S.adjustUnitLoyalty(st, Math.round(effects.loyalty));
      lines.push(`忠心 ${U.fmtSigned(effects.loyalty)}`);
    }
    if (effects.training) {
      st.army.training = U.clamp((st.army.training || 0) + Math.round(effects.training), 0, 100);
      st.army.units.forEach((u) => { u.training = U.clamp(u.training + Math.round(effects.training), 0, 100); });
      lines.push(`训练 ${U.fmtSigned(effects.training)}`);
    }
    if (effects.supply) {
      st.army.supply = U.clamp((st.army.supply || 0) + Math.round(effects.supply), 0, 100);
      lines.push(`军需 ${U.fmtSigned(effects.supply)}`);
    }
    if (effects.arrears) {
      st.army.arrears = Math.max(0, st.army.arrears + Math.round(effects.arrears));
      lines.push(`欠饷 ${U.fmtSigned(effects.arrears)} 月`);
    }
    if (effects.soldiers) {
      const count = Math.round(effects.soldiers);
      if (count > 0) {
        const available = S.armyCapacity(st) - S.allTroops(st);
        const actual = Math.min(count, Math.max(0, available));
        if (actual > 0) {
          const type = effects.unitType || '步';
          const existing = st.army.units.find((u) => u.type === type && u.size < u.maxSize);
          if (existing) existing.size += actual;
          else S.addUnit(st, { type, size: actual });
          lines.push(`部曲 +${actual} 人`);
        } else lines.push('官身所限，无法再增兵');
      }
    }
    if (effects.loyaltyAll) S.adjustUnitLoyalty(st, Math.round(effects.loyaltyAll));
    if (effects.moraleAll) S.adjustUnitMorale(st, Math.round(effects.moraleAll));

    if (effects.relation && typeof effects.relation === 'object') {
      Object.entries(effects.relation).forEach(([fid, delta]) => {
        st.player.relations = st.player.relations || {};
        st.player.relations[fid] = U.clamp((st.player.relations[fid] || 0) + Number(delta || 0), -100, 100);
        const f = S.faction(st, fid);
        if (f) lines.push(`${f.name}关系 ${U.fmtSigned(delta)}`);
      });
    }

    if (effects.city) {
      const cityEffects = Array.isArray(effects.city) ? effects.city : [effects.city];
      cityEffects.forEach((ce) => {
        if (!ce) return;
        const city = ce.id ? S.getCity(st, ce.id) : S.currentCity(st);
        if (!city) return;
        if (ce.granary) { city.granary = U.clamp(city.granary + ce.granary, 0, city.maxGranary); lines.push(`${city.name}存粮 ${U.fmtSigned(ce.granary)}`); }
        if (ce.population) { city.population = Math.max(0, city.population + ce.population); lines.push(`${city.name}人口 ${U.fmtSigned(ce.population)}`); }
        if (ce.garrison) { city.garrison = Math.max(0, city.garrison + ce.garrison); lines.push(`${city.name}守军 ${U.fmtSigned(ce.garrison)}`); }
        if (ce.morale) { city.morale = U.clamp(city.morale + ce.morale, 0, 100); }
        if (ce.support) { city.support = U.clamp(city.support + ce.support, 0, 100); }
        if (ce.wall) { city.wall = U.clamp(city.wall + ce.wall, 0, 100); }
        if (ce.gentryRelation) { city.gentryRelation = U.clamp(city.gentryRelation + ce.gentryRelation, -100, 100); }
        if (ce.gentryInfluence) { city.gentryInfluence = U.clamp(city.gentryInfluence + ce.gentryInfluence, 0, 100); }
        if (ce.ablebodied) { city.ablebodied = Math.max(0, city.ablebodied + ce.ablebodied); }
        if (ce.faction) S.setCityFaction(st, city.id, ce.faction);
        if (ce.governor !== undefined) city.governor = ce.governor;
      });
    }

    if (effects.reveal && Array.isArray(effects.reveal)) {
      S.revealCities(st, effects.reveal);
    }
    if (effects.flag && typeof effects.flag === 'object') {
      Object.entries(effects.flag).forEach(([k, v]) => { st.story.flags[k] = v; });
    }
    if (effects.flags && typeof effects.flags === 'object') {
      Object.entries(effects.flags).forEach(([k, v]) => { st.story.flags[k] = v; });
    }
    if (effects.memory) S.remember(st, effects.memory);
    if (effects.consequence) {
      st.story.consequences.unshift(effects.consequence);
      if (st.story.consequences.length > 30) st.story.consequences.length = 30;
    }
    if (effects.activate) {
      (Array.isArray(effects.activate) ? effects.activate : [effects.activate]).forEach((fid) => S.activateFaction(st, fid));
    }
    if (effects.war) {
      const pairs = Array.isArray(effects.war[0]) ? effects.war : [effects.war];
      pairs.forEach((pair) => {
        if (Array.isArray(pair)) S.declareWar(st, pair[0], pair[1]);
      });
    }
    if (effects.peace) {
      const pairs = Array.isArray(effects.peace[0]) ? effects.peace : [effects.peace];
      pairs.forEach((pair) => {
        if (Array.isArray(pair)) S.makePeace(st, pair[0], pair[1]);
      });
    }
    if (effects.promote) {
      const r = S.tryPromote(st, { free: true });
      if (r.ok) lines.push(`升任${st.player.title}`);
    }
    if (effects.title) {
      st.player.title = effects.title;
      lines.push(`官职：${effects.title}`);
    }
    return lines;
  };

  /* ------------------------------------------------------------------ */
  /* 仕途                                                               */
  /* ------------------------------------------------------------------ */
  S.tryPromote = function (st, opts = {}) {
    if (!st.court.liege) return { ok: false, reason: '你尚未投效任何一方，无人可封你的官。' };
    const next = BW.RANKS[st.player.rank + 1];
    if (!next) return { ok: false, reason: '你已位极人臣。' };
    const merit = st.court.merit || st.player.merit;
    if (!opts.free && merit < next.merit) {
      return { ok: false, reason: `还需 ${next.merit - merit} 点军功，方可议升${next.title}。` };
    }
    if (!opts.free && st.court.favor < 8) {
      return { ok: false, reason: '主上对你尚无足够恩信，先立些功劳，或疏通一二。' };
    }
    st.player.rank += 1;
    st.player.title = next.title;
    st.player.merit = Math.max(0, st.player.merit - next.merit);
    st.court.merit = st.player.merit;
    st.court.favor = U.clamp(st.court.favor - 5, 0, 100);
    S.addLog(st, `【擢升】你被授为${next.title}，可统 ${S.armyCapacity(st)} 人。`, 'court');
    S.addChronicle(st, `升任${next.title}。`, 'promotion');
    U.bus.emit('promotion', { st, rank: st.player.rank });
    return { ok: true, rank: st.player.rank, title: next.title };
  };
  S.bribeSuperior = function (st, amount = 60) {
    if (!st.court.liege) return { ok: false, reason: '你尚无上级可贿。' };
    if (st.resources.silver < amount) return { ok: false, reason: '银钱不足。' };
    st.resources.silver -= amount;
    st.stats.moneySpent += amount;
    st.court.bribeCount += 1;
    st.player.corruption = U.clamp(st.player.corruption + 4, 0, 100);
    const favorGain = Math.round(3 + amount / 30);
    st.court.favor = U.clamp(st.court.favor + favorGain, 0, 100);
    st.court.suspicion = U.clamp(st.court.suspicion + U.rand(0, 3), 0, 100);
    let promoted = null;
    const next = BW.RANKS[st.player.rank + 1];
    if (next && st.court.favor >= 22 && U.chance(U.clamp(38 + amount / 6 + st.player.cunning * 0.2, 20, 88))) {
      const result = S.tryPromote(st, { free: true });
      if (result.ok) promoted = result.title;
    }
    S.addLog(st, `【行贿】你向${st.court.liegeName || '上官'}奉上 ${amount} 两银。恩宠 +${favorGain}${promoted ? `，得授${promoted}` : ''}。`, 'court');
    return { ok: true, favorGain, promoted, amount };
  };

  S.canJoinFaction = function (st) {
    if (!st || st.phase === 'dead') return { ok: false, reason: '此局已终。' };
    if (st.court.liege) {
      return { ok: false, reason: `你已在${st.court.liegeName || st.court.liege}麾下。若要改换门庭，先辞官。` };
    }
    if (st.player.faction === 'player') {
      return { ok: false, reason: '你已自立旗号，不能再以臣属身份投效他人。' };
    }
    return { ok: true, reason: '' };
  };

  S.joinFaction = function (st, factionId) {
    const joinCheck = S.canJoinFaction(st);
    if (!joinCheck.ok) return { ok: false, reason: joinCheck.reason };
    const faction = S.faction(st, factionId);
    if (!faction) return { ok: false, reason: '无此势力。' };
    if (!faction.active) return { ok: false, reason: '此势力尚未登上舞台。' };
    if (factionId === 'player') return { ok: false, reason: '你已在自己旗下。' };
    if (factionId === st.player.faction && st.court.liege) return { ok: false, reason: '你已在此势力之中。' };
    const oldFaction = st.player.faction;
    const oldLiege = st.court.liege;
    if (st.world.suppression?.active && factionId !== st.court.liegeFaction) {
      S.failSuppression(st, '你改换门庭，魏廷或建康朝廷的平叛诏书随之作废。');
    }
    if (oldFaction === 'player' && factionId !== 'player') {
      // 带着自己的地盘投效：城池名义上归入新主，实际仍由你治理。
      st.cities.forEach((c) => {
        if (c.faction === 'player') {
          c.faction = factionId;
          c.governor = 'player';
        }
      });
      S.addChronicle(st, `携${st.territories(st).length}城投效${faction.name}。`, 'join');
    }
    if (oldLiege && oldFaction !== factionId) {
      const oldF = S.faction(st, oldFaction);
      if (oldF) {
        st.player.relations = st.player.relations || {};
        st.player.relations[oldFaction] = U.clamp((st.player.relations[oldFaction] || 0) - 45, -100, 100);
      }
      // 背主改投，旧主不会再让你握着他的城池。
      st.cities.forEach((c) => {
        if (c.governor === 'player' && c.faction === oldFaction) {
          c.governor = null;
          S.addLog(st, `【失地】你离开${oldF?.name || oldFaction}后，${c.name}被旧主收回。`, 'court');
        }
      });
      st.player.betrayals += 1;
      S.declareWar(st, oldFaction, factionId, `${st.player.name}背${S.faction(st, oldFaction)?.name || oldFaction}而投${faction.name}，两方交恶。`);
      S.addChronicle(st, `你离开${S.faction(st, oldFaction)?.name || oldFaction}，改投${faction.name}。`, 'betrayal');
    }
    st.player.faction = factionId;
    st.story.flags = st.story.flags || {};
    st.story.flags.joined_liuzhen = factionId === 'liuzhen';
    st.world.activeFactions = U.uniq([...st.world.activeFactions, factionId]);
    st.court.liege = faction.liege;
    st.court.liegeFaction = factionId;
    st.court.liegeName = faction.liege;
    st.court.favor = 22;
    st.court.suspicion = 12;
    st.court.merit = 0;
    st.court.adviceCount = 0;
    st.player.merit = 0;
    st.player.rank = Math.max(st.player.rank, faction.join.rank || 1);
    st.player.title = faction.join.title || S.rankData(st).title;
    if (faction.join.silver) st.resources.silver += faction.join.silver;
    if (faction.join.grain) st.resources.grain += faction.join.grain;
    const capacity = S.armyCapacity(st) - S.allTroops(st);
    const troops = Math.min(capacity, faction.join.troops || 0);
    if (troops > 0 && st.army.units.length < S.maxUnits(st)) {
      S.addUnit(st, { type: faction.join.unitType || '步', size: troops, cityId: st.locationId });
    }
    // 若身处敌境，移往都城或最近友城
    const current = S.currentCity(st);
    if (current && (current.faction !== factionId)) {
      const dest = S.getCity(st, faction.capital) || st.cities.find((c) => c.faction === factionId);
      if (dest) {
        st.previousLocationId = st.locationId;
        st.locationId = dest.id;
        S.revealCities(st, [dest.id], { silent: true });
      }
    }
    st.player.joinedOnce = true;
    S.activateFaction(st, factionId);
    S.refreshWeather(st);
    S.addLog(st, `【投效】你归入${faction.name}${faction.liege ? '，主上' + faction.liege : ''}麾下，授${st.player.title}。`, 'court');
    S.addChronicle(st, `投效${faction.name}，授${st.player.title}。`, 'join');
    S.remember(st, `你投效${faction.name}，主上为${faction.liege}。`);
    S.updateAmbition(st);
    return { ok: true, faction, oldFaction };
  };

  S.leaveFaction = function (st, opts = {}) {
    if (!st.court.liege) return { ok: false, reason: '你本无主。' };
    const factionId = st.player.faction;
    const faction = S.faction(st, factionId);
    if (st.world.suppression?.active) S.failSuppression(st, '你辞去官身，平叛军务随之解除。');
    if (st.story?.flags) st.story.flags.joined_liuzhen = false;
    st.court.liege = null;
    st.court.liegeFaction = null;
    st.court.liegeName = '';
    st.court.favor = 0;
    st.court.suspicion = 0;
    st.court.merit = 0;
    st.player.merit = 0;
    st.player.title = '无主之将';
    if (st.player.relations) st.player.relations[factionId] = U.clamp((st.player.relations[factionId] || 0) - 30, -100, 100);
    st.cities.forEach((c) => {
      if (c.governor === 'player' && c.faction === factionId) c.governor = null;
    });
    const homeCity = S.getCity(st, st.player.townId);
    const homeFactionDef = homeCity ? st.factions[homeCity.faction] : null;
    const homeFaction = homeFactionDef && !homeFactionDef.hidden ? homeCity.faction : 'wei';
    st.player.faction = homeFaction;
    S.addLog(st, `【去官】你辞去${faction ? faction.name : ''}的官职，成为无主之人。可重新择主。`, 'court');
    S.addChronicle(st, `弃官离去，重为白身。`, 'court');
    return { ok: true };
  };

  S.maxTerritories = function (st) {
    // 自立之后不再限制可收入治下的城市数量；官职只约束臣属时期。
    if (st.player.faction === 'player') return 9999;
    return Math.max(1, 1 + Math.floor((st.player.rank || 0) / 1.5));
  };

  S.claimCityCost = function (city) {
    return 35 + Math.max(0, Math.round(((city?.wall || 40) - 40) * 0.8));
  };

  S.claimCityCheck = function (st, city) {
    const reasons = [];
    if (!city) reasons.push('没有可领的城。');
    if (S.territories(st).length >= S.maxTerritories(st)) {
      reasons.push(`领城已满（${S.maxTerritories(st)} 座），须升官或先放弃旧城`);
    }
    if (st.player.fame < 8) reasons.push('声望不足（需 8）');
    if (st.resources.silver < S.claimCityCost(city)) reasons.push(`需银 ${S.claimCityCost(city)} 两`);
    if (S.totalTroops(st) < 120) reasons.push('部曲不足（需 120 人）');
    return { ok: reasons.length === 0, reasons, cost: S.claimCityCost(city) };
  };

  S.canIndependence = function (st) {
    if (st.player.faction === 'player') {
      return { ok: false, reasons: ['你已自立旗号，不能再行一次自立之礼。'] };
    }
    const terr = S.territories(st);
    const reasons = [];
    if (!st.court.liege) reasons.push('你尚无官身，何谈自立');
    if (terr.length < 1) reasons.push('至少须治理一座城池');
    if (S.totalTroops(st) < 200) reasons.push('至少须有二百部曲');
    if (st.player.fame < 25) reasons.push('声望未孚，难以服众');
    if (!st.court.liege) {
      // 无主但已有城池与部曲，也可自立
      if (terr.length >= 1 && S.totalTroops(st) >= 200 && st.player.fame >= 25) reasons.length = 0;
    }
    return { ok: reasons.length === 0, reasons };
  };

  S.imperialSeats = function (st) {
    return S.territories(st).filter((c) => c.id === 'pingcheng' || ['州', '都'].includes(c.level) || c.capital);
  };

  S.canClaimKingdom = function (st) {
    const reasons = [];
    if (st.player.faction !== 'player') reasons.push('须先据城自立');
    if (st.player.kingdom) reasons.push('你已称王');
    if (S.territories(st).length < 5) reasons.push(`至少须据五城（现 ${S.territories(st).length} 城）`);
    if (st.player.fame < 30) reasons.push('声望不足（需 30）');
    if (st.resources.silver < 120) reasons.push('需银 120 两');
    return { ok: reasons.length === 0, reasons, cost: 120, cities: S.territories(st).length };
  };

  S.normalizeDynastyName = function (name, fallback = '大魏') {
    const clean = String(name || '').replace(/[<>"'\\/\s]/g, '').trim().slice(0, 4);
    return clean || fallback;
  };

  S.claimKingdom = function (st, dynastyName) {
    const check = S.canClaimKingdom(st);
    if (!check.ok) return { ok: false, reason: check.reasons.join('；') };
    const dynasty = S.normalizeDynastyName(dynastyName, st.player.dynastyName || '大魏');
    st.resources.silver -= check.cost;
    st.stats.moneySpent += check.cost;
    st.player.kingdom = true;
    st.player.dynastyName = dynasty;
    st.player.kingdomTitle = `${dynasty}王`;
    st.player.title = `${dynasty}王`;
    st.player.rank = Math.max(st.player.rank, 4);
    st.factions.player.name = `${dynasty}（王）`;
    st.world.tension = U.clamp(st.world.tension + 8, 0, 100);
    S.addLog(st, `【称王】你筑坛告天，建号${dynasty}，自立为${dynasty}王。`, 'milestone');
    S.addChronicle(st, `${st.player.name}称${dynasty}王，据${S.territories(st).map((c) => c.name).join('、')}。`, 'kingdom');
    S.addWorldLog(st, `【王号】${st.player.name}建号${dynasty}，自称${dynasty}王，北方诸侯侧目。`);
    S.updateAmbition(st);
    return { ok: true, dynasty };
  };

  S.canClaimEmpire = function (st) {
    const reasons = [];
    if (!st.player.kingdom) reasons.push('须先称王');
    if (st.player.empire) reasons.push('你已称帝');
    const seats = S.imperialSeats(st);
    if (!seats.length) reasons.push('须占据平城或州、都级城池');
    if (st.resources.silver < 300) reasons.push('需银 300 两');
    return { ok: reasons.length === 0, reasons, cost: 300, seats: seats.map((c) => c.name) };
  };

  S.claimEmpire = function (st, dynastyName) {
    const check = S.canClaimEmpire(st);
    if (!check.ok) return { ok: false, reason: check.reasons.join('；') };
    const dynasty = S.normalizeDynastyName(dynastyName, st.player.dynastyName || '大魏');
    st.resources.silver -= check.cost;
    st.stats.moneySpent += check.cost;
    st.player.empire = true;
    st.player.dynastyName = dynasty;
    st.player.empireTitle = `${dynasty}皇帝`;
    st.player.title = `${dynasty}皇帝`;
    st.player.rank = Math.max(st.player.rank, 5);
    st.factions.player.name = `${dynasty}朝`;
    if (st.world.puppetEmperor?.active) {
      st.world.puppetEmperor.active = false;
      st.world.puppetEmperor.broken = true;
      st.world.puppetEmperor.deposed = true;
      S.addWorldLog(st, `【废立】${st.player.name}废去傀儡皇帝，改由自己即皇帝位。`);
    }
    st.world.tension = U.clamp(st.world.tension + 16, 0, 100);
    st.world.chaos = U.clamp(st.world.chaos + 8, 0, 100);
    S.addLog(st, `【称帝】你即皇帝位，国号${dynasty}。天下从此多了一个自称正统的朝廷。`, 'major');
    S.addChronicle(st, `${st.player.name}建${dynasty}，即皇帝位，以${check.seats.join('、')}为京畿。`, 'emperor');
    S.addWorldLog(st, `【称帝】${st.player.name}建号${dynasty}，即皇帝位，四方势力或遣使、或兴兵。`);
    S.updateAmbition(st);
    return { ok: true, dynasty };
  };
  S.declareIndependence = function (st) {
    const check = S.canIndependence(st);
    if (!check.ok) return { ok: false, reason: check.reasons.join('；') };
    const oldFaction = st.player.faction;
    if (st.world.suppression?.active) S.failSuppression(st, '你据城自立，朝廷的平叛军务就此中断。');
    if (st.story?.flags) st.story.flags.joined_liuzhen = false;
    st.player.faction = 'player';
    st.player.title = '镇北将军';
    st.player.rank = Math.max(st.player.rank, 3);
    st.court.liege = null;
    st.court.liegeFaction = null;
    st.court.liegeName = '';
    st.court.favor = 100;
    st.court.suspicion = 0;
    st.factions.player.active = true;
    st.factions.player.hidden = false;
    if (!st.world.activeFactions.includes('player')) st.world.activeFactions.push('player');
    S.territories(st).forEach((c) => {
      c.faction = 'player';
      c.governor = 'player';
    });
    if (oldFaction && oldFaction !== 'player') {
      S.declareWar(st, oldFaction, 'player', `${st.player.name}据城自立，${S.faction(st, oldFaction)?.name || oldFaction}视之为叛。`);
    }
    S.addLog(st, '【自立】你不再奉他人号令，自立旗号。', 'milestone');
    S.addChronicle(st, `${st.player.name}自立为镇北将军，据${S.territories(st).map((c) => c.name).join('、') || '边地'}。`, 'independence');
    S.remember(st, '你据城自立，从此不再是任何人的臣属。');
    S.updateAmbition(st);
    return { ok: true };
  };

  /* ------------------------------------------------------------------ */
  /* 平叛军务                                                           */
  /* ------------------------------------------------------------------ */
  S.isRebelFaction = function (st, factionId) {
    const meta = BW.FACTIONS[factionId] || st.factions?.[factionId];
    return !!(meta && meta.rebel);
  };

  S.isSouthernOrigin = function (st) {
    if (!st || !st.player) return false;
    if (st.player.southernOrigin || st.player.originId === 'jiangnan') return true;
    const town = BW.CITY_BY_ID?.[st.player.townId];
    return !!(town && st.player.faction === 'liang'
      && ['江东', '淮南', '荆襄', '巴蜀'].includes(town.region));
  };

  S.isRebelAligned = function (st) {
    if (!st) return false;
    if (st.player?.faction && S.isRebelFaction(st, st.player.faction)) return true;
    if (st.court?.liegeFaction && S.isRebelFaction(st, st.court.liegeFaction)) return true;
    return !!st.story?.flags?.joined_liuzhen;
  };

  S.isWeiCourt = function (st) {
    return !!(st && st.court?.liegeFaction === 'wei' && !S.isRebelAligned(st));
  };

  S.isSuppressionCourt = function (st) {
    if (!st || !st.court?.liege || S.isRebelAligned(st)) return false;
    return st.court.liegeFaction === 'wei' || st.court.liegeFaction === 'liang';
  };

  S.playerServes = function (st, factionId) {
    if (!st || !factionId) return false;
    return st.player?.faction === factionId || st.court?.liegeFaction === factionId;
  };

  S.rebelFactions = function (st) {
    return Object.values(st.factions || {}).filter((f) => f && f.active && S.isRebelFaction(st, f.id));
  };

  S.suppressionTargets = function (st) {
    if (!st.court.liege) return [];
    if (S.isSouthernOrigin(st)) return [];
    if (!S.isSuppressionCourt(st)) return [];
    const liege = st.court.liegeFaction || st.player.faction;
    if (!liege || S.isRebelFaction(st, liege)) return [];
    return st.cities.filter((c) => S.isRebelFaction(st, c.faction)
      && c.faction !== st.player.faction
      && c.governor !== 'player');
  };

  S.suppressionWeight = function (city) {
    const table = { 都: 40, 州: 34, 郡: 26, 县: 18, 镇: 22, 关: 16, 牙帐: 30 };
    return table[city.level] || 20;
  };

  S.suppressionTarget = function (st) {
    const list = S.suppressionTargets(st);
    if (!list.length) return null;
    const sup = st.world.suppression;
    if (sup && sup.targetId) {
      const found = list.find((c) => c.id === sup.targetId);
      if (found) return found;
    }
    const here = S.currentCity(st) || st.cityIndex?.[st.locationId];
    const score = (c) => {
      const dist = here ? (c.lon - here.lon) ** 2 + (c.lat - here.lat) ** 2 : 0;
      return dist + c.garrison / 2600;
    };
    const target = [...list].sort((a, b) => score(a) - score(b))[0];
    if (sup) sup.targetId = target.id;
    return target;
  };

  S.cycleSuppressionTarget = function (st) {
    const sup = st.world.suppression;
    if (!sup || !sup.active) return null;
    const list = S.suppressionTargets(st);
    if (!list.length) return null;
    const idx = Math.max(0, list.findIndex((c) => c.id === sup.targetId));
    const next = list[(idx + 1) % list.length];
    sup.targetId = next.id;
    return next;
  };

  S.suppressionTabVisible = function (st) {
    return !!(st.court.liege
      && !S.isSouthernOrigin(st)
      && st.world.rebellionTriggered
      && S.isSuppressionCourt(st));
  };

  S.canRequestSuppression = function (st) {
    const sup = st.world.suppression;
    if (sup && sup.active) return { ok: false, reason: '平叛军务正在进行。', targets: [] };
    if (!st.world.rebellionTriggered) return { ok: false, reason: '六镇尚未举义，朝廷尚未开平叛之科。', targets: [] };
    if (S.isSouthernOrigin(st)) return { ok: false, reason: '南朝出身不参与北魏六镇的平叛军务；可走江左史线或正常北伐。', targets: [] };
    if (!st.court.liege) return { ok: false, reason: '你尚无主上，不能奉诏平叛。先投效一方。', targets: [] };
    if (S.isRebelAligned(st)) return { ok: false, reason: '你已身在义军之中，魏廷与建康都不会把平叛之权交给你。', targets: [] };
    if (!S.isSuppressionCourt(st)) return { ok: false, reason: '平叛是魏廷或建康朝廷的军务；你当前的主上不在其中。', targets: [] };
    const liege = st.court.liegeFaction || st.player.faction;
    const targets = S.suppressionTargets(st);
    if (!targets.length) return { ok: false, reason: '目下没有可进剿的贼城。', targets: [] };
    if (st.player.merit < 6) return { ok: false, reason: '军功不足，至少需 6 点军功方可请缨。', targets };
    if (sup && sup.completedDay && S.dayIndex(st) - sup.completedDay < 180) {
      return { ok: false, reason: '上一场平叛的余波未平，朝廷暂不另授军务。', targets };
    }
    if (sup && sup.failedDay && S.dayIndex(st) - sup.failedDay < 180) {
      return { ok: false, reason: '你上一场平叛失期，须待朝廷息怒后再请。', targets };
    }
    return { ok: true, reason: '', targets };
  };

  S.startSuppression = function (st) {
    const check = S.canRequestSuppression(st);
    if (!check.ok) return { ok: false, reason: check.reason };
    const targets = check.targets;
    const target = S.suppressionTarget(st) || targets[0];
    const day = S.dayIndex(st);
    const previous = st.world.suppression || {};
    if (target && !S.isAtWar(st, st.court.liegeFaction, target.faction)) {
      S.declareWar(st, st.court.liegeFaction, target.faction,
        `${st.court.liegeName || '朝廷'}下诏讨伐${S.faction(st, target.faction)?.name || '贼军'}。`);
    }
    st.world.suppression = {
      active: true,
      liege: st.court.liegeFaction || st.player.faction,
      liegeName: st.court.liegeName || '',
      title: '平叛都督',
      startDay: day,
      deadlineDay: day + 540,
      targetId: target ? target.id : null,
      progress: 0,
      required: 100,
      victories: 0,
      meritEarned: 0,
      completed: false,
      completedDay: previous.completedDay || null,
      failed: false,
      failedDay: previous.failedDay || null,
    };
    if (target) S.revealCities(st, [target.id], { silent: true });
    st.court.appointment = '平叛都督';
    st.court.favor = U.clamp(st.court.favor + 6, 0, 100);
    st.player.fame = U.clamp(st.player.fame + 4, 0, 100);
    st.player.merit += 6;
    st.court.merit = st.player.merit;
    st.resources.silver += 80;
    st.resources.grain += 120;
    st.stats.moneyEarned += 80;
    st.stats.grainEarned += 120;
    const unit = S.addUnit(st, {
      type: '步',
      size: 300,
      name: '平叛别部',
      loyalty: 64,
      training: 55,
      cityId: st.locationId,
    });
    if (!unit.ok) {
      st.resources.silver += 120;
      st.resources.grain += 120;
      st.stats.moneyEarned += 120;
      st.stats.grainEarned += 120;
    }
    S.addLog(st, `【奉诏】你被授为平叛都督，赐银八十两、粮一百二十石${unit.ok ? '，并拨平叛别部三百人' : '，另折银粮犒军'}。`, 'court');
    S.addChronicle(st, `奉诏平叛，首指${target ? target.name : '贼城'}。`, 'suppression');
    S.addWorldLog(st, `【朝廷】授${st.player.name}平叛都督，督军进剿${target ? target.name : '贼军'}。`);
    S.addLog(st, `【平叛】首期军令：收复${target ? target.name : '贼城'}。限五百四十日。`, 'war');
    S.updateAmbition(st);
    return { ok: true, target, unit: unit.ok ? unit.unit : null };
  };

  S.completeSuppression = function (st) {
    const sup = st.world.suppression;
    if (!sup || !sup.active) return [];
    sup.active = false;
    sup.completed = true;
    sup.completedDay = S.dayIndex(st);
    sup.progress = 100;
    sup.targetId = null;
    st.court.appointment = '平叛都督';
    st.resources.silver += 500;
    st.resources.grain += 700;
    st.stats.moneyEarned += 500;
    st.stats.grainEarned += 700;
    st.player.fame = U.clamp(st.player.fame + 18, 0, 100);
    st.player.merit += 30;
    st.court.merit = st.player.merit;
    st.court.favor = U.clamp(st.court.favor + 12, 0, 100);
    st.world.tension = U.clamp(st.world.tension - 12, 0, 100);
    const promoted = S.tryPromote(st, { free: true });
    S.addLog(st, `【平叛】贼军大势已去，朝廷嘉奖：银五百两、粮七百石，军功三十，声望十八。${promoted.ok ? `擢升${promoted.title}。` : ''}`, 'milestone');
    S.addChronicle(st, `平叛功成，复${sup.victories}城。`, 'suppression');
    S.addWorldLog(st, `【大捷】${st.player.name}平定一路贼军，斩获甚众。`);
    S.remember(st, '你奉诏平叛，收复多座贼城，朝廷的封赏与猜忌一同到来。');
    U.bus.emit('suppressionComplete', { st, suppression: sup });
    return [`平叛功成：复${sup.victories}城，获银五百两、粮七百石。`];
  };

  S.failSuppression = function (st, reason) {
    const sup = st.world.suppression;
    if (!sup || !sup.active) return [];
    sup.active = false;
    sup.failed = true;
    sup.failedDay = S.dayIndex(st);
    st.court.favor = U.clamp(st.court.favor - 12, 0, 100);
    st.court.suspicion = U.clamp(st.court.suspicion + 8, 0, 100);
    st.player.fame = Math.max(0, st.player.fame - 5);
    S.addLog(st, `【失期】${reason || '平叛军务失期，朝廷震怒。'}`, 'danger');
    S.addWorldLog(st, `【朝廷】${st.player.name}平叛失期，诏书切责。`);
    return [reason || '平叛军务失期。'];
  };

  S.recordSuppressionCapture = function (st, city, oldFaction, newFaction) {
    const sup = st.world.suppression;
    if (!sup || !sup.active) return [];
    if (S.isSouthernOrigin(st) || !S.isSuppressionCourt(st)) return [];
    if (!S.isRebelFaction(st, oldFaction)) return [];
    if (newFaction !== st.player.faction && newFaction !== 'player') return [];
    const points = S.suppressionWeight(city);
    sup.progress = U.clamp(sup.progress + points, 0, 100);
    sup.victories += 1;
    sup.targetId = null;
    st.player.merit += 6;
    st.court.merit = st.player.merit;
    st.player.fame = U.clamp(st.player.fame + 3, 0, 100);
    st.resources.silver += 60;
    st.resources.grain += 30;
    st.stats.moneyEarned += 60;
    st.stats.grainEarned += 30;
    const reports = [`平叛战功：收复${city.name}，进度 ${sup.progress}/100。`];
    S.addLog(st, `【平叛】收复${city.name}，朝廷记功。进度 ${sup.progress}/100。`, 'war');
    if (sup.progress >= 100 || S.suppressionTargets(st).length === 0) {
      reports.push(...S.completeSuppression(st));
    } else {
      const next = S.suppressionTarget(st);
      if (next) S.addLog(st, `【军令】下一个目标：${next.name}。`, 'war');
    }
    return reports;
  };

  S.checkSuppression = function (st) {
    const sup = st.world.suppression;
    if (!sup || !sup.active) return [];
    if (S.isSouthernOrigin(st) || !S.isSuppressionCourt(st)) {
      return S.failSuppression(st, '你已不在可平叛的朝廷麾下，平叛诏书作废。');
    }
    if (S.dayIndex(st) > sup.deadlineDay) {
      return S.failSuppression(st, '平叛军务逾期，贼势未平。');
    }
    if (S.suppressionTargets(st).length === 0) {
      return S.completeSuppression(st);
    }
    return [];
  };

  /* ------------------------------------------------------------------ */
  /* 城池攻取与治理                                                     */
  /* ------------------------------------------------------------------ */
  S.installGovernor = function (st, cityId, who = 'player') {
    const city = S.getCity(st, cityId);
    if (!city) return;
    city.governor = who;
    if (who === 'player') {
      S.addLog(st, `【领郡】${city.name}由你治理。`, 'court');
      S.addChronicle(st, `受命治理${city.name}。`, 'governor');
      S.updateAmbition(st);
    }
  };
  S.commanderyCities = function (st, seatId) {
    return st.cities.filter((c) => c.commandery === seatId);
  };

  S.neighborCommanderySeat = function (st, city, excludedSeatId) {
    if (!city) return null;
    const seatIds = new Set(st.cities.filter((c) => c.seat).map((c) => c.id));
    const roadSeats = (BW.ROAD_ADJ[city.id] || [])
      .map((e) => e.to)
      .filter((id) => seatIds.has(id) && id !== excludedSeatId)
      .map((id) => S.getCity(st, id))
      .filter(Boolean);
    if (roadSeats.length) {
      return roadSeats.sort((a, b) => {
        const da = Math.hypot(a.lon - city.lon, a.lat - city.lat);
        const db = Math.hypot(b.lon - city.lon, b.lat - city.lat);
        return da - db;
      })[0];
    }
    const sameProvince = st.cities.filter((c) => c.seat && c.province === city.province && c.id !== excludedSeatId);
    if (!sameProvince.length) return null;
    return sameProvince.sort((a, b) => {
      const da = Math.hypot(a.lon - city.lon, a.lat - city.lat);
      const db = Math.hypot(b.lon - city.lon, b.lat - city.lat);
      return da - db;
    })[0];
  };

  S.triggerCommanderySurrender = function (st, seatCity) {
    if (!seatCity || !seatCity.seat || st.player.faction !== 'player') return null;
    const seatId = seatCity.id;
    const local = S.commanderyCities(st, seatId).filter((c) => c.id !== seatId);
    const same = local.filter((c) => c.faction !== 'player' && c.governor !== 'player');
    same.forEach((c) => {
      S.setCityFaction(st, c.id, 'player');
      c.governor = 'player';
      c.morale = U.clamp(c.morale + 3, 0, 100);
      c.support = U.clamp(c.support + 2, 0, 100);
    });
    const sameIds = new Set([seatCity.id, ...local.map((c) => c.id)]);
    const neighborPool = st.cities.filter((c) => c.commandery !== seatId
      && c.faction !== 'player'
      && c.governor !== 'player'
      && c.faction !== 'anti_puppet'
      && !c.capital
      && (BW.ROAD_ADJ[c.id] || []).some((e) => sameIds.has(e.to)));
    const neighbors = [];
    neighborPool.forEach((c) => {
      const neighborSeat = S.neighborCommanderySeat(st, c, seatId);
      const chance = U.clamp(0.22 + (c.support || 0) / 220 + (st.player.fame || 0) / 400
        + S.gentryGrainFactor(c) * 0.12 - (c.wall || 0) / 420, 0.15, 0.88);
      const toPlayer = U.chance(chance * 100);
      if (toPlayer) {
        S.setCityFaction(st, c.id, 'player');
        c.governor = 'player';
        c.support = U.clamp(c.support + 2, 0, 100);
        neighbors.push({ id: c.id, name: c.name, toPlayer: true });
      } else if (neighborSeat && neighborSeat.faction !== c.faction) {
        S.setCityFaction(st, c.id, neighborSeat.faction);
        c.governor = null;
        neighbors.push({ id: c.id, name: c.name, toPlayer: false, to: neighborSeat.name });
      }
    });
    const sameNames = same.map((c) => c.name);
    if (sameNames.length) {
      S.addLog(st, `【州郡】${seatCity.name}治所既下，${sameNames.join('、')}等属县开城归附。`, 'major');
      S.addWorldLog(st, `【州郡】${seatCity.name}治所易手，${sameNames.length}座属县随之归附${st.player.name}。`);
    }
    const toMe = neighbors.filter((n) => n.toPlayer);
    const toOther = neighbors.filter((n) => !n.toPlayer);
    if (toMe.length) S.addWorldLog(st, `【传檄】${toMe.map((n) => n.name).join('、')}愿降${st.player.name}。`);
    if (toOther.length) S.addWorldLog(st, `【观望】${toOther.map((n) => `${n.name}投${n.to}`).join('、')}。`);
    return { seatId, seatName: seatCity.name, same: sameNames, neighbors };
  };

  S.captureCity = function (st, cityId, opts = {}) {
    const city = S.getCity(st, cityId);
    if (!city) return { ok: false };
    const newFaction = opts.faction || st.player.faction;
    const oldFaction = city.faction;
    const oldGarrison = city.garrison;
    city.faction = newFaction;
    city.commanderName = null;
    city.commanderSuspicion = null;
    city.commanderLoyalty = null;
    city.governor = opts.governor !== undefined
      ? opts.governor
      : newFaction === 'player' ? 'player' : null;
    city.garrison = Math.max(120, Math.round((opts.garrison != null ? opts.garrison : oldGarrison * 0.12) + 80));
    city.morale = U.clamp(48 + Math.round(st.player.charisma * 0.2), 10, 100);
    city.support = U.clamp(city.support - (opts.sacked ? 12 : 4), 0, 100);
    city.granary = Math.max(0, Math.round(city.granary * (opts.sacked ? 0.55 : 0.82)));
    city.siege = null;
    if (opts.loot) {
      st.resources.silver += opts.loot.silver || 0;
      st.resources.grain += opts.loot.grain || 0;
      st.stats.moneyEarned += opts.loot.silver || 0;
      st.stats.grainEarned += opts.loot.grain || 0;
    }
    st.stats.citiesCaptured += 1;
    S.activateFaction(st, newFaction);
    S.addLog(st, `【克城】${city.name}落入${S.faction(st, newFaction)?.name || newFaction}之手。`, 'war');
    S.addChronicle(st, `${city.name}易帜。`, 'map');
    S.checkCapitalFall(st, city, oldFaction, newFaction);
    if (oldFaction === 'erzhu') S.checkErzhuCollapse(st, city.id);
    S.checkFactionSeatFall(st, city, oldFaction, newFaction);
    S.factionDestroyed(st, oldFaction, city);
    S.checkUnification(st);
    if (st.locationId === city.id && newFaction !== st.player.faction) {
      S.escapePlayerToNearestBorder(st, city);
    }
    const commanderyCascade = newFaction === 'player' && st.player.faction === 'player' && city.seat
      ? S.triggerCommanderySurrender(st, city)
      : null;
    const suppressionReports = opts.playerLed ? S.recordSuppressionCapture(st, city, oldFaction, newFaction) : [];
    S.updateAmbition(st);
    U.bus.emit('cityChanged', { st, city, oldFaction });
    return { ok: true, city, suppression: suppressionReports, commanderyCascade };
  };

  S.cityDailyConsumption = function (city) {
    return Math.max(10, Math.round(city.garrison * 0.03 + city.population * 0.005));
  };
  S.citySupplyDays = function (city) {
    return Math.max(0, Math.floor(city.granary / S.cityDailyConsumption(city)));
  };
  S.siegeForceCheck = function (city, forceSize) {
    const garrison = Math.max(0, Math.round(city?.garrison || 0));
    const required = garrison * 2;
    const force = Math.max(0, Math.round(forceSize || 0));
    return {
      ok: force >= required,
      required,
      force,
      mode: force >= required ? 'siege' : 'cut',
      reason: force >= required ? '' : `兵力不足守军两倍（${required} 人），不能合围，只能断粮道。`,
    };
  };

  S.cityDefensePower = function (city) {
    const base = city.garrison * (0.65 + city.wall / 140) * (0.55 + city.morale / 160) * (1 + city.support / 400);
    const own = city.faction === 'player' || city.governor === 'player'
      || (BW.state && city.faction === BW.state.player.faction);
    return Math.round(base * (own ? 1 : 1.18));
  };
  S.playerFieldPower = function (st, forceSize) {
    const troops = forceSize != null ? Math.max(0, Math.round(Number(forceSize) || 0)) : S.totalTroops(st);
    if (!troops) return 0;
    const generalPower = S.generalBonus(st).power;
    const all = st.army.units || [];
    const total = all.reduce((n, u) => n + (u.size || 0), 0);
    const armor = total ? all.reduce((n, u) => n + (u.armor || 0) * (u.size || 0), 0) / total : 0;
    return Math.round(troops * (0.55 + S.armyMorale(st) / 170) * (0.7 + S.avgTraining(st) / 250)
      * (1 + st.player.martial / 300) * (1 + generalPower) * (1 + armor / 300));
  };
  S.resetCityCommander = function (city) {
    if (!city) return;
    city.commanderName = null;
    city.commanderSuspicion = null;
    city.commanderLoyalty = null;
  };

  S.cityCommander = function (st, city) {
    if (!city) return null;
    if (city.faction === 'player' || city.governor === 'player') {
      const manager = city.generalGovernorId
        ? (st.generals || []).find((g) => g.id === city.generalGovernorId)
        : null;
      if (manager) {
        return {
          name: manager.name,
          title: '城守',
          suspicion: 0,
          loyalty: manager.loyalty || 70,
          player: true,
          general: manager,
        };
      }
      return { name: st.player?.name || '守将', suspicion: 0, loyalty: 100, player: true };
    }
    if (!city.commanderName) {
      const rng = U.rng(`city-command:${city.id}:${city.faction || 'wei'}`);
      city.commanderName = GENERAL_SURNAMES[Math.floor(rng() * GENERAL_SURNAMES.length)]
        + GENERAL_GIVEN[Math.floor(rng() * GENERAL_GIVEN.length)];
    }
    if (city.commanderSuspicion == null) {
      const rng = U.rng(`city-suspicion:${city.id}:${city.faction || 'wei'}`);
      city.commanderSuspicion = U.clamp(Math.round(4 + rng() * 48 + Math.max(0, (st.world?.chaos || 0) - 35) * 0.16), 0, 90);
    }
    if (city.commanderLoyalty == null) {
      const rng = U.rng(`city-loyalty:${city.id}:${city.faction || 'wei'}`);
      city.commanderLoyalty = U.clamp(Math.round(48 + rng() * 40), 20, 100);
    }
    return {
      name: city.commanderName,
      suspicion: Math.round(city.commanderSuspicion),
      loyalty: Math.round(city.commanderLoyalty),
      warlordId: city.warlordId || null,
    };
  };

  S.adjustCityCommanderSuspicion = function (st, city, amount) {
    if (!city) return 0;
    S.cityCommander(st, city);
    city.commanderSuspicion = U.clamp((city.commanderSuspicion || 0) + (Number(amount) || 0), 0, 100);
    return city.commanderSuspicion;
  };

  S.surrenderAssessment = function (st, city, offer = {}) {
    const troops = offer.forceSize != null ? Math.max(0, Math.round(Number(offer.forceSize) || 0)) : S.totalTroops(st);
    const fieldPower = S.playerFieldPower(st, troops);
    const defensePower = S.cityDefensePower(city);
    const ratio = fieldPower / Math.max(1, defensePower);
    const supplyDays = S.citySupplyDays(city);
    const enemyStats = S.factionStats(st, city.faction);
    const ownStats = S.factionStats(st, st.player.faction);
    const factionRatio = enemyStats.power / Math.max(1, ownStats.power);
    const moraleLow = 100 - city.morale;
    const foodLow = U.clamp(100 - (supplyDays / 90) * 100, 0, 100);
    const commander = S.cityCommander(st, city);
    const suspected = !!commander && commander.suspicion >= 60;
    const starved = supplyDays <= 0 || city.granary <= 0;
    const ratioFactor = U.clamp((ratio - 0.35) * 42, 0, 30);
    const moraleFactor = U.clamp(moraleLow * 0.18, 0, 18);
    const foodFactor = U.clamp(foodLow * 0.24, 0, 22);
    const sizeFactor = U.clamp((1 - U.clamp(factionRatio, 0.3, 3) / 3) * 8, 0, 8);
    const reputation = U.clamp(st.player.fame * 0.05 + st.army.victories * 0.8, 0, 8);
    const rewardValue = offer.reward || 0;
    const rewardFactor = U.clamp(rewardValue * 0.022, 0, 10);
    const deception = offer.deceive ? U.clamp(st.player.cunning * 0.06, 0, 6) : 0;
    const bribe = offer.bribe || 0;
    const bribeFactor = U.clamp(bribe / 30, 0, 8);
    const spy = offer.spy ? 7 : 0;
    const gearFactor = U.clamp((Number(offer.siegeGear) || 0) * 0.06, 0, 6);
    const wallPenalty = U.clamp(city.wall * 0.05, 0, 6);
    const suspicionFactor = U.clamp((commander?.suspicion || 0) * 0.16, 0, 15);
    const score = U.clamp(
      Math.round(5 + ratioFactor + moraleFactor + foodFactor + sizeFactor + reputation
        + rewardFactor + deception + bribeFactor + spy + gearFactor + suspicionFactor - wallPenalty),
      0,
      100
    );
    const threshold = 68;
    let chance;
    if (starved) {
      chance = U.clamp(Math.round(76 + (score - threshold) * 0.32 + (suspected ? 5 : 0)), 76, 96);
    } else if (suspected) {
      chance = U.clamp(Math.round(38 + (score - threshold) * 0.9 + suspicionFactor * 0.5), 28, 82);
    } else {
      chance = U.clamp(Math.round(4 + (score - threshold) * 0.82), 2, 38);
      if (city.morale < 20) chance = Math.min(44, chance + 3);
    }
    if (city.faction === 'player') chance = 0;
    return {
      score,
      chance,
      threshold,
      ratio: U.round(ratio, 2),
      fieldPower,
      defensePower,
      supplyDays,
      factionRatio: U.round(factionRatio, 2),
      commander,
      suspected,
      starved,
      factors: {
        troops: Math.round(ratioFactor),
        morale: Math.round(moraleFactor),
        food: Math.round(foodFactor),
        size: Math.round(sizeFactor),
        reputation: Math.round(reputation),
        reward: Math.round(rewardFactor),
        deception: Math.round(deception),
        bribe: Math.round(bribeFactor),
        spy: Math.round(spy),
        suspicion: Math.round(suspicionFactor),
        wall: -Math.round(wallPenalty),
      },
      enemyStats,
      ownStats,
    };
  };

  /* ------------------------------------------------------------------ */
  /* 存读档                                                             */
  /* ------------------------------------------------------------------ */
  S.save = function (st, opts = {}) {
    try {
      const copy = U.deepClone({ ...st, cities: st.cities, cityIndex: undefined });
      delete copy.cityIndex;
      copy.ui = copy.ui || {};
      copy.ui.lastSaveAt = Date.now();
      copy.buildVersion = BW.BUILD?.version || copy.buildVersion || '0.10.0';
      const json = JSON.stringify(copy);
      const previous = U.storage.get(BW.SAVE_KEY);
      if (previous && !opts.noBackup) U.storage.set(S.SAVE_BACKUP_KEY, previous);
      const ok = U.storage.set(BW.SAVE_KEY, json);
      if (U.pogglo) U.pogglo.save(copy);
      if (ok || U.pogglo?.available) {
        S.addLog(st, '【存卷】已记下这一段风尘。', 'system');
        U.bus.emit('saved', { st });
        return true;
      }
      return false;
    } catch (e) {
      console.warn('save failed', e);
      return false;
    }
  };
  S.hasSave = function () {
    return !!(U.storage.get(BW.SAVE_KEY) || U.storage.get(S.SAVE_BACKUP_KEY) || U.pogglo?.cachedSave);
  };
  S.load = function () {
    const keys = [BW.SAVE_KEY, S.SAVE_BACKUP_KEY];
    let lastError = null;
    if (!U.storage.get(BW.SAVE_KEY) && !U.storage.get(S.SAVE_BACKUP_KEY) && U.pogglo?.cachedSave) {
      try {
        return S.migrate(JSON.parse(JSON.stringify(U.pogglo.cachedSave)));
      } catch (e) {
        lastError = e;
      }
    }
    for (let i = 0; i < keys.length; i++) {
      try {
        const raw = U.storage.get(keys[i]);
        if (!raw) continue;
        const data = S.migrate(JSON.parse(raw));
        if (!data) continue;
        if (i === 1) {
          data.ui = data.ui || {};
          data.ui.recoveredFromBackup = true;
          S.addLog(data, '【存卷】主存档不可读，已从上一份备份恢复。', 'system');
        }
        return data;
      } catch (e) {
        lastError = e;
      }
    }
    if (lastError) console.warn('load failed', lastError);
    return null;
  };
  S.migrate = function (st) {
    if (!st) return null;
    st.version = st.version || S.VERSION;
    st.buildVersion = st.buildVersion || '0.9.0';
    st.cities = st.cities || [];
    const savedCityIds = new Set(st.cities.map((c) => c.id));
    BW.CITIES.forEach((c) => {
      if (!savedCityIds.has(c.id)) st.cities.push(U.deepClone(c));
    });
    st.cityIndex = {};
    (st.cities || []).forEach((c) => {
      st.cityIndex[c.id] = c;
      if (!c.gentryClans) c.gentryClans = [];
      // 围城是瞬时的交互状态，不随存档恢复，避免读档后卡在围城中。
      c.siege = null;
      c.maxGranary = c.maxGranary || Math.round(c.granary * 2.4);
      c.gentryRelation = c.gentryRelation != null ? c.gentryRelation : 10;
      S.ensureClanRelations(c);
    });
    st.factions = st.factions || U.deepClone(BW.FACTIONS);
    st.knownCities = st.knownCities || [];
    st.log = st.log || [];
    st.chronicle = st.chronicle || [];
    st.world = st.world || {};
    st.world.wars = st.world.wars || [];
    st.world.activeFactions = st.world.activeFactions || ['wei'];
    st.world.log = st.world.log || [];
    st.army = st.army || { units: [], supply: 80, training: 20, victories: 0, defeats: 0, arrears: 0 };
    st.army.units = (st.army.units || []).filter((u) => u && u.size > 0);
    st.army.units.forEach((u) => { if (u.armor == null) u.armor = 25; });
    (st.detachments || []).forEach((d) => {
      (d.units || []).forEach((u) => { if (u.armor == null) u.armor = 25; });
    });
    st.story = st.story || {};
    st.story.flags = st.story.flags || {};
    st.story.memory = st.story.memory || [];
    st.story.consequences = st.story.consequences || [];
    st.story.focusCities = st.story.focusCities || st.knownCities.slice();
    st.court = st.court || { liege: null, favor: 0, suspicion: 0, merit: 0 };
    st.player.joinedOnce = !!(st.player.joinedOnce || st.court.liege);
    st.court.appointment = st.court.appointment || '';
    st.world.suppression = st.world.suppression || null;
    st.world.factionFallQueue = st.world.factionFallQueue || [];
    st.world.unified = !!st.world.unified;
    st.world.liangNorthTriggered = !!st.world.liangNorthTriggered;
    st.world.liangChenTriggered = !!st.world.liangChenTriggered;
    st.world.liangHoujingTriggered = !!st.world.liangHoujingTriggered;
    st.world.liangSiegeTriggered = !!st.world.liangSiegeTriggered;
    st.world.northernSplit = !!st.world.northernSplit;
    st.world.northernSplitEvent = !!st.world.northernSplitEvent;
    st.world.shayuanTriggered = !!st.world.shayuanTriggered;
    st.world.mangshanTriggered = !!st.world.mangshanTriggered;
    st.world.yubiTriggered = !!st.world.yubiTriggered;
    st.world.qiFounded = !!st.world.qiFounded;
    st.world.zhouFounded = !!st.world.zhouFounded;
    st.world.northUnified = !!st.world.northUnified;
    st.world.erzhuCouncilDone = !!st.world.erzhuCouncilDone;
    st.world.erzhuChoices = st.world.erzhuChoices || {};
    // 修复旧存档里“投了六镇却仍是魏臣”的对齐错误。
    if (st.story.flags.joined_liuzhen && st.player.faction !== 'liuzhen') {
      st.player.faction = 'liuzhen';
      st.court.liege = '破六韩拔陵';
      st.court.liegeFaction = 'liuzhen';
      st.court.liegeName = '破六韩拔陵';
      st.player.title = '幢主';
      st.player.joinedOnce = true;
    }
    if (st.world.suppression?.active && !S.isWeiCourt(st)) {
      S.failSuppression(st, '你已不在魏廷或建康朝廷麾下，平叛诏书作废。');
    }
    st.player.fame = st.player.fame || 0;
    st.player.relations = st.player.relations || {};
    st.player.rank = st.player.rank || 0;
    st.ui = st.ui || {};
    st.ui.autoTimeline = !!st.ui.autoTimeline;
    st.ui.historyLine = !!st.ui.historyLine;
    st.weather = st.weather || S.rollWeatherForCity(S.getCity(st, st.locationId), st.date);
    st.phase = st.phase || 'play';
    S.ensureWorldExtras(st);
    S.syncFactionState(st);
    return st;
  };
  S.deleteSave = function () {
    U.storage.remove(BW.SAVE_KEY);
    U.storage.remove(S.SAVE_BACKUP_KEY);
    if (U.pogglo) U.pogglo.clear();
  };
  S.SAVE_SLOT_COUNT = 3;
  S.slotKey = function (index) {
    return `${BW.SAVE_KEY}-slot-${index}`;
  };
  S.saveSlot = function (st, index) {
    try {
      const i = U.clamp(Math.round(Number(index) || 1), 1, S.SAVE_SLOT_COUNT);
      const copy = U.deepClone({ ...st, cities: st.cities, cityIndex: undefined });
      return U.storage.set(S.slotKey(i), JSON.stringify(copy));
    } catch (e) {
      return false;
    }
  };
  S.loadSlot = function (index) {
    try {
      const raw = U.storage.get(S.slotKey(index));
      if (!raw) return null;
      const data = S.migrate(JSON.parse(raw));
      if (data) data.ui = { ...(data.ui || {}), loadedFromSlot: true };
      return data;
    } catch (e) {
      return null;
    }
  };
  S.listSlots = function () {
    const out = [];
    for (let i = 1; i <= S.SAVE_SLOT_COUNT; i++) {
      let data = null;
      try {
        const raw = U.storage.get(S.slotKey(i));
        if (raw) data = JSON.parse(raw);
      } catch (e) { data = null; }
      out.push({
        index: i,
        empty: !data,
        data,
        player: data?.player?.name || '',
        date: data?.date || null,
        faction: data?.player?.faction || '',
        cityId: data?.locationId || '',
      });
    }
    return out;
  };
  S.deleteSlot = function (index) {
    return U.storage.remove(S.slotKey(index));
  };
  S.exportSave = function (st) {
    try {
      return btoa(unescape(encodeURIComponent(JSON.stringify({ ...st, cityIndex: undefined }))));
    } catch (e) {
      return null;
    }
  };
  S.importSave = function (encoded) {
    try {
      const text = String(encoded || '').trim();
      let raw;
      if (text.startsWith('{')) {
        raw = JSON.parse(text);
      } else {
        raw = JSON.parse(decodeURIComponent(escape(atob(text))));
      }
      if (!raw || !raw.player || !Array.isArray(raw.cities)) return null;
      return S.migrate(raw);
    } catch (e) {
      return null;
    }
  };

  /* ------------------------------------------------------------------ */
  /* 其他                                                               */
  /* ------------------------------------------------------------------ */
  S.canPlayerFight = function (st) {
    return S.totalTroops(st) > 0 && S.armyMorale(st) > 8;
  };
  S.playerHealthState = function (st) {
    if (st.player.health <= 0) return { label: '垂危', color: '#b04032' };
    if (st.player.health < 35) return { label: '伤重', color: '#c47a45' };
    if (st.player.health < 70) return { label: '有伤', color: '#be9c54' };
    return { label: '安好', color: '#7d9b78' };
  };
  S.suspicionState = function (st) {
    const v = st.court.suspicion;
    if (v >= 80) return { label: '大祸将至', color: '#c94836' };
    if (v >= 55) return { label: '见疑', color: '#c98b45' };
    if (v >= 30) return { label: '微澜', color: '#bba15d' };
    return { label: '未生疑', color: '#819577' };
  };
  S.ambitionProgress = function (st) {
    const cur = st.player.ambition || 0;
    const total = BW.AMBITIONS.length - 1;
    return Math.round((cur / Math.max(1, total)) * 100);
  };
  S.stageName = function (st) {
    if (st.world.suppression?.active) return '奉诏平叛';
    if (st.player.faction === 'player') return '自立·逐鹿';
    if (st.story.flags.joined_liuzhen) return '六镇烽烟';
    if (st.world.rebellionTriggered) return '边镇离乱';
    if (st.court.liege) return '匹马入局';
    if (S.totalTroops(st) > 0) return '初拥部曲';
    const city = S.currentCity(st);
    if (city && ['江东', '淮南', '荆襄', '巴蜀'].includes(city.region)) return '江左风尘';
    return '边镇风尘';
  };
  S.chapterTitle = function (st) {
    return S.stageName(st);
  };
  S.currentObjective = function (st) {
    if (st.player.health <= 0) return '你已倒下，此局终了。';
    if (!st.army.units.length) {
      const city = S.currentCity(st);
      return city && ['江东', '淮南', '荆襄', '巴蜀'].includes(city.region)
        ? '在江左观风色，或募一队乡勇，先让自己不再孤身一人。'
        : '在镇上观风色，或募一队乡勇，先让自己不再孤身一人。';
    }
    if (!st.court.liege) {
      const city = S.currentCity(st);
      return city && ['江东', '淮南', '荆襄', '巴蜀'].includes(city.region)
        ? '择一主而事，或者在这江左乱世里自己挣一个出身。'
        : '择一主而事，或者在这边镇乱世里自己挣一个出身。';
    }
    if (st.court.suspicion >= 65) return '主上已生疑心。是表忠、行贿，还是另寻出路？';
    if (st.world.suppression?.active) {
      const target = S.suppressionTarget(st);
      return `平叛军务：${target ? '进剿' + target.name : '进剿贼军'}，已复 ${st.world.suppression.progress}/100。`;
    }
    if (S.territories(st).length === 0) return '借主上之势，取一城以为基业。';
    if (!st.world.rebellionTriggered) return '六镇的火药味越来越重。整军、积粮，等风来。';
    if (!st.world.suppression?.completedDay && S.canRequestSuppression(st).ok) return '朝廷已开平叛之科。请缨领兵，以军功换一个出身。';
    return '六镇已乱，天下将变。你的下一步，可能决定此后十年的走向。';
  };

  S.serialize = function (st) {
    return U.deepClone({ ...st, cityIndex: undefined });
  };
})();
