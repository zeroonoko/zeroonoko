/* 北魏枭雄 · 六镇风起 — 天机叙事导演
 * 没有固定剧本。每一幕都由当前局势、人物关系、资源与既往因果推演而成。
 * 本地推演保证离线可玩；接入服务端大模型时可现写新的一幕。
 */
(function () {
  'use strict';
  const BW = (window.BW = window.BW || {});
  const U = BW.Utils;
  const S = BW.State;
  const D = (BW.Director = {});

  D.config = {
    mode: 'local', // local | remote
    endpoint: '/api/director',
    apiKey: '',
    remoteTimeout: 15000,
  };
  D.lastRemoteError = '';

  const SURNAMES = ['赵', '李', '王', '高', '杨', '崔', '卢', '郑', '贺拔', '独孤', '斛律', '宇文', '侯', '段', '陆', '源', '尉', '破六韩', '万俟', '窦', '于', '楼', '韩', '刘', '陈', '张', '元', '胡'];
  const GIVEN = ['阿干', '伏恩', '延寿', '承宗', '元宝', '黑獭', '菩萨', '阿六', '虎', '豹', '敢', '朔', '贺', '拔', '干', '奴', '显', '和', '山', '寿', '洛', '肱', '欢', '泰', '荣', '景', '嵩', '绍', '纂', '侃', '度', '律', '归', '真'];
  const CLAN_GIVEN = ['敬', '慎', '弘', '度', '之', '远', '玄', '明', '季', '伯', '仲', '叔'];

  D.ensure = function (st) {
    st.story = st.story || {};
    st.story.flags = st.story.flags || {};
    st.story.memory = st.story.memory || [];
    st.story.consequences = st.story.consequences || [];
    st.story.cast = st.story.cast || {};
    st.story.eventsSeen = st.story.eventsSeen || {};
    st.story.customStories = st.story.customStories || [];
    st.story.focusCities = st.story.focusCities || st.knownCities.slice();
    if (st.story.lastEventDay == null) st.story.lastEventDay = -999;
  };

  D.sealOf = function (name) {
    if (!name) return '？';
    return name.replace(/[·\s]/g, '').slice(0, 1);
  };

  D.randomName = function (seed, clanStyle = false) {
    const rng = U.rng('npc:' + seed);
    const sur = SURNAMES[Math.floor(rng() * SURNAMES.length)];
    if (clanStyle) {
      return sur + CLAN_GIVEN[Math.floor(rng() * CLAN_GIVEN.length)] + (rng() > 0.6 ? '之' : '');
    }
    return sur + GIVEN[Math.floor(rng() * GIVEN.length)];
  };

  D.cast = function (st, key, title = '', faction = null, clanStyle = false) {
    D.ensure(st);
    if (!st.story.cast[key]) {
      const f = faction || st.player.faction;
      const name = D.randomName(`${st.createdStamp}:${key}:${f}`, clanStyle);
      st.story.cast[key] = {
        name,
        title: title || '边镇军吏',
        seal: D.sealOf(name),
        faction: f,
      };
    } else if (title) {
      st.story.cast[key].title = title;
    }
    return st.story.cast[key];
  };

  D.currentCity = function (st) {
    return S.currentCity(st);
  };

  D.vars = function (st, extra = {}) {
    const city = S.currentCity(st);
    const liege = st.court.liegeName || st.court.liege || '镇将';
    return {
      city: city ? city.name : '边地',
      region: city ? city.region : '北境',
      lord: liege,
      player: st.player.name,
      season: U.getSeason(st.date.month).name,
      era: S.eraYear(st.date.year),
      weather: st.weather ? st.weather.name : '阴',
      ...extra,
    };
  };
  D.fill = function (text, st, extra = {}) {
    if (text == null) return '';
    const vars = D.vars(st, extra);
    return String(text).replace(/\{(\w+)\}/g, (m, key) => (vars[key] != null ? vars[key] : m));
  };
  D.paragraphs = function (st, body, extra = {}) {
    const arr = Array.isArray(body) ? body : String(body).split(/\n+/);
    return arr.map((p) => D.fill(p, st, extra)).filter(Boolean);
  };

  function C(label, hint, effects, result, extra = {}) {
    return { label, hint, effects: effects || {}, result, ...extra };
  }

  D.checkReq = function (st, req) {
    if (!req) return { ok: true };
    if (req.silver != null && st.resources.silver < req.silver) {
      return { ok: false, reason: `需银 ${req.silver} 两` };
    }
    if (req.grain != null && st.resources.grain < req.grain) {
      return { ok: false, reason: `需粮 ${req.grain} 石` };
    }
    if (req.troops != null && S.totalTroops(st) < req.troops) {
      return { ok: false, reason: `需部曲 ${req.troops} 人` };
    }
    if (req.fame != null && st.player.fame < req.fame) {
      return { ok: false, reason: `需声望 ${req.fame}` };
    }
    if (req.health != null && st.player.health < req.health) {
      return { ok: false, reason: `体质不足` };
    }
    if (req.liege && !st.court.liege) return { ok: false, reason: '尚未投效任何势力' };
    if (req.unjoined && !S.canJoinFaction(st).ok) return { ok: false, reason: S.canJoinFaction(st).reason || '当前不能投效他人' };
    if (req.territory && S.territories(st).length < req.territory) {
      return { ok: false, reason: `需治理 ${req.territory} 座城池` };
    }
    if (req.faction && st.player.faction !== req.faction) return { ok: false, reason: '身份不合' };
    if (req.flags) {
      const arr = Array.isArray(req.flags) ? req.flags : [req.flags];
      for (const f of arr) {
        if (!S.getFlag(st, f)) return { ok: false, reason: '尚缺相应的把柄或契机' };
      }
    }
    if (req.notFlags) {
      const arr = Array.isArray(req.notFlags) ? req.notFlags : [req.notFlags];
      for (const f of arr) {
        if (S.getFlag(st, f)) return { ok: false, reason: '此事已经了结' };
      }
    }
    return { ok: true };
  };

  D.makeEvent = function (st, cfg) {
    D.ensure(st);
    const city = S.currentCity(st);
    const event = {
      id: cfg.key + '-' + S.dayIndex(st) + '-' + Math.random().toString(36).slice(2, 6),
      key: cfg.key,
      title: cfg.title,
      scene: cfg.scene || `${city ? city.name : '边地'}${cfg.sceneSuffix || ''}`,
      speaker: cfg.speaker || null,
      body: D.paragraphs(st, cfg.body, cfg.vars),
      choices: cfg.choices,
      ai: cfg.ai || false,
      tone: cfg.tone || 'ink',
      tags: cfg.tags || [],
      footer: cfg.footer || (cfg.ai ? '天机 · 大模型现写' : '天机 · 因势推演'),
      meta: cfg.meta || {},
      onResolve: cfg.onResolve || null,
    };
    return event;
  };

  D.intro = function (st) {
    const origin = BW.ORIGINS[st.player.originId] || BW.ORIGINS.soldier;
    const town = BW.TOWNS[st.player.townId] || BW.TOWNS.huaishuo;
    const city = BW.CITY_BY_ID[town.cityId];
    const jiangnan = city && ['江东', '淮南', '荆襄', '巴蜀'].includes(city.region) && st.player.faction === 'liang';
    const title = `${town.name} · 正光五年`;
    const body = jiangnan
      ? [
        `江风从秦淮河面上吹过来，带着水气和香火味。你叫${st.player.name}，今年十九岁，站在${town.name}的坊门外。`,
        `${town.desc}`,
        `${origin.desc}`,
        `北方传来六镇饥荒与杀将的传闻，台城里的贵人却还在谈佛、谈诗、谈门第。你手里没有兵，只有一纸名刺和江左的人情。`,
      ]
      : [
        `晨鼓从城头滚下来，像有人在冻土里敲了三下。你叫${st.player.name}，今年十九岁，站在${town.name}的军府门外。`,
        `${town.desc}`,
        `${origin.desc}`,
        `营门口贴着一张发黄的募兵榜，墨迹被风磨掉了半边。远处马厩里传来一声长嘶，像是这乱世给你的第一声应答。`,
      ];
    const choices = jiangnan
      ? [
        C('持名刺去拜访旧交', '魅力 +2 · 声望 +1 · 世家关系 +4', { charisma: 2, fame: 1, city: { gentryRelation: 4 } }, '你换了身干净衣裳，沿乌衣巷走了一圈。旧交家的门房认得你的名刺，把你让进了偏厅。'),
        C('到市集看米价与船期', '商贾 +2 · 银钱 +10', { commerce: 2, silver: 10 }, '你在秦淮河边的米市站了半日，记下粮价、船期与哪家商号在偷偷收铜钱。江左的财富，都写在这些细账里。'),
        C('去江防营看看募兵', '武略 +2 · 声望 +1 · 体质 +2', { martial: 2, fame: 1, health: 2 }, '江防营的旗帜旧了，校场上却还有人在练箭。你站在栅栏外看了很久，直到一个队主问你：“识字吗？”'),
      ]
      : [
        C('去校场，试试那把缺口的刀', '武略 +2 · 声望 +1', { martial: 2, fame: 1 }, '你把缺口的环首刀在石砧上磕了磕，刀身嗡鸣。校尉看了你一眼，没有赶你走。'),
        C('先到军市上转一圈，摸清粮价', '商贾 +2 · 银钱 +10', { commerce: 2, silver: 10 }, '你在粮摊前蹲了半日，记住了粟米、盐和战马的价钱。乱世里，知道价钱的人不容易饿死。'),
        C('替伍长写一封家书，换来一个名字', '机谋 +1 · 声望 +1 · 人脉', { cunning: 1, fame: 1, consequence: '伍长欠了你一个人情。' }, '伍长不识字，听你念到“阿母勿念”时别过脸去。从此营里有人肯替你留半碗热汤。'),
      ];
    return D.makeEvent(st, {
      key: 'intro',
      title: jiangnan ? '江左风起' : '风从六镇来',
      scene: title,
      speaker: {
        name: town.name.replace('镇', '') + '的风',
        title: '正光五年',
        seal: town.seal,
      },
      body,
      choices,
      tags: ['开局', jiangnan ? '江左' : '边镇'],
      footer: '天机 · 初幕',
      meta: { intro: true },
    });
  };

  /* ------------------------------------------------------------------ */
  /* 本地事件库                                                          */
  /* ------------------------------------------------------------------ */
  const atFrontier = (st) => {
    const c = S.currentCity(st);
    return c && ['朔漠', '河套', '代北', '幽燕'].includes(c.region);
  };
  const hasTroops = (st) => S.totalTroops(st) > 0;
  const lowGrain = (st) => st.resources.grain < Math.max(18, S.totalTroops(st) * 0.25);
  const highSuspicion = (st) => st.court.liege && st.court.suspicion >= 55;
  const recent = (st, key) => {
    const last = st.story.eventsSeen[key];
    return last != null ? S.dayIndex(st) - last : 9999;
  };

  const EVENTS = [
    {
      key: 'skim_pay',
      tags: ['军旅', '贪墨'],
      when: (st) => !S.getFlag(st, 'skim_resolved') && recencyOk(st, 'skim_pay', 60),
      weight: (st) => 6.8 + (atFrontier(st) ? 2 : 0) + (st.court.liege ? 1 : 0),
      build: (st) => {
        const officer = D.cast(st, 'pay_officer', '队主', st.player.faction);
        return D.makeEvent(st, {
          key: 'skim_pay',
          title: '军饷里的沙子',
          scene: `${S.currentCity(st).name} · 夜营`,
          speaker: { name: officer.name, title: officer.title, seal: D.sealOf(officer.name) },
          body: [
            `换岗的鼓声刚停，${officer.name}把你拉到粮车后面。他掀开一只麻袋，霉味和沙土味一起涌出来。`,
            `“上头拨的绢少了一半，军粮里掺了三成沙。再怎么分，到弟兄们碗里也只剩清汤。”他把一小袋银子塞到你手里，压低声音，“这是你的一份。嘴严些。”`,
            `远处有卒子咳嗽，火把在风里乱晃。你看见他袖口露出一截崭新的锦边。`,
          ],
          choices: [
            C('收下银子，替他遮掩', '银钱 + · 贪墨 + · 军心 -', {
              silver: 38 + st.player.rank * 9,
              corruption: 8,
              morale: -2,
              flag: { skim_resolved: true, skim_pay: true },
              consequence: '你收下了掺沙军饷里分出的银子。',
            }, `你把银子掖进怀里，点了点头。${officer.name}笑了，像是终于把一个同伙拉上了船。`),
            C('把银子推回去', '声望 +2 · 军心 +2 · 得罪队主', {
              fame: 2,
              morale: 2,
              loyalty: 1,
              flag: { skim_resolved: true, refused_skim: true, pay_officer_grudge: true },
              consequence: '你拒绝了队主的分赃，也让他记住了你的脸。',
            }, `银子落在粮袋上，发出很轻的一声。${officer.name}的笑容没有了。他说：“你倒是干净。”`),
            C('收下银子，却记下粮册与数目', '机谋 +1 · 获得把柄', {
              silver: 20 + st.player.rank * 4,
              cunning: 1,
              corruption: 4,
              flag: { skim_resolved: true, skim_ledger: true },
              consequence: '你留下了队主侵吞军饷的证据。',
            }, `你没有推辞，只问了一句：“这一车粮，账上记的是多少？”他愣了一下，随后笑着拍你的肩。你把数目记在了心里。`),
          ],
          tags: ['军旅', '贪墨'],
        });
      },
    },
    {
      key: 'steppe_caravan',
      tags: ['商旅', '边地'],
      when: (st) => atFrontier(st) && !S.getFlag(st, 'caravan_resolved') && recencyOk(st, 'steppe_caravan', 50),
      weight: (st) => (st.player.originId === 'merchant' ? 7.5 : 5.2),
      build: (st) => {
        const merchant = D.cast(st, 'caravan_leader', '行商', 'rouan');
        return D.makeEvent(st, {
          key: 'steppe_caravan',
          title: '白道上的商队',
          scene: `${S.currentCity(st).name} · 城外马市`,
          speaker: { name: merchant.name, title: '柔然商队领队', seal: D.sealOf(merchant.name) },
          body: [
            `${merchant.name}的商队有三十几匹驮马，鞍上捆着皮张、盐块和一小箱西域来的琉璃珠。他想从白道去柔然王庭，却少一个认得魏军关津的人。`,
            `“五十两，只买你三日脚程，替我们打点守门军校。”他伸出五根手指，掌心有常年握缰磨出的厚茧，“若你愿意押货，利还可以再分。”`,
            `你听见城门口的号角短促地响了一声。近来边关查得紧，柔然的游骑也常在这一带出没。`,
          ],
          choices: [
            C('应下这趟买卖', '获得银钱 · 有风险', {
              silver: 46 + Math.round(st.player.commerce * 0.4),
              commerce: 1,
              flag: { caravan_resolved: true, caravan_dealt: true },
              consequence: '你替柔然商队打通了白道。',
            }, `你领着商队过了关。守门军校掂了掂银子，把路引翻过来又翻回去，终究挥了挥手。商队消失在草浪里。`),
            C('只卖一张路引，不碰他们的货', '银钱 +18 · 稳妥', {
              silver: 18,
              flag: { caravan_resolved: true },
              consequence: '你只卖了路引，没有卷入商队的风险。',
            }, `你把路引卖了个公道价，没有上马。边境上的钱，有时少挣一点，才能花得久。`),
            C('扣下商队，报官请功', '军功 +3 · 主上恩宠 +2 · 柔然关系 -8', {
              merit: 3,
              favor: 2,
              relation: { rouan: -8 },
              flag: { caravan_resolved: true, betrayed_caravan: true },
              consequence: '你扣下了柔然商队，拿它换了一份军功。',
            }, `你叫来城门守卒，围了商队。${merchant.name}没有反抗，只死死看了你一眼。那份军功写在纸上，很轻。`),
          ],
          tags: ['商旅', '边地'],
        });
      },
    },
    {
      key: 'rouran_riders',
      tags: ['战事', '边地'],
      combat: true,
      when: (st) => atFrontier(st) && st.player.faction !== 'rouan' && st.court.liegeFaction !== 'rouan'
        && recencyOk(st, 'rouran_riders', 35) && !S.getFlag(st, 'no_rouran_riders'),
      weight: (st) => 5.8 + (st.world.tension > 45 ? 1.7 : 0),
      build: (st) => {
        const rider = D.cast(st, 'rouran_rider', '柔然游骑', 'rouan');
        const enemySize = 24 + Math.round(st.world.tension * 0.8);
        return D.makeEvent(st, {
          key: 'rouran_riders',
          title: '草线外的马蹄',
          scene: `${S.currentCity(st).name} · 北郊`,
          speaker: { name: rider.name, title: '柔然游骑', seal: D.sealOf(rider.name) },
          body: [
            `斥候伏在土坡后面，伸出三根手指：三十余骑，马瘦，人悍，正沿着枯河向这边摸来。`,
            `他们没有打旗，鞍侧却挂着刚割下的羊皮。按边镇旧例，这算“游骑越界”，可上报，也可装作没看见。`,
            `城上的守卒已经张弓，伍长在背后低声问你：“打不打？”`,
          ],
          choices: [
            C('率部迎击', '需部曲 · 进入野战', {
              merit: 4,
              fame: 1,
              flag: { rouran_riders_met: true },
            }, '你提刀上马，营门在身后轰然打开。', {
              req: { troops: 12 },
              special: {
                type: 'field',
                spec: {
                  name: '北郊遭遇',
                  enemyFaction: 'rouan',
                  enemyLeader: rider.name,
                  enemySize,
                  enemyType: '骑',
                  enemyCount: 1,
                  weather: st.weather,
                  terrain: '草原',
                  stakes: { win: { merit: 4, fame: 2, silver: 20 }, lose: { morale: -5, fame: -1 } },
                },
              },
            }),
            C('据垒固守，不与他们拼命', '军心 +2 · 民望 +1', {
              morale: 2,
              city: { support: 1 },
              flag: { rouran_riders_met: true },
              consequence: '你选择守住营垒，没有追击。',
            }, `你命令关闭营门，弓手登上土墙。柔然游骑绕了两圈，见无隙可乘，终于拨马向北。`),
            C('遣使送上盐与酒，买他们离开', '需银 25 · 免战', {
              silver: -25,
              relation: { rouan: 3 },
              flag: { rouran_riders_met: true },
              consequence: '你用盐和酒换来了一时安宁。',
            }, `盐包和两坛酒送到坡下。为首的骑士用刀尖挑开袋口，尝了尝，笑着用生硬的汉话说了句什么。马蹄声远了。`, { req: { silver: 25 } }),
            C('避其锋芒，任他们掠去', '民望 -2 · 声望 -1', {
              city: { support: -2 },
              fame: -1,
              flag: { rouran_riders_met: true },
              consequence: '你按兵不动，任由游骑掠走了几户牧民的羊马。',
            }, `游骑带走了几户牧民的羊马。城门口有人低声骂了一句，不知是骂柔然，还是骂守军。`),
          ],
          tags: ['战事', '边地'],
        });
      },
    },
    {
      key: 'old_comrade',
      tags: ['军旅', '人脉'],
      when: (st) => !hasTroops(st) && recencyOk(st, 'old_comrade', 999) && !S.getFlag(st, 'old_comrade_met'),
      weight: () => 8.5,
      build: (st) => {
        const friend = D.cast(st, 'old_comrade', '同伍', st.player.faction);
        return D.makeEvent(st, {
          key: 'old_comrade',
          title: '旧袍泽',
          scene: `${S.currentCity(st).name} · 营门`,
          speaker: { name: friend.name, title: '旧日同伍', seal: D.sealOf(friend.name) },
          body: [
            `傍晚，一个披着破毡的人站在营门外。你认出他是${friend.name}，当年同睡一张通铺的袍泽。他少了两根手指，背后却还背着弓。`,
            `“镇上的粮断了，家里只剩老娘和两个妹妹。”他搓着手，不看你，“你若还缺个帮手，我跟你。”`,
            `你如今连自己都只是别人帐下一名戍卒，可乱世里，一个人和两个人，终究不一样。`,
          ],
          choices: [
            C('收他为亲兵，从此同进同退', '得部曲 15 人 · 银钱 -10', {
              soldiers: 15,
              silver: -10,
              loyalty: 3,
              flag: { old_comrade_met: true, old_comrade_joined: true },
              consequence: `${friend.name}带着几个旧兄弟投到你麾下。`,
            }, `你把他拉进营门，分给他半块干饼。他嚼了两口，忽然背过身去。第二天，营外多了十来个跟他一起来的旧卒。`, { req: { silver: 10 } }),
            C('赠他一些银钱，让他回家', '银钱 -15 · 声望 +2', {
              silver: -15,
              fame: 2,
              flag: { old_comrade_met: true },
              consequence: '你送走了旧友，心里却像压了块石头。',
            }, `你塞给他十五两银子。他推辞了两次，还是收下，走时没有回头。`, { req: { silver: 15 } }),
            C('劝他去投一位有粮的主上', '主上恩宠 +2 · 军功 +1', {
              favor: 2,
              merit: 1,
              flag: { old_comrade_met: true },
              consequence: '你把旧友举荐给了主上。',
            }, `你写了一封荐书，让${friend.name}去投${st.court.liegeName || '镇将'}。他接过信，问你什么时候也去。`, { req: { liege: true } }),
          ],
          tags: ['军旅', '人脉'],
        });
      },
    },
    {
      key: 'night_watch',
      tags: ['边镇任务', '巡夜'],
      when: (st) => recencyOk(st, 'night_watch', 10),
      weight: (st) => 3.4 + (atFrontier(st) ? 1.2 : 0),
      build: (st) => {
        const guard = D.cast(st, 'night_guard', '巡夜老卒', st.player.faction);
        return D.makeEvent(st, {
          key: 'night_watch',
          title: '城头的火光',
          scene: `${S.currentCity(st).name} · 夜巡`,
          speaker: { name: guard.name, title: '巡夜老卒', seal: D.sealOf(guard.name) },
          body: [
            `二更过后，城头忽然传来一阵急促的梆子声。${guard.name}来报：北墙外有一团火光，忽明忽暗，不像是寻常牧火。`,
            `“许是逃卒，也许是细作。”他把一盏风灯递给你，“将军若去，老卒跟着；若不去，老卒就带两个人去看看。”`,
            `夜风从垛口灌进来，吹得灯焰贴在灯罩上。`,
          ],
          choices: [
            C('亲自带人巡一圈', '体质 -2 · 声望 +2 · 军需 +2', {
              health: -2,
              fame: 2,
              supply: 2,
              consequence: '你亲自巡了北墙，抓住了一个想混进城来的流民。',
            }, `你带着人沿墙走了一圈。火光是一个冻得发抖的流民点的，他怀里还揣着半块硬饼。你把他带下城，给了他一碗热汤。`),
            C('让老卒去查，自己在帐中听报', '机谋 +1 · 军需 +1', {
              cunning: 1,
              supply: 1,
              consequence: '你留在帐中听报，把巡夜的差事交给了老卒。',
            }, `老卒领命去了。半个时辰后他回来，说只是几个逃兵在墙根烤火，已经驱散。你点点头，把这件事记在册上。`),
            C('裹紧被子，装作没听见', '体质 +2 · 贪墨 +2 · 声望 -1', {
              health: 2,
              corruption: 2,
              fame: -1,
              consequence: '你翻了个身，把城头的梆子声留给了别人。',
            }, `梆子声响了很久才停。第二天清晨，北墙根下多了一串杂乱的脚印。没有人再提这件事。`),
          ],
          tags: ['边镇任务', '巡夜'],
        });
      },
    },
    {
      key: 'escort_grain',
      tags: ['边镇任务', '粮运'],
      when: (st) => recencyOk(st, 'escort_grain', 14),
      weight: () => 3.0,
      build: (st) => {
        const clerk = D.cast(st, 'grain_clerk', '军府仓曹', st.player.faction);
        return D.makeEvent(st, {
          key: 'escort_grain',
          title: '粮车出城',
          scene: `${S.currentCity(st).name} · 仓门`,
          speaker: { name: clerk.name, title: '军府仓曹', seal: D.sealOf(clerk.name) },
          body: [
            `${clerk.name}把一张出库单拍在案上：“三十石粮，要送到北边的堡子里。路上有一段荒滩，最近不太平。”`,
            `“押车的差事没人愿意接。”他看了你一眼，“你要是肯去，回来给你记一笔。”`,
            `仓门外的粮车已经套好了马，车辕上还挂着昨夜的霜。`,
          ],
          choices: [
            C('亲自押车走一趟', '体质 -4 · 银钱 +22 · 粮秣 +10 · 声望 +2', {
              health: -4,
              silver: 22,
              grain: 10,
              fame: 2,
              consequence: '你亲自押着粮车走完了荒滩，粮一粒没少。',
            }, `荒滩上果然有人盯梢。你把刀横在车辕上，一路没让车停。到了堡子，守卒看见粮车，先松了一口气。`),
            C('出银雇几个熟路的脚夫', '银钱 -15 · 粮秣 +6 · 商贾 +1', {
              silver: -15,
              grain: 6,
              commerce: 1,
              consequence: '你雇了脚夫押车，自己留在城里。',
            }, `你找了几个常走这条路的脚夫。他们收了银子，拍着胸脯保证。傍晚粮车回来，少了两袋，但没人说得清是在哪一段路上丢的。`, { req: { silver: 15 } }),
            C('托病推掉这趟差事', '声望 -1 · 贪墨 +1 · 体质 +1', {
              fame: -1,
              corruption: 1,
              health: 1,
              consequence: '你推掉了押粮的差事。',
            }, `你说旧伤未愈，把单子推了回去。${clerk.name}没有多问，只是把单子收进袖子里。第二天，另一个队主押着粮车出了城。`),
          ],
          tags: ['边镇任务', '粮运'],
        });
      },
    },
    {
      key: 'market_brawl',
      tags: ['边镇任务', '市井'],
      when: (st) => recencyOk(st, 'market_brawl', 12),
      weight: () => 2.6,
      build: (st) => {
        const merchant = D.cast(st, 'market_merchant', '行商', st.player.faction);
        return D.makeEvent(st, {
          key: 'market_brawl',
          title: '市集上的秤',
          scene: `${S.currentCity(st).name} · 市集`,
          speaker: { name: merchant.name, title: '行商', seal: D.sealOf(merchant.name) },
          body: [
            `市集东头围了一圈人。一个卖粟米的胡商和本地粮铺的伙计扭在一起，秤杆断成两截，黄米撒了一地。`,
            `“他的秤星子灌了铅！”粮铺伙计嚷道。胡商听不懂，只把刀鞘拍得砰砰响。围观的人越挤越多。`,
            `巡市的兵还没来。有人看见你，自动让开了一条路。`,
          ],
          choices: [
            C('按市价公断，各退一步', '商贾 +2 · 声望 +1 · 银钱 +8', {
              commerce: 2,
              fame: 1,
              silver: 8,
              consequence: '你按市价断了这桩纠纷，两边都不服，但都散了。',
            }, `你让人重新称了一斗米，按市价各赔一半。胡商嘟囔着收刀，粮铺伙计也捡起断秤。人群慢慢散了。`),
            C('收下粮铺的银子，把胡商赶走', '银钱 +28 · 贪墨 +5 · 声望 -1', {
              silver: 28,
              corruption: 5,
              fame: -1,
              consequence: '你收了粮铺的银子，把胡商赶出了市集。',
            }, `粮铺掌柜把一小袋银子塞进你袖口。你挥挥手，巡市兵把胡商连人带车推了出去。围观的人没有作声。`),
            C('把两人都带回军府审', '声望 +2 · 体质 -2 · 军需 +1', {
              fame: 2,
              health: -2,
              supply: 1,
              consequence: '你把两人带回军府，问清了秤的来历。',
            }, `审到天黑，才问出是粮铺先换了秤。你把断秤挂在市集口，罚了粮铺三斗米。胡商走时朝你拱了拱手。`),
          ],
          tags: ['边镇任务', '市井'],
        });
      },
    },
    {
      key: 'deserter',
      tags: ['边镇任务', '军纪'],
      when: (st) => recencyOk(st, 'deserter', 16),
      weight: () => 2.4,
      build: (st) => {
        const runner = D.cast(st, 'deserter', '逃卒', st.player.faction);
        return D.makeEvent(st, {
          key: 'deserter',
          title: '墙根下的逃卒',
          scene: `${S.currentCity(st).name} · 马厩后`,
          speaker: { name: runner.name, title: '逃卒', seal: D.sealOf(runner.name) },
          body: [
            `你在马厩后撞见一个背着包袱的年轻兵。他看见你，腿一软，跪在草料堆里。`,
            `“队里欠了三个月饷，我娘病在榻上。”他不敢抬头，“将军要抓我，就抓吧。只求别把我交给军法官。”`,
            `墙外传来巡逻的脚步声，越来越近。`,
          ],
          choices: [
            C('放他走，只当没看见', '声望 +1 · 体质 +1 · 军需 -1', {
              fame: 1,
              health: 1,
              supply: -1,
              consequence: '你侧过身，让那个逃卒从马厩后溜走了。',
            }, `你往墙外看了一眼，说：“往东走，别走官道。”他磕了个头，翻墙时挂破了一只鞋。巡逻队过去时，你还在原地站着。`),
            C('抓回去交给军法官', '声望 +1 · 军需 +2 · 贪墨 +1', {
              fame: 1,
              supply: 2,
              corruption: 1,
              consequence: '你把逃卒交给了军法官，营里安静了几天。',
            }, `你拎着他的后领把人交给军法官。第二天，营门外挂了一颗头。之后再没有人夜里翻墙，但也没有人敢和你对视。`),
            C('给他五石粮，让他回家', '粮秣 -5 · 声望 +2 · 魅力 +1', {
              grain: -5,
              fame: 2,
              charisma: 1,
              consequence: '你给了逃卒五石粮，让他回家看娘。',
            }, `你从自己账上支了五石粮，又塞给他一双旧靴。他抱着粮袋，哭得说不出话。你转身走了，没再回头。`, { req: { grain: 5 } }),
          ],
          tags: ['边镇任务', '军纪'],
        });
      },
    },
    {
      key: 'hungry_soldiers',
      tags: ['军旅', '军心'],
      when: (st) => hasTroops(st) && (lowGrain(st) || st.army.supply < 45) && recencyOk(st, 'hungry_soldiers', 50),
      weight: (st) => 9.5,
      build: (st) => {
        const soldier = D.cast(st, 'hungry_soldier', '什长', st.player.faction);
        return D.makeEvent(st, {
          key: 'hungry_soldiers',
          title: '空碗',
          scene: `${S.currentCity(st).name} · 军营`,
          speaker: { name: soldier.name, title: '什长', seal: D.sealOf(soldier.name) },
          body: [
            `${soldier.name}端着一只空碗站在帐外，身后跟着七八个兵。他们没有喊，也没有跪，只是把碗一只只摆在地上。`,
            `“将军，弟兄们不是要闹。”他嗓子很哑，“昨日两顿稀粥，今日一顿。再这样下去，弓都拉不开。”`,
            `营中粮囤的封条还在，可那是镇将的粮，动一粒都要见血。`,
          ],
          choices: [
            C('开自己的军仓，先让弟兄们吃饱', '需粮 15 · 忠心 +8', {
              grain: -15,
              loyalty: 8,
              morale: 5,
              fame: 1,
              flag: { fed_soldiers: true },
              consequence: '你把自己的存粮分给了部下。',
            }, `你亲手撕了粮袋上的封条。米下锅的时候，${soldier.name}站在灶边，一直没说话。`, { req: { grain: 15 } }),
            C('向城中富户借粮', '城中世家关系 -8 · 得粮 24 石', {
              grain: 24,
              city: { gentryRelation: -8, support: -1 },
              flag: { borrowed_grain: true },
              consequence: '你从城中世家那里借来了粮，也欠下了一份人情。',
            }, `你带着兵去了城中最大的宅院。门房起初不肯开，后来看见刀，才把门闩抽了。粮是借到了，借据上的字却像钉子。`),
            C('杀一匹战马充饥', '战马 -1 · 军心 -3 · 得粮 10 石', {
              horses: -1,
              grain: 10,
              morale: -3,
              flag: { ate_horse: true },
              consequence: '你杀了战马，让部曲吃了一顿肉。',
            }, `马血渗进冻土的时候，几个老兵别过了脸。肉汤很热，可没人说笑。`, { req: { horses: 1 } }),
            C('严令回营，不许再聚', '军心 -8 · 忠心 -4', {
              morale: -8,
              loyalty: -4,
              flag: { suppressed_hunger: true },
              consequence: '你用军法压下了怨气，怨气却没有消失。',
            }, `你按住刀柄，喝令他们回营。碗一只只被捡起来，${soldier.name}最后走，临走前看了你一眼。`),
          ],
          tags: ['军旅', '军心'],
        });
      },
    },
    {
      key: 'gentry_banquet',
      tags: ['世家', '人脉'],
      when: (st) => !!S.currentCity(st) && S.currentCity(st).gentry >= 4 && recencyOk(st, 'gentry_banquet', 55),
      weight: (st) => 4.2 + (S.currentCity(st).gentryInfluence > 45 ? 1.3 : 0),
      build: (st) => {
        const clan = S.currentCity(st).gentryClans && S.currentCity(st).gentryClans[0] || '崔';
        const elder = D.cast(st, 'gentry_elder', `${clan}氏家主`, st.player.faction, true);
        return D.makeEvent(st, {
          key: 'gentry_banquet',
          title: '世家名帖',
          scene: `${S.currentCity(st).name} · ${clan}氏宅`,
          speaker: { name: elder.name, title: `${clan}氏家主`, seal: clan.slice(0, 1) },
          body: [
            `${clan}氏送来一张名帖，纸上洒着金粉，字写得极讲究。来人说，家主久闻你的名字，想请你过府一叙。`,
            `城中世家掌握着田亩、部曲和粮仓。他们未必忠于朝廷，却一定忠于自己的门户。`,
            `${elder.name}在帖尾添了一行小字：“边事纷纭，愿与将军共观时变。”`,
          ],
          choices: [
            C('赴宴结交', '世家关系 +6 · 声望 +1', {
              city: { gentryRelation: 6, support: 1 },
              fame: 1,
              charisma: 1,
              flag: { gentry_met: true },
              consequence: '你赴了世家之宴，席间没有人提军粮，却人人都在打量你。',
            }, `宴上只有素菜和清酒，${elder.name}却谈了一夜天下。临别时，他把你送到二门，说：“将军若有用得着老朽的地方，只管开口。”`),
            C('送一份厚礼，暂不赴宴', '需银 35 · 世家关系 +10', {
              silver: -35,
              city: { gentryRelation: 10, support: 1 },
              flag: { gentry_met: true },
              consequence: '你送了一份厚礼，既没有走得太近，也没有得罪人。',
            }, `礼物抬进宅门，帖子却没有动。${elder.name}收下礼，回了八个字：“将军谨慎，来日方长。”`, { req: { silver: 35 } }),
            C('借宴席之机，向世家借粮', '需世家关系 · 得粮 40 石 · 关系 -14', {
              grain: 40,
              city: { gentryRelation: -14, support: 1 },
              flag: { gentry_debt: true },
              consequence: '你在宴席上开口借粮，世家给了粮，也记下了这笔账。',
            }, `你提起城外流民，${elder.name}放下酒盏，沉默了很久，才叫管家去开仓。粮车出门时，他的脸比夜色还沉。`, { req: { flags: ['gentry_met'] } }),
            C('婉言谢绝', '世家关系 -4', {
              city: { gentryRelation: -4 },
              flag: { gentry_met: true },
              consequence: '你谢绝了世家的邀请，也关上了一扇门。',
            }, `你以军务为由回绝了名帖。第二日，城中粮价便涨了一成。`),
          ],
          tags: ['世家', '人脉'],
        });
      },
    },
    {
      key: 'bond_offer',
      tags: ['人脉', '联姻'],
      when: (st) => st.player.fame >= 18 && recencyOk(st, 'bond_offer', 120) && !S.getFlag(st, 'bond_refused'),
      weight: () => 3.5,
      build: (st) => {
        const clan = S.currentCity(st).gentryClans && S.currentCity(st).gentryClans[0] || '李';
        const elder = D.cast(st, 'bond_elder', `${clan}氏家主`, st.player.faction, true);
        return D.makeEvent(st, {
          key: 'bond_offer',
          title: '一门亲事',
          scene: `${S.currentCity(st).name} · 后堂`,
          speaker: { name: elder.name, title: `${clan}氏家主`, seal: clan.slice(0, 1) },
          body: [
            `${elder.name}请你去后堂喝茶，说了很多边镇旧事，最后才把话落到正题：${clan}氏愿以旁支女嫁你，结一门亲。`,
            `“乱世里，门第不如刀兵可靠。”他吹了吹茶沫，“可刀兵会老，门第不会。将军若应下，城中三千石粮，就算嫁妆。”`,
            `你知道这不是亲事，是结盟。`,
          ],
          choices: [
            C('应下亲事，与世家结盟', '银粮 + · 世家关系 +20 · 主上猜疑 +5', {
              silver: 40,
              grain: 30,
              suspicion: 5,
              city: { gentryRelation: 20, gentryInfluence: 3 },
              flag: { bond_made: true },
              consequence: '你与城中世家结亲，得到了一笔嫁妆，也多了一层牵绊。',
            }, `婚礼办得不大，来的人却很多。${elder.name}在席上第一次叫你“贤婿”。你知道，从此你的名字和${clan}氏绑在了一起。`),
            C('婉言推辞，不愿结党', '声望 +2 · 主上猜疑 -4', {
              fame: 2,
              suspicion: -4,
              city: { gentryRelation: -8 },
              flag: { bond_refused: true },
              consequence: '你推掉了世家的亲事，保持了自己的独立。',
            }, `你婉拒了。${elder.name}并不恼怒，只把茶盖轻轻盖上，说：“将军有志，老朽不勉强。”`),
            C('先应下，再向主上密报', '主上恩宠 +8 · 世家关系 +4 · 机谋 +1', {
              favor: 8,
              cunning: 1,
              city: { gentryRelation: 4 },
              flag: { bond_made: true, reported_bond: true },
              consequence: '你应下了亲事，却把这场结盟一五一十报给了主上。',
            }, `你应下婚事，转身把${clan}氏的盘算写成密信。主上回了一个字：“善。”而${elder.name}仍把你当女婿看待。`),
          ],
          tags: ['人脉', '联姻'],
        });
      },
    },
    {
      key: 'promotion_talk',
      tags: ['仕途', '朝堂'],
      when: (st) => S.isWeiCourt(st) && recencyOk(st, 'promotion_talk', 70) && st.player.rank < BW.RANKS.length - 1,
      weight: (st) => 3.8 + (st.player.merit >= (S.nextRank(st)?.merit || 999) * 0.6 ? 2.2 : 0),
      build: (st) => {
        const clerk = D.cast(st, 'court_clerk', '主簿', st.player.faction);
        const next = S.nextRank(st);
        return D.makeEvent(st, {
          key: 'promotion_talk',
          title: '帐下的风声',
          scene: `${S.currentCity(st).name} · 军府`,
          speaker: { name: clerk.name, title: '主簿', seal: D.sealOf(clerk.name) },
          body: [
            `${clerk.name}抱着一卷簿册进来，先把帐帘放下了。`,
            `“${st.court.liegeName}近日在议补官的事。”他压低声音，“${next ? next.title : '更高的位置'}还空着。将军的军功是够看的，只是……”`,
            `他没有把“只是”后面的话说完，只用指节轻轻敲了敲簿册。你听懂了：主上在犹豫，或者在等人递话。`,
          ],
          choices: [
            C('奉上一份厚礼，请主簿代为周旋', '需银 70 · 恩宠 + · 可能升迁', {
              silver: -70,
              suspicion: 2,
              corruption: 2,
              flag: { promotion_bribe: true },
              consequence: '你托主簿送了一份礼。',
            }, `你把七十两银子放进他袖中。${clerk.name}掂了掂，脸上浮起一点笑意：“将军放心。”`, {
              req: { silver: 70 },
              apply: (state) => {
                state.court.favor = U.clamp(state.court.favor + 9, 0, 100);
                const chance = U.clamp(28 + state.court.favor * 0.5 + state.player.cunning * 0.35, 18, 86);
                if (U.chance(chance)) {
                  const r = S.tryPromote(state, { free: true });
                  if (r.ok) return `三日后，军府传令：授${r.title}。`;
                }
                return '礼收下了，升迁的令却迟迟没有下来。';
              },
            }),
            C('以军功自陈，不送一文钱', '需军功 · 升迁或见疑', {
              suspicion: 1,
              flag: { promotion_merit_claim: true },
            }, '你把历次战功写成条陈，亲手递了上去。', {
              apply: (state) => {
                const r = S.tryPromote(state, { free: false });
                if (r.ok) return `主上览奏，擢你为${r.title}。`;
                state.court.suspicion = U.clamp(state.court.suspicion + 4, 0, 100);
                return '条陈石沉大海。主上只批了四个字：“知道了。”';
              },
            }),
            C('婉拒升迁，只求继续领兵', '恩宠 +4 · 猜疑 -5', {
              favor: 4,
              suspicion: -5,
              flag: { declined_promotion: true },
              consequence: '你婉拒了升迁，主上似乎松了一口气。',
            }, `你回禀说自己资历尚浅，愿继续为先锋。${st.court.liegeName}看了你很久，终于点头。`),
          ],
          tags: ['仕途', '朝堂'],
        });
      },
    },
    {
      key: 'audit',
      tags: ['朝堂', '贪墨'],
      when: (st) => S.isWeiCourt(st) && (st.player.corruption >= 8 || S.getFlag(st, 'skim_pay')) && recencyOk(st, 'audit', 90),
      weight: (st) => 4.5 + st.player.corruption * 0.15,
      build: (st) => {
        const inspector = D.cast(st, 'inspector', '监军', 'wei');
        return D.makeEvent(st, {
          key: 'audit',
          title: '监军查账',
          scene: `${S.currentCity(st).name} · 军府偏院`,
          speaker: { name: inspector.name, title: '监军', seal: D.sealOf(inspector.name) },
          body: [
            `洛阳来的监军${inspector.name}到了，车马不多，随员却个个带着账簿。他没有先见主上，先封了军仓。`,
            `“有人告发北镇军粮掺沙、军饷短少。”他把一封匿名信放在案上，“将军，这上面有你的名字。”`,
            `案角点着一盏灯，风从门缝里钻进来，纸页轻轻震动。`,
          ],
          choices: [
            C('送上一笔“程仪”，请监军高抬贵手', '需银 90 · 猜疑 +3 · 暂渡此关', {
              silver: -90,
              suspicion: 3,
              flag: { audit_survived: true },
              consequence: '你用银子买通了监军。',
            }, `${inspector.name}没有碰那只锦匣，只让随从收进了行囊。第二日，封条重新贴好，账目也“核清楚了”。`, { req: { silver: 90 } }),
            C('烧掉旧账，只留新册', '机谋判定 · 风险', {
              flag: { audit_survived: true },
            }, '你让人连夜重誊账簿。', {
              apply: (state) => {
                const chance = U.clamp(25 + state.player.cunning * 1.1 + state.player.corruption * 0.4, 20, 90);
                if (U.chance(chance)) {
                  state.court.suspicion = U.clamp(state.court.suspicion - 4, 0, 100);
                  return '火盆里的旧账烧了半夜。监军查了三天，只查出一笔无关紧要的旧欠。';
                }
                state.court.suspicion = U.clamp(state.court.suspicion + 14, 0, 100);
                state.player.merit = Math.max(0, state.player.merit - 8);
                state.player.fame = Math.max(0, state.player.fame - 3);
                return '账册的纸灰还没有冷，一个书吏就跪到了监军门前。事情闹大了。';
              },
            }),
            C('主动认下小罪，退赃了事', '银钱 -50 · 军功 -5 · 猜疑 -6', {
              silver: -50,
              merit: -5,
              suspicion: -6,
              fame: -1,
              flag: { audit_confessed: true },
              consequence: '你认下了一笔小罪，退赃保身。',
            }, `你承认自己“失察”，当场退了五十两。监军盯了你半晌，终于把案卷合上：“下不为例。”`, { req: { silver: 50 } }),
            C('拿出队主的粮册，反咬他一口', '需把柄 · 恩宠 +6 · 猜疑 -8', {
              favor: 6,
              suspicion: -8,
              fame: 2,
              flag: { audit_survived: true, exposed_pay_officer: true },
              consequence: '你把队主的旧账交给了监军，自己从案中脱身。',
            }, `你把那本记着数目的粮册推过去。${inspector.name}翻了几页，脸色变了。当夜，队主被押走，没有人再提你的名字。`, { req: { flags: ['skim_ledger'] } }),
          ],
          tags: ['朝堂', '贪墨'],
        });
      },
    },
    {
      key: 'refugees',
      tags: ['民政', '流民'],
      when: (st) => (st.world.rebellionTriggered || st.world.tension > 48) && recencyOk(st, 'refugees', 55),
      weight: (st) => 4.5 + (st.world.rebellionTriggered ? 2.5 : 0),
      build: (st) => {
        const elder = D.cast(st, 'refugee_elder', '流民长者', 'none', true);
        return D.makeEvent(st, {
          key: 'refugees',
          title: '城下的流民',
          scene: `${S.currentCity(st).name} · 城门外`,
          speaker: { name: elder.name, title: '流民长者', seal: D.sealOf(elder.name) },
          body: [
            `城外来了一千多口流民，拖儿带女，很多人只裹着一层破毡。${elder.name}跪在最前面，说他们是从北边逃来的，只想进城讨一口热水。`,
            `守门军校看着你，等一句话。城里的粮也不是天上掉下来的；可若关上城门，这些人活不过这场倒春寒。`,
          ],
          choices: [
            C('开仓赈济，放他们入城', '需粮 30 · 民望 + · 人口 +', {
              grain: -30,
              fame: 3,
              city: { population: 650, support: 4, granary: -1500 },
              flag: { refugees_saved: true },
              consequence: '你放流民入城，开仓赈济。',
            }, `城门开了。粥棚从城门口一直搭到街尾。${elder.name}带着流民跪下时，你听见城里有人骂你败家，也听见有人念你的名字。`, { req: { grain: 30 } }),
            C('择其壮者从军，余者遣散', '得部曲 30 人 · 民望 -2', {
              soldiers: 30,
              unitType: '步',
              fame: -1,
              city: { support: -2, population: 180 },
              flag: { refugees_conscripted: true },
              consequence: '你从流民中挑了三十名壮丁，其余人被打发走了。',
            }, `你让壮丁站到左边，老弱站到右边。有人抱着孩子不肯分开，被军校用矛杆拨开。队伍里没有哭声，只有风。`),
            C('闭门不纳，以免生乱', '民望 -6 · 声望 -2', {
              city: { support: -6 },
              fame: -2,
              flag: { refugees_refused: true },
              consequence: '你关闭城门，把流民挡在城外。',
            }, `城门合上。入夜后，城外传来几声狗叫，随后又归于寂静。你站在城头，没有回头。`),
            C('遣使送些热水，指引他们去邻郡', '银钱 -10 · 民望 +1', {
              silver: -10,
              city: { support: 1 },
              flag: { refugees_redirected: true },
              consequence: '你没有开门，但给了他们一条去路。',
            }, `你让人挑了几担热水出城，又在地图上指了邻郡的方向。${elder.name}磕了个头，带着人慢慢走了。`, { req: { silver: 10 } }),
          ],
          tags: ['民政', '流民'],
        });
      },
    },
    {
      key: 'supply_cut',
      tags: ['战事', '粮道'],
      combat: true,
      when: (st) => !S.isRebelAligned(st) && (st.world.wars.length > 1 || st.world.rebellionTriggered)
        && (hasTroops(st) || S.territories(st).length) && recencyOk(st, 'supply_cut', 50),
      weight: () => 5.5,
      build: (st) => {
        const captain = D.cast(st, 'supply_captain', '护粮校尉', st.player.faction);
        return D.makeEvent(st, {
          key: 'supply_cut',
          title: '粮道上的烟',
          scene: `${S.currentCity(st).name} · 城外驿道`,
          speaker: { name: captain.name, title: '护粮校尉', seal: D.sealOf(captain.name) },
          body: [
            `${captain.name}满身尘土冲进辕门，马背上插着两支断箭。`,
            `“粮队在半道遇袭，敌人烧了三车，剩下的抢回来了。”他喘着气，“他们知道我们走哪条路，八成有人在城里递了消息。”`,
            `营中粮车只剩下几辆。你盯着地图上那条细细的粮道，第一次觉得它像一根随时会断的线。`,
          ],
          choices: [
            C('亲率轻骑护粮，走下一趟', '需部曲 · 进入野战', {
              merit: 4,
              flag: { supply_fought: true },
            }, '你点起轻骑，连夜出了辕门。', {
              req: { troops: 10 },
              special: {
                type: 'field',
                spec: {
                  name: '粮道伏击',
                  enemyFaction: 'liuzhen',
                  enemyLeader: captain.name + '的敌人',
                  enemySize: 45 + Math.round(st.world.tension * 0.8),
                  enemyType: '骑',
                  enemyCount: 1,
                  weather: st.weather,
                  terrain: '平原',
                  stakes: { win: { grain: 45, merit: 5, fame: 1 }, lose: { grain: -15, morale: -5 } },
                },
              },
            }),
            C('改走小路，宁可慢几日', '军需 -5 · 安稳', {
              supply: -5,
              flag: { supply_detour: true },
              consequence: '你把粮道改到了山间小路。',
            }, `粮队改走小路，多绕了五日，却再没遇袭。只是回到城中时，车上落满了灰。`),
            C('就地征粮，先填满军仓', '民望 -4 · 世家关系 -4 · 粮 +30', {
              grain: 30,
              city: { support: -4, gentryRelation: -4 },
              flag: { supply_requisition: true },
              consequence: '你在附近乡里征粮，暂时补上了缺口。',
            }, `征粮的兵散到四乡。粮是够了，可等你回城时，路边的田里已经没人。`),
            C('弃粮保人，退回城中', '军心 -6 · 粮 -15', {
              grain: -15,
              morale: -6,
              flag: { supply_abandoned: true },
              consequence: '你放弃了那批军粮，保住了人。',
            }, `你下令烧掉带不走的粮车。火光在夜里很高，像一座临时的烽燧。`),
          ],
          tags: ['战事', '粮道'],
        });
      },
    },
    {
      key: 'defector_letter',
      tags: ['战事', '劝降'],
      when: (st) => st.world.wars.length > 0 && hasTroops(st) && recencyOk(st, 'defector_letter', 65),
      weight: () => 4.6,
      build: (st) => {
        const target = findEnemyCity(st);
        if (!target) return null;
        const officer = D.cast(st, `defector_${target.id}`, '守将', target.faction);
        return D.makeEvent(st, {
          key: 'defector_letter',
          title: '射进营中的帛书',
          scene: `${S.currentCity(st).name} · 中军帐`,
          speaker: { name: officer.name, title: `${target.name}守将`, seal: D.sealOf(officer.name) },
          body: [
            `一支无羽箭落在帐前，箭杆上缚着一小块帛。帛上是细密的隶书，落款是${target.name}守将${officer.name}。`,
            `他说城中粮只够半月，士卒怨声载道，若有人许他一个前程，他愿献城。末尾写着：“将军若不信，可先观城头灯火，三夜皆灭，便是我意。”`,
            `你握着帛书，能闻到墨里混着一丝马汗味。`,
          ],
          choices: [
            C('许以官爵厚赏，换他开城', '需银 60 · 获得内应', {
              silver: -60,
              flag: { [`intel_${target.id}`]: true, [`promise_${target.id}`]: true, defector_contact: true },
              city: { id: target.id, morale: -8 },
              consequence: `${target.name}的守将答应为你内应。`,
            }, `你回了一封短信，许他${Math.round(st.player.fame / 2) + 1}百两银与一个别将之职。帛书重新射出城外时，风正从北边来。`, {
              req: { silver: 60 },
              apply: (state) => {
                state.story.pendingDefector = target.id;
                return `你与${officer.name}约下三夜灯火为号。`;
              },
            }),
            C('诈许之，待入城后除之', '机谋 +1 · 背信风险', {
              cunning: 1,
              suspicion: 2,
              flag: { [`intel_${target.id}`]: true, [`deceit_${target.id}`]: true, defector_contact: true, deceitful: true },
              city: { id: target.id, morale: -5 },
              consequence: `你假意许下重赏，${target.name}守将信了。`,
            }, `你在回信里写满了漂亮的许诺，最后把自己的印按得端端正正。你知道，这封信将来会变成一把刀。`, {
              apply: (state) => {
                state.story.pendingDefector = target.id;
                state.player.betrayals += 1;
                return `城中守将已与你暗通款曲。`;
              },
            }),
            C('把帛书交给主上，请主上定夺', '恩宠 +3 · 军功 +2 · 猜疑 -2', {
              favor: 3,
              merit: 2,
              suspicion: -2,
              flag: { defector_reported: true },
              consequence: '你把帛书交给了主上。',
            }, `你原封不动地把帛书送到${st.court.liegeName}案前。主上看了很久，说：“你倒是老实。”`),
            C('不理会，烧掉帛书', '无所得', {
              flag: { defector_ignored: true },
            }, `帛书在灯上卷起来，很快烧成了灰。你看着那点火光，什么也没说。`),
          ],
          tags: ['战事', '劝降'],
        });
      },
    },
    {
      key: 'flood_alert',
      tags: ['天时', '水攻'],
      when: (st) => {
        const c = S.currentCity(st);
        return c && c.floodRisk >= 2 && (st.date.month >= 4 && st.date.month <= 9) && recencyOk(st, 'flood_alert', 100);
      },
      weight: () => 4.4,
      build: (st) => {
        const c = S.currentCity(st);
        return D.makeEvent(st, {
          key: 'flood_alert',
          title: '河涨',
          scene: `${c.name} · ${c.river || '城下'}堤`,
          speaker: { name: '老河工', title: '河堤都水', seal: '水' },
          body: [
            `连日大雨，${c.river || '城下的大河'}水位涨得很快。老河工说，上游的浮木已经冲下来了，若再下两日，堤就该保不住。`,
            `${c.name}地势${c.floodRisk >= 3 ? '极低，城濠与河道几乎连成一片' : '临水，城垣的根基最怕浸泡'}。你站在堤上，能看见浑黄的水翻滚着，带走岸边的草根。`,
            `水能护城，也能破城。眼下城中有粮，军心尚稳，可一场大水过后，什么都未必还在。`,
          ],
          choices: [
            C('征民修堤，堵住决口', '需银 40 · 民望 +5 · 城防 +2', {
              silver: -40,
              city: { support: 5, wall: 2 },
              fame: 1,
              flag: { flood_ready: true },
              consequence: '你带人加固了河堤。',
            }, `你脱下外袍跳下堤，和民夫一起扛沙袋。老河工愣了一会儿，也跟了下来。堤合龙时，城头有人喊了一声好。`, { req: { silver: 40 } }),
            C('迁民高处，坚壁清野', '银钱 -10 · 民望 +3', {
              silver: -10,
              city: { support: 3 },
              population: 0,
              flag: { flood_evacuated: true },
              consequence: '你把低处的百姓迁到了高处。',
            }, `城门开了一夜，牛车和担架从泥水里一直排到坡上。没有丢下多少人。`, { req: { silver: 10 } }),
            C('暗中记下水势，留作后用', '军功 +1 · 水攻契机', {
              merit: 1,
              flag: { water_insight: true, [`flood_prepared_${c.id}`]: true },
              consequence: '你记下了这里的水势与堤口。',
            }, `你让老河工把每一处堤口、每一段低洼都画在纸上。他画完问你：“将军是要修堤，还是要决堤？”你没有答。`),
            C('紧闭四门，先保军仓', '民望 -5', {
              city: { support: -5 },
              flag: { flood_ignored: true },
              consequence: '你选择了先保军仓，听任城外田地被淹。',
            }, `水漫过田埂时，城外有人敲城门。守卒没有开。水声里，敲门声越来越轻。`),
          ],
          tags: ['天时', '水攻'],
        });
      },
    },
    {
      key: 'mutiny',
      tags: ['军变', '军心'],
      when: (st) => hasTroops(st) && S.armyMorale(st) < 36 && recencyOk(st, 'mutiny', 40),
      weight: () => 10,
      build: (st) => {
        const leader = D.cast(st, 'mutiny_leader', '军士', st.player.faction);
        return D.makeEvent(st, {
          key: 'mutiny',
          title: '营中的刀',
          scene: `${S.currentCity(st).name} · 军营`,
          speaker: { name: leader.name, title: '军士', seal: D.sealOf(leader.name) },
          body: [
            `半夜，营中忽然响起一阵铁器碰撞声。几十个士兵围在中军帐外，火把把他们的脸照得忽明忽暗。`,
            `${leader.name}站在最前面，手里没有拿刀，声音却比刀子还硬：“弟兄们只想问一句，这个月的饷还发不发？”`,
            `帐后是你的马厩，帐前是他们。你只有一炷香的时间。`,
          ],
          choices: [
            C('发饷安抚，先稳住人心', '需银 35 · 忠心 +8', {
              silver: -35,
              loyalty: 8,
              morale: 5,
              flag: { mutiny_paid: true },
              consequence: '你拿出银钱，压下了这场哗变。',
            }, `你让亲兵抬出钱箱，当场发饷。${leader.name}领了自己那一份，退后一步，单膝跪下。`, { req: { silver: 35 } }),
            C('擒贼先擒王，斩了带头的', '军心 -3 · 忠心 -5 · 军纪重立', {
              morale: -3,
              loyalty: -5,
              fame: -1,
              flag: { mutiny_crushed: true },
              consequence: '你以雷霆手段压下了军变，也埋下了更深的怨。',
            }, `你拔出刀，${leader.name}的话还没说完。营中安静了很久。你收起刀，发现自己的手在抖。`, {
              apply: (state) => {
                const units = state.army.units;
                if (units.length) {
                  const u = units[0];
                  u.size = Math.max(1, Math.round(u.size * 0.92));
                }
                return '第二天，营中少了十几个人。';
              },
            }),
            C('许诺破城之后，任由弟兄们取财', '军心 +8 · 声望 -4 · 民望 -6', {
              morale: 8,
              loyalty: 3,
              fame: -4,
              city: { support: -6 },
              flag: { pillage_promise: true },
              consequence: '你许下破城劫掠的承诺。这句话很快会在军中传开。',
            }, `你说：“城破之日，府库与富户的粮财，一半归弟兄们。”火把下的眼睛亮了起来。你转过身，帐中的地图被风吹得哗哗响。`),
            C('独自走出帐外，以性命作保', '声望 +4 · 军心 +3 · 风险', {
              fame: 4,
              morale: 3,
              health: -5,
              flag: { mutiny_stood_down: true },
              consequence: '你独自面对哗变的士兵，以自己作保。',
            }, `你把刀扔在地上，走到${leader.name}面前：“要杀我，今日便可。要饷，我去求。给我三天。”他盯着你，最后侧身让开了一条路。`),
          ],
          tags: ['军变', '军心'],
        });
      },
    },
    {
      key: 'omen',
      tags: ['天命', '声望'],
      when: (st) => st.player.fame >= 20 && recencyOk(st, 'omen', 100),
      weight: () => 3.2,
      build: (st) => {
        return D.makeEvent(st, {
          key: 'omen',
          title: '城中的童谣',
          scene: `${S.currentCity(st).name} · 市井`,
          speaker: { name: '无名老叟', title: '市井传言', seal: '谣' },
          body: [
            `不知从哪一天起，城中小儿开始唱一首新童谣：“铜马西来，魏鼎将移；六镇草白，贵人不知。”`,
            `你走进市集时，歌声忽然停了。卖饼的老人低着头翻饼，好像什么都没听见。`,
            `在这个世道，童谣往往比檄文传得更快，也更容易杀人。`,
          ],
          choices: [
            C('借童谣造势，让人相信天命在你', '声望 +5 · 主上猜疑 +6', {
              fame: 5,
              suspicion: 6,
              charisma: 1,
              flag: { omen_exploited: true },
              consequence: '你暗中推波助澜，让童谣传得更远。',
            }, `你让人赏了几个唱得最响的孩子。三日后，连城外的驿卒都会哼那两句了。`),
            C('捕杀传谣者，遏止流言', '民望 -4 · 猜疑 -3', {
              city: { support: -4 },
              suspicion: -3,
              fame: -1,
              flag: { omen_suppressed: true },
              consequence: '你用刀让城中安静了下来。',
            }, `你抓了几个在街口传谣的人，枷在城门。童谣果然停了，可经过城门的人都会多看一眼那些枷。`),
            C('追查童谣的来处', '机谋 +2 · 可能得到线索', {
              cunning: 2,
              flag: { omen_investigated: true },
              consequence: '你顺着童谣的来路追了下去。',
            }, `你找到了第一个唱这童谣的乞儿。他说是一个穿白衣的读书人教他的，那人给了一袋干枣，往西去了。`),
            C('一笑置之，不做理会', '无所得', {
              flag: { omen_ignored: true },
            }, `你听完，笑了笑，买了两个饼。童谣还在唱，天下也还在往它该去的地方走。`),
          ],
          tags: ['天命', '声望'],
        });
      },
    },
    {
      key: 'scholar_plan',
      tags: ['人脉', '谋略'],
      when: (st) => st.player.fame >= 14 && recencyOk(st, 'scholar_plan', 999) && !S.getFlag(st, 'scholar_hired'),
      weight: () => 4,
      build: (st) => {
        const scholar = D.cast(st, 'scholar', '游士', 'none', true);
        scholar.name = '寒士 ' + scholar.name;
        return D.makeEvent(st, {
          key: 'scholar_plan',
          title: '落魄士人',
          scene: `${S.currentCity(st).name} · 客舍`,
          speaker: { name: scholar.name, title: '游士', seal: D.sealOf(scholar.name) },
          body: [
            `客舍里坐着一个四十来岁的读书人，衣袍洗得发白，案上却摊着一张画满朱线的舆图。他自称${scholar.name}，说听过你的名字。`,
            `“六镇之弊，不在兵，而在粮；六镇之乱，不在民，而在将。”他用筷子蘸着酒，在案上画了一条线，“将军若只想着打仗，便永远只能替人打仗。”`,
            `他说完，抬眼看你，像是在等一个价钱。`,
          ],
          choices: [
            C('延为上宾，请他做幕僚', '需银 20 · 治政 +2 · 机谋 +1', {
              silver: -20,
              governance: 2,
              cunning: 1,
              flag: { scholar_hired: true },
              consequence: '你把这位落魄士人留在了帐中。',
            }, `你让人添了一副碗筷。${scholar.name}没有推辞，先吃完了半碗粟饭，才把舆图卷起来，交到你手里。`, { req: { silver: 20 } }),
            C('只取他的策，不留他的人', '治政 +1 · 声望 +1', {
              governance: 1,
              fame: 1,
              flag: { scholar_advice_taken: true },
              consequence: '你记下了他的策，却没有留他。',
            }, `你听他讲了一夜，天亮时让人送了一袋粮。他接过粮，笑了一下：“将军会有再来找我的时候。”`),
            C('赶他出去，免得妖言惑众', '民望 -1', {
              city: { support: -1 },
              flag: { scholar_dismissed: true },
            }, `你让人把他赶出了客舍。他走到门口，回头看了一眼你案上的地图，什么也没说。`),
          ],
          tags: ['人脉', '谋略'],
        });
      },
    },
    {
      key: 'winter_supply',
      tags: ['军旅', '冬天'],
      combat: true,
      when: (st) => !S.isRebelAligned(st) && hasTroops(st) && S.isWinter(st) && recencyOk(st, 'winter_supply', 60),
      weight: () => 5.5,
      build: (st) => {
        return D.makeEvent(st, {
          key: 'winter_supply',
          title: '雪夜的粮',
          scene: `${S.currentCity(st).name} · 军营`,
          speaker: { name: '老军需', title: '军需官', seal: '需' },
          body: [
            `入夜后雪更大了。老军需把最后半袋粟米倒在案上，用指头拨了拨：“只够三日。”`,
            `营中的柴也快烧完了。马在棚里刨蹄，鼻孔喷出的白气一团团散在黑暗里。`,
            `你听见远处传来巡夜的梆子声，一下，两下，很慢。`,
          ],
          choices: [
            C('宰杀两匹战马，让弟兄们撑过这场雪', '战马 -2 · 得粮 12 石 · 军心 -2', {
              horses: -2,
              grain: 12,
              morale: -2,
              flag: { winter_horse_meat: true },
              consequence: '你杀了战马，营中撑过了这一夜。',
            }, `马血在雪地上洇开一大片。没有人说话，只有刀割皮肉的声音。肉汤分下去后，营中总算有了热气。`, { req: { horses: 2 } }),
            C('向城中世家借粮', '世家关系 -10 · 得粮 30 石', {
              grain: 30,
              city: { gentryRelation: -10 },
              flag: { winter_gentry_grain: true },
            }, `你踏着雪去敲世家的门。门开了，粮也借到了，只是你出门时，身后有人说了一句：“武将果然都是讨债的。”`),
            C('冒险袭击敌军屯粮处', '需部曲 · 野战 · 得粮', {
              merit: 4,
              flag: { winter_raid: true },
            }, '你点起还能上马的人，向夜色里去。', {
              req: { troops: 12 },
              special: {
                type: 'field',
                spec: {
                  name: '雪夜袭屯',
                  enemyFaction: 'liuzhen',
                  enemyLeader: '敌屯守将',
                  enemySize: 40 + Math.round(st.world.tension),
                  enemyType: '步',
                  enemyCount: 1,
                  weather: st.weather,
                  terrain: '雪原',
                  stakes: { win: { grain: 60, merit: 5, fame: 1 }, lose: { grain: -10, morale: -6 } },
                },
              },
            }),
            C('减灶节食，与士卒同挨', '军心 -5 · 军需 -8', {
              morale: -5,
              supply: -8,
              loyalty: 3,
              flag: { winter_endured: true },
              consequence: '你与士卒一起勒紧腰带，熬过了寒冬。',
            }, `你把自己的口粮减了一半，和士卒一起喝稀粥。没有人欢呼，但第二天点卯时，一个人都没少。`),
          ],
          tags: ['军旅', '冬天'],
        });
      },
    },
    {
      key: 'suspicion_crisis',
      tags: ['朝堂', '危机'],
      when: (st) => S.isWeiCourt(st) && highSuspicion(st) && recencyOk(st, 'suspicion_crisis', 45),
      weight: (st) => 13 + st.court.suspicion * 0.05,
      build: (st) => {
        const envoy = D.cast(st, 'suspicion_envoy', '中使', st.player.faction);
        return D.makeEvent(st, {
          key: 'suspicion_crisis',
          title: '中使夜至',
          scene: `${S.currentCity(st).name} · 军府`,
          speaker: { name: envoy.name, title: '中使', seal: D.sealOf(envoy.name) },
          body: [
            `入夜，一队车马无声地停在军府门外。中使${envoy.name}带来主上的手书，只有寥寥数行：召你还军府议事，所部暂由副将代领。`,
            `“主上也是为了将军好。”${envoy.name}笑得很客气，手却按在诏书上，“六镇如今不太平，将军手握重兵，总得让人放心。”`,
            `院中的甲士已经换了岗。你忽然明白，这一趟若去了，未必还能回来。`,
          ],
          choices: [
            C('交出兵权，只带两名亲随入府', '猜疑 -30 · 军心 -5 · 主上恩宠 +5', {
              suspicion: -30,
              favor: 5,
              morale: -5,
              flag: { gave_up_command: true },
              consequence: '你交出了兵权，只身入府，换取了主上的宽宥。',
            }, `你把兵符放在案上，跟着中使出了门。夜风吹动甲叶，你回头看了一眼自己的营帐，火还亮着。`, {
              apply: (state) => {
                state.army.units.forEach((u) => { u.size = Math.max(1, Math.round(u.size * 0.55)); });
                state.player.health = U.clamp(state.player.health - 5, 0, state.player.healthMax);
                return '入府后，你被晾了七日才见到主上。兵权去了大半。';
              },
            }),
            C('献上家财，表明无异志', '需银 120 · 猜疑 -22 · 恩宠 +6', {
              silver: -120,
              suspicion: -22,
              favor: 6,
              flag: { bribed_liege: true },
              consequence: '你献上家财，换得主上暂时放下戒心。',
            }, `你当着中使的面开箱，把银钱、绢帛和几匹好马都列了册。${st.court.liegeName}收了册子，诏书也收了回去。`, { req: { silver: 120 } }),
            C('入府自辩，以口舌动之', '机谋判定 · 风险', {
              flag: { defended_self: true },
            }, '你决定去见主上，把话说清楚。', {
              apply: (state) => {
                const chance = U.clamp(32 + state.player.charisma * 0.6 + state.player.cunning * 0.6 + state.court.favor * 0.2, 20, 90);
                if (U.chance(chance)) {
                  state.court.suspicion = U.clamp(state.court.suspicion - 18, 0, 100);
                  state.court.favor = U.clamp(state.court.favor + 5, 0, 100);
                  return '你在帐中谈了半夜，从六镇军粮说到主上的安危，终于让主上把手书收了回去。';
                }
                state.court.suspicion = U.clamp(state.court.suspicion + 12, 0, 100);
                state.player.health = U.clamp(state.player.health - 12, 0, state.player.healthMax);
                return '主上只听了三句，便挥手让人把你带下去。你在偏院被关了半个月，出来时瘦了一圈。';
              },
            }),
            C('连夜出奔，另投他处', '离开主上 · 天下皆敌', {
              fame: -2,
              suspicion: 0,
              flag: { fled_liege: true },
            }, '你带着亲兵从后门离开，再也没有回头。', {
              apply: (state) => {
                const old = state.player.faction;
                S.leaveFaction(state);
                state.player.faction = 'wei';
                state.court.liege = null;
                state.court.suspicion = 0;
                S.declareWar(state, old, 'player', `${state.player.name}夜奔出城，${S.faction(state, old)?.name || old}下令追捕。`);
                return '你踏着夜色出城。身后的火把越来越远，你不知道下一站该往哪里去。';
              },
            }),
            C('举兵抗命，据城自立', '需城池与部曲 · 自立', {
              fame: 6,
              flag: { defied_liege: true },
            }, '你拔出刀，命令关闭城门。', {
              req: { troops: 200, territory: 1, fame: 25 },
              apply: (state) => {
                const r = S.declareIndependence(state);
                return r.ok ? '你关闭四门，斩了中使的随从，自立旗号。从今日起，你不再是谁的臣子。' : '城中的兵马还不够，你没能控制局面。';
              },
            }),
          ],
          tags: ['朝堂', '危机'],
        });
      },
    },
    {
      key: 'ambition',
      tags: ['志向', '自立'],
      when: (st) => S.territories(st).length >= 1 && st.player.fame >= 22 && !S.getFlag(st, 'ambition_advice') && recencyOk(st, 'ambition', 999),
      weight: () => 5,
      build: (st) => {
        const advisor = D.cast(st, 'ambition_advisor', '幕僚', st.player.faction, true);
        return D.makeEvent(st, {
          key: 'ambition',
          title: '帐中的那面旗',
          scene: `${S.currentCity(st).name} · 中军帐`,
          speaker: { name: advisor.name, title: '幕僚', seal: D.sealOf(advisor.name) },
          body: [
            `${advisor.name}把一面没有字的旗铺在案上。旗是新的，边角还带着针脚。`,
            `“将军如今有城、有兵、有粮。”他说，“主上能给将军的，将军自己也能给。主上不能给的，将军也可以自己取。”`,
            `帐外有人在磨刀。你听着那声音，忽然想起很久以前，自己只是城头上一名无名戍卒。`,
          ],
          choices: [
            C('暗中经营，等待时机', '猜疑 +5 · 治政 +1 · 自立契机', {
              suspicion: 5,
              governance: 1,
              flag: { ambition_advice: true, prepare_independence: true },
              consequence: '你开始暗中经营自己的基业。',
            }, `你让${advisor.name}把旗收起来，却记住了那面旗的尺寸。从那天起，你开始留意城中的粮仓、武库与人心。`),
            C('把此事上报主上，表明忠心', '恩宠 +7 · 猜疑 -7', {
              favor: 7,
              suspicion: -7,
              flag: { ambition_advice: true, reported_ambition: true },
              consequence: '你把幕僚的劝进之言上报主上，换得一时信任。',
            }, `你当着使者的面烧了那面旗。${advisor.name}看着火，什么也没说。三日后，主上的赏赐到了。`),
            C('当众斥退幕僚，永不提自立', '声望 +2 · 猜疑 -3', {
              fame: 2,
              suspicion: -3,
              flag: { ambition_advice: true, rejected_independence: true },
              consequence: '你斥退了劝进的幕僚。',
            }, `你把旗扔进火里，又把${advisor.name}赶出帐外。帐中安静下来，你却听见自己心里有什么东西响了一下。`),
          ],
          tags: ['志向', '自立'],
        });
      },
    },
    {
      key: 'captive_unrest',
      tags: ['俘虏', '军变'],
      when: (st) => st.army.units.some((u) => u.captive && u.loyalty < 38) && recencyOk(st, 'captive_unrest', 40),
      weight: () => 8,
      build: (st) => {
        const leader = D.cast(st, 'captive_leader', '降卒', 'none');
        return D.makeEvent(st, {
          key: 'captive_unrest',
          title: '降卒的夜话',
          scene: `${S.currentCity(st).name} · 后营`,
          speaker: { name: leader.name, title: '新附降卒', seal: D.sealOf(leader.name) },
          body: [
            `后营的新附降卒这几日一直在低声商议什么。今夜有人看见${leader.name}在磨刀，刀鞘上还裹着旧主的红布。`,
            `他们是被你整编进来的俘虏，家眷还在旧主那边。你给他们饭吃，给他们甲穿，却给不了他们一个不害怕的理由。`,
            `中军帐外，亲兵已经悄悄围住了后营。`,
          ],
          choices: [
            C('把这支降卒打散，补入各营', '失去整编 · 忠心回升', {
              loyalty: 6,
              morale: 2,
              flag: { captives_split: true },
            }, '你连夜把降卒拆散，分到各营。', {
              apply: (state) => {
                const captives = state.army.units.filter((u) => u.captive);
                let pool = 0;
                captives.forEach((u) => { pool += u.size; u.size = 0; });
                state.army.units = state.army.units.filter((u) => u.size > 0);
                const loyal = state.army.units.filter((u) => !u.captive);
                for (const u of loyal) {
                  const add = Math.min(u.maxSize - u.size, Math.round(pool / Math.max(1, loyal.length) * 0.6));
                  if (add > 0) { u.size += add; pool -= add; }
                  u.loyalty = U.clamp(u.loyalty - 1, 0, 100);
                }
                return `降卒被拆散编入各营，多出的 ${Math.max(0, pool)} 人发往屯田。`;
              },
            }),
            C('发赏安抚，许他们日后还乡', '需银 45 · 忠心 +8', {
              silver: -45,
              loyalty: 8,
              morale: 3,
              flag: { captives_paid: true },
            }, `你让亲兵抬来银钱和酒，亲自给降卒倒了一碗。${leader.name}接过碗，手还在抖。你告诉他，打完这一仗，愿走的发路费。`, { req: { silver: 45 } }),
            C('杀一儆百，斩了领头者', '忠心 -4 · 军纪 + · 声望 -2', {
              loyalty: -4,
              fame: -2,
              flag: { captives_terrorized: true },
            }, `你把${leader.name}押到营前，当众斩首。降卒们跪了一地，没有人再说话。`, {
              apply: (state) => {
                state.army.units.forEach((u) => {
                  if (u.captive) u.size = Math.max(1, Math.round(u.size * 0.82));
                });
                return '后营的血迹被雪盖住，队伍安静了许多。';
              },
            }),
          ],
          tags: ['俘虏', '军变'],
        });
      },
    },
    {
      key: 'city_famine',
      tags: ['民政', '粮荒'],
      when: (st) => {
        const c = S.currentCity(st);
        return c && c.granary < c.grainOutput * 1.2 && c.support < 48 && recencyOk(st, 'city_famine', 55);
      },
      weight: () => 7,
      build: (st) => {
        const c = S.currentCity(st);
        return D.makeEvent(st, {
          key: 'city_famine',
          title: '粮价',
          scene: `${c.name} · 市集`,
          speaker: { name: '粮行掌柜', title: '市井', seal: '粮' },
          body: [
            `${c.name}的粮价半个月里涨了三成。粮行门口排着长队，有人天不亮就来了，到晌午还是空着手回去。`,
            `守军尚有存粮，可百姓的锅已经空了。城中的世家开始闭门，街角出现卖儿卖女的人。`,
            `“将军，再这么下去，不用敌军来，城里自己就要乱。”粮行掌柜把账本推到你面前，手在抖。`,
          ],
          choices: [
            C('开仓平粜，抑住粮价', '需城中存粮 · 民望 +7', {
              fame: 2,
              flag: { city_fed: true },
            }, '你下令开仓平粜，粮价稳住了。', {
              apply: (state) => {
                const city = S.currentCity(state);
                const amount = Math.min(city.granary * 0.25, 12000);
                city.granary -= amount;
                city.support = U.clamp(city.support + 8, 0, 100);
                city.morale = U.clamp(city.morale + 3, 0, 100);
                return `城中平粜用去 ${Math.round(amount)} 石粮，街上的队伍散了。`;
              },
            }),
            C('向邻城购粮，再转卖平抑', '需银 60 · 存粮 +', {
              silver: -60,
              city: { granary: 8000, support: 4 },
              commerce: 1,
              flag: { city_grain_bought: true },
            }, `你派人去邻城购粮，十日后粮车进城。粮价应声落了下来。`, { req: { silver: 60 } }),
            C('闭仓保军，任凭粮价上涨', '民望 -8 · 军心 +2', {
              city: { support: -8 },
              morale: 2,
              flag: { city_grain_hoarded: true },
            }, `你下令封仓，先保军粮。城中的粮价又涨了一倍。`),
            C('遣散一部分百姓，减轻城中负担', '人口 - · 民望 -3', {
              city: { population: -600, support: -3 },
              fame: -1,
              flag: { city_evacuated: true },
            }, `你开了西门，让没有粮的人去别处就食。队伍很长，走得很慢。`),
          ],
          tags: ['民政', '粮荒'],
        });
      },
    },
    {
      key: 'jiange' /* 仅作占位不会匹配 */,
      tags: [],
      when: () => false,
      weight: () => 0,
      build: () => null,
    },
  ];

  D.earlyTaskKeys = ['night_watch', 'escort_grain', 'market_brawl', 'deserter'];
  D.allEventKeys = EVENTS.map((e) => e.key);

  function recencyOk(st, key, days) {
    return recent(st, key) >= days;
  }

  function findEnemyCity(st) {
    const neighbours = BW.ROAD_ADJ[st.locationId] || [];
    const candidates = neighbours
      .map((e) => S.getCity(st, e.to))
      .filter((c) => c && c.faction !== st.player.faction && st.knownCities.includes(c.id));
    if (!candidates.length) return null;
    return candidates[0];
  }

  /* ------------------------------------------------------------------ */
  /* 大事件：历史的风暴眼                                               */
  /* ------------------------------------------------------------------ */
  D.historyEvents = {
    six_garrisons: function (st) {
      const rebel = BW.FACTIONS.liuzhen;
      return D.makeEvent(st, {
        key: 'major_six_garrisons',
        title: '沃野杀将',
        scene: '沃野镇 · 烽火',
        speaker: { name: '破六韩拔陵', title: '六镇义军首领', seal: '破' },
        body: [
          `正光五年春，沃野镇民破六韩拔陵杀镇将，据城举义。消息沿着驿道传开时，六镇的雪还没有化。`,
          `六镇军户久困于饥寒，镇将克扣军粮，朝廷的抚恤一年比一年薄。沃野的火一起，怀朔、武川、抚冥、柔玄、怀荒，处处有人磨刀。`,
          `你站在${S.currentCity(st).name}的城头，看见北边天际泛着一层不正常的光。那不是日出。`,
        ],
        choices: [
          C('上报军情，请缨平叛', '军功 +12 · 主上恩宠 +8 · 与义军为敌', {
            merit: 12,
            favor: 8,
            fame: 3,
            flag: { loyalist_rebellion: true, six_garrisons_choice: 'loyal' },
            consequence: '你选择站在大魏一边，向洛阳请缨平叛。',
          }, `你连夜写下军报，命人送往洛阳。天亮时，你已在校场点兵。六镇的风把旗子吹得猎猎作响，你听见自己说：“平叛。”`, {
            req: { liege: true },
          }),
          C('暗中联络义军，给自己留一条后路', '六镇关系 +25 · 主上猜疑 +12 · 隐秘', {
            relation: { liuzhen: 25 },
            suspicion: 12,
            cunning: 1,
            flag: { secret_rebel_contact: true, six_garrisons_choice: 'secret' },
            consequence: '你表面上按兵不动，暗中派人去了沃野。',
          }, `你派出一个不起眼的亲兵，带着一封没有署名的信，连夜北上。三日后，回信只有八个字：“将军若来，城门自开。”`),
          C('按兵不动，先看六镇谁胜', '保存实力 · 风声渐紧', {
            fame: -1,
            suspicion: 3,
            flag: { watched_rebellion: true, six_garrisons_choice: 'wait' },
            consequence: '你闭上城门，选择观望。',
          }, `你传令四门紧闭，不许出兵，也不许放流民入城。城中粮价一夜涨了三成。你站在地图前，知道这只是一个开始。`),
          C('率部投奔沃野，反了这大魏', '投效六镇义军 · 天下震动', {
            fame: 4,
            flag: { joined_liuzhen: true, six_garrisons_choice: 'join' },
            consequence: '你率部投奔六镇义军，成了大魏的叛将。',
          }, `你召集部曲，当众烧了魏军的旗。火光中，有人欢呼，也有人沉默。你带着人向北，身后的城门再也没有为你打开。`, {
            req: { troops: 20, unjoined: true },
            apply: (state) => {
              S.activateFaction(state, 'liuzhen');
              const r = S.joinFaction(state, 'liuzhen');
              if (!r.ok) return '你的人马太少，没能在乱军中站住脚。';
              return '沃野城门开了。破六韩拔陵亲自出迎，拍着你的肩说：“六镇的人，终于等到一个敢反的。”';
            },
          }),
        ],
        tags: ['大事件', '六镇'],
        onResolve: (state) => triggerRebellionWorld(state),
      });
    },
    hebei_rebellion: function (st) {
      const g = BW.FACTIONS.hebei;
      return D.makeEvent(st, {
        key: 'major_hebei_rebellion',
        title: '河北流民',
        scene: '信都 · 流民营',
        speaker: { name: '葛荣', title: '河北义军首领', seal: '葛' },
        body: [
          `六镇的火烧到了河北。流民与降户聚于信都，推葛荣为首，众号百万。`,
          `河北世家纷纷筑堡自守，州郡的兵不知该听洛阳，还是该听大营。`,
          `你收到一封檄文，上面只有一句话：“天下苦魏久矣。”`,
        ],
        choices: [
          C('请命北上，为朝廷平乱', '军功 +12 · 恩宠 +6', {
            merit: 12,
            favor: 6,
            flag: { loyalist_hebei: true },
          }, '你把檄文烧了，向主上请命北上。', { req: { liege: true } }),
          C('暗中与葛荣通款', '河北关系 +20 · 猜疑 +8', {
            relation: { hebei: 20 },
            suspicion: 8,
            flag: { secret_hebei_contact: true },
          }, `你让人带了一封密信去信都。回信是一块绣着“燕”字的红布。`),
          C('收缩兵力，保境安民', '民望 +3 · 保存实力', {
            fame: 1,
            flag: { watched_hebei: true },
          }, `你下令加固城防，收拢四乡百姓。河北的乱，暂时与你无关。`),
          C('率部投奔葛荣', '投效河北义军', {
            fame: 3,
            flag: { joined_hebei: true },
          }, '你带着人马东出，投了葛荣大营。', {
            req: { troops: 60, fame: 20, unjoined: true },
            apply: (state) => {
              S.activateFaction(state, 'hebei');
              const r = S.joinFaction(state, 'hebei');
              return r.ok ? '葛荣大营旌旗蔽野。你被授为别将，站进了这片足以吞下河北的洪流。' : '你的资历尚浅，葛荣没有接纳你。';
            },
          }),
        ],
        tags: ['大事件', '河北'],
        onResolve: (state) => triggerHebeiWorld(state),
      });
    },
    guanlong_rebellion: function (st) {
      return D.makeEvent(st, {
        key: 'major_guanlong_rebellion',
        title: '秦陇烽烟',
        scene: '高平 · 关陇',
        speaker: { name: '莫折念生', title: '关陇义军首领', seal: '莫' },
        body: [
          `秦州人莫折大提起兵，关陇氐羌响应。高平、秦州相继失守，长安西面门户洞开。`,
          `关中震动，洛阳的援军还在路上。你知道，西边的天也变了。`,
        ],
        choices: [
          C('请命西征，为大魏守关中', '军功 +10 · 恩宠 +5', {
            merit: 10,
            favor: 5,
            flag: { loyalist_guanlong: true },
          }, '你主动请缨，率部西向。', { req: { liege: true } }),
          C('暗中联络关陇，留一条西去的路', '关陇关系 +20 · 猜疑 +8', {
            relation: { guanlong: 20 },
            suspicion: 8,
            flag: { secret_guanlong_contact: true },
          }, `你派人西入陇右，带回了一块染血的羌氐盟符。`),
          C('守住本境，不趟这趟浑水', '保存实力', {
            fame: 1,
            flag: { watched_guanlong: true },
          }, `你紧闭关门，只派斥候远远望着西边的烟尘。`),
          C('率部西投关陇', '投效关陇义军', {
            fame: 3,
            flag: { joined_guanlong: true },
          }, '你带着部曲向西，投了高平大营。', {
            req: { troops: 80, fame: 22, unjoined: true },
            apply: (state) => {
              S.activateFaction(state, 'guanlong');
              const r = S.joinFaction(state, 'guanlong');
              return r.ok ? '莫折念生收下了你的兵符，封你为别将。关中在你的马后渐渐远了。' : '关陇军不信任外来将领，把你挡在了营外。';
            },
          }),
        ],
        tags: ['大事件', '关陇'],
        onResolve: (state) => triggerGuanlongWorld(state),
      });
    },
    erzhu_rise: function (st) {
      return D.makeEvent(st, {
        key: 'major_erzhu_rise',
        title: '晋阳霸府',
        scene: '晋阳 · 汾水',
        speaker: { name: '尔朱荣', title: '契胡部帅', seal: '尔' },
        body: [
          `尔朱荣据晋阳，以畜牧之资养兵，契胡部曲冠于北方。他广招天下豪杰，不论出身，只问能不能打。`,
          `洛阳的朝廷已经压不住他，六镇的降户也纷纷往晋阳去。有人在你耳边说：真正能定天下的，不在洛阳。`,
        ],
        choices: [
          C('前往晋阳，投尔朱荣麾下', '投效尔朱氏 · 兵多将广', {
            fame: 4,
            flag: { joined_erzhu: true },
          }, '你带着部曲去了晋阳。汾水边旌旗如林，尔朱荣只问了你一句话：“能替我打哪座城？”', {
            req: { fame: 25, unjoined: true },
            apply: (state) => {
              S.activateFaction(state, 'erzhu');
              const r = S.joinFaction(state, 'erzhu');
              return r.ok ? '你被授为统军，编入契胡铁骑。' : '尔朱荣没有见你。';
            },
          }),
          C('上书洛阳，请朝廷防备尔朱氏', '恩宠 +5 · 声望 +2', {
            favor: 5,
            fame: 2,
            flag: { warned_erzhu: true },
          }, '你写了一封密奏，派人送往洛阳。你知道这封信未必有用，但总得有人写。'),
          C('坐观其变，先壮大自己', '猜疑 +3', {
            suspicion: 3,
            flag: { watched_erzhu: true },
          }, '你没有动。晋阳的旗越竖越多，洛阳的诏书越来越少。'),
        ],
        tags: ['大事件', '晋阳'],
        onResolve: (state) => triggerErzhuWorld(state),
      });
    },
    erzhu_council: function (st) {
      if (!S.playerServes(st, 'erzhu')) return null;
      return D.makeEvent(st, {
        key: 'major_erzhu_council',
        title: '河阴之问',
        scene: '晋阳 · 霸府军议',
        speaker: { name: '尔朱荣', title: '太原王 · 契胡部帅', seal: '尔' },
        body: [
          `尔朱荣把一叠名刺掷在案上，都是洛阳朝士近日递来的。他盯着你，语气像在问一件很平常的事：“这些人今日附我，明日未必不附别人。河阴一坑，够不够埋？”`,
          `帐外契胡铁骑甲叶轻响。高欢立在左首，贺拔岳在右首，谁都没有先说话。你知道这一句话会写进此后很多年的史书。`,
        ],
        choices: [
          C('尽诛朝士，以契胡之威定洛阳', '尔朱荣势力更盛 · 天下震恐', {
            fame: 1,
            flag: { erzhu_heyin: 'massacre' },
          }, '尔朱荣大笑，命人把名刺尽数投入火盆。河阴的水很快红了。', {
            apply: (state) => {
              state.world.erzhuChoices.heyin = 'massacre';
              state.world.erzhuTerror = true;
              state.world.tension = U.clamp(state.world.tension + 12, 0, 100);
              const f = S.faction(state, 'erzhu');
              if (f) f.powerMult = (f.powerMult || 1) + 0.12;
              S.addWorldLog(state, '【河阴】尔朱荣尽诛朝士，洛阳震恐，天下侧目。');
              return '河阴的血让洛阳再无人敢直视晋阳。';
            },
          }),
          C('只诛首恶，余者留用', '兼顾威慑与人心', {
            fame: 2,
            flag: { erzhu_heyin: 'limited' },
          }, '尔朱荣沉吟片刻，只点了几个名字。刀落下时，更多人低下了头，却没有被逼到绝路。', {
            apply: (state) => {
              state.world.erzhuChoices.heyin = 'limited';
              state.world.tension = U.clamp(state.world.tension + 4, 0, 100);
              const f = S.faction(state, 'erzhu');
              if (f) f.powerMult = (f.powerMult || 1) + 0.04;
              S.addWorldLog(state, '【河阴】尔朱荣只诛首恶，洛阳朝士暂得喘息。');
              return '洛阳的朝堂保住了半口气，也记住了你的名字。';
            },
          }),
          C('保全朝士，收洛阳人心', '声望与正统更稳 · 尔朱荣不悦', {
            fame: 4,
            flag: { erzhu_heyin: 'restraint' },
          }, '尔朱荣看了你很久，最终把名刺推回案边：“你比我想得更像汉人。”', {
            apply: (state) => {
              state.world.erzhuChoices.heyin = 'restraint';
              state.world.tension = U.clamp(state.world.tension - 3, 0, 100);
              const f = S.faction(state, 'erzhu');
              if (f) f.powerMult = Math.max(1, (f.powerMult || 1) - 0.05);
              S.addWorldLog(state, '【河阴】尔朱荣未开杀戒，洛阳人心稍安。');
              return '你保下了很多人，也给自己留下了一条更难走的路。';
            },
          }),
        ],
        tags: ['大事件', '尔朱', '河阴'],
        onResolve: (state) => {
          state.world.pendingMajor = 'erzhu_capital';
          return '晋阳的军议还没有结束。';
        },
      });
    },
    erzhu_capital: function (st) {
      if (!S.playerServes(st, 'erzhu')) return null;
      return D.makeEvent(st, {
        key: 'major_erzhu_capital',
        title: '洛阳还是晋阳',
        scene: '晋阳 · 舆图前',
        speaker: { name: '尔朱荣', title: '太原王', seal: '尔' },
        body: [
          `“洛阳四战之地，朝士首鼠两端；晋阳是我契胡根本。”尔朱荣的手在地图上停住，“依你看，是把天子迁到晋阳，还是留在洛阳？”`,
          `高欢说洛阳可取天下，贺拔岳说晋阳不可轻弃。你看见尔朱荣的指节压在地图上的洛阳二字上。`,
        ],
        choices: [
          C('奉天子入洛阳，挟朝廷以令天下', '尔朱氏入洛 · 天下震动', {
            fame: 2,
            flag: { erzhu_capital: 'luoyang' },
          }, '尔朱荣最终把军旗指向洛阳。洛阳城门开启时，朝臣跪了一地。', {
            apply: (state) => {
              state.world.erzhuChoices.capital = 'luoyang';
              const c = S.getCity(state, 'luoyang');
              if (c && c.faction !== 'player' && c.governor !== 'player') {
                c.faction = 'erzhu';
                c.governor = null;
                S.activateFaction(state, 'erzhu');
                S.addWorldLog(state, '【入洛】尔朱荣奉天子入洛阳，朝廷落入晋阳霸府之手。');
              }
              state.world.tension = U.clamp(state.world.tension + 8, 0, 100);
              return '洛阳到手，天下正统的名分也落到了尔朱氏手中。';
            },
          }),
          C('还师晋阳，先定河北与六镇', '稳守根本 · 积蓄兵力', {
            merit: 2,
            flag: { erzhu_capital: 'jinyang' },
          }, '尔朱荣没有入洛。他把主力留在晋阳，先派兵北上收拾六镇降户。', {
            apply: (state) => {
              state.world.erzhuChoices.capital = 'jinyang';
              const f = S.faction(state, 'erzhu');
              if (f) f.powerMult = (f.powerMult || 1) + 0.06;
              return '晋阳的根基更稳了，但洛阳的朝廷仍在别人手里。';
            },
          }),
          C('自摄国政，不急着入洛', '权臣之路 · 猜疑渐重', {
            merit: 3,
            suspicion: 5,
            flag: { erzhu_capital: 'regency' },
          }, '你替尔朱荣拟了一道旨意：天子留洛阳，军国大事先咨晋阳。', {
            apply: (state) => {
              state.world.erzhuChoices.capital = 'regency';
              state.world.tension = U.clamp(state.world.tension + 5, 0, 100);
              const f = S.faction(state, 'erzhu');
              if (f) f.powerMult = (f.powerMult || 1) + 0.08;
              S.addWorldLog(state, '【霸府】尔朱荣自摄国政，洛阳朝廷形同虚设。');
              return '你没有让尔朱荣坐上龙椅，却让他握住了玉玺。';
            },
          }),
        ],
        tags: ['大事件', '尔朱', '洛阳'],
        onResolve: (state) => {
          state.world.pendingMajor = 'erzhu_talent';
          return '晋阳的军议仍未散去。';
        },
      });
    },
    erzhu_talent: function (st) {
      if (!S.playerServes(st, 'erzhu')) return null;
      return D.makeEvent(st, {
        key: 'major_erzhu_talent',
        title: '六镇降将',
        scene: '晋阳 · 契胡大营',
        speaker: { name: '尔朱荣', title: '太原王', seal: '尔' },
        body: [
          `高欢、贺拔岳、侯景这些六镇降将，如今都在你军帐之外。尔朱荣问：“这些人能打，也能反。你说，该怎么用？”`,
          `你听见帐外有人低声争辩。六镇的旧怨、契胡的兵权、洛阳的朝局，都压在这一句话上。`,
        ],
        choices: [
          C('重用六镇降将，各领本部', '尔朱军更强 · 旧部各自成势', {
            fame: 2,
            flag: { erzhu_talent: 'trust' },
          }, '尔朱荣把兵符一一分下去。高欢与贺拔岳叩首时，谁也没有看见彼此的眼色。', {
            apply: (state) => {
              state.world.erzhuChoices.talent = 'trust';
              const f = S.faction(state, 'erzhu');
              if (f) f.powerMult = (f.powerMult || 1) + 0.1;
              S.addWorldLog(state, '【六镇】尔朱荣重用高欢、贺拔岳等六镇降将，契胡军中多了数面旧旗。');
              return '尔朱氏的兵更盛了，六镇旧部也开始各怀心思。';
            },
          }),
          C('分置诸将，互相牵制', '兵权分散 · 尔朱氏更稳', {
            merit: 2,
            flag: { erzhu_talent: 'divide' },
          }, '你把高欢、贺拔岳分到不同方向，彼此不相统属。尔朱荣点头：“这才像契胡的规矩。”', {
            apply: (state) => {
              state.world.erzhuChoices.talent = 'divide';
              const f = S.faction(state, 'erzhu');
              if (f) f.powerMult = (f.powerMult || 1) + 0.05;
              return '诸将彼此牵制，晋阳的兵权仍握在尔朱氏手里。';
            },
          }),
          C('尽收兵权，诛其渠帅', '尔朱氏更集权 · 六镇离心', {
            merit: 3,
            fame: -2,
            flag: { erzhu_talent: 'purge' },
          }, '尔朱荣最终下令收兵权。营中当夜少了几个熟悉的名字。', {
            apply: (state) => {
              state.world.erzhuChoices.talent = 'purge';
              state.world.tension = U.clamp(state.world.tension + 10, 0, 100);
              const f = S.faction(state, 'erzhu');
              if (f) f.powerMult = (f.powerMult || 1) + 0.12;
              S.addWorldLog(state, '【六镇】尔朱荣收六镇降将兵权，旧部离心，晋阳内外皆惧。');
              return '兵权收回来了，六镇的心也散了。';
            },
          }),
        ],
        tags: ['大事件', '尔朱', '六镇'],
        onResolve: (state) => {
          state.world.erzhuCouncilDone = true;
          S.addChronicle(state, '尔朱荣河阴定策，晋阳霸府之局成形。', 'major');
          U.bus.emit('major', { st: state, key: 'erzhu_council' });
          return '从这一天起，北方的天时不再只是尔朱荣一个人的事。';
        },
      });
    },
    liang_northern_expedition: function (st) {
      return D.makeEvent(st, {
        key: 'major_liang_north',
        title: '淮上风急',
        scene: '建康 · 台城',
        speaker: { name: '萧衍', title: '梁武帝', seal: '梁' },
        body: [
          `普通六年，北魏六镇饥乱的消息沿淮水传到建康。寿阳、钟离一线的斥候一夜三报，说魏军正在换防，淮北州县人心浮动。`,
          `梁武帝萧衍在台城召对。朱异立在阶下，主张趁乱北伐；也有老臣提醒，江左的钱粮与民力已经经不起一场大战。`,
          `你站在殿中，听见殿外的江风把幡旗吹得猎猎作响。这一仗，是打，还是等？`,
        ],
        choices: [
          C('请命北讨，先取寿阳', '北伐 · 军功与声望', {
            merit: 6,
            fame: 3,
            flag: { liang_north: 'attack' },
          }, '你领命出镇淮上。寿阳城下的第一面梁旗，是你亲手插下的。', {
            apply: (state) => {
              state.world.tension = U.clamp(state.world.tension + 7, 0, 100);
              if (!S.isAtWar(state, 'liang', 'wei')) S.declareWar(state, 'liang', 'wei', '梁军北伐，淮上大战再起。');
              S.addWorldLog(state, '【北伐】梁军出淮上，直指寿阳，魏廷急调边军南下。');
              return '你选择了北伐。淮水两岸的烽火，从此与你有关。';
            },
          }),
          C('持重守淮，先固江防', '守备 · 民心与粮草', {
            merit: 3,
            fame: 1,
            flag: { liang_north: 'defend' },
          }, '你没有北上，而是把粮船与烽燧重新排了一遍。淮上的百姓说，今年总算有人先想着守城。', {
            apply: (state) => {
              state.resources.grain += 120;
              state.stats.grainEarned += 120;
              const city = S.currentCity(state);
              if (city) city.support = U.clamp(city.support + 5, 0, 100);
              S.addWorldLog(state, '【江防】梁廷整饬淮防，暂取守势。');
              return '你选择先守住江左的门户。';
            },
          }),
          C('入朝附朱异，先取朝中权柄', '恩宠 + 猜疑', {
            favor: 7,
            suspicion: 5,
            flag: { liang_north: 'court' },
          }, '你在台城多留了半月。朱异收下了你的名刺，也记住了你的名字。', {
            apply: (state) => {
              state.court.favor = U.clamp(state.court.favor + 6, 0, 100);
              state.court.suspicion = U.clamp(state.court.suspicion + 4, 0, 100);
              return '你没有急着去淮上，而是先站到了台城的廊下。';
            },
          }),
        ],
        tags: ['大事件', '南梁', '北伐'],
        onResolve: (state) => {
          state.world.liangNorthTriggered = true;
          S.addChronicle(state, '梁廷议北伐，淮上风云再起。', 'major');
          U.bus.emit('major', { st: state, key: 'liang_north' });
          return '南朝的史书翻到了新的一页。';
        },
      });
    },
    liang_chen_qingzhi: function (st) {
      return D.makeEvent(st, {
        key: 'major_liang_chen',
        title: '白袍入洛',
        scene: '淮上 · 梁军大营',
        speaker: { name: '陈庆之', title: '梁军主将', seal: '陈' },
        body: [
          `大通二年，陈庆之率七千白袍军护送元颢北还。十四旬间，三十二城望风而下，洛阳的门户已经在眼前。`,
          `军帐里摊着一张被雨水泡软的地图。陈庆之问你：“洛阳近在咫尺，可我们的粮道还留在淮上。你说，是进，还是等？”`,
          `帐外白袍被风吹得猎猎作响。你知道，这一战若成，江南的兵锋将第一次真正踏进洛阳。`,
        ],
        choices: [
          C('随白袍军北进，直取洛阳', '奇功 · 高风险', {
            merit: 8,
            fame: 5,
            flag: { liang_chen: 'advance' },
          }, '你随陈庆之渡过洛水。洛阳城头的魏旗在暮色里落下，白袍军的名声传遍南北。', {
            apply: (state) => {
              state.world.tension = U.clamp(state.world.tension + 10, 0, 100);
              const c = S.getCity(state, 'luoyang');
              if (c && c.faction !== 'player' && c.governor !== 'player') {
                c.faction = 'liang';
                c.governor = null;
                S.activateFaction(state, 'liang');
              }
              S.addWorldLog(state, '【入洛】陈庆之白袍军攻入洛阳，梁军声势大振。');
              return '你赌上了白袍军的名声，也赌上了自己的命。';
            },
          }),
          C('留守淮上，替白袍军护住粮道', '稳妥 · 军功与补给', {
            merit: 5,
            fame: 2,
            flag: { liang_chen: 'supply' },
          }, '你没有去洛阳，而是把粮船一船一船送过淮水。陈庆之在前方走得越远，越知道你这条粮道有多重要。', {
            apply: (state) => {
              state.resources.grain += 180;
              state.stats.grainEarned += 180;
              S.addWorldLog(state, '【粮道】梁军稳守淮上粮道，白袍军无后顾之忧。');
              return '你选择做那个留在后方的人。';
            },
          }),
          C('上书梁帝，劝止孤军深入', '保境 · 朝堂声望', {
            favor: 4,
            fame: 1,
            flag: { liang_chen: 'stop' },
          }, '你写了一封长奏，说白袍军孤军深入，洛阳虽近，归路更长。台城的回复只有四个字：知道了。', {
            apply: (state) => {
              state.court.favor = U.clamp(state.court.favor + 4, 0, 100);
              state.world.tension = U.clamp(state.world.tension + 2, 0, 100);
              S.addWorldLog(state, '【止战】你上书劝止孤军深入，梁廷未再增援洛阳。');
              return '你知道这封奏书未必能改变什么，但总得有人写。';
            },
          }),
        ],
        tags: ['大事件', '南梁', '陈庆之'],
        onResolve: (state) => {
          state.world.liangChenTriggered = true;
          S.addChronicle(state, '陈庆之白袍入洛，南梁兵锋一度抵近洛阳。', 'major');
          U.bus.emit('major', { st: state, key: 'liang_chen' });
          return '白袍军的名字，从此留在了南北两朝的史书里。';
        },
      });
    },
    liang_houjing: function (st) {
      return D.makeEvent(st, {
        key: 'major_liang_houjing',
        title: '河南来客',
        scene: '建康 · 台城偏殿',
        speaker: { name: '萧衍', title: '梁武帝', seal: '梁' },
        body: [
          `太清元年，东魏大将侯景以河南十三州来降。他派来的使者跪在阶下，说侯景愿以河南之地为梁臣。`,
          `朱异说这是天赐良机；也有人低声提醒，侯景是反复无常的豺狼，河南之地未必守得住。`,
          `梁武帝已经老了。他看着殿外的雨，问你：“你说，收，还是不收？”`,
        ],
        choices: [
          C('纳侯景，授以河南', 'historical 接纳 · 风险暗伏', {
            favor: 4,
            fame: 2,
            flag: { houjing: 'accept' },
          }, '梁廷接纳了侯景。河南的降表送进台城时，没有人知道这头狼会在几年后反咬一口。', {
            apply: (state) => {
              state.world.houjing = 'accepted';
              state.world.tension = U.clamp(state.world.tension + 8, 0, 100);
              S.addWorldLog(state, '【纳降】梁廷接纳侯景，授河南大将军，河南之地名义归梁。');
              return '你收下了一头狼，也收下了一块烫手的河南。';
            },
          }),
          C('先缴其兵，分置河南降众', '削权 · 稳中求胜', {
            merit: 4,
            fame: -1,
            flag: { houjing: 'disarm' },
          }, '侯景的使者被留在驿馆，河南降军被拆散安置。侯景没有立刻反，但也没有再信过梁廷。', {
            apply: (state) => {
              state.world.houjing = 'disarmed';
              state.world.tension = U.clamp(state.world.tension + 3, 0, 100);
              S.addWorldLog(state, '【削藩】梁廷先收侯景兵权，分置河南降众。');
              return '你选了更稳的一步，也把侯景逼到了墙角。';
            },
          }),
          C('拒其降表，严守淮防', '保境 · 不纳降将', {
            merit: 2,
            favor: 2,
            flag: { houjing: 'reject' },
          }, '梁廷没有接纳侯景。使者被礼送出境，淮上的烽燧却从此多了一重戒备。', {
            apply: (state) => {
              state.world.houjing = 'rejected';
              state.resources.grain += 60;
              S.addWorldLog(state, '【拒降】梁廷拒绝侯景归降，河南之地仍属东魏。');
              return '你把门关上了，也把一场可能的祸事关在门外。';
            },
          }),
        ],
        tags: ['大事件', '南梁', '侯景'],
        onResolve: (state) => {
          state.world.liangHoujingTriggered = true;
          S.addChronicle(state, '侯景河南来降，梁廷去取之间，伏下此后大乱。', 'major');
          U.bus.emit('major', { st: state, key: 'liang_houjing' });
          return '台城的雨没有停。';
        },
      });
    },
    liang_taicheng: function (st) {
      return D.makeEvent(st, {
        key: 'major_liang_taicheng',
        title: '台城风雨',
        scene: '建康 · 台城',
        speaker: { name: '萧衍', title: '梁武帝', seal: '梁' },
        body: [
          `太清二年，侯景举兵反梁，直逼建康。台城的城门在雨里紧闭，城外的叛军已经把秦淮河两岸的烟火压成一条灰线。`,
          `梁武帝已经八十多岁，仍坐在殿中听报。朱异低着头，谁也不敢先开口。你手里还有一支兵，是救台城，还是保自己的城？`,
          `江风穿廊而过，吹得灯烛忽明忽暗。你知道，这一夜之后，南朝的天下不会再是原来的样子。`,
        ],
        choices: [
          C('率军勤王，死守台城', '孤忠 · 高风险高声望', {
            merit: 8,
            fame: 6,
            flag: { taicheng: 'defend' },
          }, '你带兵入援台城。城门在你身后合拢，秦淮河的潮声被战鼓压了下去。', {
            apply: (state) => {
              state.world.taicheng = 'defended';
              state.world.tension = U.clamp(state.world.tension + 12, 0, 100);
              S.addWorldLog(state, '【勤王】你率军入援台城，与侯景叛军隔河对峙。');
              return '你选择站到台城的城头上。';
            },
          }),
          C('保境安民，不卷入党争', '守土 · 民心与实力', {
            merit: 3,
            fame: -1,
            flag: { taicheng: 'hold' },
          }, '你没有去台城，而是封了边境、开了仓廪。百姓说你不忠，也有人说你至少保住了他们的家。', {
            apply: (state) => {
              state.world.taicheng = 'held';
              const city = S.currentCity(state);
              if (city) city.support = U.clamp(city.support + 8, 0, 100);
              state.resources.grain += 80;
              S.addWorldLog(state, '【保境】台城被围，你选择保境安民，不赴建康。');
              return '你选择先保住眼前的人。';
            },
          }),
          C('与侯景通款，另谋出路', '权变 · 声名受损', {
            fame: -5,
            cunning: 3,
            flag: { taicheng: 'deal' },
          }, '你派人渡过秦淮河，递了一封没有署名的信。侯景收下了信，也收下了你的把柄。', {
            apply: (state) => {
              state.world.taicheng = 'dealt';
              state.player.relations.houjing = 25;
              state.world.tension = U.clamp(state.world.tension + 6, 0, 100);
              S.addWorldLog(state, '【通款】你与侯景暗中通款，台城之围多了几分说不清的变数。');
              return '你给自己留了一条后路，也留下了一笔洗不掉的账。';
            },
          }),
        ],
        tags: ['大事件', '南梁', '侯景之乱'],
        onResolve: (state) => {
          state.world.liangSiegeTriggered = true;
          S.addChronicle(state, '侯景围台城，南梁天下大乱。', 'major');
          U.bus.emit('major', { st: state, key: 'liang_taicheng' });
          return '台城的灯，终究还是亮着。';
        },
      });
    },
    northern_split: function (st) {
      return D.makeEvent(st, {
        key: 'major_northern_split',
        title: '邺城与长安',
        scene: '洛阳 · 宫城',
        speaker: { name: '高欢', title: '渤海王 · 东魏权臣', seal: '高' },
        body: [
          `永熙三年，孝武帝西奔长安，投宇文泰。高欢另立元善见为帝，迁都邺城。洛阳的宫门还没有关，天下的驿道已经分成两半。`,
          `高欢在邺城，宇文泰在长安，一个握着河北与山东，一个握着关陇与河西。六镇的旧部、洛阳的朝臣、各地的豪强，都要在东西之间选一个位置。`,
          `你站在洛阳的废墟边，看着两面的驿马同时出发。从今天起，大魏的旗还在，但天下已经不是原来那个大魏了。`,
        ],
        choices: [
          C('随高欢东迁邺城', '东魏 · 河北与山东', {
            merit: 4,
            fame: 2,
            flag: { north_side: 'east' },
          }, '你随高欢东去。邺城的宫阙比洛阳更冷，但高欢的兵更盛。', {
            apply: (state) => {
              S.splitNorthernWei(state, 'east');
              S.addWorldLog(state, '【分魏】你选择东魏，随高欢入邺城。');
              return '你成了东魏的臣子。';
            },
          }),
          C('西入关中，投宇文泰', '西魏 · 关陇与河西', {
            merit: 4,
            fame: 2,
            flag: { north_side: 'west' },
          }, '你西入潼关。长安的城头还挂着魏旗，城下却已经全是宇文泰的府兵。', {
            apply: (state) => {
              S.splitNorthernWei(state, 'west');
              S.addWorldLog(state, '【分魏】你选择西魏，随宇文泰入长安。');
              return '你成了西魏的臣子。';
            },
          }),
          C('守洛阳旧都，拥兵观望', '旧都 · 两不相帮', {
            merit: 2,
            suspicion: 3,
            flag: { north_side: 'watch' },
          }, '你没有去邺城，也没有去长安。洛阳的残阳照在旧宫上，你知道自己已经回不去从前的朝堂了。', {
            apply: (state) => {
              S.splitNorthernWei(state);
              state.world.tension = U.clamp(state.world.tension + 6, 0, 100);
              S.addWorldLog(state, '【分魏】你留在洛阳，拥兵观望东西之争。');
              return '你选择在旧都风口上站着。';
            },
          }),
        ],
        tags: ['大事件', '北朝', '东西魏'],
        onResolve: (state) => {
          if (!state.world.northernSplit) S.splitNorthernWei(state);
          state.world.northernSplitEvent = true;
          S.addChronicle(state, '北魏分为东魏、西魏。', 'major');
          U.bus.emit('major', { st: state, key: 'northern_split' });
          return '北方的天下，从此有了两个魏。';
        },
      });
    },
    northern_shayuan: function (st) {
      return D.makeEvent(st, {
        key: 'major_northern_shayuan',
        title: '沙苑之战',
        scene: '沙苑 · 渭北',
        speaker: { name: '宇文泰', title: '西魏丞相', seal: '宇' },
        body: [
          `大统三年，高欢率十万大军渡河，入关中。宇文泰兵少粮乏，却决定在沙苑背水一战。`,
          `芦苇在风里伏下去，西魏的府兵把兵刃藏在草中。宇文泰问你：“高欢兵多，我兵少。你说，是正面迎战，还是等他粮尽？”`,
          `远处尘土遮天。你知道，这一仗若败，长安的门就开了。`,
        ],
        choices: [
          C('随宇文泰伏兵芦苇，轻骑突袭', '西魏 · 以少胜多', {
            merit: 7,
            fame: 4,
            flag: { shayuan: 'west' },
          }, '你伏在芦苇里，等东魏军阵半渡。号角一起，西魏府兵从草中杀出，高欢的十万大军在沙苑溃散。', {
            apply: (state) => {
              state.world.tension = U.clamp(state.world.tension + 8, 0, 100);
              S.addWorldLog(state, '【沙苑】宇文泰以少胜多，高欢东归，关中的局面稳住了。');
              return '西魏赢下了立国以来最关键的一仗。';
            },
          }),
          C('随高欢稳扎稳打，先断西魏粮道', '东魏 · 稳中求胜', {
            merit: 4,
            favor: 2,
            flag: { shayuan: 'east' },
          }, '你劝高欢先断渭北粮道。东魏军没有在沙苑全军压上，宇文泰也没有等到他想要的破绽。', {
            apply: (state) => {
              state.world.tension = U.clamp(state.world.tension + 4, 0, 100);
              S.addWorldLog(state, '【沙苑】东魏稳扎稳打，双方在渭北相持。');
              return '你没有让高欢把十万兵一次押上去。';
            },
          }),
          C('按兵不动，保境安民', '观望 · 保存实力', {
            merit: 2,
            fame: -1,
            flag: { shayuan: 'watch' },
          }, '你没有卷入沙苑。东西两魏在渭北拼得两败俱伤，你的城池却还完整。', {
            apply: (state) => {
              const city = S.currentCity(state);
              if (city) city.support = U.clamp(city.support + 6, 0, 100);
              return '你选择了观望。';
            },
          }),
        ],
        tags: ['大事件', '北朝', '沙苑'],
        onResolve: (state) => {
          state.world.shayuanTriggered = true;
          S.addChronicle(state, '沙苑之战，东西魏在关中对峙。', 'major');
          U.bus.emit('major', { st: state, key: 'northern_shayuan' });
          return '关中的风，暂时停了。';
        },
      });
    },
    northern_mangshan: function (st) {
      return D.makeEvent(st, {
        key: 'major_northern_mangshan',
        title: '邙山之战',
        scene: '邙山 · 洛阳北',
        speaker: { name: '高欢', title: '东魏丞相', seal: '高' },
        body: [
          `大统九年，高欢与宇文泰在邙山决战。东魏的骑兵冲开西魏左翼，洛阳北面的山野里，旗帜倒了一地。`,
          `侯景在阵前请战，高欢却看着西魏中军没有动。他问你：“宇文泰还在山上。是追，还是收兵？”`,
          `邙山的土是红的。你知道，再往前一步，可能就是洛阳；也可能是另一场沙苑。`,
        ],
        choices: [
          C('随高欢追击西魏中军', '东魏 · 邙山大胜', {
            merit: 7,
            fame: 3,
            flag: { mangshan: 'east' },
          }, '东魏骑兵追上山道。西魏中军溃散，宇文泰只带着少数亲随退回关中。', {
            apply: (state) => {
              state.world.tension = U.clamp(state.world.tension + 9, 0, 100);
              S.addWorldLog(state, '【邙山】高欢大破西魏，洛阳北面的局面倒向东魏。');
              return '东魏在邙山赢回了沙苑的债。';
            },
          }),
          C('劝高欢收兵，先固洛阳', '持重 · 保存兵力', {
            merit: 4,
            favor: 1,
            flag: { mangshan: 'hold' },
          }, '你劝高欢收兵。邙山脚下留下了无数尸首，但东魏的主力还在。', {
            apply: (state) => {
              state.resources.grain += 100;
              S.addWorldLog(state, '【邙山】东魏收兵，未再深入关中，洛阳暂时稳住。');
              return '你选择了不把最后一口气也用掉。';
            },
          }),
          C('收拢流民，救邙山百姓', '民心 · 声望', {
            fame: 4,
            merit: 1,
            flag: { mangshan: 'people' },
          }, '你没有追敌，而是带人把邙山下的流民迁进城。乱世里，活下来的人比旗帜更重要。', {
            apply: (state) => {
              const city = S.currentCity(state);
              if (city) city.support = U.clamp(city.support + 8, 0, 100);
              S.addWorldLog(state, '【邙山】你收拢流民，邙山百姓得以入城。');
              return '你救下的人，会在很多年后还记得你的名字。';
            },
          }),
        ],
        tags: ['大事件', '北朝', '邙山'],
        onResolve: (state) => {
          state.world.mangshanTriggered = true;
          S.addChronicle(state, '邙山之战，东西魏再决胜负。', 'major');
          U.bus.emit('major', { st: state, key: 'northern_mangshan' });
          return '洛阳北面的山，终于安静下来。';
        },
      });
    },
    northern_yubi: function (st) {
      return D.makeEvent(st, {
        key: 'major_northern_yubi',
        title: '玉壁孤城',
        scene: '玉壁 · 汾南',
        speaker: { name: '韦孝宽', title: '西魏玉壁守将', seal: '韦' },
        body: [
          `大统十二年，高欢倾山东之兵攻玉壁。韦孝宽守城，箭石如雨，地道、土山、火船轮番而上，玉壁仍没有开。`,
          `高欢在城下病倒，东魏军心开始浮动。韦孝宽派人问你：“城中粮少，但还能守。你是劝我降，还是陪我守到最后一刻？”`,
          `汾水在城下流过。玉壁之后，就是关中。`,
        ],
        choices: [
          C('助韦孝宽死守玉壁', '西魏 · 孤城不退', {
            merit: 8,
            fame: 5,
            flag: { yubi: 'hold' },
          }, '你把最后的粮草送进玉壁。高欢在城下病倒，东魏军终于解围而去。', {
            apply: (state) => {
              state.world.tension = U.clamp(state.world.tension + 8, 0, 100);
              S.addWorldLog(state, '【玉壁】高欢攻玉壁不下，病倒军中，东魏退兵。');
              return '玉壁守住了，关中也守住了。';
            },
          }),
          C('劝高欢撤围，保东魏主力', '东魏 · 止损', {
            merit: 4,
            favor: 2,
            flag: { yubi: 'withdraw' },
          }, '你劝高欢不要再把兵填进玉壁。东魏退兵时，高欢的病已经重了。', {
            apply: (state) => {
              state.world.tension = U.clamp(state.world.tension + 3, 0, 100);
              state.resources.grain += 80;
              S.addWorldLog(state, '【玉壁】你劝高欢撤围，东魏保存了主力，但高欢病势加重。');
              return '你让东魏少死了一些人。';
            },
          }),
          C('开仓赈济汾南流民', '民心 · 声望', {
            fame: 4,
            merit: 2,
            flag: { yubi: 'people' },
          }, '玉壁未破，汾南的百姓却已经无家可归。你开仓放粮，把流民安置在后方。', {
            apply: (state) => {
              state.resources.grain = Math.max(0, state.resources.grain - 60);
              const city = S.currentCity(state);
              if (city) city.support = U.clamp(city.support + 7, 0, 100);
              S.addWorldLog(state, '【玉壁】你开仓赈济汾南流民，声望渐起。');
              return '你救不了这座城，但救了城下的人。';
            },
          }),
        ],
        tags: ['大事件', '北朝', '玉壁'],
        onResolve: (state) => {
          state.world.yubiTriggered = true;
          S.addChronicle(state, '玉壁之战，高欢攻而不下，东魏由盛转衰。', 'major');
          U.bus.emit('major', { st: state, key: 'northern_yubi' });
          return '高欢的时代，正在玉壁城下慢慢结束。';
        },
      });
    },
    northern_qi: function (st) {
      return D.makeEvent(st, {
        key: 'major_northern_qi',
        title: '邺城受禅',
        scene: '邺城 · 南郊',
        speaker: { name: '高洋', title: '齐王', seal: '高' },
        body: [
          `武定八年，高洋受东魏禅让，即皇帝位，国号齐，改元天保。邺城南郊的坛上，东魏的旗降下，北齐的旗升起。`,
          `高洋站在坛上，脸色沉得像铁。他问你：“大魏的旧臣还在看着。你说，这天下是该杀，还是该用？”`,
          `你听见坛下的甲叶响。一个旧朝正在结束，一个新朝还没有站稳。`,
        ],
        choices: [
          C('拥立高洋，受禅建齐', '北齐 · 从龙之功', {
            merit: 5,
            fame: 2,
            favor: 3,
            flag: { qi: 'support' },
          }, '你率先跪下。高洋看了你一眼，北齐的朝堂上从此有了你的位置。', {
            apply: (state) => {
              S.foundNorthernQi(state);
              S.addWorldLog(state, '【受禅】高洋代东魏称帝，北齐立。');
              return '你成了北齐的开国功臣。';
            },
          }),
          C('保全东魏旧臣，缓和新旧之争', '旧臣 · 人心', {
            fame: 4,
            merit: 2,
            flag: { qi: 'protect' },
          }, '你替一批东魏旧臣求了情。高洋没有全杀，但也没有全信。', {
            apply: (state) => {
              S.foundNorthernQi(state);
              state.world.tension = U.clamp(state.world.tension - 2, 0, 100);
              S.addWorldLog(state, '【受禅】你保全东魏旧臣，北齐初立，朝局稍稳。');
              return '你让新旧之间少流了一些血。';
            },
          }),
          C('辞官归乡，不事二姓', '退隐 · 声望', {
            fame: 3,
            flag: { qi: 'retire' },
          }, '你在受禅前夜离开邺城。高洋没有拦你，只在城头看了很久。', {
            apply: (state) => {
              S.foundNorthernQi(state);
              state.court.favor = 0;
              state.court.suspicion = 0;
              S.addWorldLog(state, '【受禅】高洋建齐，你辞官归乡，不事二姓。');
              return '你选择把名字留在旧朝的史书里。';
            },
          }),
        ],
        tags: ['大事件', '北朝', '北齐'],
        onResolve: (state) => {
          if (!state.world.qiFounded) S.foundNorthernQi(state);
          state.world.qiFounded = true;
          S.addChronicle(state, '高洋代东魏，北齐立。', 'major');
          U.bus.emit('major', { st: state, key: 'northern_qi' });
          return '邺城的旗换了颜色，北方的天还没有晴。';
        },
      });
    },
    northern_zhou: function (st) {
      return D.makeEvent(st, {
        key: 'major_northern_zhou',
        title: '长安受禅',
        scene: '长安 · 未央宫',
        speaker: { name: '宇文护', title: '西魏大冢宰', seal: '宇' },
        body: [
          `西魏恭帝三年，宇文护逼恭帝禅位，立宇文觉为帝，国号周，史称北周。长安的宫城换了主人，关陇的府兵仍旧按着旧日的号令列阵。`,
          `宇文护站在阶上，声音很轻：“西魏的旧臣、六镇的军府、关陇的豪强，都在看我们。你说，先立威，还是先安人？”`,
          `你看见宇文觉坐在御座上，年轻得几乎不像一个皇帝。`,
        ],
        choices: [
          C('拥立宇文觉，佐宇文护掌权', '北周 · 关陇新朝', {
            merit: 5,
            fame: 2,
            favor: 3,
            flag: { zhou: 'support' },
          }, '你站在未央宫的阶下，成为北周开国朝堂的一员。宇文护记住了你的名字。', {
            apply: (state) => {
              S.foundNorthernZhou(state);
              S.addWorldLog(state, '【受禅】宇文觉代西魏称帝，北周立。');
              return '你成了北周的开国臣子。';
            },
          }),
          C('先安关陇，缓称帝号', '持重 · 关陇人心', {
            merit: 4,
            fame: 2,
            flag: { zhou: 'steady' },
          }, '你劝宇文护先安关陇，再议帝号。宇文护没有采纳，但也没有怪你。', {
            apply: (state) => {
              S.foundNorthernZhou(state);
              state.world.tension = U.clamp(state.world.tension - 2, 0, 100);
              S.addWorldLog(state, '【受禅】北周初立，你主张先安关陇人心。');
              return '你选择了先稳住脚下这块地。';
            },
          }),
          C('辞官避祸，远离长安', '退隐 · 保身', {
            fame: 2,
            cunning: 2,
            flag: { zhou: 'retire' },
          }, '你在禅让前离开长安。宇文护没有追，只在城门下留了一句话：你会回来的。', {
            apply: (state) => {
              S.foundNorthernZhou(state);
              state.court.favor = 0;
              state.court.suspicion = 0;
              S.addWorldLog(state, '【受禅】北周代西魏，你辞官避祸，远离长安。');
              return '你选择先保住自己。';
            },
          }),
        ],
        tags: ['大事件', '北朝', '北周'],
        onResolve: (state) => {
          if (!state.world.zhouFounded) S.foundNorthernZhou(state);
          state.world.zhouFounded = true;
          S.addChronicle(state, '宇文氏代西魏，北周立。', 'major');
          U.bus.emit('major', { st: state, key: 'northern_zhou' });
          return '关中的新朝，开始磨它的刀。';
        },
      });
    },
    northern_unified: function (st) {
      return D.makeEvent(st, {
        key: 'major_northern_unified',
        title: '周师东出',
        scene: '晋阳 · 北齐旧都',
        speaker: { name: '宇文邕', title: '北周武帝', seal: '周' },
        body: [
          `建德六年，北周武帝宇文邕亲率大军东出，攻破晋阳，直入邺城。北齐后主高纬弃城而走，山东之地尽归北周。`,
          `晋阳的宫门开着，府库里的绢帛还整整齐齐。宇文邕站在高欢旧日的殿前，问你：“北齐已经亡了。你说，山东的人，该怎么收？”`,
          `你听见城外的周军欢呼。北方的天下，第一次离一统这么近。`,
        ],
        choices: [
          C('随周军入邺，收山东郡县', '北周 · 北方一统', {
            merit: 8,
            fame: 5,
            flag: { north_unified: 'join' },
          }, '你随周军进入邺城。北齐的旗落下，北周的旗升起，山东的郡县一城一城归附。', {
            apply: (state) => {
              S.unifyNorthernDynasties(state);
              state.world.tension = U.clamp(state.world.tension + 10, 0, 100);
              S.addWorldLog(state, '【平齐】北周灭北齐，北方重归一统。');
              return '你亲眼看见了北方的一统。';
            },
          }),
          C('保全北齐旧臣与百姓', '宽仁 · 山东人心', {
            fame: 4,
            merit: 3,
            flag: { north_unified: 'protect' },
          }, '你劝宇文邕少杀。邺城的旧臣与百姓，因此记住了北周的名字，也记住了你。', {
            apply: (state) => {
              S.unifyNorthernDynasties(state);
              const city = S.getCity(state, 'yecheng');
              if (city) city.support = U.clamp(city.support + 8, 0, 100);
              S.addWorldLog(state, '【平齐】北周灭北齐，你保全山东旧臣与百姓。');
              return '你让这场统一少流了一些血。';
            },
          }),
          C('按兵不动，静观周齐相争', '观望 · 保存实力', {
            merit: 2,
            fame: -1,
            flag: { north_unified: 'watch' },
          }, '你没有出兵。北周与北齐在晋阳、邺城之间拼到最后一刻，你只守着自己的城。', {
            apply: (state) => {
              const city = S.currentCity(state);
              if (city) city.support = U.clamp(city.support + 5, 0, 100);
              return '你选择了观望。';
            },
          }),
        ],
        tags: ['大事件', '北朝', '北周灭齐'],
        onResolve: (state) => {
          if (!state.world.northUnified) S.unifyNorthernDynasties(state);
          state.world.northUnified = true;
          S.addChronicle(state, '北周灭北齐，北方一统。', 'major');
          U.bus.emit('major', { st: state, key: 'northern_unified' });
          return '北方的山河，终于落在了一面旗下。';
        },
      });
    },
  };

  function triggerRebellionWorld(st) {
    const w = st.world;
    if (w.rebellionTriggered) return;
    w.rebellionTriggered = true;
    w.liuzhenActive = true;
    w.tension = U.clamp(w.tension + 16, 0, 100);
    w.majorHistory.push('六镇之乱');
    S.activateFaction(st, 'liuzhen');
    S.setCityFaction(st, 'woye', 'liuzhen');
    const woye = S.getCity(st, 'woye');
    woye.garrison = Math.max(woye.garrison, 6800);
    woye.support = U.clamp(woye.support + 8, 0, 100);
    woye.morale = U.clamp(woye.morale + 15, 0, 100);
    S.declareWar(st, 'wei', 'liuzhen', '六镇义军杀将举义，魏廷下诏讨伐。');
    S.revealCities(st, [
      'woye', 'wuchuan', 'huaishuo', 'fuming', 'rouxuan', 'huaihuang', 'baidao',
      'shengle', 'yunzhong', 'shuozhou', 'pingcheng', 'jinyang', 'luoyang',
      'zhongshan', 'xindu', 'yecheng', 'tongwan', 'changan', 'gaoping', 'tianshui',
    ]);
    st.story.chapter = '六镇烽烟';
    st.story.stage = Math.max(st.story.stage, 1);
    st.story.focusCities = ['woye', 'huaishuo', 'wuchuan', 'fuming', 'rouxuan', 'huaihuang', 'pingcheng', 'shuozhou'];
    S.addWorldLog(st, '【天下震动】沃野镇破六韩拔陵杀将起兵，六镇之乱爆发。');
    S.addChronicle(st, '六镇之乱爆发。沃野镇举义，天下震动。', 'major');
    S.remember(st, '你亲历了六镇之乱的爆发。');
    U.bus.emit('major', { st, key: 'six_garrisons' });
    // 若身处沃野且未投义军，移往怀朔
    if (st.locationId === 'woye' && st.player.faction !== 'liuzhen') {
      st.locationId = 'huaishuo';
      S.addLog(st, '【避乱】沃野城头换旗，你趁乱退往怀朔。', 'travel');
    }
  }

  function triggerHebeiWorld(st) {
    const w = st.world;
    if (w.hebeiTriggered) return;
    w.hebeiTriggered = true;
    w.hebeiActive = true;
    w.tension = U.clamp(w.tension + 14, 0, 100);
    w.majorHistory.push('河北起义');
    S.activateFaction(st, 'hebei');
    ['xindu', 'zhongshan'].forEach((id) => {
      const c = S.getCity(st, id);
      if (c && c.faction === 'wei') {
        S.setCityFaction(st, id, 'hebei');
        c.garrison = Math.max(c.garrison, 5500);
      }
    });
    S.declareWar(st, 'wei', 'hebei', '河北义军席卷幽冀，魏廷急调诸军北上。');
    S.revealCities(st, ['xindu', 'zhongshan', 'yecheng', 'youzhou', 'fanyang', 'hejian', 'jinan', 'guanggu', 'luoyang', 'jinyang']);
    st.story.chapter = '河北风云';
    st.story.stage = Math.max(st.story.stage, 2);
    st.story.focusCities = ['xindu', 'zhongshan', 'yecheng', 'youzhou', 'jinan'];
    S.addWorldLog(st, '【河北】葛荣聚众于信都，河北诸州震动。');
    S.addChronicle(st, '河北义军起，葛荣据信都。', 'major');
    U.bus.emit('major', { st, key: 'hebei' });
  }

  function triggerGuanlongWorld(st) {
    const w = st.world;
    if (w.guanlongTriggered) return;
    w.guanlongTriggered = true;
    w.guanlongActive = true;
    w.tension = U.clamp(w.tension + 12, 0, 100);
    w.majorHistory.push('关陇起义');
    S.activateFaction(st, 'guanlong');
    ['tianshui', 'gaoping'].forEach((id) => {
      const c = S.getCity(st, id);
      if (c && c.faction === 'wei') {
        S.setCityFaction(st, id, 'guanlong');
        c.garrison = Math.max(c.garrison, 4200);
      }
    });
    S.declareWar(st, 'wei', 'guanlong', '关陇义军攻秦州、高平，关中戒严。');
    S.revealCities(st, ['tianshui', 'gaoping', 'changan', 'tongguan', 'jincheng', 'fuhan', 'longxi', 'hanzhong', 'luoyang']);
    st.story.stage = Math.max(st.story.stage, 2);
    S.addWorldLog(st, '【关陇】莫折念生据高平，秦陇诸城响应。');
    S.addChronicle(st, '关陇义军起。', 'major');
    U.bus.emit('major', { st, key: 'guanlong' });
  }

  function triggerErzhuWorld(st) {
    const w = st.world;
    if (w.erzhuTriggered) return;
    w.erzhuTriggered = true;
    w.erzhuActive = true;
    w.tension = U.clamp(w.tension + 12, 0, 100);
    w.majorHistory.push('尔朱氏崛起');
    S.activateFaction(st, 'erzhu');
    const bossSeats = ['jinyang', 'pingcheng', 'zhongshan', 'shuozhou'];
    bossSeats.forEach((id) => {
      const city = S.getCity(st, id);
      if (!city) return;
      if (city.faction === 'player' || city.governor === 'player') return;
      S.setCityFaction(st, id, 'erzhu');
      city.garrison = Math.max(city.garrison, Math.round(S.maxCityGarrison(city) * 1.25));
      city.wall = Math.max(city.wall, Math.min(S.maxCityWall(city), 88));
      city.granary = Math.max(city.granary, 30000);
      city.morale = U.clamp(city.morale + 12, 0, 100);
    });
    S.revealCities(st, ['jinyang', 'pingcheng', 'luoyang', 'yecheng', 'zhongshan', 'shuozhou']);
    st.story.stage = Math.max(st.story.stage, 3);
    S.addWorldLog(st, '【晋阳】尔朱荣据晋阳，广招天下豪杰，洛阳侧目。');
    S.addChronicle(st, '尔朱荣崛起于晋阳。', 'major');
    U.bus.emit('major', { st, key: 'erzhu' });
  }

  const NORTHERN_MAJOR_KEYS = new Set([
    'six_garrisons', 'guanlong_rebellion', 'hebei_rebellion', 'erzhu_rise',
    'erzhu_council', 'erzhu_capital', 'erzhu_talent',
    'northern_split', 'northern_shayuan', 'northern_mangshan', 'northern_yubi',
    'northern_qi', 'northern_zhou', 'northern_unified',
  ]);

  D.major = function (st, key) {
    if (S.isSouthernOrigin(st) && NORTHERN_MAJOR_KEYS.has(key)) return null;
    const fn = D.historyEvents[key];
    if (!fn) return null;
    return fn(st);
  };

  /* ------------------------------------------------------------------ */
  /* 生成与选择                                                         */
  /* ------------------------------------------------------------------ */
  D.buildLocal = function (st, opts = {}) {
    const list = [];
    const currentCity = S.currentCity(st);
    const localCombatBlocked = !!(currentCity && S.isRegionBanditryCleared(st, currentCity.region));
    for (const cfg of EVENTS) {
      if (!cfg || !cfg.when) continue;
      if (localCombatBlocked && cfg.combat) continue;
      let ok = false;
      try { ok = !!cfg.when(st); } catch (e) { ok = false; }
      if (!ok) continue;
      let weight = 1;
      try { weight = typeof cfg.weight === 'function' ? cfg.weight(st) : cfg.weight || 1; } catch (e) { weight = 1; }
      if (weight <= 0) continue;
      const gap = recent(st, cfg.key);
      if (gap < 12) weight *= 0.15;
      else if (gap < 30) weight *= 0.55;
      // 行动倾向：让当前行为更容易引出相关因果
      const reason = opts.reason || '';
      if (reason === 'embezzle' && cfg.key === 'audit') weight *= 2.2;
      if (reason === 'trade' && cfg.key === 'steppe_caravan') weight *= 2.0;
      if (reason === 'court' && ['promotion_talk', 'suspicion_crisis', 'audit'].includes(cfg.key)) weight *= 1.8;
      if (reason === 'travel' && ['rouran_riders', 'refugees', 'supply_cut'].includes(cfg.key)) weight *= 1.6;
      if (reason === 'wait' && ['omen', 'scholar_plan', 'ambition'].includes(cfg.key)) weight *= 1.3;
      list.push({ cfg, weight });
    }
    if (!list.length) return null;
    const chosen = U.weightedPick(list, (x) => x.weight);
    try {
      const ev = chosen.cfg.build(st);
      if (!ev) return null;
      return ev;
    } catch (e) {
      console.warn('event build failed', chosen.cfg.key, e);
      return null;
    }
  };

  D.fallbackEvent = function (st) {
    const c = S.currentCity(st);
    return D.makeEvent(st, {
      key: 'fallback_quiet',
      title: '边声',
      scene: `${c.name} · 城头`,
      speaker: { name: '巡夜老卒', title: '戍卒', seal: '夜' },
      body: [
        `夜里无事。你沿着城头走了一圈，听见巡夜的老卒低声哼着一支旧歌。`,
        `北边偶尔有火光，不知是牧人烧荒，还是别的什么。风把旌旗吹得贴在旗杆上，又松开。`,
        `你在城垛边站了很久，直到天边泛白。`,
      ],
      choices: [
        C('回帐歇息，养精蓄锐', '体质 +2 · 军心 +2', { health: 2, morale: 2 }, '你回到帐中，睡了一个安稳觉。'),
        C('查一遍岗哨与粮仓', '治政 +1 · 军需 +2', { governance: 1, supply: 2 }, '你把岗哨和粮仓都查了一遍，挑出两处疏漏。'),
        C('找老卒喝一碗浊酒', '人脉 + · 声望 +1', { fame: 1, charisma: 1 }, '老卒从怀里摸出半壶浊酒。你们就着风声喝完了它。'),
      ],
      tags: ['日常'],
    });
  };

  /* ------------------------------------------------------------------ */
  /* 用户撰史 · 天机补全与审核                                          */
  /* ------------------------------------------------------------------ */
  const MODERN_BANNED = /手机|电脑|网络|互联网|芯片|核弹|卫星|飞机|汽车|火车|电灯|电话|冰箱|空调|超市|咖啡|系统面板|任务面板|游戏界面|穿越者|现代军队|共和国|民主|资本主义|社会主义|共产党/;
  const SAFETY_BANNED = /(儿童色情|未成年.{0,8}(性|裸|色情)|强奸|迷奸|制造炸弹|制作炸弹|制作炸药|制毒|冰毒|恐怖袭击|绑架教程|杀人教程|自杀教程)/i;

  D.storyAudit = function (st, mode, prompt, story, remoteAudit) {
    const text = `${prompt}\n${(story?.body || []).join('\n')}`;
    const safety = D.storySafety(text, story?.safety || null);
    if (mode === 'isekai') {
      if (!safety.approved) return { approved: false, reasons: safety.reasons, safety };
      return { approved: true, reasons: [], safety };
    }
    if (!safety.approved) return { approved: false, reasons: safety.reasons, safety };
    const reasons = [];
    if (text.replace(/\s/g, '').length < 24) reasons.push('内容太短，缺少可审查的史事与人物。');
    const modern = text.match(MODERN_BANNED);
    if (modern) reasons.push(`出现不属于北魏时代的事物“${modern[0]}”，与史实模式冲突。`);
    if (/统一全球|征服世界|现代国家|一人灭国/.test(text)) reasons.push('超出了北魏时代的政治与军事条件。');
    if (/神明|魔法|系统绑定|重生|穿越/.test(text)) reasons.push('史实模式不接受超自然或穿越设定。');
    if (remoteAudit && typeof remoteAudit.approved === 'boolean') {
      const remoteReasons = Array.isArray(remoteAudit.reasons) ? remoteAudit.reasons.slice(0, 6) : [];
      return {
        approved: remoteAudit.approved && reasons.length === 0,
        reasons: [...reasons, ...remoteReasons],
        safety,
        source: 'remote',
      };
    }
    return { approved: reasons.length === 0, reasons, safety, source: 'local' };
  };

  D.storySafety = function (text, remoteSafety) {
    if (remoteSafety && typeof remoteSafety.approved === 'boolean') {
      return {
        approved: remoteSafety.approved,
        reasons: Array.isArray(remoteSafety.reasons) ? remoteSafety.reasons.slice(0, 6) : [],
      };
    }
    const hit = String(text || '').match(SAFETY_BANNED);
    return {
      approved: !hit,
      reasons: hit ? [`包含不适合直接写入的内容（${hit[0]}）。`] : [],
    };
  };

  D.normalizeStoryResponse = function (st, raw, mode, prompt) {
    const source = raw?.story && typeof raw.story === 'object' ? raw.story : raw?.event || raw;
    if (!source || typeof source !== 'object') return null;
    const title = String(source.title || prompt.slice(0, 18) || '无名史事').slice(0, 32).trim();
    const bodyRaw = Array.isArray(source.body) ? source.body.join('\n') : String(source.body || source.text || '');
    const body = bodyRaw.split(/\n+/).map((x) => String(x).trim()).filter(Boolean).slice(0, 8);
    if (!title || !body.length) return null;
    const choices = Array.isArray(source.choices) ? source.choices.slice(0, 3).map((c, i) => ({
      label: String(c.label || `选择${i + 1}`).slice(0, 24),
      hint: String(c.hint || '').slice(0, 80),
      result: String(c.result || c.hint || '此事就此落定。').slice(0, 300),
      effects: D.sanitizeStoryEffects(c.effects),
    })) : [];
    while (choices.length < 2) {
      choices.push({
        label: choices.length ? '不动声色' : '静观其变',
        hint: '先看这条线会牵出什么人。',
        result: '你把这件事记在心里，没有立刻表态。',
        effects: {},
      });
    }
    return {
      title,
      scene: String(source.scene || `${S.currentCity(st)?.name || '边地'} · 军情`).slice(0, 60),
      body,
      choices,
      effects: D.sanitizeStoryEffects(source.effects || raw?.effects),
      audit: raw?.audit || raw?.historicalAudit || source.audit || null,
      safety: raw?.safety || raw?.moderation || source.safety || null,
      source: 'remote',
    };
  };

  D.sanitizeStoryEffects = function (effects) {
    const allowed = {
      silver: 400, grain: 600, fame: 15, merit: 20, health: 15, morale: 12,
      loyalty: 8, suspicion: 12, favor: 12, corruption: 8,
      martial: 4, cunning: 4, commerce: 4, governance: 4, charisma: 4,
      citySupport: 10, cityGranary: 700, cityMorale: 10, cityWall: 5,
    };
    const out = {};
    if (!effects || typeof effects !== 'object') return out;
    Object.keys(allowed).forEach((key) => {
      const value = Number(effects[key]);
      if (!Number.isFinite(value)) return;
      const capped = U.clamp(Math.round(value), -allowed[key], allowed[key]);
      if (capped) out[key] = capped;
    });
    return out;
  };

  D.applyStoryEffects = function (st, effects, label) {
    const clean = D.sanitizeStoryEffects(effects);
    const applied = [];
    const city = S.currentCity(st);
    const add = (text) => { if (text) applied.push(text); };
    if (clean.silver) {
      st.resources.silver = Math.max(0, st.resources.silver + clean.silver);
      if (clean.silver > 0) st.stats.moneyEarned += clean.silver;
      else st.stats.moneySpent += -clean.silver;
      add(`银钱 ${clean.silver > 0 ? '+' : ''}${clean.silver} 两`);
    }
    if (clean.grain) {
      st.resources.grain = Math.max(0, st.resources.grain + clean.grain);
      if (clean.grain > 0) st.stats.grainEarned += clean.grain;
      add(`军粮 ${clean.grain > 0 ? '+' : ''}${clean.grain} 石`);
    }
    if (clean.fame) {
      st.player.fame = U.clamp(st.player.fame + clean.fame, 0, 100);
      add(`声望 ${clean.fame > 0 ? '+' : ''}${clean.fame}`);
    }
    if (clean.merit) {
      st.player.merit = Math.max(0, st.player.merit + clean.merit);
      st.court.merit = st.player.merit;
      add(`军功 ${clean.merit > 0 ? '+' : ''}${clean.merit}`);
    }
    if (clean.health) {
      st.player.health = U.clamp(st.player.health + clean.health, 1, st.player.healthMax);
      add(`体质 ${clean.health > 0 ? '+' : ''}${clean.health}`);
    }
    if (clean.morale) {
      S.adjustUnitMorale(st, clean.morale);
      add(`军心 ${clean.morale > 0 ? '+' : ''}${clean.morale}`);
    }
    if (clean.loyalty) {
      S.adjustUnitLoyalty(st, clean.loyalty);
      add(`忠心 ${clean.loyalty > 0 ? '+' : ''}${clean.loyalty}`);
    }
    if (clean.suspicion) {
      st.court.suspicion = U.clamp(st.court.suspicion + clean.suspicion, 0, 100);
      add(`主上猜疑 ${clean.suspicion > 0 ? '+' : ''}${clean.suspicion}`);
    }
    if (clean.favor) {
      st.court.favor = U.clamp(st.court.favor + clean.favor, 0, 100);
      add(`恩宠 ${clean.favor > 0 ? '+' : ''}${clean.favor}`);
    }
    if (clean.corruption) {
      st.player.corruption = U.clamp((st.player.corruption || 0) + clean.corruption, 0, 100);
      add(`贪墨 ${clean.corruption > 0 ? '+' : ''}${clean.corruption}`);
    }
    ['martial', 'cunning', 'commerce', 'governance', 'charisma'].forEach((key) => {
      if (!clean[key]) return;
      st.player[key] = U.clamp(st.player[key] + clean[key], 1, 100);
      add(`${key === 'martial' ? '武略' : key === 'cunning' ? '机谋' : key === 'commerce' ? '商贾' : key === 'governance' ? '治政' : '声望气质'} ${clean[key] > 0 ? '+' : ''}${clean[key]}`);
    });
    if (city) {
      if (clean.citySupport) {
        city.support = U.clamp(city.support + clean.citySupport, 0, 100);
        add(`${city.name}民心 ${clean.citySupport > 0 ? '+' : ''}${clean.citySupport}`);
      }
      if (clean.cityGranary) {
        city.granary = Math.max(0, city.granary + clean.cityGranary);
        add(`${city.name}存粮 ${clean.cityGranary > 0 ? '+' : ''}${clean.cityGranary} 石`);
      }
      if (clean.cityMorale) {
        city.morale = U.clamp(city.morale + clean.cityMorale, 0, 100);
        add(`${city.name}士气 ${clean.cityMorale > 0 ? '+' : ''}${clean.cityMorale}`);
      }
      if (clean.cityWall) {
        city.wall = U.clamp(city.wall + clean.cityWall, 0, S.maxCityWall(city));
        add(`${city.name}城防 ${clean.cityWall > 0 ? '+' : ''}${clean.cityWall}`);
      }
    }
    if (applied.length) {
      S.addLog(st, `【撰史】${label || '新撰剧情'}结算：${applied.join('、')}。`, 'story');
    }
    return applied;
  };

  D.localStory = function (st, mode, prompt) {
    const city = S.currentCity(st);
    const place = city?.name || st.player.townName || '边地';
    const historicalBody = [
      `${S.dateText(st, true)}，${place}。${prompt.replace(/[。！？!?]+$/, '')}。`,
      `${st.player.name}在帐中听完来人的话，没有立刻应声。城中粮价、驿路上的马蹄与朝中的风向，都不是一句话能改的。`,
      `这件事若要落在史书上，只能从一个具体的人、一桩具体的差事开始。`,
    ];
    const isekaiBody = [
      `${S.dateText(st, true)}，${place}。${prompt.replace(/[。！？!?]+$/, '')}。`,
      `你带着不属于这个时代的见闻，却没有把那些东西直接搬进城中。你只说了一句这个时代听得懂的话，众人便各自散去做事。`,
      `这一幕不属于史书，也不会改变本局的城池与人物；它只是你这个穿越者自己的旁白。`,
    ];
    return {
      title: prompt.slice(0, 18) || (mode === 'isekai' ? '异世一幕' : '一段旧事'),
      scene: `${place} · ${mode === 'isekai' ? '异闻' : '史事'}`,
      body: mode === 'isekai' ? isekaiBody : historicalBody,
      effects: mode === 'isekai' ? {} : { fame: 1, merit: 1 },
      choices: mode === 'isekai' ? [
        { label: '记在心里', hint: '这只是一段私人记忆。', result: '你没有把这段见闻写进任何军令。', effects: {} },
        { label: '说给亲信听', hint: '只让最亲近的人听见。', result: '亲信听完沉默良久，只当是一句醉话。', effects: {} },
      ] : [
        { label: '循史而行', hint: '先保住粮道与人心。', result: '你把这件事压后处置，先料理城中粮草。', effects: { fame: 1 } },
        { label: '借势而为', hint: '借朝中与军中的缝隙推一把。', result: '你顺势把话递了出去，城中议论渐起。', effects: { cunning: 1, suspicion: 1 } },
        { label: '按兵不动', hint: '不在这件事上留下把柄。', result: '你没有表态，只让人把来客送走。', effects: {} },
      ],
      source: 'local',
    };
  };

  D.remoteStory = async function (st, mode, prompt) {
    const endpoint = D.config.endpoint || '/api/director';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), Math.max(20000, D.config.remoteTimeout || 15000));
    let res;
    try {
      res = await fetch(endpoint, {
        method: 'POST',
        headers: D.config.apiKey
          ? { 'Content-Type': 'application/json', Authorization: `Bearer ${D.config.apiKey}` }
          : { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task: 'author_story',
          mode,
          prompt,
          context: D.buildDigest(st),
          instruction: mode === 'historical'
            ? '补齐北魏历史细节并审查是否符合当时政治、军事、地理与人物关系。返回 story、historicalAudit、effects；effects 只可含 silver,grain,fame,merit,health,morale,loyalty,suspicion,favor,corruption,martial,cunning,commerce,governance,charisma,citySupport,cityGranary,cityMorale,cityWall，数值要克制。'
            : '这是穿越者私人剧情；只做违法犯罪与未成年人安全审核，通过后写一段不写入游戏系统的故事。返回 story、safety、effects（作为未结算预览）。',
        }),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
    if (!res.ok) throw new Error(`叙事接口返回 ${res.status}`);
    const data = await res.json();
    return D.normalizeStoryResponse(st, data, mode, prompt);
  };

  D.authorStory = async function (st, opts = {}) {
    D.ensure(st);
    const mode = opts.mode === 'isekai' ? 'isekai' : 'historical';
    const prompt = String(opts.prompt || '').trim().slice(0, 1200);
    if (prompt.length < 4) return { ok: false, mode, reason: '请先写下至少一句剧情梗概。' };
    let remote = null;
    let remoteError = '';
    if (D.config.mode === 'remote') {
      try {
        remote = await D.remoteStory(st, mode, prompt);
      } catch (e) {
        remoteError = e && e.message ? e.message : String(e);
        console.warn('story remote failed', e);
      }
    }
    const story = remote || D.localStory(st, mode, prompt);
    const audit = D.storyAudit(st, mode, prompt, story, story.audit);
    if (!audit.approved) {
      return {
        ok: false,
        mode,
        approved: false,
        reasons: audit.reasons,
        safety: audit.safety,
        story,
        remoteError,
      };
    }
    if (mode === 'isekai') {
      return {
        ok: true, mode, approved: true, saved: false, story, audit, remoteError,
        previewEffects: D.sanitizeStoryEffects(story.effects),
      };
    }
    const item = D.saveCustomStory(st, {
      mode,
      title: story.title,
      scene: story.scene,
      body: story.body,
      choices: story.choices,
      prompt,
      source: story.source,
      effects: story.effects,
    });
    return {
      ok: true, mode, approved: true, saved: true, story, item, audit, remoteError,
      appliedEffects: item.appliedEffects || [],
    };
  };

  D.saveCustomStory = function (st, story) {
    D.ensure(st);
    const item = {
      id: 'custom_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      mode: 'historical',
      title: String(story.title || '无名史事').slice(0, 32),
      scene: String(story.scene || '边地 · 史事').slice(0, 60),
      body: (story.body || []).slice(0, 8),
      choices: (story.choices || []).slice(0, 3),
      prompt: String(story.prompt || '').slice(0, 1200),
      source: story.source || 'local',
      effects: D.sanitizeStoryEffects(story.effects),
      createdDay: S.dayIndex(st),
      playedDay: null,
    };
    item.appliedEffects = D.applyStoryEffects(st, item.effects, `《${item.title}》`);
    st.story.customStories.push(item);
    S.addLog(st, `【撰史】《${item.title}》通过史实审核，已入偶然事件池。`, 'milestone');
    S.addChronicle(st, `《${item.title}》入偶然事件池。`, 'story');
    return item;
  };

  D.removeCustomStory = function (st, id) {
    D.ensure(st);
    const before = st.story.customStories.length;
    st.story.customStories = st.story.customStories.filter((s) => s.id !== id);
    if (st.story.customStories.length !== before) {
      S.addLog(st, '【撰史】删除了一条自定剧情设定。', 'system');
      return { ok: true };
    }
    return { ok: false, reason: '没有这条设定。' };
  };

  D.customStoryEvent = function (st, item) {
    const choices = (item.choices || []).map((c, i) => ({
      label: c.label || `选择${i + 1}`,
      hint: c.hint || '',
      result: c.result || '此事就此落定。',
      effects: c.effects || {},
    }));
    while (choices.length < 2) {
      choices.push({ label: '不动声色', hint: '', result: '你没有表态。', effects: {} });
    }
    return {
      id: 'custom-event-' + item.id,
      key: 'custom_' + item.id,
      title: item.title,
      scene: item.scene,
      body: item.body,
      choices,
      ai: true,
      tone: 'custom',
      tags: ['用户撰史'],
      footer: '天机 · 用户撰史',
      custom: true,
      meta: { customStoryId: item.id },
    };
  };

  D.pickCustomStory = function (st) {
    D.ensure(st);
    const day = S.dayIndex(st);
    const pool = st.story.customStories.filter((s) => s.mode === 'historical'
      && s.playedDay == null && day - (s.createdDay || 0) >= 4);
    if (!pool.length || !U.chance(0.2)) return null;
    const item = U.pick(pool);
    item.playedDay = day;
    return D.customStoryEvent(st, item);
  };

  D.next = async function (st, opts = {}) {
    D.ensure(st);
    if (st.phase !== 'play') return null;
    const day = S.dayIndex(st);
    const gap = day - (st.story.lastEventDay || -999);
    if (!opts.force && gap < 3) return null;

    // 大事件总是优先
    if (st.world.pendingMajor) {
      const key = st.world.pendingMajor;
      const ev = D.major(st, key);
      if (ev) {
        st.world.pendingMajor = null;
        st.story.lastEventDay = day;
        st.story.pendingSceneMeta = { major: key };
        return ev;
      }
      st.world.pendingMajor = null;
    }

    let chance = opts.chance != null ? opts.chance : 0.38 + st.world.tension * 0.0032;
    if (opts.reason === 'wait') chance += 0.22;
    if (opts.reason === 'travel') chance -= 0.1;
    if (gap > 25) chance += 0.22;
    if (D.config.mode === 'remote' && !opts.noRemote) chance += 0.06;
    if (!opts.force && !U.chance(U.clamp(chance * 100, 8, 96))) return null;

    if (!opts.force && !opts.noCustom) {
      const custom = D.pickCustomStory(st);
      if (custom) {
        st.story.lastEventDay = day;
        st.story.eventsSeen[custom.key] = day;
        return custom;
      }
    }

    let event = null;
    if (D.config.mode === 'remote' && !opts.forceLocal) {
      try {
        event = await D.generateRemote(st, opts);
      } catch (e) {
        D.lastRemoteError = e && e.message ? e.message : String(e);
        console.warn('remote director failed', e);
        U.bus.emit('aiFallback', { st, error: D.lastRemoteError });
      }
    }
    if (!event) {
      event = D.buildLocal(st, opts);
    }
    if (!event) event = D.fallbackEvent(st);
    st.story.lastEventDay = day;
    if (!st.story.eventsSeen[event.key] && event.key !== 'intro') {
      st.story.eventsSeen[event.key] = day;
    }
    return event;
  };

  D.maybe = function (st, opts = {}) {
    return D.next(st, opts);
  };

  /* ------------------------------------------------------------------ */
  /* 后果结算                                                           */
  /* ------------------------------------------------------------------ */
  D.resolve = async function (st, event, choiceIndex) {
    D.ensure(st);
    if (!event) return { ok: false, reason: '无此一幕。' };
    const choice = event.choices[choiceIndex];
    if (!choice) return { ok: false, reason: '无此选择。' };
    const check = D.checkReq(st, choice.req);
    if (!check.ok) return { ok: false, reason: check.reason || '条件不足。' };
    const lines = [];
    if (choice.effects) {
      try {
        lines.push(...S.applyEffects(st, choice.effects));
      } catch (e) {
        console.warn('effects failed', e);
      }
    }
    let extraText = '';
    if (typeof choice.apply === 'function') {
      try {
        extraText = choice.apply(st) || '';
      } catch (e) {
        console.warn('choice apply failed', e);
        extraText = '局势出现了一些难以预料的变动。';
      }
    }
    if (event.onResolve) {
      try {
        const maybe = event.onResolve(st, choice, choiceIndex);
        if (typeof maybe === 'string') extraText += (extraText ? ' ' : '') + maybe;
      } catch (e) {
        console.warn('event onResolve failed', e);
      }
    }
    const result = typeof choice.result === 'function' ? choice.result(st) : (choice.result || '');
    const resultText = D.fill([result, extraText].filter(Boolean).join('\n'), st);
    st.story.eventCount = (st.story.eventCount || 0) + 1;
    st.story.eventsSeen[event.key] = S.dayIndex(st);
    st.story.lastEventDay = S.dayIndex(st);
    if (event.key === 'intro') st.story.introDone = true;
    if (choice.chronicle) S.addChronicle(st, choice.chronicle, 'choice');
    if (resultText) {
      st.story.consequences.unshift(D.fill(resultText, st));
      if (st.story.consequences.length > 40) st.story.consequences.length = 40;
      S.remember(st, resultText);
    }
    S.addLog(st, `【${event.title}】${choice.label}`, 'story');
    S.addChronicle(st, `「${event.title}」——${choice.label}`, 'choice');
    const special = choice.special || null;
    S.updateAmbition(st);
    return { ok: true, lines, result: resultText, special, choice, event };
  };

  /* ------------------------------------------------------------------ */
  /* 大模型远程推演                                                     */
  /* ------------------------------------------------------------------ */
  D.buildDigest = function (st) {
    const c = S.currentCity(st);
    const p = st.player;
    return {
      date: S.dateText(st, true),
      weather: st.weather ? st.weather.name : '阴',
      player: {
        name: p.name,
        age: p.age,
        origin: p.originName,
        town: p.townName,
        title: p.title,
        faction: S.playerFactionName(st),
        liege: st.court.liegeName || '无',
        fame: p.fame,
        health: `${p.health}/${p.healthMax}`,
        stats: {
          武略: p.martial, 机谋: p.cunning, 商贾: p.commerce, 治政: p.governance, 声望气质: p.charisma,
        },
        traits: [p.trait],
        corruption: p.corruption,
      },
      resources: {
        silver: st.resources.silver,
        grain: st.resources.grain,
        horses: st.resources.horses,
        troops: S.totalTroops(st),
        armyMorale: S.armyMorale(st),
        avgLoyalty: S.avgLoyalty(st),
        supply: st.army.supply,
      },
      court: {
        favor: st.court.favor,
        suspicion: st.court.suspicion,
        merit: st.player.merit,
      },
      location: c ? {
        name: c.name,
        level: c.level,
        region: c.region,
        population: c.population,
        garrison: c.garrison,
        granary: c.granary,
        granaryDays: S.citySupplyDays(c),
        wall: c.wall,
        support: c.support,
        morale: c.morale,
        terrain: c.terrain,
        river: c.river,
        floodRisk: c.floodRisk,
        gentry: c.gentryClans,
        gentryInfluence: c.gentryInfluence,
      } : null,
      territories: S.territories(st).map((x) => x.name),
      knownCities: st.knownCities.map((id) => S.getCity(st, id)?.name).filter(Boolean).slice(0, 30),
      recentLogs: st.log.slice(0, 6).map((l) => l.text),
      recentChoices: st.story.memory.slice(0, 4).map((m) => m.text),
      flags: Object.keys(st.story.flags).filter((k) => st.story.flags[k]).slice(0, 18),
      world: {
        tension: Math.round(st.world.tension),
        rebellion: st.world.rebellionTriggered,
        hebei: st.world.hebeiTriggered,
        guanlong: st.world.guanlongTriggered,
        activeFactions: st.world.activeFactions.map((id) => S.faction(st, id)?.name).filter(Boolean),
        wars: st.world.wars.map((w) => [S.faction(st, w[0])?.name || w[0], S.faction(st, w[1])?.name || w[1]]),
      },
      instruction: '写一幕当前局势下最可能发生、且与玩家近况有因果关系的边镇/军旅/朝堂/民生事件。不要写远景总结，要让玩家当场做出选择。',
    };
  };

  D.generateRemote = async function (st, opts = {}) {
    const endpoint = D.config.endpoint || '/api/director';
    const payload = {
      context: D.buildDigest(st),
      recent: st.story.memory.slice(0, 6),
      instruction: '事件应当短小、有具体人物与代价，3个选择。不要复述数值面板。不要出现现代事物。',
    };
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), D.config.remoteTimeout || 15000);
    let res;
    try {
      res = await fetch(endpoint, {
        method: 'POST',
        headers: D.config.apiKey
          ? { 'Content-Type': 'application/json', Authorization: `Bearer ${D.config.apiKey}` }
          : { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
    if (!res.ok) throw new Error(`叙事接口返回 ${res.status}`);
    const data = await res.json();
    const ev = D.normalizeRemoteEvent(st, data.event || data);
    if (!ev) throw new Error('叙事接口返回格式不合规');
    return ev;
  };

  D.normalizeRemoteEvent = function (st, raw) {
    if (!raw || typeof raw !== 'object') return null;
    const title = String(raw.title || '').slice(0, 40).trim();
    const bodyRaw = Array.isArray(raw.body) ? raw.body.join('\n') : String(raw.body || '');
    const body = bodyRaw.split(/\n+/).map((s) => String(s).trim()).filter(Boolean).slice(0, 4);
    if (!title || body.length < 1) return null;
    let choicesRaw = Array.isArray(raw.choices) ? raw.choices : [];
    choicesRaw = choicesRaw.slice(0, 4);
    if (choicesRaw.length < 2) return null;
    const allowed = ['silver', 'grain', 'fame', 'merit', 'suspicion', 'favor', 'health', 'morale', 'loyalty', 'corruption', 'martial', 'cunning', 'commerce', 'governance', 'charisma'];
    const choices = choicesRaw.map((c, idx) => {
      const label = String(c.label || `选择${idx + 1}`).slice(0, 24).trim();
      const hint = String(c.hint || '').slice(0, 60).trim();
      const result = String(c.result || '').slice(0, 260).trim();
      const effects = {};
      if (c.effects && typeof c.effects === 'object') {
        allowed.forEach((k) => {
          if (c.effects[k] != null && Number.isFinite(Number(c.effects[k]))) {
            effects[k] = U.clamp(Math.round(Number(c.effects[k])), -100, 100);
          }
        });
        if (c.effects.relation && typeof c.effects.relation === 'object') {
          effects.relation = {};
          Object.entries(c.effects.relation).forEach(([fid, val]) => {
            if (BW.FACTIONS[fid] && Number.isFinite(Number(val))) effects.relation[fid] = U.clamp(Number(val), -30, 30);
          });
        }
      }
      const req = {};
      if (effects.silver < 0) req.silver = Math.abs(effects.silver);
      if (effects.grain < 0) req.grain = Math.abs(effects.grain);
      return {
        label,
        hint,
        effects,
        result,
        req: Object.keys(req).length ? req : undefined,
      };
    });
    return {
      id: 'remote-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      key: 'remote_' + (raw.key || Date.now()),
      title,
      scene: String(raw.scene || `${S.currentCity(st)?.name || '边地'} · 军情`).slice(0, 60),
      speaker: raw.speaker && raw.speaker.name ? {
        name: String(raw.speaker.name || '').slice(0, 16),
        title: String(raw.speaker.title || '').slice(0, 20),
        seal: String(raw.speaker.seal || raw.speaker.name || '？').slice(0, 1),
      } : null,
      body,
      choices,
      ai: true,
      tone: 'ai',
      tags: ['大模型'],
      footer: '天机 · 大模型现写',
      meta: {},
    };
  };

  /* ------------------------------------------------------------------ */
  /* 快捷结果                                                           */
  /* ------------------------------------------------------------------ */
  D.battleResultLine = function (result) {
    if (!result) return '';
    if (result.victory) return '我军胜。';
    if (result.draw) return '两军相持，各自收兵。';
    return '我军败退。';
  };
})();
