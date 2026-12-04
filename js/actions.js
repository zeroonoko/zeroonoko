/* 北魏枭雄 · 六镇风起 — 玩家行动
 * 行动消耗时日，推动世界。这里只管规则与结果，界面由 ui.js 呈现。
 */
(function () {
  'use strict';
  const BW = (window.BW = window.BW || {});
  const U = BW.Utils;
  const S = BW.State;
  const A = (BW.Actions = {});

  A.defs = {
    drill: {
      id: 'drill', seal: '操', label: '操练', days: 6, category: '军务',
      desc: '演阵、练刀、习骑射。提升部曲训练与军心。',
      can(st) {
        if (!st.army.units.length) return { ok: false, reason: '尚无部曲可练' };
        if (st.resources.silver < 12) return { ok: false, reason: '需银 12 两' };
        return { ok: true };
      },
    },
    recruit: {
      id: 'recruit', seal: '募', label: '募兵', days: 5, category: '军务',
      desc: '在所在城池招募乡勇。需要银钱、粮秣与青壮。',
      can(st) {
        const check = S.canRecruitAt(st, S.currentCity(st));
        if (!check.ok) return check;
        return { ok: true };
      },
    },
    march: {
      id: 'march', seal: '行', label: '行军', days: 0, category: '军务',
      desc: '沿驿道前往本势力控制或邻近的城池。行军消耗时间与粮秣。',
      can(st) {
        if (A.travelOptions(st).length === 0) return { ok: false, reason: '本势力控制范围附近暂无可走的路' };
        return { ok: true };
      },
    },
    attack: {
      id: 'attack', seal: '征', label: '出征', days: 0, category: '军务',
      desc: '派出军队，围攻粮道相邻的敌城；攻城器械提高破城效率。',
      can(st) {
        if (!st.army.units.length) return { ok: false, reason: '尚无部曲' };
        if (!S.armyList(st).some((a) => S.armyAttackTargets(st, a).length)) {
          return { ok: false, reason: '没有军队控制着通往邻城的粮道' };
        }
        return { ok: true };
      },
    },
    trade: {
      id: 'trade', seal: '商', label: '行商', days: 0, category: '生计',
      desc: '押货前往他城，低买高卖。也可能遇上山贼或乱兵。',
      can(st) {
        if (A.tradeQuotes(st).length === 0) return { ok: false, reason: '附近没有合适的商路' };
        return { ok: true };
      },
    },
    embezzle: {
      id: 'embezzle', seal: '墨', label: '贪墨', days: 4, category: '密谋',
      desc: '从军粮、军饷与转运中扣下一份。来钱快，风险也快。',
      can(st) {
        const cooldown = 12 - (S.dayIndex(st) - (st.story.lastEmbezzleDay || -999));
        if (cooldown > 0) return { ok: false, reason: `风声尚紧，${cooldown} 日后再动` };
        if (!st.player.faction) return { ok: false, reason: '你连军籍都没有' };
        return { ok: true };
      },
    },
    patrol: {
      id: 'patrol', seal: '巡', label: '巡边', days: 5, category: '军务',
      desc: '巡视城郊与烽燧。积累军功，也可能撞上事情。',
      can: () => ({ ok: true }),
    },
    social: {
      id: 'social', seal: '交', label: '结交', days: 4, category: '人脉',
      desc: '宴饮、送礼、拜访。银钱能买到情面，但买不到全部。',
      can(st) {
        if (st.resources.silver < 20) return { ok: false, reason: '需银 20 两' };
        return { ok: true };
      },
    },
    court: {
      id: 'court', seal: '朝', label: '朝堂', days: 0, category: '仕途',
      desc: '投效一方，或向主上进言、行贿、求官。',
      can: () => ({ ok: true }),
    },
    govern: {
      id: 'govern', seal: '治', label: '治城', days: 0, category: '民政',
      desc: '治理你麾下的城池：征粮、屯田、修城、清查户口。',
      can(st) {
        const city = S.currentCity(st);
        if (!city) return { ok: false, reason: '不在一座城中' };
        if (!A.isGoverned(st, city)) return { ok: false, reason: '此城不在你治下' };
        return { ok: true };
      },
    },
    rest: {
      id: 'rest', seal: '憩', label: '休整', days: 7, category: '日常',
      desc: '歇兵养伤，恢复体质与军心。',
      can: () => ({ ok: true }),
    },
    wait: {
      id: 'wait', seal: '候', label: '静观', days: 10, category: '日常',
      desc: '闭门观望，让时间把局势推到下一步。',
      can: () => ({ ok: true }),
    },
  };

  A.isGoverned = function (st, city) {
    if (!city) return false;
    return city.faction === 'player' || city.governor === 'player';
  };

  A.dock = function (st) {
    return Object.values(A.defs).map((d) => {
      const check = d.can(st);
      return [d.id, { def: d, ok: check.ok, reason: check.reason || '' }];
    });
  };

  A.busy = function () {
    return !!(BW.UI && BW.UI.isBusy && BW.UI.isBusy());
  };

  A.finish = async function (st, days, opts = {}) {
    let advance = null;
    if (days > 0) {
      advance = S.advanceDays(st, days, { reason: opts.reason || 'action' });
    }
    st.stats.actions = (st.stats.actions || 0) + 1;
    S.save(st);
    if (BW.UI) {
      BW.UI.refresh();
      if (opts.message) BW.UI.toast(opts.message, opts.tone || 'info');
      if (opts.result) {
        await BW.UI.showActionResult(opts.result);
      }
      await BW.UI.afterTimeAdvance(advance, opts);
    }
    return advance;
  };

  A.execute = function (st, id) {
    if (A.busy()) return;
    const def = A.defs[id];
    if (!def) return;
    const check = def.can(st);
    if (!check.ok) {
      if (BW.UI) BW.UI.toast(check.reason, 'warn');
      return;
    }
    switch (id) {
      case 'drill': return A.doDrill(st);
      case 'recruit': return BW.UI.openRecruit(st);
      case 'march': return BW.UI.openTravel(st);
      case 'attack': return BW.UI.openCampaign(st);
      case 'trade': return BW.UI.openTrade(st);
      case 'embezzle': return A.doEmbezzle(st);
      case 'patrol': return A.doPatrol(st);
      case 'social': return A.doSocial(st);
      case 'court': return BW.UI.openCourt(st);
      case 'govern': return BW.UI.openCityManage(st, S.currentCity(st).id);
      case 'rest': return A.doRest(st);
      case 'wait': return A.doWait(st);
      default: return;
    }
  };

  /* ------------------------------------------------------------------ */
  /* 简易行动                                                           */
  /* ------------------------------------------------------------------ */
  A.doDrill = async function (st) {
    const r = S.trainArmy(st, { days: 6, silver: 12 });
    if (!r.ok) {
      BW.UI.toast(r.reason, 'warn');
      return;
    }
    S.addChronicle(st, `操练部曲，训练 +${r.gain}。`, 'army');
    await A.finish(st, 6, {
      reason: 'drill',
      message: `六日军演，部曲训练 +${r.gain}。`,
      result: {
        seal: '操',
        title: '校场六日',
        text: `你每日鸡鸣即起，亲自带队操演。部曲的训练提升了 ${r.gain} 点，军心也略有回升。`,
        lines: [`训练 +${r.gain}`, '军心 +2', '耗银 12 两'],
      },
    });
  };

  A.doEmbezzle = async function (st) {
    st.story.lastEmbezzleDay = S.dayIndex(st);
    const risk = U.clamp(26 + st.player.corruption * 0.36 - st.player.cunning * 0.32 - (st.court.liege ? 0 : 5), 8, 82);
    const gain = Math.round(24 + st.player.rank * 14 + st.player.cunning * 0.25 + S.totalTroops(st) * 0.06 + U.rand(0, 12));
    const success = U.chance(100 - risk);
    st.resources.silver += gain;
    st.stats.moneyEarned += gain;
    st.player.corruption = U.clamp(st.player.corruption + 7, 0, 100);
    S.adjustUnitMorale(st, -2);
    if (!success) {
      const fine = Math.round(gain * 0.65);
      st.resources.silver = Math.max(0, st.resources.silver - fine);
      st.court.suspicion = U.clamp(st.court.suspicion + 9, 0, 100);
      st.player.fame = Math.max(0, st.player.fame - 2);
      S.addLog(st, `【贪墨】你从军需中扣下 ${gain} 两，却被人察觉，吐回了 ${fine} 两。`, 'danger');
      S.addChronicle(st, `贪墨事发，吐出 ${fine} 两。`, 'scandal');
      await A.finish(st, 4, {
        reason: 'embezzle',
        tone: 'warn',
        message: '贪墨的事被人嗅到了风声。',
        result: {
          seal: '墨',
          title: '纸包不住火',
          text: `你把军粮账上的数字改了两处，又支走了一车草料。银子到手时还是热的，可第二天就有人在上官面前提起你的名字。`,
          lines: [`银钱 +${gain} → 被罚 ${fine}`, '贪墨 +7', '主上猜疑 +9', '声望 -2'],
        },
      });
      return;
    }
    S.addLog(st, `【贪墨】你从军需中扣下 ${gain} 两，暂无人察觉。`, 'intrigue');
    await A.finish(st, 4, {
      reason: 'embezzle',
      message: `得银 ${gain} 两，暂时无人察觉。`,
      result: {
        seal: '墨',
        title: '账上的窟窿',
        text: `你趁着换防，把军粮、草料和几匹绢的数目各挪了一笔。账还是平的，只有你知道其中有一道缝。`,
        lines: [`银钱 +${gain}`, '贪墨 +7', '军心 -2', '风险正在积累'],
      },
    });
  };

  A.doPatrol = async function (st) {
    const city = S.currentCity(st);
    st.player.health = U.clamp(st.player.health - 1, 0, st.player.healthMax);
    st.army.supply = U.clamp(st.army.supply + 3, 0, 100);
    const roll = U.rand(1, 100);
    let result;
    if (roll < 38) {
      const merit = 2 + Math.round(st.player.martial * 0.03);
      const silver = U.randInt(8, 24);
      st.player.merit += merit;
      st.court.merit = st.player.merit;
      st.resources.silver += silver;
      S.addLog(st, `【巡边】你巡视烽燧，斩获两名越境斥候，得赏银 ${silver} 两。`, 'army');
      result = {
        seal: '巡',
        title: '烽燧之下',
        text: `你带着人沿着烽燧走了一圈，在北面枯沟里发现了两名越境斥候。追出五里，斩一人、擒一人。回城时，城门上的守卒对你行了军礼。`,
        lines: [`军功 +${merit}`, `银钱 +${silver}`, '军需 +3'],
      };
    } else if (roll < 70) {
      const grain = U.randInt(6, 18);
      st.resources.grain += grain;
      st.player.fame = U.clamp(st.player.fame + 1, 0, 100);
      if (city) city.support = U.clamp(city.support + 1, 0, 100);
      S.addLog(st, `【巡边】你在废弃屯堡中发现一批旧粮，收回 ${grain} 石。`, 'life');
      result = {
        seal: '巡',
        title: '废堡旧粮',
        text: `你在山坳里发现一座废弃的屯堡，半塌的粮窖里还压着几石陈粟。粮虽陈，晒一晒还能吃。你让人把粮运回城中，分了一部分给城外的孤儿。`,
        lines: [`粮秣 +${grain}`, '声望 +1', '民心 +1'],
      };
    } else if (roll < 88) {
      const wounded = U.randInt(3, 9);
      st.player.health = U.clamp(st.player.health - wounded, 0, st.player.healthMax);
      st.player.fame = U.clamp(st.player.fame + 1, 0, 100);
      result = {
        seal: '巡',
        title: '风沙里的伏击',
        text: `回程时，你们在一片乱石岗遭到冷箭。你被擦伤了肩，但把队伍带回来了。巡边的老卒说，这年头能带着人回来，就算赢。`,
        lines: [`体质 -${wounded}`, '声望 +1'],
      };
    } else {
      const silver = U.randInt(15, 35);
      st.resources.silver += silver;
      st.player.cunning = U.clamp(st.player.cunning + 1, 0, 100);
      result = {
        seal: '巡',
        title: '边市的眼睛',
        text: `你在城外遇到一支形迹可疑的商队，盘问之后放行。当夜，有人悄悄把一小袋银子塞到你的马鞍下，袋底压着一张写着“多谢”的纸条。`,
        lines: [`银钱 +${silver}`, '机谋 +1', '你可能被人记住了'],
      };
    }
    S.addChronicle(st, `巡边五日。`, 'patrol');
    await A.finish(st, 5, { reason: 'patrol', message: '巡边归来。', result });
  };

  A.pacifyBandits = async function (st) {
    const city = S.currentCity(st);
    if (!city) return;
    const info = S.banditInfo(st, city.region);
    if (info.remaining <= 0) {
      BW.UI.toast('此地区的匪患已经清尽，不会再生。', 'info');
      return;
    }
    if (S.totalTroops(st) < 50) {
      BW.UI.toast('至少带五十名部曲，才敢去清剿匪寨。', 'warn');
      return;
    }
    const general = S.armyGeneral(st);
    const armor = S.armyArmor(st);
    const chance = U.clamp(34 + S.totalTroops(st) / 32 + (general ? general.command * 0.26 : 0) + st.player.fame * 0.22, 20, 90);
    const success = U.chance(chance);
    const applyLoss = (rate) => {
      const loss = Math.max(2, Math.round(S.totalTroops(st) * rate));
      let left = loss;
      st.army.units.forEach((u) => {
        const take = Math.min(u.size, left);
        u.size -= take;
        left -= take;
      });
      st.army.units = st.army.units.filter((u) => u.size > 0);
      return loss;
    };
    let result;
    if (success) {
      const cleared = S.clearBandit(st, city.region);
      const loss = applyLoss(U.rand(0.012, 0.03) * (1 - armor / 280));
      const silver = 24 + Math.round(city.region.length * 3 + S.totalTroops(st) * 0.01);
      st.resources.silver += silver;
      st.stats.moneyEarned += silver;
      st.player.fame = U.clamp(st.player.fame + 2, 0, 100);
      S.addLog(st, `【剿匪】你清剿了${city.region}的一处匪寨，折损 ${loss} 人，余匪 ${cleared.remaining} 股。`, 'war');
      S.addChronicle(st, `${city.region}剿匪一股。`, 'war');
      result = {
        seal: '剿',
        title: '匪寨已破',
        text: `你带兵摸上山道，匪寨里的哨子还没吹响，寨门就被撞开了。匪首死在乱军里，剩下的喽啰四散。${cleared.remaining ? `此地区还有 ${cleared.remaining} 股匪患。` : '此地区的匪患，从此清尽。'}`,
        lines: [`${city.region}匪患 ${info.cleared + 1}/${info.total}`, `银钱 +${silver} 两`, `部曲 -${loss} 人`, '声望 +2'],
      };
    } else {
      const loss = applyLoss(U.rand(0.055, 0.095) * (1 - armor / 320));
      st.player.health = U.clamp(st.player.health - U.randInt(2, 6), 0, st.player.healthMax);
      S.addLog(st, `【剿匪】${city.region}匪寨据险而守，你折损 ${loss} 人，暂退。`, 'danger');
      result = {
        seal: '匪',
        title: '山道失利',
        text: `匪寨卡在半山腰，滚石和乱箭一齐下来。你丢下几具尸首，退回城里。此地区的匪患还在。`,
        lines: [`${city.region}匪患 ${info.cleared}/${info.total}`, `部曲 -${loss} 人`, '体质下降'],
      };
    }
    await A.finish(st, 4, { reason: 'patrol', message: success ? '匪寨已破。' : '剿匪未成。', result });
  };

  A.upgradeArmyArmor = async function (st) {
    const result = S.upgradeArmyArmor(st);
    if (!result.ok) {
      BW.UI.toast(result.reason, 'warn');
      return;
    }
    await A.finish(st, 5, {
      reason: 'army',
      message: `全军 ${result.troops} 人补甲完毕。`,
    });
    BW.UI.toast(`全军披甲率 +5%，耗银 ${result.cost} 两。`, 'success');
  };

  A.upgradeArmor = async function (st, unitId) {
    const result = S.upgradeUnitArmor(st, unitId);
    if (!result.ok) {
      BW.UI.toast(result.reason, 'warn');
      return;
    }
    await A.finish(st, 3, {
      reason: 'army',
      message: '甲胄已打造。',
      result: {
        seal: '甲',
        title: '披甲',
        text: `匠人把新打的甲片一片片缀上。${result.unit.name}的士卒在营中试甲，铁片相撞的声音传了很远。`,
        lines: [`披甲率 ${result.before}% → ${result.after}%`, `耗银 ${result.cost} 两`, '攻防随披甲率提高'],
      },
    });
  };

  A.doSocial = async function (st) {
    if (st.resources.silver < 20) {
      BW.UI.toast('需银 20 两。', 'warn');
      return;
    }
    st.resources.silver -= 20;
    st.stats.moneySpent += 20;
    const city = S.currentCity(st);
    const originBonus = st.player.originId === 'magnate' ? 10 : st.player.originId === 'jiangnan' ? 12 : 0;
    const chance = U.clamp(42 + st.player.charisma * 0.65 + originBonus, 25, 92);
    if (U.chance(chance)) {
      st.player.fame = U.clamp(st.player.fame + 2, 0, 100);
      st.player.charisma = U.clamp(st.player.charisma + (U.chance(30) ? 1 : 0), 0, 100);
      if (st.court.liege) st.court.favor = U.clamp(st.court.favor + 4, 0, 100);
      if (city) S.adjustGentryRelation(st, city, st.player.originId === 'jiangnan' ? 8 : 5);
      S.addLog(st, '【结交】你宴请城中人物，得了几分情面。', 'social');
      await A.finish(st, 4, {
        reason: 'social',
        message: '人情往来，略有收获。',
        result: {
          seal: '交',
          title: '座上客',
          text: `你在城中摆了一席，请了军中旧识、世家旁支和几个跑商的胡人。酒过三巡，有人透露了粮价，有人替你引见了一位上官的门客。`,
          lines: ['声望 +2', st.court.liege ? '主上恩宠 +4' : '人脉 +', '世家关系 +5', '耗银 20 两'],
        },
      });
    } else {
      S.addLog(st, '【结交】你花了银子，却只换了一场空话。', 'social');
      await A.finish(st, 4, {
        reason: 'social',
        message: '银子花了，人情却没落到实处。',
        result: {
          seal: '交',
          title: '一场空席',
          text: `来的人不少，真正肯说一句实话的却没有。散席后，案上的酒菜已经凉了。你忽然觉得，这些应酬比打仗还累。`,
          lines: ['耗银 20 两', '无所得'],
        },
      });
    }
  };

  A.doRest = async function (st) {
    const city = S.currentCity(st);
    let food = 0;
    if (st.army.units.length) {
      food = Math.min(st.resources.grain, Math.max(2, Math.ceil(S.totalTroops(st) * 0.06)));
      st.resources.grain -= food;
      S.adjustUnitMorale(st, 4);
      S.adjustUnitLoyalty(st, 2);
    }
    const heal = 12;
    st.player.health = U.clamp(st.player.health + heal, 0, st.player.healthMax);
    st.player.fame = st.player.fame;
    if (city) city.support = U.clamp(city.support + 1, 0, 100);
    S.addLog(st, `【休整】你歇了七日，体质 +${heal}。`, 'life');
    await A.finish(st, 7, {
      reason: 'rest',
      message: `休整七日，体质恢复 ${heal}。`,
      result: {
        seal: '憩',
        title: '七日',
        text: `你把甲卸了，让人把马牵去刷洗。七日里没有点卯，也没有军报。只有城头的风照旧吹着。`,
        lines: [`体质 +${heal}`, st.army.units.length ? '军心 +4 · 忠心 +2' : '独处静养', food ? `耗粮 ${food} 石` : ''],
      },
    });
  };

  A.doWait = async function (st) {
    const before = { ...st.date };
    S.addLog(st, '【静观】你闭门不出，任外面的风继续吹。', 'time');
    await A.finish(st, 10, {
      reason: 'wait',
      message: '十日过去。',
      result: {
        seal: '候',
        title: '十日静观',
        text: `你把军务交给副手，每日只在城头看一会儿天色。十日后，驿道上的尘土比先前更重了，来往的军报也换成了更急的马。`,
        lines: ['时间流逝 10 日', '世界在继续变化'],
      },
    });
    return before;
  };

  /* ------------------------------------------------------------------ */
  /* 行军与商旅                                                         */
  /* ------------------------------------------------------------------ */
  A.travelOptions = function (st) {
    return st.knownCities
      .filter((id) => id !== st.locationId)
      .map((id) => {
        const city = S.getCity(st, id);
        if (!city || !S.isNearFactionTerritory(st, id)) return null;
        const path = S.findPath(st, st.locationId, id);
        if (!path || !S.pathWithinFactionReach(st, path.path)) return null;
        const cost = S.travelCost(st, path);
        return {
          city,
          path,
          cost,
          risk: path.risk,
          passable: st.resources.grain >= cost.grain,
          enemy: city.faction !== st.player.faction,
          atWar: S.isAtWar(st, st.player.faction, city.faction),
        };
      })
      .filter(Boolean)
      .sort((a, b) => a.path.days - b.path.days);
  };

  A.travel = async function (st, cityId) {
    const before = st.locationId;
    const result = S.travelTo(st, cityId);
    if (!result.ok) {
      BW.UI.toast(result.reason, 'warn');
      return result;
    }
    st.stats.actions += 1;
    S.save(st);
    BW.UI.refresh();
    if (BW.UI) {
      BW.UI.toast(`${result.pathInfo.days} 日后抵达${result.city.name}。`, 'success');
      BW.UI.closeModal();
      await BW.UI.afterTimeAdvance(result.advance, { reason: 'travel', from: before, to: cityId });
    }
    return result;
  };

  A.tradeQuotes = function (st) {
    const current = S.currentCity(st);
    if (!current) return [];
    const homeMarket = S.market(st, current);
    const quotes = [];
    st.knownCities.forEach((id) => {
      if (id === st.locationId) return;
      const dest = S.getCity(st, id);
      if (!dest || !S.isNearFactionTerritory(st, id)) return;
      const path = S.findPath(st, st.locationId, id);
      if (!path || !S.pathWithinFactionReach(st, path.path)) return;
      const destMarket = S.market(st, dest);
      let best = null;
      Object.values(BW.GOODS).forEach((good) => {
        const buy = homeMarket[good.id].buy;
        const sell = destMarket[good.id].sell;
        const margin = sell - buy;
        const ratio = margin / Math.max(1, buy);
        if (!best || ratio > best.ratio) {
          best = { good: good.id, buy, sell, margin: U.round(margin, 1), ratio };
        }
      });
      if (!best || best.margin <= 0.5) return;
      const cost = S.travelCost(st, path);
      const risk = U.clamp(path.risk + (dest.faction !== st.player.faction && S.isAtWar(st, st.player.faction, dest.faction) ? 10 : 0) - (st.player.originId === 'merchant' ? 6 : 0), 0, 95);
      quotes.push({
        id: dest.id,
        city: dest,
        path,
        cost,
        risk,
        good: best.good,
        goodName: BW.GOODS[best.good].name,
        unit: BW.GOODS[best.good].unit,
        buy: best.buy,
        sell: best.sell,
        margin: best.margin,
        ratio: best.ratio,
      });
    });
    return quotes.sort((a, b) => b.ratio - a.ratio).slice(0, 5);
  };

  A.doTrade = async function (st, destId, goodId, amount, people = 0) {
    const quotes = A.tradeQuotes(st);
    const quote = quotes.find((q) => q.id === destId);
    if (!quote) {
      BW.UI.toast('这条商路已经不通了。', 'warn');
      return;
    }
    amount = Math.max(10, Math.floor(Number(amount) || 0));
    people = U.clamp(Math.floor(Number(people) || 0), 0, 200);
    const guardWage = U.round(people * 1.2, 1);
    if (st.resources.silver < amount + guardWage) {
      BW.UI.toast(`本钱与随行工钱共需 ${U.round(amount + guardWage, 1)} 两。`, 'warn');
      return;
    }
    const qty = Math.floor(amount / quote.buy);
    if (qty <= 0) {
      BW.UI.toast('这点本钱买不了多少货。', 'warn');
      return;
    }
    const invested = U.round(qty * quote.buy, 1);
    const grainForTrip = quote.cost.grain;
    if (st.resources.grain < grainForTrip) {
      BW.UI.toast(`路上需 ${grainForTrip} 石粮，军仓不足。`, 'warn');
      return;
    }
    st.resources.silver -= invested + guardWage;
    st.stats.moneySpent += invested + guardWage;
    const travel = S.travelTo(st, destId, { allowForeign: true });
    if (!travel.ok) {
      st.resources.silver += invested + guardWage;
      BW.UI.toast(travel.reason, 'warn');
      return;
    }
    // 到达后重新计价，可能跨月
    const destMarket = S.market(st, quote.city);
    const sellPrice = destMarket[quote.good]?.sell || quote.sell;
    let lost = 0;
    let ambushed = false;
    const effectiveRisk = U.clamp(quote.risk - Math.min(18, people * 0.14), 1, 95);
    const ambushChance = U.clamp(effectiveRisk * 0.32 * (st.player.originId === 'merchant' ? 0.7 : 1), 1, 38);
    if (U.chance(ambushChance)) {
      ambushed = true;
      lost = Math.max(1, Math.round(qty * U.rand(0.18, 0.45)));
      st.player.health = U.clamp(st.player.health - U.randInt(4, 10), 0, st.player.healthMax);
    }
    const soldQty = Math.max(0, qty - lost);
    const revenue = U.round(soldQty * sellPrice, 1);
    st.resources.silver += revenue;
    st.stats.moneyEarned += revenue;
    if (U.chance(45)) st.player.commerce = U.clamp(st.player.commerce + 1, 0, 100);
    const profit = U.round(revenue - invested - guardWage, 1);
    S.addLog(st, `【行商】率随行 ${people} 人贩${BW.GOODS[quote.good].name}至${quote.city.name}，${ambushed ? '途中遇劫，' : ''}净${profit >= 0 ? '赚' : '亏'} ${Math.abs(profit)} 两。`, 'trade');
    S.addChronicle(st, `行商至${quote.city.name}，${profit >= 0 ? '获利' : '折本'} ${Math.abs(profit)} 两。`, 'trade');
    st.stats.actions++;
    S.save(st);
    BW.UI.refresh();
    BW.UI.closeModal();
    if (BW.UI) {
      BW.UI.toast(`抵达${quote.city.name}，货物已售。`, 'success');
      await BW.UI.showActionResult({
        seal: '商',
        title: ambushed ? '商道遇劫' : '商队入城',
        text: ambushed
          ? `你们在离${quote.city.name}还有半日路程的地方遇上了山贼。货物丢了一部分，你也受了点伤。好在剩下的货还在，城门也还开着。`
          : `你们押着货进了${quote.city.name}。卸货、验货、讲价，一直忙到天黑。算盘珠子拨了三遍，账终于平了。`,
        lines: [
          `本钱 ${invested} 两 · 随行 ${people} 人 · 工钱 ${guardWage} 两`,
          `售出 ${soldQty}${quote.unit} · ${profit >= 0 ? '净赚' : '折本'} ${Math.abs(profit)} 两`,
          ambushed ? `损失 ${lost}${quote.unit} · 体质下降` : `路途 ${quote.path.days} 日 · 风险 ${effectiveRisk}`,
        ],
      });
      await BW.UI.afterTimeAdvance(null, { reason: 'trade', skipResult: true });
    }
    return { profit, revenue, invested, guardWage, people, lost, ambushed };
  };

  /* ------------------------------------------------------------------ */
  /* 攻伐                                                               */
  /* ------------------------------------------------------------------ */
  A.attackTargets = function (st) {
    const neighbours = BW.ROAD_ADJ[st.locationId] || [];
    return neighbours
      .map((e) => S.getCity(st, e.to))
      .filter((c) => c && st.knownCities.includes(c.id) && c.faction !== st.player.faction)
      .map((c) => ({
        city: c,
        atWar: S.isAtWar(st, st.player.faction, c.faction),
        defense: S.cityDefensePower(c),
        supplyDays: S.citySupplyDays(c),
      }))
      .sort((a, b) => a.defense - b.defense);
  };

  A.startSiege = function (st, cityId) {
    if (!st.army.units.length) {
      BW.UI.toast('没有部曲，不能攻城。', 'warn');
      return;
    }
    if (BW.Battle && BW.Battle.openSiege) {
      BW.Battle.openSiege(st, cityId);
    } else {
      BW.UI.toast('战阵系统尚未就绪。', 'warn');
    }
  };

  A.declareWarOn = function (st, factionId) {
    const result = S.declareWarByPlayer(st, factionId);
    if (!result.ok) {
      if (BW.UI) BW.UI.toast(result.reason, 'warn', 5000);
      return result;
    }
    S.addLog(st, `【兴兵】你对${S.faction(st, factionId)?.name || factionId}宣战。`, 'war');
    return result;
  };

  /* ------------------------------------------------------------------ */
  /* 城池治理                                                           */
  /* ------------------------------------------------------------------ */
  A.cityActions = function (st, city) {
    const governed = A.isGoverned(st, city);
    const cityHere = st.locationId === city.id;
    const tuntianCount = city.tuntianCount || 0;
    return [
      {
        id: 'levy', seal: '征', label: '征粮', days: 4,
        desc: '从城中军仓支取粮秣，充作部曲行粮。会损耗民心与世家关系。',
        enabled: governed && cityHere && city.granary > 200,
        reason: !governed ? '此城不在你治下' : !cityHere ? '须在此城' : city.granary <= 200 ? '城中存粮不足' : '',
      },
      {
        id: 'farm', seal: '屯', label: '屯田', days: 8,
        desc: `开垦荒田、修渠引水，永久提高此城粮产（本城 ${tuntianCount}/5 次）。`,
        enabled: governed && cityHere && st.resources.silver >= 45
          && city.grainOutput < S.maxFarmOutput(city) && tuntianCount < 5,
        reason: !governed ? '此城不在你治下'
          : !cityHere ? '须在此城'
            : tuntianCount >= 5 ? '此城屯田已达五次上限'
              : st.resources.silver < 45 ? '需银 45 两'
                : `田亩已至上田上限（${U.fmtNum(S.maxFarmOutput(city))} 石/月）`,
      },
      {
        id: 'wall', seal: '城', label: '修城', days: 9,
        desc: '加固城垣、疏浚城濠，提高守城能力。',
        enabled: governed && cityHere && st.resources.silver >= 55 && city.wall < S.maxCityWall(city),
        reason: !governed ? '此城不在你治下' : !cityHere ? '须在此城' : st.resources.silver < 55 ? '需银 55 两' : `城防已至上限（${S.maxCityWall(city)}）`,
      },
      {
        id: 'relief', seal: '赈', label: '赈济', days: 5,
        desc: '开仓济民，收拢人心。',
        enabled: governed && cityHere && st.resources.grain >= 20,
        reason: !governed ? '此城不在你治下' : !cityHere ? '须在此城' : '需粮 20 石',
      },
      {
        id: 'census', seal: '籍', label: '括户', days: 5,
        desc: '清查世家隐户，增加青壮与赋税，但会触怒地方大族。',
        enabled: governed && cityHere,
        reason: !governed ? '此城不在你治下' : !cityHere ? '须在此城' : '',
      },
      {
        id: 'gentry', seal: '礼', label: '礼聘世家', days: 4,
        desc: '宴请城中大族，缓和关系，稳固统治。',
        enabled: governed && cityHere && st.resources.silver >= 30,
        reason: !governed ? '此城不在你治下' : !cityHere ? '须在此城' : '需银 30 两',
      },
    ];
  };

  A.cityAction = async function (st, cityId, actionId) {
    const city = S.getCity(st, cityId);
    if (!city) return;
    if (!A.isGoverned(st, city) || st.locationId !== cityId) {
      BW.UI.toast('你无法在此施政。', 'warn');
      return;
    }
    let days = 4;
    let result = null;
    switch (actionId) {
      case 'levy': {
        const amount = Math.min(city.granary * 0.22, 15000);
        city.granary -= amount;
        st.resources.grain += Math.round(amount);
        st.stats.grainEarned += Math.round(amount);
        city.support = U.clamp(city.support - 4, 0, 100);
        S.adjustGentryRelation(st, city, -5);
        days = 4;
        S.addLog(st, `【征粮】你从${city.name}征得 ${Math.round(amount)} 石粮。`, 'city');
        result = {
          seal: '征', title: '仓门开了',
          text: `你带人打开城中军仓，把粮一袋袋搬上大车。${city.name}的百姓站在远处看，有人低声说：“又要打仗了。”`,
          lines: [`粮秣 +${Math.round(amount)} 石`, '民心 -4', '世家关系 -5'],
        };
        break;
      }
      case 'farm': {
        if ((city.tuntianCount || 0) >= 5) return BW.UI.toast('此城屯田已达五次上限。', 'warn');
        if (st.resources.silver < 45) return BW.UI.toast('需银 45 两。', 'warn');
        st.resources.silver -= 45;
        st.stats.moneySpent += 45;
        city.tuntianCount = (city.tuntianCount || 0) + 1;
        const cap = S.maxFarmOutput(city);
        const gain = Math.max(0, Math.min(cap - city.grainOutput, Math.max(80, Math.round(city.grainOutput * 0.04))));
        city.grainOutput = Math.min(cap, city.grainOutput + gain);
        city.support = U.clamp(city.support + 3, 0, 100);
        S.adjustGentryRelation(st, city, 2);
        days = 8;
        S.addLog(st, `【屯田】${city.name}新辟田亩，月产 +${gain} 石（${city.tuntianCount}/5 次，上限 ${U.fmtNum(cap)}）。`, 'city');
        result = {
          seal: '屯', title: '开渠',
          text: `你征发民夫，在城外开挖沟渠。泥水没过脚踝，有人唱起河西旧调。八日后，渠成，荒田里第一次灌满了水。`,
          lines: [`粮产 +${gain} 石/月 · 上限 ${U.fmtNum(cap)}`, `本城屯田 ${city.tuntianCount}/5 次`, '民心 +3', '耗银 45 两'],
        };
        break;
      }
      case 'wall': {
        if (st.resources.silver < 55) return BW.UI.toast('需银 55 两。', 'warn');
        st.resources.silver -= 55;
        st.stats.moneySpent += 55;
        const cap = S.maxCityWall(city);
        const gain = Math.max(0, Math.min(4, cap - city.wall));
        city.wall = Math.min(cap, city.wall + gain);
        city.support = U.clamp(city.support - 2, 0, 100);
        days = 9;
        S.addLog(st, `【修城】${city.name}城垣加固，防御 +${gain}（上限 ${cap}）。`, 'city');
        result = {
          seal: '城', title: '夯土',
          text: `你在城头加了女墙，又把坍了一角的东墙重新夯过。民夫轮班，夜里点着火把干。城墙高了四尺，民怨也多了几分。`,
          lines: [`城防 +${gain} · 上限 ${cap}`, '民心 -2', '耗银 55 两'],
        };
        break;
      }
      case 'relief': {
        if (st.resources.grain < 20) return BW.UI.toast('需粮 20 石。', 'warn');
        st.resources.grain -= 20;
        const add = Math.round(city.population * 0.006);
        city.population += add;
        city.support = U.clamp(city.support + 6, 0, 100);
        city.granary = Math.max(0, city.granary - 1200);
        days = 5;
        S.addLog(st, `【赈济】你在${city.name}开仓济民，民心 +6。`, 'city');
        result = {
          seal: '赈', title: '粥棚',
          text: `你在城门口支起粥棚，又收容了几户从北边逃来的人。粥很稀，但队伍排得很长。`,
          lines: [`人口 +${add}`, '民心 +6', '粮秣 -20 石'],
        };
        break;
      }
      case 'census': {
        const gain = Math.round(city.population * 0.02);
        city.ablebodied += gain;
        S.adjustGentryRelation(st, city, -9);
        city.support = U.clamp(city.support - 2, 0, 100);
        const silver = Math.round(gain * 0.7);
        st.resources.silver += silver;
        days = 5;
        S.addLog(st, `【括户】你在${city.name}清查出 ${gain} 名隐户，世家大为不满。`, 'city');
        result = {
          seal: '籍', title: '隐户',
          text: `你带人查遍城中里坊，把世家隐匿的佃客与部曲重新登记入籍。查出 ${gain} 名青壮，也得罪了几乎每一座高门。`,
          lines: [`青壮 +${gain}`, `银钱 +${silver}`, '世家关系 -9', '民心 -2'],
        };
        break;
      }
      case 'gentry': {
        if (st.resources.silver < 30) return BW.UI.toast('需银 30 两。', 'warn');
        st.resources.silver -= 30;
        st.stats.moneySpent += 30;
        S.adjustGentryRelation(st, city, 10);
        city.support = U.clamp(city.support + 2, 0, 100);
        city.gentryInfluence = U.clamp(city.gentryInfluence + 1, 0, 100);
        days = 4;
        S.addLog(st, `【礼聘】你宴请${city.name}世家，关系 +10。`, 'city');
        result = {
          seal: '礼', title: '高门夜宴',
          text: `你在府中设宴，请了${city.gentryClans.slice(0, 3).join('、')}几家的家主。席间不谈军粮，只谈诗书与婚嫁。散席时，气氛比来时松快了许多。`,
          lines: ['世家关系 +10', '民心 +2', '耗银 30 两'],
        };
        break;
      }
      default: return;
    }
    await A.finish(st, days, { reason: 'govern', message: result.title, result });
  };

  /* ------------------------------------------------------------------ */
  /* 朝堂                                                               */
  /* ------------------------------------------------------------------ */
  A.adviceOptions = function (st) {
    if (!st.court.liege) return [];
    const cooldown = 20 - (S.dayIndex(st) - (st.court.lastAudienceDay || -999));
    const enemyCities = st.knownCities
      .map((id) => S.getCity(st, id))
      .filter((c) => c && c.faction !== st.player.faction && S.isAtWar(st, st.player.faction, c.faction))
      .sort((a, b) => (a.garrison || 0) - (b.garrison || 0));
    const target = enemyCities[0];
    const governed = st.cities.filter((c) => c.faction === st.player.faction && c.governor !== 'player');
    const requestTarget = S.currentCity(st) && S.currentCity(st).faction === st.player.faction && S.currentCity(st).governor !== 'player'
      ? S.currentCity(st)
      : governed[0];
    return [
      {
        id: 'farm', seal: '农', title: '劝课农桑',
        desc: '请主上减轻徭役、修渠屯田。可安民心、增粮产，也会让主上觉得你关心民政。',
        risk: '低', requirement: '—',
        enabled: cooldown <= 0,
        reason: cooldown > 0 ? `主上刚见过你，${cooldown} 日后可再进言` : '',
      },
      {
        id: 'army', seal: '军', title: '整军经武',
        desc: '请主上增拨军资、检阅部曲。可提升训练与军心，但会加深“拥兵”的印象。',
        risk: '中', requirement: '—',
        enabled: cooldown <= 0,
        reason: cooldown > 0 ? `主上刚见过你，${cooldown} 日后可再进言` : '',
      },
      {
        id: 'war', seal: '伐', title: target ? `进讨${target.name}` : '进讨敌境',
        desc: target ? `请主上下令攻取${target.name}。若获准，军功与恩宠都会增加。` : '目前没有明确的敌城可讨。',
        risk: '高', requirement: '须有交战的势力',
        enabled: cooldown <= 0 && !!target,
        reason: !target ? '尚无与本国交战的势力' : cooldown > 0 ? `主上刚见过你，${cooldown} 日后可再进言` : '',
        targetId: target ? target.id : null,
      },
      {
        id: 'request_city', seal: '镇', title: requestTarget ? `请治${requestTarget.name}` : '请为一镇之主',
        desc: requestTarget ? `请求主上将${requestTarget.name}交给你治理。主上会衡量你的军功与忠心。` : '你尚无可以向主上索取的城池。',
        risk: '极高', requirement: '须有功勋与恩宠',
        enabled: cooldown <= 0 && !!requestTarget && st.player.merit >= 12,
        reason: !requestTarget ? '没有可请求的城池' : st.player.merit < 12 ? '军功不足（需 12）' : cooldown > 0 ? `主上刚见过你，${cooldown} 日后可再进言` : '',
        targetId: requestTarget ? requestTarget.id : null,
      },
    ];
  };

  A.doAdvice = async function (st, adviceId) {
    const opt = A.adviceOptions(st).find((o) => o.id === adviceId);
    if (!opt) return;
    if (!opt.enabled) {
      BW.UI.toast(opt.reason, 'warn');
      return;
    }
    st.court.lastAudienceDay = S.dayIndex(st);
    st.court.adviceCount += 1;
    const stat = adviceId === 'farm' ? 'governance'
      : adviceId === 'army' ? 'martial'
      : adviceId === 'war' ? 'martial'
      : 'cunning';
    const chance = U.clamp(
      35 + st.player[stat] * 0.45 + st.player.charisma * 0.2 + st.court.favor * 0.25 - st.court.suspicion * 0.35,
      15,
      92
    );
    const success = U.chance(chance);
    st.court.suspicion = U.clamp(st.court.suspicion + (adviceId === 'request_city' ? 8 : 2.5), 0, 100);
    let title = '';
    let text = '';
    let lines = [];
    let days = 5;
    if (success) {
      st.court.favor = U.clamp(st.court.favor + 5, 0, 100);
      st.player.merit += adviceId === 'war' ? 6 : adviceId === 'request_city' ? 4 : 3;
      st.court.merit = st.player.merit;
      if (adviceId === 'farm') {
        const city = S.currentCity(st);
        if (city) {
          city.support = U.clamp(city.support + 3, 0, 100);
          city.granary = Math.min(city.maxGranary, city.granary + Math.round(city.grainOutput * 0.5));
          city.grainOutput = Math.min(S.maxFarmOutput(city), city.grainOutput + Math.round(city.grainOutput * 0.01));
        }
        S.adjustUnitMorale(st, 1);
        title = '主上从谏';
        text = `主上采纳了你的屯田之议，命有司减免本城徭役。数日后，城外的荒地上多了几处新翻的田垄。`;
        lines = ['恩宠 +5', '军功 +3', '民心 +3', '粮产略增'];
      } else if (adviceId === 'army') {
        S.adjustUnitMorale(st, 3);
        st.army.training = U.clamp(st.army.training + 3, 0, 100);
        st.court.suspicion = U.clamp(st.court.suspicion + 3, 0, 100);
        title = '校阅三军';
        text = `主上下令增拨一批军资，并亲临校场阅兵。你的部曲甲胄一新，马蹄声整齐地踏过土场。主上看着你的眼神，比先前多了一点东西。`;
        lines = ['军心 +3', '训练 +3', '恩宠 +5', '猜疑 +3'];
      } else if (adviceId === 'war') {
        const target = S.getCity(st, opt.targetId);
        if (target) {
          target.morale = U.clamp(target.morale - 5, 0, 100);
          st.story.mission = { type: 'capture', cityId: target.id, expires: S.dayIndex(st) + 120, title: `攻取${target.name}` };
          st.story.focusCities = U.uniq([...(st.story.focusCities || []), target.id]);
          S.addWorldLog(st, `【军议】主上采纳你的方略，下令进讨${target.name}。`);
        }
        S.adjustUnitMorale(st, 3);
        title = '军议已定';
        text = `你在军议上陈说利害，指出${target ? target.name : '敌城'}守备空虚、粮道可断。主上沉吟良久，终于点头，把一支令箭推到你面前。`;
        lines = ['恩宠 +5', '军功 +6', st.story.mission ? `新使命：${st.story.mission.title}` : ''];
      } else {
        const city = S.getCity(st, opt.targetId);
        if (city) {
          city.governor = 'player';
          st.story.chapter = '开府';
          S.addChronicle(st, `主上以${city.name}相委，你始有治民之权。`, 'governor');
          S.addLog(st, `【领郡】主上命你治理${city.name}。`, 'court');
          S.updateAmbition(st);
        }
        title = '受命治郡';
        text = `主上最终还是把${city ? city.name : '一座城'}交给了你。印绶入手时并不重，可你知道，从这一刻起，你的名字会写进这座城的粮册、讼状与坟茔。`;
        lines = ['恩宠 +5', '军功 +4', '获得城池治理权', '猜疑 +8'];
        days = 7;
      }
      S.addChronicle(st, `进言获准：${opt.title}。`, 'court');
    } else {
      st.court.favor = U.clamp(st.court.favor - 2, 0, 100);
      title = '言不听';
      if (adviceId === 'request_city') {
        st.court.suspicion = U.clamp(st.court.suspicion + 6, 0, 100);
        text = `你刚提起城池，主上的脸色就沉了。他没有斥责，只把茶盏放下，说：“此事再议。”帐中一时间没人敢说话。`;
        lines = ['恩宠 -2', '猜疑 +14', '所求未准'];
      } else {
        text = `你把筹划了许久的方略说完，帐中却静得厉害。主上只说了一句“知道了”，便让人撤了地图。你退出去时，听见背后有人轻轻笑了一声。`;
        lines = ['恩宠 -2', '猜疑 +2', '进言未纳'];
      }
      S.addChronicle(st, `进言未纳：${opt.title}。`, 'court');
    }
    await A.finish(st, days, {
      reason: 'court',
      message: success ? '进言获准。' : '进言未纳。',
      tone: success ? 'success' : 'warn',
      result: { seal: opt.seal, title, text, lines: lines.filter(Boolean) },
    });
  };

  A.doBribe = async function (st, amount) {
    const r = S.bribeSuperior(st, amount);
    if (!r.ok) {
      BW.UI.toast(r.reason, 'warn');
      return;
    }
    await A.finish(st, 3, {
      reason: 'court',
      message: r.promoted ? `行贿得官：${r.promoted}` : '银子递出去了。',
      tone: r.promoted ? 'success' : 'info',
      result: {
        seal: '贿',
        title: r.promoted ? '新印' : '门路',
        text: r.promoted
          ? `三日后，军府来了新的告身。你展开一看，上面盖着朱印，墨迹还没干透。${st.court.liegeName}没有见你，只让人带了一句话：“好自为之。”`
          : `银子递进去了，门客笑着说“将军的事就是我的事”。你等了三日，等来一句“时机未到”。`,
        lines: [`耗银 ${amount} 两`, `恩宠 +${r.favorGain}`, r.promoted ? `升任${r.promoted}` : '官位未动', '贪墨 +4'],
      },
    });
  };

  A.doPromote = async function (st) {
    const r = S.tryPromote(st);
    if (!r.ok) {
      BW.UI.toast(r.reason, 'warn');
      return;
    }
    await A.finish(st, 2, {
      reason: 'court',
      message: `升任${r.title}。`,
      result: {
        seal: '擢',
        title: '告身',
        text: `军府传令，授你${r.title}。你接过告身，帐外的旗子被风卷了一下，露出底下一层更旧的布。`,
        lines: [`官职：${r.title}`, '统兵上限提高', '恩宠 -5'],
      },
    });
  };

  A.doIndependence = async function (st) {
    const check = S.canIndependence(st);
    if (!check.ok) {
      BW.UI.toast(check.reasons.join('；'), 'warn');
      return;
    }
    const r = S.declareIndependence(st);
    if (!r.ok) {
      BW.UI.toast(r.reason, 'warn');
      return;
    }
    await A.finish(st, 3, {
      reason: 'major',
      message: '你自立旗号。',
      result: {
        seal: '立',
        title: '镇北将军',
        text: `你命人把魏军的旗降下，换上一面新旗。旗上没有字，风却把它吹得很直。城中的兵看着你，有人先跪了下去。`,
        lines: ['自立为镇北将军', '旧主与你交恶', '你的势力正式出现在舆图上'],
      },
    });
  };

  A.joinLord = async function (st, factionId) {
    const faction = S.faction(st, factionId);
    if (!faction) return;
    const joinCheck = S.canJoinFaction(st);
    if (!joinCheck.ok) {
      BW.UI.toast(joinCheck.reason, 'warn');
      return;
    }
    const r = S.joinFaction(st, factionId);
    if (!r.ok) {
      BW.UI.toast(r.reason, 'warn');
      return;
    }
    await A.finish(st, 3, {
      reason: 'court',
      message: `你投效${faction.name}。`,
      result: {
        seal: faction.seal,
        title: '投效',
        text: `你带着部曲与名刺去了${faction.court}。${faction.liege}坐在上首，没有多问你的过去，只问了一句：“能带多少兵？”`,
        lines: [`投效${faction.name}`, `授${st.player.title}`, `主上：${faction.liege}`, '初始恩宠 22 · 猜疑 12'],
      },
    });
  };

  A.availableLords = function (st) {
    return Object.values(st.factions).filter((f) => f.active && !f.player).map((f) => {
      const fameDiscount = st.player.originId === 'jiangnan' && f.id === 'liang' ? 9 : 0;
      const minFame = Math.max(0, (f.join?.minFame || 0) - fameDiscount);
      const known = f.id === 'wei' || st.knownCities.includes(f.capital) || st.cities.some((c) => c.faction === f.id && st.knownCities.includes(c.id));
      const alreadyServing = f.id === st.player.faction && !!st.court.liege;
      const reason = alreadyServing ? '已在此势力' : !known ? '尚未探明其都城' : st.player.fame < minFame ? `需声望 ${minFame}` : '';
      return {
        faction: f,
        minFame,
        known,
        available: !reason,
        reason,
        offer: f.join,
      };
    }).sort((a, b) => {
      if (a.available !== b.available) return a.available ? -1 : 1;
      return (a.faction.join?.rank || 0) - (b.faction.join?.rank || 0);
    });
  };

  /* ------------------------------------------------------------------ */
  /* 士兵俘虏                                                           */
  /* ------------------------------------------------------------------ */
  A.integrateCaptives = function (st, count, type, opts = {}) {
    const available = S.armyCapacity(st) - S.totalTroops(st);
    if (available < 10) return { ok: false, reason: '你的官身已容不下更多兵。' };
    if (st.army.units.length >= S.maxUnits(st)) return { ok: false, reason: '部曲已满，无法再编成一军。' };
    const size = Math.min(Math.round(count * 0.7), available);
    const r = S.addUnit(st, {
      type, size,
      captive: true,
      loyalty: 24 + Math.round(st.player.charisma * 0.15),
      morale: 32,
      name: `新附${BW.UNIT_TYPES[type].name}`,
    });
    if (!r.ok) return r;
    st.player.captivesTaken += count;
    S.addLog(st, `【归附】你整编了 ${size} 名俘虏，另 ${count - size} 人伤重或失散。`, 'army');
    S.addChronicle(st, `整编俘虏 ${size} 人。`, 'army');
    S.updateAmbition(st);
    return { ok: true, size, unit: r.unit };
  };

  A.splitCaptives = function (st, count) {
    let pool = Math.round(count * 0.65);
    const total = pool;
    const units = st.army.units;
    const available = S.armyCapacity(st) - S.totalTroops(st);
    pool = Math.min(pool, Math.max(0, available));
    let added = 0;
    if (units.length) {
      const per = Math.floor(pool / units.length);
      units.forEach((u) => {
        const add = Math.min(per, u.maxSize - u.size);
        if (add > 0) { u.size += add; added += add; }
        u.loyalty = U.clamp(u.loyalty - 2, 0, 100);
        u.morale = U.clamp(u.morale + 1, 0, 100);
      });
    }
    if (added <= 0) return { ok: false, reason: '没有可补入的部曲。' };
    st.army.supply = U.clamp(st.army.supply + 2, 0, 100);
    st.player.captivesTaken += count;
    S.addLog(st, `【打散】你把 ${total} 名俘虏拆散补入各营，实际补入 ${added} 人。`, 'army');
    S.addChronicle(st, `打散俘虏 ${added} 人补入诸营。`, 'army');
    return { ok: true, added, discarded: count - added };
  };

  A.releaseCaptives = function (st, count, enemyName = '敌军') {
    const fame = Math.min(6, 1 + Math.round(count / 30));
    st.player.fame = U.clamp(st.player.fame + fame, 0, 100);
    if (st.player.relations) {
      // 释放俘虏是一份人情
    }
    S.addLog(st, `【释放】你释放了 ${count} 名${enemyName}俘虏，声望 +${fame}。`, 'war');
    return { fame };
  };

  /* ------------------------------------------------------------------ */
  /* 小工具                                                             */
  /* ------------------------------------------------------------------ */
  A.quickSummary = function (st) {
    return {
      date: S.dateText(st),
      troops: S.totalTroops(st),
      morale: S.armyMorale(st),
      silver: st.resources.silver,
      grain: st.resources.grain,
    };
  };

  A.findNearestFriendlyCity = function (st) {
    const current = st.locationId;
    const candidates = st.cities.filter((c) => c.faction === st.player.faction);
    if (!candidates.length) return null;
    return candidates.sort((a, b) => {
      const da = BW.ROAD_ADJ[current]?.some((e) => e.to === a.id) ? 0 : 1;
      const db = BW.ROAD_ADJ[current]?.some((e) => e.to === b.id) ? 0 : 1;
      return da - db;
    })[0];
  };
})();
