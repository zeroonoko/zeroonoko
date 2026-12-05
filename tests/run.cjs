'use strict';
/* 无 DOM 核心回归测试：数据、仕途、存档、平叛、月结与历史事件。 */
const assert = require('assert');
const { loadWorld } = require('../tools/lib/load.cjs');
const { validateData } = require('../tools/validate-data.cjs');

const { BW, store, storage } = loadWorld();
const S = BW.State;
const D = BW.Director;

let passed = 0;
const failures = [];

async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  ok  ${name}`);
  } catch (e) {
    failures.push({ name, error: e });
    console.error(`  FAIL ${name}\n       ${e.message}`);
  }
}

function newGame() {
  storage.localStorage.clear();
  return S.newGame({ name: '李敢', townId: 'huaishuo', originId: 'soldier' });
}

function joinedGame() {
  const st = newGame();
  assert.strictEqual(S.joinFaction(st, 'wei').ok, true);
  return st;
}

function rebelSetup(st) {
  st.world.rebellionTriggered = true;
  st.world.liuzhenActive = true;
  st.player.merit = 20;
  st.court.merit = 20;
  S.activateFaction(st, 'liuzhen');
  if (!S.isAtWar(st, 'wei', 'liuzhen')) S.declareWar(st, 'wei', 'liuzhen', '测试平叛');
  for (const id of ['woye', 'fuming', 'rouxuan']) {
    S.setCityFaction(st, id, 'liuzhen');
    S.getCity(st, id).garrison = 300;
  }
}

(async () => {
  console.log('北魏枭雄 · 工程回归测试');

  await test('世界数据完整且引用有效', () => {
    const errors = validateData(BW);
    assert.deepStrictEqual(errors, []);
  });

  await test('新游戏初始化与六镇出生地', () => {
    const st = newGame();
    assert.strictEqual(st.date.year, 524);
    assert.strictEqual(st.phase, 'play');
    assert.strictEqual(st.locationId, 'huaishuo');
    assert.strictEqual(st.player.joinedOnce, false);
    assert.strictEqual(S.totalTroops(st), 0);
    assert.ok(S.currentObjective(st).includes('募'));
  });

  await test('早期边镇任务不依赖自领城池', () => {
    const st = newGame();
    D.ensure(st);
    const day = S.dayIndex(st);
    for (const key of D.allEventKeys) {
      if (!D.earlyTaskKeys.includes(key)) st.story.eventsSeen[key] = day;
    }
    const ev = D.buildLocal(st, {});
    assert.ok(ev, '应至少刷出一个边镇任务');
    assert.ok(D.earlyTaskKeys.includes(ev.key), `刷出了非早期任务：${ev.key}`);
    assert.ok(ev.tags.includes('边镇任务'));
    assert.ok(S.territories(st).length === 0);
  });

  await test('江南士族可在建康起家并投效萧梁', () => {
    assert.ok(BW.CITIES.filter((c) => c.faction === 'liang').length >= 20);
    const st = S.newGame({ name: '顾言', townId: 'jiankang', originId: 'jiangnan' });
    assert.strictEqual(st.player.faction, 'liang');
    assert.strictEqual(st.player.originId, 'jiangnan');
    assert.strictEqual(st.player.title, '江左士人');
    assert.ok(st.knownCities.includes('wujun'));
    assert.ok(S.canRecruitAt(st, S.currentCity(st)).ok);
    assert.strictEqual(S.stageName(st), '江左风尘');
    const intro = D.intro(st);
    assert.strictEqual(intro.title, '江左风起');
    assert.ok(intro.tags.includes('江左'));
    assert.ok(st.player.fame >= 6, '江南士族的门第应覆盖投梁声望门槛');
    assert.strictEqual(S.canJoinFaction(st).ok, true);
    const joined = S.joinFaction(st, 'liang');
    assert.strictEqual(joined.ok, true, joined.reason);
    assert.strictEqual(st.court.liegeFaction, 'liang');
  });

  await test('旧存档会补入新增的江南城池', () => {
    const st = newGame();
    st.cities = st.cities.filter((c) => c.id !== 'wujun');
    st.cityIndex = {};
    st.cities.forEach((c) => { st.cityIndex[c.id] = c; });
    const migrated = S.migrate(st);
    assert.ok(migrated.cityIndex.wujun, '应补入吴郡');
    assert.ok(migrated.cities.some((c) => c.id === 'kuaiji'), '应补入会稽');
  });

  await test('都城陷落后地方军团抱团自立并共讨占都者', () => {
    const st = newGame();
    S.setCityFaction(st, 'luoyang', 'liang');
    assert.ok(st.world.capitalFall.luoyang, '应记录洛阳陷落');
    assert.ok(st.world.coalitions.length >= 3, '应生成多个地方军团');
    assert.ok(st.world.coalitions.every((c) => c.targetFaction === 'liang'));
    assert.ok(st.world.coalitions.every((c) => st.factions[c.factionId]?.active));
    const count = st.world.coalitions.length;
    S.setCityFaction(st, 'luoyang', 'liang');
    assert.strictEqual(st.world.coalitions.length, count, '同一都城只触发一次');
  });

  await test('地区匪患有限，清完不会再生', () => {
    const st = newGame();
    const region = S.currentCity(st).region;
    const before = S.banditInfo(st, region);
    assert.ok(before.total >= 2);
    const first = S.clearBandit(st, region);
    assert.strictEqual(first.ok, true);
    assert.strictEqual(S.banditInfo(st, region).remaining, before.remaining - 1);
    for (let i = 0; i < 10; i++) S.clearBandit(st, region);
    assert.strictEqual(S.banditInfo(st, region).remaining, 0);
    assert.strictEqual(S.clearBandit(st, region).ok, false);
  });

  await test('领兵大将会增益部曲，且可独立分兵调往他城', () => {
    const st = newGame();
    st.player.rank = 3;
    S.addUnit(st, { type: '步', size: 300, cityId: st.locationId });
    const g = S.generateGeneral(st, { seed: 'test-general', traitId: 'vanguard' });
    assert.strictEqual(S.addGeneral(st, g).ok, true);
    assert.strictEqual(S.assignGeneral(st, g.id).ok, true);
    const bonus = S.generalBonus(st);
    assert.ok(bonus.general && bonus.attack > 0 && bonus.defense > 0);
    const powerBefore = S.playerFieldPower(st);
    assert.ok(powerBefore > 0);
    const split = S.splitArmy(st, 100, { generalId: g.id });
    assert.strictEqual(split.ok, true);
    assert.strictEqual(S.totalTroops(st), 200);
    assert.strictEqual(S.detachmentTroops(st), 100);
    const dest = st.knownCities.find((id) => id !== st.locationId && S.getCity(st, id)?.faction === st.player.faction);
    assert.ok(dest, '应有可调往的同势力城池');
    const sent = S.sendDetachment(st, split.detachment.id, dest);
    assert.strictEqual(sent.ok, true);
    S.advanceDetachments(st, sent.days);
    assert.strictEqual(split.detachment.status, '驻守');
    assert.strictEqual(split.detachment.locationId, dest);
  });

  await test('自领城池需要声望、银钱与部曲，且受领城上限限制', () => {
    const st = newGame();
    const city = S.currentCity(st);
    const weak = S.claimCityCheck(st, city);
    assert.strictEqual(weak.ok, false);
    st.player.fame = 8;
    st.resources.silver = 200;
    st.player.rank = 3;
    S.addUnit(st, { type: '步', size: 180, cityId: city.id });
    const ready = S.claimCityCheck(st, city);
    assert.strictEqual(ready.ok, true, ready.reasons.join('；'));
    assert.ok(ready.cost > 0);
  });

  await test('自立后关闭自立选项，并可按城池数称王称帝', () => {
    const st = newGame();
    st.player.fame = 30;
    st.player.rank = 3;
    st.resources.silver = 1000;
    S.addUnit(st, { type: '步', size: 240, cityId: st.locationId });
    S.installGovernor(st, st.locationId, 'player');
    assert.strictEqual(S.canIndependence(st).ok, true);
    assert.strictEqual(S.declareIndependence(st).ok, true);
    assert.strictEqual(st.player.faction, 'player');
    assert.strictEqual(S.canIndependence(st).ok, false, '自立后不能再自立');
    ['woye', 'huaishuo', 'wuchuan', 'fuming', 'pingcheng'].forEach((id) => {
      const city = S.getCity(st, id);
      if (!city) return;
      city.faction = 'player';
      city.governor = 'player';
    });
    assert.ok(S.canClaimKingdom(st).ok, S.canClaimKingdom(st).reasons.join('；'));
    assert.strictEqual(S.claimKingdom(st).ok, true);
    assert.strictEqual(st.player.kingdom, true);
    assert.ok(S.canClaimEmpire(st).ok, S.canClaimEmpire(st).reasons.join('；'));
    assert.strictEqual(S.claimEmpire(st).ok, true);
    assert.strictEqual(st.player.empire, true);
    assert.ok(st.player.title.endsWith('皇帝'));
  });

  await test('自立后领城上限足以支撑五城称王，独立攻城会计入治下', () => {
    const st = newGame();
    st.player.faction = 'player';
    assert.ok(S.maxTerritories(st) >= 5, `领城上限 ${S.maxTerritories(st)}`);
    const city = S.getCity(st, 'woye');
    S.captureCity(st, 'woye', { faction: 'player', playerLed: true });
    assert.strictEqual(city.governor, 'player');
    assert.ok(S.territories(st).some((c) => c.id === 'woye'));
  });

  await test('自立后收入城市无上限，出征可合编多支别部', () => {
    const st = newGame();
    st.player.faction = 'player';
    assert.strictEqual(S.maxTerritories(st), 9999);
    st.player.rank = 3;
    S.addUnit(st, { type: '步', size: 300, cityId: st.locationId });
    const split = S.splitArmy(st, 100, {});
    assert.strictEqual(split.ok, true);
    assert.strictEqual(S.detachmentTroops(st), 100);
    const merged = S.mergeArmiesForCampaign(st, [split.detachment.id]);
    assert.strictEqual(merged.ok, true);
    assert.strictEqual(st.detachments.length, 0);
    assert.strictEqual(S.totalTroops(st), 300);
  });

  await test('占领州郡治所后属县必降，邻郡城池会择主或投邻郡', () => {
    const st = newGame();
    st.player.faction = 'player';
    const seat = S.getCity(st, 'luoyang');
    const localBefore = st.cities.filter((c) => c.commandery === 'luoyang' && c.id !== 'luoyang');
    assert.ok(localBefore.length >= 2, '洛阳应有属县');
    assert.ok(localBefore.every((c) => c.commanderyName === '洛阳'));
    seat.faction = 'player';
    seat.governor = 'player';
    const cascade = S.triggerCommanderySurrender(st, seat);
    assert.ok(cascade && cascade.same.length >= 2);
    st.cities.filter((c) => c.commandery === 'luoyang').forEach((c) => {
      assert.strictEqual(c.faction, 'player', `${c.name} 必须归附`);
      assert.strictEqual(c.governor, 'player');
    });
    assert.ok(st.cities.length > 150, '扩充后的城市总数应明显增加');
  });

  await test('盛乐治所只辖属县，不会把六镇与牙帐一并带走', () => {
    const st = newGame();
    st.player.faction = 'player';
    const same = S.commanderyCities(st, 'shengle').map((c) => c.id);
    assert.ok(same.includes('yangshan') && same.includes('guyang') && same.includes('chengle'));
    assert.ok(!same.includes('wuchuan'));
    assert.ok(!same.includes('baidao'));
    assert.ok(!same.includes('rouan-camp'));
    const seat = S.getCity(st, 'shengle');
    seat.faction = 'player';
    seat.governor = 'player';
    const cascade = S.triggerCommanderySurrender(st, seat);
    assert.ok(cascade);
    assert.ok(!cascade.same.some((n) => ['武川镇', '白道', '柔然王庭', '高车牙帐'].includes(n)));
  });

  await test('称王称帝可自定国号', () => {
    const st = newGame();
    st.player.faction = 'player';
    st.player.fame = 40;
    st.player.rank = 4;
    st.resources.silver = 1000;
    ['woye', 'huaishuo', 'wuchuan', 'fuming', 'pingcheng'].forEach((id) => {
      const city = S.getCity(st, id);
      if (city) { city.faction = 'player'; city.governor = 'player'; }
    });
    assert.strictEqual(S.claimKingdom(st, '大燕').ok, true);
    assert.strictEqual(st.player.dynastyName, '大燕');
    assert.strictEqual(st.player.title, '大燕王');
    assert.ok(st.factions.player.name.includes('大燕'));
    assert.strictEqual(S.claimEmpire(st, '大夏').ok, true);
    assert.strictEqual(st.player.dynastyName, '大夏');
    assert.strictEqual(st.player.title, '大夏皇帝');
    assert.strictEqual(st.factions.player.name, '大夏朝');
  });

  await test('占据洛阳可立傀儡皇帝，北魏势力暂不敌对，圣旨可收复或逼反城池', () => {
    const st = newGame();
    st.player.faction = 'player';
    st.player.fame = 20;
    st.resources.silver = 500;
    const luoyang = S.getCity(st, 'luoyang');
    luoyang.faction = 'player';
    luoyang.governor = 'player';
    assert.strictEqual(S.canInstallPuppet(st).ok, true, S.canInstallPuppet(st).reasons.join('；'));
    assert.strictEqual(S.installPuppet(st, '元钊').ok, true);
    assert.strictEqual(st.world.puppetEmperor.active, true);
    assert.strictEqual(st.world.puppetEmperor.name, '元钊');
    st.world.wars.push(['player', 'wei']);
    assert.strictEqual(S.isAtWar(st, 'player', 'wei'), false, '傀儡奉迎期间北魏不应视为敌人');
    const edict = S.issueEdict(st, 'woye');
    assert.strictEqual(edict.ok, true, edict.reason);
    assert.strictEqual(st.world.puppetEmperor.edicts, 1);
    assert.ok(edict.chance > 0);
    if (!edict.success) assert.ok(st.cityIndex.woye.faction !== 'player');
  });

  await test('世家分族关系会改变粮食收入系数', () => {
    const st = newGame();
    const city = S.currentCity(st);
    S.ensureClanRelations(city);
    const clan = city.gentryClans[0];
    S.adjustClanRelation(st, city, clan, -80);
    const low = S.gentryGrainFactor(city);
    S.adjustClanRelation(st, city, clan, 160);
    const high = S.gentryGrainFactor(city);
    assert.ok(high > low, `${high} should exceed ${low}`);
    assert.ok(city.clanRelations[clan] > city.gentryRelation);
  });

  await test('自领城池有月税，剿匪后税入提高', () => {
    const st = newGame();
    const city = S.getCity(st, st.locationId);
    city.faction = 'player';
    city.governor = 'player';
    city.population = 100000;
    city.support = 80;
    const before = S.cityFiscalIncome(st, city);
    assert.ok(before > 0);
    const securityBefore = S.cityBanditSecurity(st, city);
    let guard = 0;
    while (S.banditInfo(st, city.region).remaining > 0 && guard++ < 20) {
      S.clearBandit(st, city.region);
    }
    assert.ok(S.cityBanditSecurity(st, city) > securityBefore);
    assert.ok(S.cityFiscalIncome(st, city) > before);
  });

  await test('买城价格随规模上升，成交后归自领', () => {
    const st = newGame();
    st.player.faction = 'player';
    st.court.liege = null;
    const home = S.getCity(st, st.locationId);
    home.faction = 'player';
    home.governor = 'player';
    const targetId = (BW.ROAD_ADJ[home.id] || []).map((e) => e.to)
      .find((id) => id !== home.id);
    assert.ok(targetId, '出生地应有邻城');
    const target = S.getCity(st, targetId);
    target.faction = 'liang';
    target.governor = null;
    st.knownCities.push(target.id);
    const price = S.cityPurchasePrice(st, target);
    assert.ok(price > 0);
    st.resources.silver = price + 100;
    const r = S.buyCity(st, target.id);
    assert.strictEqual(r.ok, true, r.reason);
    assert.strictEqual(target.faction, 'player');
    assert.strictEqual(target.governor, 'player');
    assert.strictEqual(st.resources.silver, 100);
  });

  await test('屯田每城最多五次', () => {
    const st = newGame();
    const city = S.getCity(st, st.locationId);
    city.faction = 'player';
    city.governor = 'player';
    st.resources.silver = 500;
    city.tuntianCount = 0;
    let check = S.canTuntian(st, city);
    assert.strictEqual(check.ok, true, check.reason);
    city.tuntianCount = 5;
    check = S.canTuntian(st, city);
    assert.strictEqual(check.ok, false);
    assert.ok(check.reason.includes('5 次'));
  });

  await test('道路已筛为历史干线且全图仍连通', () => {
    assert.ok(BW.ROADS.length < 230, `道路仍偏多：${BW.ROADS.length}`);
    const adj = {};
    BW.CITIES.forEach((c) => { adj[c.id] = []; });
    BW.ROADS.forEach((r) => { adj[r.a].push(r.b); adj[r.b].push(r.a); });
    const seen = new Set([BW.CITIES[0].id]);
    const queue = [BW.CITIES[0].id];
    while (queue.length) {
      const id = queue.pop();
      for (const next of adj[id] || []) {
        if (!seen.has(next)) { seen.add(next); queue.push(next); }
      }
    }
    assert.strictEqual(seen.size, BW.CITIES.length, '筛路后仍有城池不通');
  });

  await test('巴蜀新增城市与道路完整', () => {
    const bashu = BW.CITIES.filter((c) => c.region === '巴蜀');
    assert.ok(bashu.length >= 10, `巴蜀城池 ${bashu.length}`);
    ['bajun', 'fuling', 'zitong', 'suining', 'wanzhou', 'lizhou', 'yaan'].forEach((id) => {
      assert.ok(BW.CITY_BY_ID[id], `缺少 ${id}`);
      assert.ok(BW.ROAD_ADJ[id]?.length, `${id} 无道路`);
    });
  });

  await test('新军有披甲率，打造甲胄会提高攻防加成', () => {
    const st = newGame();
    const unit = S.makeUnit(st, { type: '步', size: 100, cityId: st.locationId });
    assert.ok(unit.armor > 0 && unit.armor <= 95);
    st.player.rank = 3;
    S.addUnit(st, { type: '步', size: 100, cityId: st.locationId, armor: unit.armor });
    st.resources.silver = 300;
    const before = st.army.units[0].armor;
    const r = S.upgradeUnitArmor(st, st.army.units[0].id);
    assert.strictEqual(r.ok, true, r.reason);
    assert.strictEqual(st.army.units[0].armor, before + 5);
    assert.ok(r.cost > 0);
    assert.ok(S.armyArmor(st) >= before);
    assert.ok(S.armorAttackMultiplier(80) > S.armorAttackMultiplier(20));
    assert.ok(S.armorDefenseMultiplier(80) > S.armorDefenseMultiplier(20));
  });

  await test('可以行军到非本势力邻城并就地攻城', () => {
    const st = newGame();
    S.addUnit(st, { type: '步', size: 120, cityId: st.locationId, armor: 20 });
    const home = S.getCity(st, st.locationId);
    const target = (BW.ROAD_ADJ[home.id] || []).map((e) => S.getCity(st, e.to))
      .find((c) => c && c.id !== home.id);
    assert.ok(target);
    target.faction = 'liang';
    st.knownCities.push(target.id);
    const travel = S.travelTo(st, target.id);
    assert.strictEqual(travel.ok, true, travel.reason);
    assert.strictEqual(st.locationId, target.id);
    const army = S.armyById(st, 'main');
    assert.strictEqual(S.canArmyAttack(st, army, target).ok, true, S.canArmyAttack(st, army, target).reasons.join('；'));
  });

  await test('打开出击面板会揭示并允许进攻南梁边境', () => {
    const st = newGame();
    S.addUnit(st, { type: '步', size: 120, cityId: st.locationId, armor: 20 });
    S.revealFactionBorder(st);
    const hanzhong = S.getCity(st, 'hanzhong');
    assert.strictEqual(st.knownCities.includes('hanzhong'), true);
    assert.strictEqual(S.isFactionBorderCity(st, 'hanzhong'), true);
    const army = S.armyById(st, 'main');
    assert.strictEqual(S.canArmyAttack(st, army, hanzhong).ok, true, S.canArmyAttack(st, army, hanzhong).reasons.join('；'));
    assert.ok(S.armyAttackTargets(st, army).some((t) => t.city.id === 'hanzhong'));
  });

  await test('行军与行商只能前往本势力控制范围的邻近城池', () => {
    const st = newGame();
    const home = S.getCity(st, st.locationId);
    const near = (BW.ROAD_ADJ[home.id] || []).map((e) => S.getCity(st, e.to))
      .find((c) => c && S.factionControlsCity(st, c.id));
    assert.ok(near, '出生地应有本势力控制的邻城');
    assert.strictEqual(S.canTravelToNearTerritory(st, near.id).ok, true);
    const foreignNear = (BW.ROAD_ADJ[home.id] || []).map((e) => S.getCity(st, e.to))
      .find((c) => c && c.id !== home.id);
    if (foreignNear) {
      foreignNear.faction = 'liang';
      st.knownCities.push(foreignNear.id);
      assert.strictEqual(S.canTravelToNearTerritory(st, foreignNear.id).ok, true, '邻近的非本势力城池可以行军抵达');
    }
    const deep = st.cities.find((c) => !S.factionControlsCity(st, c.id) && !S.isNearFactionTerritory(st, c.id));
    if (deep) {
      st.knownCities.push(deep.id);
      assert.strictEqual(S.canTravelToNearTerritory(st, deep.id).ok, false);
    }
  });

  await test('尔朱荣是霸主级势力，败亡后分化为尔朱/武川/怀朔三派', () => {
    const st = newGame();
    S.activateFaction(st, 'erzhu');
    st.world.erzhuTriggered = true;
    ['jinyang', 'pingcheng', 'zhongshan', 'shuozhou'].forEach((id) => {
      S.setCityFaction(st, id, 'erzhu');
    });
    const boss = S.faction(st, 'erzhu');
    assert.strictEqual(boss.boss, true);
    assert.ok(boss.powerMult > 1);
    assert.ok(S.factionStats(st, 'erzhu').power > 0);
    S.setCityFaction(st, 'jinyang', 'player');
    assert.strictEqual(st.world.erzhuSplit, true);
    const names = ['erzhu', 'wuchuan_clique', 'huaishuo_clique'].map((id) => S.faction(st, id));
    assert.ok(names.every((f) => f && f.active));
    assert.strictEqual(S.faction(st, 'erzhu').name, '尔朱派');
    assert.strictEqual(S.faction(st, 'wuchuan_clique').name, '武川派');
    assert.strictEqual(S.faction(st, 'huaishuo_clique').name, '怀朔派');
    const owned = ['erzhu', 'wuchuan_clique', 'huaishuo_clique'].map((id) => S.factionStats(st, id).cities);
    assert.ok(owned.every((n) => n >= 1), `三派都应有城池：${owned.join('/')}`);
  });

  await test('投效六镇义军会取消魏廷平叛并关闭相关剧情', () => {
    const st = newGame();
    st.world.rebellionTriggered = true;
    st.world.suppression = { active: true, progress: 20, victories: 1, deadlineDay: S.dayIndex(st) + 100 };
    S.activateFaction(st, 'liuzhen');
    const r = S.joinFaction(st, 'liuzhen');
    assert.strictEqual(r.ok, true, r.reason);
    assert.strictEqual(st.player.faction, 'liuzhen');
    assert.strictEqual(st.world.suppression.active, false);
    assert.strictEqual(S.isRebelAligned(st), true);
    assert.strictEqual(S.canRequestSuppression(st).ok, false);
    assert.strictEqual(S.suppressionTabVisible(st), false);
    assert.strictEqual(S.isWeiCourt(st), false);
  });

  await test('旧存档中投了六镇却仍是魏臣会自动修复对齐', () => {
    const st = newGame();
    st.player.faction = 'wei';
    st.court.liege = null;
    st.story.flags.joined_liuzhen = true;
    st.world.rebellionTriggered = true;
    st.world.suppression = { active: true, progress: 10, victories: 0, deadlineDay: S.dayIndex(st) + 100 };
    S.ensureWorldExtras(st);
    assert.strictEqual(st.player.faction, 'liuzhen');
    assert.strictEqual(st.court.liegeFaction, 'liuzhen');
    assert.strictEqual(st.world.suppression.active, false);
    assert.strictEqual(S.suppressionTabVisible(st), false);
  });

  await test('六镇义军不会刷新魏廷监军、平叛类剧情', () => {
    const st = newGame();
    S.activateFaction(st, 'liuzhen');
    S.joinFaction(st, 'liuzhen');
    st.player.corruption = 60;
    st.court.suspicion = 100;
    st.player.rank = 3;
    st.world.rebellionTriggered = true;
    const blocked = new Set(['promotion_talk', 'audit', 'suspicion_crisis', 'supply_cut', 'winter_supply']);
    for (let i = 0; i < 50; i++) {
      const ev = D.buildLocal(st, { reason: 'court' });
      if (ev) assert.strictEqual(blocked.has(ev.key), false, `不应刷新 ${ev.key}`);
    }
  });

  await test('南朝出身不显示也不接受平叛六镇任务', () => {
    const st = S.newGame({ name: '萧某', townId: 'jiankang', originId: 'jiangnan' });
    assert.strictEqual(S.joinFaction(st, 'liang').ok, true);
    st.world.rebellionTriggered = true;
    st.player.merit = 8;
    S.activateFaction(st, 'liuzhen');
    S.setCityFaction(st, 'woye', 'liuzhen');
    assert.strictEqual(S.isSuppressionCourt(st), true);
    assert.strictEqual(S.suppressionTabVisible(st), false);
    const check = S.canRequestSuppression(st);
    assert.strictEqual(check.ok, false);
    assert.ok(check.reason.includes('南朝'));
    const r = S.startSuppression(st);
    assert.strictEqual(r.ok, false);
    assert.strictEqual(st.world.suppression, null);
  });

  await test('开局即可看见地图上所有城池', () => {
    const st = newGame();
    assert.strictEqual(st.knownCities.length, st.cities.length);
    assert.ok(st.knownCities.includes('jiankang') && st.knownCities.includes('changan'));
  });

  await test('南梁出身走江左史线，不触发六镇剧情', () => {
    const st = S.newGame({ name: '萧某', townId: 'jiankang', originId: 'jiangnan' });
    assert.strictEqual(S.isSouthernOrigin(st), true);
    st.date.year = 525;
    st.date.month = 3;
    S.checkTimers(st);
    assert.strictEqual(st.world.pendingMajor, 'liang_northern_expedition');
    assert.notStrictEqual(st.world.pendingMajor, 'six_garrisons');
    assert.strictEqual(D.major(st, 'six_garrisons'), null);
    const event = D.major(st, 'liang_northern_expedition');
    assert.ok(event);
    assert.ok(event.choices.length >= 3);
  });

  await test('投尔朱荣后会被询问河阴、洛阳与六镇处置并影响时间线', async () => {
    const st = newGame();
    st.world.rebellionTriggered = true;
    st.world.guanlongTriggered = true;
    st.world.hebeiTriggered = true;
    st.world.erzhuTriggered = true;
    st.date.year = 528;
    st.date.month = 3;
    S.activateFaction(st, 'erzhu');
    assert.strictEqual(S.joinFaction(st, 'erzhu').ok, true);
    S.checkTimers(st);
    assert.strictEqual(st.world.pendingMajor, 'erzhu_council');
    const q1 = D.major(st, 'erzhu_council');
    await D.resolve(st, q1, 0);
    assert.ok(st.world.erzhuChoices.heyin);
    assert.strictEqual(st.world.pendingMajor, 'erzhu_capital');
    const q2 = D.major(st, 'erzhu_capital');
    await D.resolve(st, q2, 0);
    assert.ok(st.world.erzhuChoices.capital);
    assert.strictEqual(st.world.pendingMajor, 'erzhu_talent');
    const q3 = D.major(st, 'erzhu_talent');
    await D.resolve(st, q3, 0);
    assert.strictEqual(st.world.erzhuCouncilDone, true);
    assert.ok(st.world.erzhuChoices.talent);
  });

  await test('辖区匪患肃清后不再刷新小规模交战任务', () => {
    const st = newGame();
    const region = S.currentCity(st).region;
    const info = S.banditInfo(st, region);
    assert.ok(info.total > 0);
    while (S.banditInfo(st, region).remaining > 0) {
      const r = S.clearBandit(st, region);
      assert.strictEqual(r.ok, true, r.reason);
    }
    assert.strictEqual(S.isRegionBanditryCleared(st, region), true);
    const combatKeys = new Set(['rouran_riders', 'supply_cut', 'winter_supply']);
    for (let i = 0; i < 40; i++) {
      const ev = D.buildLocal(st, { reason: 'wait' });
      if (ev) assert.strictEqual(combatKeys.has(ev.key), false, `不应再刷新 ${ev.key}`);
    }
  });

  await test('守军按人口绑定，不能当作野战军调出', () => {
    const st = newGame();
    const city = S.getCity(st, 'luoyang');
    const max = S.maxCityGarrison(city);
    assert.ok(max > 0);
    S.syncCityGarrisons(st, { force: true });
    assert.strictEqual(city.garrison, max);
    const before = S.totalTroops(st);
    const added = S.addUnit(st, { type: '步', size: 120, cityId: st.locationId, armor: 20 });
    assert.strictEqual(S.totalTroops(st), before + added.unit.size);
    assert.ok(city.garrison > S.totalTroops(st), '守军不应计入可调野战兵力');
  });

  await test('攻城器械可提升，装备度越高攻城加成越强', () => {
    const st = newGame();
    st.resources.silver = 2000;
    st.army.siegeGear = 20;
    const cost = S.siegeGearCost(st);
    assert.ok(cost > 0);
    const r = S.upgradeSiegeGear(st);
    assert.strictEqual(r.ok, true, r.reason);
    assert.strictEqual(st.army.siegeGear, 30);
    assert.ok(S.siegeGearFactor(100) > S.siegeGearFactor(20));
    assert.ok(S.siegeGearFactor(20) > 0);
  });

  await test('独立势力可以遣使求援并获得援军', () => {
    const st = newGame();
    st.player.faction = 'player';
    st.court.liege = null;
    st.court.liegeFaction = null;
    st.factions.player.active = true;
    S.activateFaction(st, 'liang');
    st.player.relations = st.player.relations || {};
    st.player.relations.liang = 100;
    st.player.fame = 80;
    st.resources.silver = 500;
    st.resources.grain = 500;
    assert.strictEqual(S.isIndependentFaction(st), true);
    const candidates = S.aidCandidates(st);
    assert.ok(candidates.some((c) => c.faction.id === 'liang'));
    const aid = S.requestAid(st, 'liang', { force: true, forceAid: 'troops' });
    assert.strictEqual(aid.ok, true, aid.reason);
    assert.equal(aid.kind, 'troops');
    assert.ok(aid.commander && aid.commander.name, '援军应有具体主将');
    assert.ok(aid.size > 0);
    assert.ok(st.detachments.some((d) => d.aidFrom === 'liang' && d.commanderName === aid.commander.name));
    assert.ok(st.world.aidLastDay != null);
    assert.strictEqual(S.requestAid(st, 'liang', { force: true }).ok, false);
  });

  await test('向敌对势力宣战前需要本势力认可', () => {
    const st = newGame();
    st.court.liege = '魏帝元诩';
    st.court.liegeFaction = 'wei';
    st.court.favor = 0;
    st.player.merit = 0;
    const denied = S.warAuthorization(st, 'rouran');
    assert.strictEqual(denied.ok, false);
    st.court.favor = 25;
    st.player.merit = 10;
    const allowed = S.warAuthorization(st, 'rouran');
    assert.strictEqual(allowed.ok, true);
    assert.strictEqual(allowed.court, true);
    const before = st.court.favor;
    const declared = S.declareWarByPlayer(st, 'rouran');
    assert.strictEqual(declared.ok, true, declared.reason);
    assert.strictEqual(S.isAtWar(st, 'wei', 'rouran'), true);
    assert.ok(st.court.favor < before);
  });

  await test('宣战后敌对势力会主动进攻边境城', () => {
    const st = newGame();
    st.player.faction = 'player';
    st.factions.player.active = true;
    st.court.liege = null;
    st.court.liegeFaction = null;
    const target = S.getCity(st, 'shengle');
    target.faction = 'player';
    target.governor = 'player';
    const enemy = S.getCity(st, 'wuchuan');
    enemy.faction = 'liang';
    st.locationId = 'huaishuo';
    S.declareWar(st, 'player', 'liang', '测试敌对');
    const result = S.enemyOffensive(st, { force: true, chance: 100 });
    assert.ok(result && result.report, '敌军应发动进攻');
  });

  await test('各军有独立驻地与主帅，别部可换将', () => {
    const st = newGame();
    st.player.rank = 4;
    S.addUnit(st, { type: '步', size: 300, cityId: st.locationId, armor: 30 });
    const g = S.addGeneral(st).general;
    const split = S.splitArmy(st, 100, { generalId: g.id });
    assert.strictEqual(split.ok, true);
    const det = split.detachment;
    assert.strictEqual(det.generalId, g.id);
    assert.strictEqual(det.locationId, st.locationId);
    const list = S.armyList(st);
    assert.strictEqual(list.length, 2);
    assert.ok(list.some((a) => a.kind === 'main'));
    const detArmy = list.find((a) => a.kind === 'detachment');
    assert.ok(detArmy.general && detArmy.general.id === g.id);
    assert.strictEqual(S.assignDetachmentGeneral(st, det.id, null).ok, true);
    assert.strictEqual(det.generalId, null);
  });

  await test('可攻击本势力边境城市，但不能攻击未接壤的远方', () => {
    const st = newGame();
    st.player.faction = 'player';
    st.player.rank = 4;
    const source = S.getCity(st, st.locationId);
    source.faction = 'player';
    source.governor = 'player';
    const target = S.getCity(st, 'woye');
    target.faction = 'wei';
    target.garrison = 150;
    target.wall = 25;
    S.addUnit(st, { type: '步', size: 900, cityId: st.locationId, armor: 80 });
    const army = S.armyById(st, 'main');
    assert.strictEqual(S.canArmyAttack(st, army, target).ok, true);
    const border = S.getCity(st, 'changan');
    const gate = S.getCity(st, 'tongguan');
    gate.faction = 'player';
    gate.governor = 'player';
    border.faction = 'liang';
    st.knownCities.push('changan');
    assert.strictEqual(S.canArmyAttack(st, army, border).ok, true, '边境城市即使远离军队驻地也应可攻');
    const deep = st.cities.find((c) => !S.factionControlsCity(st, c.id) && !S.isNearFactionTerritory(st, c.id));
    if (deep) {
      st.knownCities.push(deep.id);
      assert.strictEqual(S.canArmyAttack(st, army, deep).ok, false);
    }
    const U = BW.Utils;
    const oldChance = U.chance;
    U.chance = () => true;
    const result = S.resolveArmyAttack(st, army, target);
    U.chance = oldChance;
    assert.strictEqual(result.ok, true, result.reason);
    assert.strictEqual(result.won, true);
    assert.strictEqual(target.faction, 'player');
    assert.strictEqual(st.locationId, 'woye');
  });

  await test('全军可一次补甲，费用随人数增加', () => {
    const st = newGame();
    st.player.rank = 4;
    st.resources.silver = 4000;
    S.addUnit(st, { type: '步', size: 100, cityId: st.locationId, armor: 20 });
    S.addUnit(st, { type: '步', size: 400, cityId: st.locationId, armor: 20 });
    const quote = S.armyArmorUpgradeQuote(st);
    assert.strictEqual(quote.ok, true);
    assert.strictEqual(quote.troops, 500);
    assert.ok(quote.cost > S.armorUpgradeCost(st.army.units[0]));
    const before = st.army.units.map((u) => u.armor);
    const r = S.upgradeArmyArmor(st);
    assert.strictEqual(r.ok, true, r.reason);
    assert.strictEqual(st.army.units[0].armor, before[0] + 5);
    assert.strictEqual(st.army.units[1].armor, before[1] + 5);
    assert.ok(st.resources.silver < 4000);
  });

  await test('有傀儡皇帝时可一次对多城下诏', () => {
    const st = newGame();
    st.player.faction = 'player';
    st.player.fame = 20;
    st.resources.silver = 500;
    const luoyang = S.getCity(st, 'luoyang');
    luoyang.faction = 'player';
    luoyang.governor = 'player';
    S.installPuppet(st, '元钊', 'luoyang');
    st.knownCities.push('woye', 'wuyuan');
    const r = S.issueEdicts(st, ['woye', 'wuyuan']);
    assert.strictEqual(r.ok, true, r.reason);
    assert.strictEqual(r.count, 2);
    assert.strictEqual(r.cost, 80);
    assert.strictEqual(r.results.length, 2);
    assert.strictEqual(st.world.puppetEmperor.edicts, 2);
  });

  await test('占据建康可奉梁帝并下诏', () => {
    const st = newGame();
    st.player.faction = 'player';
    st.resources.silver = 500;
    const jiankang = S.getCity(st, 'jiankang');
    jiankang.faction = 'player';
    jiankang.governor = 'player';
    const r = S.installPuppet(st, '萧纲', 'jiankang');
    assert.strictEqual(r.ok, true, r.reason);
    assert.strictEqual(st.world.puppetEmperor.realm, 'liang');
    assert.strictEqual(st.world.puppetEmperor.seatId, 'jiankang');
    st.world.wars.push(['player', 'liang']);
    assert.strictEqual(S.isAtWar(st, 'player', 'liang'), false);
    st.knownCities.push('wujun');
    assert.strictEqual(S.canIssueEdict(st, 'wujun').ok, true, S.canIssueEdict(st, 'wujun').reasons.join('；'));
  });

  await test('屯田与修城有明确上限', () => {
    const st = newGame();
    const city = S.getCity(st, 'luoyang');
    city.faction = 'player';
    city.governor = 'player';
    st.locationId = city.id;
    const farmCap = S.maxFarmOutput(city);
    const wallCap = S.maxCityWall(city);
    assert.ok(farmCap > 0 && wallCap > 0);
    city.grainOutput = farmCap;
    city.wall = wallCap;
    assert.strictEqual(city.grainOutput < S.maxFarmOutput(city), false);
    assert.strictEqual(city.wall < S.maxCityWall(city), false);
    assert.ok(S.maxFarmOutput(city) >= 100);
    assert.ok(S.maxCityWall(city) >= 80);
    assert.ok(S.territoryAdminBonus(st) >= 0);
  });

  await test('募兵可按自定义人数成军', () => {
    const st = newGame();
    const before = S.totalTroops(st);
    const result = S.recruit(st, 37, '步');
    assert.strictEqual(result.ok, true, result.reason);
    assert.strictEqual(result.size, 37);
    assert.strictEqual(S.totalTroops(st) - before, 37);
    assert.ok(st.resources.silver < 45);
  });

  await test('投主后在任时不能改投，事件选项被锁定', () => {
    const st = joinedGame();
    assert.strictEqual(st.player.joinedOnce, true);
    S.activateFaction(st, 'liuzhen');
    assert.strictEqual(S.canJoinFaction(st).ok, false);
    const again = S.joinFaction(st, 'liuzhen');
    assert.strictEqual(again.ok, false);
    assert.ok(again.reason.includes('麾下'));
    assert.strictEqual(D.checkReq(st, { unjoined: true }).ok, false);
  });

  await test('辞官后可以重新择主', () => {
    const st = joinedGame();
    const leave = S.leaveFaction(st);
    assert.strictEqual(leave.ok, true);
    assert.strictEqual(st.court.liege, null);
    assert.strictEqual(S.canJoinFaction(st).ok, true);
    assert.strictEqual(D.checkReq(st, { unjoined: true }).ok, true);
    S.activateFaction(st, 'liuzhen');
    const rejoin = S.joinFaction(st, 'liuzhen');
    assert.strictEqual(rejoin.ok, true, rejoin.reason);
    assert.strictEqual(st.court.liegeFaction, 'liuzhen');
    assert.strictEqual(S.canJoinFaction(st).ok, false);
  });

  await test('自立后不能以臣属身份再投他人', () => {
    const st = joinedGame();
    st.player.faction = 'player';
    st.court.liege = null;
    const can = S.canJoinFaction(st);
    assert.strictEqual(can.ok, false);
    assert.ok(can.reason.includes('自立'));
  });

  await test('势力失去最后城池会进入灭亡动画队列', () => {
    const st = newGame();
    st.factions.test_regime = {
      id: 'test_regime', name: '测试国', seal: '测', color: '#806040',
      active: true, hidden: false, ruler: '测试主', liege: '测试主',
    };
    const city = S.getCity(st, 'woye');
    city.faction = 'test_regime';
    city.governor = null;
    S.setCityFaction(st, 'woye', 'player');
    assert.ok(st.world.factionFallQueue.some((x) => x.id === 'test_regime'));
    assert.strictEqual(st.factions.test_regime.active, false);
  });

  await test('全部城池归玩家后会标记统一，并可按钱粮募兵解围', () => {
    const st = newGame();
    st.player.faction = 'player';
    st.court.liege = null;
    st.resources.silver = 1200;
    st.resources.grain = 1200;
    st.cities.forEach((c) => { c.faction = 'player'; c.governor = 'player'; });
    assert.strictEqual(S.checkUnification(st), true);
    assert.strictEqual(st.world.unified, true);
    const capacity = S.independentReliefCapacity(st);
    assert.ok(capacity > 800);
    assert.strictEqual(S.spendReliefResources(st, 800), true);
    assert.ok(st.resources.silver + st.resources.grain < 2400);
  });

  await test('每支别部都有将领，主力主帅不会被调走', () => {
    const st = newGame();
    S.addUnit(st, { type: '步', size: 300, armor: 20 });
    const mainGeneral = S.generateGeneral(st, { seed: 'main-commander' });
    const subGeneral = S.generateGeneral(st, { seed: 'sub-commander' });
    S.addGeneral(st, mainGeneral);
    S.addGeneral(st, subGeneral);
    S.assignGeneral(st, mainGeneral.id);
    const split = S.splitArmy(st, 120, { generalId: mainGeneral.id });
    assert.strictEqual(split.ok, true);
    assert.strictEqual(st.army.generalId, mainGeneral.id, '主力主帅应保留');
    const d = split.detachment;
    assert.ok(d.commanderName, '别部应有代领或将领');
    assert.strictEqual(S.assignDetachmentGeneral(st, d.id, mainGeneral.id).ok, false);
    const assign = S.assignDetachmentGeneral(st, d.id, subGeneral.id);
    assert.strictEqual(assign.ok, true);
    assert.strictEqual(st.army.generalId, mainGeneral.id);
    assert.strictEqual(d.generalId, subGeneral.id);
  });

  await test('玩家战死后由主将接掌并继续游戏', () => {
    const st = newGame();
    const general = S.generateGeneral(st, { seed: 'successor-test' });
    S.addGeneral(st, general);
    assert.strictEqual(S.assignGeneral(st, general.id).ok, true);
    st.player.health = 0;
    assert.ok(S.successionCandidate(st));
    const result = S.succeedWithGeneral(st, general.id);
    assert.strictEqual(result.ok, true);
    assert.strictEqual(st.player.name, general.name);
    assert.ok(st.player.health > 0);
    assert.strictEqual(st.phase, 'play');
    assert.strictEqual(st.army.generalId, null);
    assert.ok(!st.generals.some((g) => g.id === general.id));
    assert.strictEqual(st.player.successions, 1);
  });

  await test('普通劝降成算低，守将见疑或粮尽才会大增', () => {
    const st = newGame();
    const city = S.getCity(st, 'woye');
    city.faction = 'liang';
    city.governor = null;
    city.garrison = 800;
    city.granary = 5000;
    const normal = S.surrenderAssessment(st, city, { forceSize: 300 });
    assert.ok(normal.chance <= 44);
    assert.strictEqual(normal.suspected, false);
    city.commanderSuspicion = 80;
    const suspected = S.surrenderAssessment(st, city, { forceSize: 300 });
    assert.strictEqual(suspected.suspected, true);
    assert.ok(suspected.chance > normal.chance);
    city.granary = 0;
    const starved = S.surrenderAssessment(st, city, { forceSize: 300 });
    assert.strictEqual(starved.starved, true);
    assert.ok(starved.chance >= 76);
    assert.ok(S.armorAttackMultiplier(100) > S.armorAttackMultiplier(0));
    assert.ok(S.armorDefenseMultiplier(100) > S.armorDefenseMultiplier(0));
  });

  await test('北朝会分裂为东西魏，并继续演化为北齐北周', () => {
    const st = newGame();
    assert.strictEqual(S.splitNorthernWei(st, 'east').ok, true);
    assert.strictEqual(st.factions.eastern_wei.active, true);
    assert.strictEqual(st.factions.western_wei.active, true);
    assert.strictEqual(st.factions.wei.active, false);
    assert.strictEqual(st.player.faction, 'eastern_wei');
    assert.strictEqual(S.foundNorthernQi(st).ok, true);
    assert.strictEqual(st.factions.northern_qi.active, true);
    assert.strictEqual(st.factions.eastern_wei.active, false);
    assert.strictEqual(S.foundNorthernZhou(st).ok, true);
    assert.strictEqual(st.factions.northern_zhou.active, true);
    assert.strictEqual(st.factions.western_wei.active, false);
    assert.strictEqual(S.unifyNorthernDynasties(st).ok, true);
    assert.strictEqual(st.factions.northern_qi.active, false);
    assert.strictEqual(st.player.faction, 'northern_zhou');
  });

  await test('每座城有军阀与守将，治所失守后小军阀自立', () => {
    const st = newGame();
    st.factions.test_league = {
      id: 'test_league', name: '测试军', short: '测', seal: '测', color: '#876543',
      deep: '#4b3928', capital: 'woye', ruler: '测试帅', liege: '测试帅',
      court: '测试军府', active: true, hidden: false, culture: 'wei',
      join: { rank: 1, troops: 100, silver: 10, grain: 10, title: '队主', minFame: 0 },
    };
    ['woye', 'fuming', 'rouxuan'].forEach((id) => {
      const c = S.getCity(st, id);
      c.faction = 'test_league';
      c.governor = null;
    });
    const warlords = S.factionWarlords(st, 'test_league');
    assert.ok(warlords.length >= 1);
    ['woye', 'fuming', 'rouxuan'].forEach((id) => {
      const c = S.getCity(st, id);
      assert.ok(c.warlordId);
      assert.ok(S.cityCommander(st, c)?.name);
    });
    const oldChance = BW.Utils.chance;
    BW.Utils.chance = () => false;
    try {
      S.checkFactionSeatFall(st, S.getCity(st, 'woye'), 'test_league', 'player');
    } finally {
      BW.Utils.chance = oldChance;
    }
    assert.strictEqual(st.factions.test_league.active, false);
    assert.ok(st.world.activeFactions.some((id) => id.startsWith('warlord_test_league_')));
  });

  await test('治所失守按州分裂，不再按散城乱立', () => {
    const st = newGame();
    st.factions.province_league = {
      id: 'province_league', name: '州部军', short: '州', seal: '州', color: '#74614a',
      deep: '#3d3124', capital: 'fuming', ruler: '州帅', liege: '州帅',
      court: '州部军府', active: true, hidden: false, culture: 'wei',
      join: { rank: 1, troops: 100, silver: 10, grain: 10, title: '队主', minFame: 0 },
    };
    ['fuming', 'rouxuan'].forEach((id) => {
      const c = S.getCity(st, id);
      c.faction = 'province_league';
      c.governor = null;
    });
    const warlords = S.factionWarlords(st, 'province_league');
    assert.strictEqual(warlords.length, 1);
    assert.strictEqual(warlords[0].province, '朔漠');
    const oldChance = BW.Utils.chance;
    BW.Utils.chance = () => false;
    let created = [];
    try {
      S.checkFactionSeatFall(st, S.getCity(st, 'fuming'), 'province_league', 'player');
      created = st.world.activeFactions.filter((id) => id.startsWith('warlord_province_league_'));
    } finally {
      BW.Utils.chance = oldChance;
    }
    assert.strictEqual(created.length, 1);
    const faction = S.faction(st, created[0]);
    assert.ok(faction.name.includes('朔漠'));
  });

  await test('治所分裂最多保留三个州级军府', () => {
    const st = newGame();
    st.factions.too_many = {
      id: 'too_many', name: '多州军', short: '多', seal: '多', color: '#6d5a45',
      deep: '#3d3024', capital: 'woye', ruler: '多州帅', liege: '多州帅',
      court: '多州军府', active: true, hidden: false, culture: 'wei',
      join: { rank: 1, troops: 100, silver: 10, grain: 10, title: '队主', minFame: 0 },
    };
    ['woye', 'fuming', 'youzhou', 'luoyang', 'changan'].forEach((id) => {
      const c = S.getCity(st, id);
      c.faction = 'too_many';
      c.governor = null;
    });
    const oldChance = BW.Utils.chance;
    BW.Utils.chance = () => false;
    try {
      S.checkFactionSeatFall(st, S.getCity(st, 'woye'), 'too_many', 'player');
    } finally {
      BW.Utils.chance = oldChance;
    }
    const successors = st.world.activeFactions.filter((id) => id.startsWith('warlord_too_many_'));
    assert.ok(successors.length >= 1);
    assert.ok(successors.length <= 3);
  });

  await test('自立后可以任命将领管理城市', () => {
    const st = newGame();
    st.player.faction = 'player';
    st.court.liege = null;
    const city = S.getCity(st, st.locationId);
    city.faction = 'player';
    city.governor = 'player';
    const general = S.generateGeneral(st, { seed: 'city-governor-test' });
    S.addGeneral(st, general);
    assert.strictEqual(S.canAssignCityGovernor(st, city).ok, true);
    const r = S.assignCityGovernor(st, city.id, general.id);
    assert.strictEqual(r.ok, true);
    assert.strictEqual(city.generalGovernorId, general.id);
    assert.strictEqual(S.cityCommander(st, city).name, general.name);
    assert.strictEqual(S.assignCityGovernor(st, city.id, null).ok, true);
    assert.strictEqual(city.generalGovernorId, null);
  });

  await test('所在城市失守会自动退往最近边境', () => {
    const st = newGame();
    st.player.faction = 'player';
    st.court.liege = null;
    const home = S.getCity(st, st.locationId);
    home.faction = 'player';
    home.governor = 'player';
    const near = (BW.ROAD_ADJ[home.id] || []).map((e) => S.getCity(st, e.to))
      .find((c) => c && c.id !== home.id);
    assert.ok(near, '出生地应有邻城');
    near.faction = 'liang';
    near.governor = null;
    st.locationId = near.id;
    const oldLocation = st.locationId;
    S.setCityFaction(st, near.id, 'wei');
    assert.notStrictEqual(st.locationId, oldLocation);
    const retreat = S.getCity(st, st.locationId);
    assert.ok(retreat && (retreat.faction === 'player' || retreat.governor === 'player'));
  });

  await test('史实撰史审核通过后才写入偶然事件池', async () => {
    const st = newGame();
    const oldMode = D.config.mode;
    D.config.mode = 'local';
    try {
      const rejected = await D.authorStory(st, {
        mode: 'historical',
        prompt: '我掏出手机，打开系统面板，指挥现代军队进攻洛阳。',
      });
      assert.strictEqual(rejected.ok, false);
      assert.strictEqual(st.story.customStories.length, 0);
      const fameBefore = st.player.fame;
      const approved = await D.authorStory(st, {
        mode: 'historical',
        prompt: '沃野镇一名军户在举义前夜，托驿卒把家书送往怀朔镇。',
      });
      assert.strictEqual(approved.ok, true, (approved.reasons || []).join('；'));
      assert.strictEqual(approved.saved, true);
      assert.ok(st.player.fame > fameBefore, '史实剧情应结算参数变化');
      assert.ok((approved.appliedEffects || []).length > 0);
      assert.strictEqual(st.story.customStories.length, 1);
      const isekai = await D.authorStory(st, {
        mode: 'isekai',
        prompt: '我想在城中开一间不属于这个时代的小书铺，只和几个孩子说故事。',
      });
      assert.strictEqual(isekai.ok, true);
      assert.strictEqual(isekai.saved, false);
      assert.strictEqual(st.story.customStories.length, 1);
      const item = st.story.customStories[0];
      assert.strictEqual(D.removeCustomStory(st, item.id).ok, true);
      assert.strictEqual(st.story.customStories.length, 0);
    } finally {
      D.config.mode = oldMode;
    }
  });

  await test('围城至少需要守军两倍，否则只能断粮道', () => {
    const st = newGame();
    const city = S.getCity(st, 'woye');
    city.garrison = 1000;
    const cut = S.siegeForceCheck(city, 1999);
    assert.strictEqual(cut.ok, false);
    assert.strictEqual(cut.mode, 'cut');
    assert.strictEqual(cut.required, 2000);
    const siege = S.siegeForceCheck(city, 2000);
    assert.strictEqual(siege.ok, true);
    assert.strictEqual(siege.mode, 'siege');
  });

  await test('手动档案槽与导出导入档案可读取', () => {
    const st = newGame();
    st.player.name = '档案测试';
    assert.strictEqual(S.saveSlot(st, 1), true);
    const slot = S.listSlots()[0];
    assert.strictEqual(slot.empty, false);
    assert.strictEqual(slot.player, '档案测试');
    const loaded = S.loadSlot(1);
    assert.ok(loaded);
    assert.strictEqual(loaded.player.name, '档案测试');
    const encoded = S.exportSave(st);
    assert.ok(encoded);
    const imported = S.importSave(encoded);
    assert.ok(imported);
    assert.strictEqual(imported.player.name, '档案测试');
    const importedJson = S.importSave(JSON.stringify(S.serialize(st)));
    assert.ok(importedJson);
    S.deleteSlot(1);
    assert.strictEqual(S.listSlots()[0].empty, true);
  });

  await test('存档损坏时从自动备份恢复', () => {
    const st = newGame();
    const originalFame = st.player.fame;
    assert.strictEqual(S.save(st), true);
    st.player.fame = 17;
    assert.strictEqual(S.save(st), true);
    store[BW.SAVE_KEY] = '{broken json';
    const loaded = S.load();
    assert.ok(loaded, '应能从备份读取');
    assert.strictEqual(loaded.player.fame, originalFame, '备份应为第一份存档');
    assert.strictEqual(loaded.ui.recoveredFromBackup, true);
  });

  await test('平叛请缨、收复贼城与功成奖励', () => {
    const st = joinedGame();
    rebelSetup(st);
    const can = S.canRequestSuppression(st);
    assert.strictEqual(can.ok, true, can.reason);
    const started = S.startSuppression(st);
    assert.strictEqual(started.ok, true, started.reason);
    assert.ok(S.totalTroops(st) >= 300);
    assert.ok(S.suppressionTabVisible(st));
    assert.ok(st.world.suppression.active);
    for (const id of ['woye', 'fuming', 'rouxuan']) {
      const cap = S.captureCity(st, id, { faction: st.player.faction, governor: null, playerLed: true });
      assert.strictEqual(cap.ok, true);
    }
    assert.strictEqual(st.world.suppression.active, false);
    assert.strictEqual(st.world.suppression.completed, true);
    assert.strictEqual(st.court.appointment, '平叛都督');
    assert.ok(st.resources.silver >= 500);
  });

  await test('存档/读档保留平叛与投主状态', () => {
    const st = joinedGame();
    rebelSetup(st);
    st.player.merit = 20;
    S.startSuppression(st);
    S.captureCity(st, 'woye', { faction: st.player.faction, governor: null, playerLed: true });
    assert.strictEqual(S.save(st), true);
    const loaded = S.load();
    assert.ok(loaded);
    assert.strictEqual(loaded.player.joinedOnce, true);
    assert.strictEqual(loaded.world.suppression.active, true);
    assert.ok(loaded.world.suppression.progress > 0);
    assert.strictEqual(loaded.buildVersion, BW.BUILD.version);
  });

  await test('六镇之乱大事件能改变世界并留下因果', async () => {
    const st = joinedGame();
    st.world.pendingMajor = 'six_garrisons';
    const ev = await D.next(st, { force: true });
    assert.ok(ev && ev.key === 'major_six_garrisons');
    const result = await D.resolve(st, ev, 0);
    assert.strictEqual(result.ok, true, result.reason);
    assert.strictEqual(st.world.rebellionTriggered, true);
    assert.strictEqual(S.getCity(st, 'woye').faction, 'liuzhen');
    assert.ok(S.isAtWar(st, 'wei', 'liuzhen'));
    assert.ok(st.story.chapter.includes('六镇') || st.story.chapter.includes('烽'));
  });

  await test('月结自动扣军饷军粮并记录月报', () => {
    const st = joinedGame();
    st.court.liege = null;
    st.court.liegeFaction = null;
    st.court.liegeName = '';
    st.resources.grain = 500;
    st.resources.silver = 500;
    const before = { silver: st.resources.silver, grain: st.resources.grain };
    const reports = S.monthTick(st);
    assert.ok(Array.isArray(reports));
    assert.ok(st.resources.silver < before.silver);
    assert.ok(st.resources.grain < before.grain);
    assert.ok(st.army.units.length > 0);
  });

  await test('粮市买粮卖粮会改变银、军仓与城中仓廪', () => {
    const st = joinedGame();
    const city = S.currentCity(st);
    city.granary = 1000;
    city.maxGranary = Math.max(city.maxGranary, 2000);
    st.resources.silver = 200;
    st.resources.grain = 50;
    const before = { silver: st.resources.silver, grain: st.resources.grain, city: city.granary };
    const info = S.grainMarket(st, city);
    assert.ok(info.buyMax > 0);
    const buy = S.tradeGrain(st, city.id, 'buy', 10);
    assert.strictEqual(buy.ok, true, buy.reason);
    assert.ok(st.resources.silver < before.silver);
    assert.strictEqual(st.resources.grain, before.grain + 10);
    assert.strictEqual(city.granary, before.city - 10);
    const sell = S.tradeGrain(st, city.id, 'sell', 5);
    assert.strictEqual(sell.ok, true, sell.reason);
    assert.ok(st.resources.silver > 0);
    assert.strictEqual(st.resources.grain, before.grain + 5);
    assert.strictEqual(city.granary, before.city - 5);
  });

  await test('出征兵力会限制野战与劝降评估', () => {
    const st = joinedGame();
    const city = S.currentCity(st);
    const full = S.playerFieldPower(st);
    const part = S.playerFieldPower(st, 100);
    assert.ok(full > 0);
    assert.ok(part > 0 && part < full);
    const a = S.surrenderAssessment(st, city, { forceSize: 100 });
    assert.ok(a.fieldPower <= part);
  });

  await test('自动史线的关键状态可序列化', () => {
    const st = joinedGame();
    st.ui.autoTimeline = true;
    st.ui.historyLine = true;
    assert.strictEqual(S.save(st), true);
    const loaded = S.load();
    assert.strictEqual(loaded.ui.autoTimeline, true);
    assert.strictEqual(loaded.ui.historyLine, true);
  });

  console.log(`\n通过 ${passed} 项，失败 ${failures.length} 项。`);
  if (failures.length) process.exit(1);
})().catch((e) => {
  console.error('测试运行器异常：', e);
  process.exit(1);
});
