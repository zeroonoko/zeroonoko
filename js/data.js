/* 北魏枭雄 · 六镇风起 — 世界数据
 * 以正光五年（524）春的北魏北境为舞台。
 * 城池户口、仓廪、驻军为“史势 + 游戏性”的估算值，并非精确史料数字。
 */
(function () {
  'use strict';
  const BW = (window.BW = window.BW || {});
  const U = BW.Utils;

  BW.TITLE = '北魏枭雄';
  BW.SUBTITLE = '六镇风起';
  BW.START_DATE = { year: 524, month: 1, day: 15 };
  BW.SAVE_KEY = 'beiwei_xiaoxiong_save_v1';
  BW.SETTINGS_KEY = 'beiwei_xiaoxiong_settings_v1';

  /* ------------------------------------------------------------------ */
  /* 出身                                                               */
  /* ------------------------------------------------------------------ */
  BW.ORIGINS = {
    soldier: {
      id: 'soldier',
      name: '边镇悍卒',
      seal: '卒',
      tagline: '一把缺口环首刀，和不肯低下去的头。',
      desc: '你在城墙根下长大，识字不多，却知道一支箭该往哪里放。六镇的寒风教会你：先活下去，再谈其他。',
      stats: { martial: 9, cunning: 2, commerce: 1, governance: 1, charisma: 2 },
      resources: { silver: 45, grain: 15, horses: 1 },
      trait: { name: '陷阵', desc: '亲临战阵时，我军士气更为坚韧。' },
    },
    merchant: {
      id: 'merchant',
      name: '塞上行商',
      seal: '商',
      tagline: '关津、马价、人心，都是可以估价的。',
      desc: '你替商队赶过马、算过账，也替守门军校塞过酒钱。边地越乱，消息和货物便越值钱。',
      stats: { martial: 2, cunning: 6, commerce: 12, governance: 2, charisma: 4 },
      resources: { silver: 120, grain: 8, horses: 1 },
      trait: { name: '识途', desc: '行商收益提高，旅途中更易避开风险。' },
    },
    fallen: {
      id: 'fallen',
      name: '破落寒门',
      seal: '士',
      tagline: '门第已经旧了，心里的那点志向还新。',
      desc: '祖上也做过郡吏，如今只剩半箱残卷。你读过《汉书》，也见过边将怎样把军粮变成自家仓里的私产。',
      stats: { martial: 3, cunning: 8, commerce: 2, governance: 8, charisma: 4 },
      resources: { silver: 35, grain: 12, horses: 0 },
      trait: { name: '工心计', desc: '进言、查账与劝降更容易成功。' },
    },
    magnate: {
      id: 'magnate',
      name: '边豪子弟',
      seal: '豪',
      tagline: '乡党、部曲、人情，六镇自有六镇的规矩。',
      desc: '你家在镇上有些田，也养过几匹好马。父亲说，朝廷的官不如乡里的义气长久。你孤身入营，是想看看更大的天下。',
      stats: { martial: 5, cunning: 4, commerce: 5, governance: 4, charisma: 8 },
      resources: { silver: 80, grain: 20, horses: 2 },
      trait: { name: '乡望', desc: '募兵花费降低，结交更容易得到回应。' },
    },
    jiangnan: {
      id: 'jiangnan',
      name: '江南士族',
      seal: '江',
      tagline: '乌衣巷口，王谢风流；一纸名刺，可抵半城。',
      desc: '你出身江左士族，家中藏书、门生与姻亲遍布吴会。你读过经史，也见过台城里的佛幡与权贵的车马。南朝的文教养出你的眼界，却还没有给你一支出城的兵。',
      stats: { martial: 1, cunning: 7, commerce: 7, governance: 10, charisma: 9 },
      resources: { silver: 120, grain: 22, horses: 0 },
      trait: { name: '门第', desc: '结交与世家交涉更容易；起家银钱丰厚，投效萧梁所需的声望更低。' },
    },
  };

  /* ------------------------------------------------------------------ */
  /* 六镇                                                               */
  /* ------------------------------------------------------------------ */
  BW.TOWNS = {
    woye: {
      cityId: 'woye',
      name: '沃野镇',
      seal: '沃',
      order: 1,
      epithet: '河套北门',
      line: '黄河在侧，转运军粮北上的第一站。',
      desc: '沃野在六镇最西，控河套与阴山之间。这里的人见过太多运粮车，也见过太多空着回来的车。镇将贪墨，戍卒困苦，风里早有一股要出事的气味。',
      bonuses: ['胆气 +5', '体质 +5', '储粮 +8'],
      mods: { martial: 5, health: 5, grain: 8, fame: 1 },
    },
    huaishuo: {
      cityId: 'huaishuo',
      name: '怀朔镇',
      seal: '怀',
      order: 2,
      epithet: '六镇之脊',
      line: '白道北口，铁骑之乡。',
      desc: '怀朔控白道，骑兵之盛冠于六镇。镇上军户世代为兵，马比人金贵，面子比命重要。边帅与豪强互为表里，一纸军令未必出得了辕门。',
      bonuses: ['武艺 +4', '威望 +2', '战马 +1'],
      mods: { martial: 4, charisma: 3, fame: 2, horses: 1 },
    },
    wuchuan: {
      cityId: 'wuchuan',
      name: '武川镇',
      seal: '武',
      order: 3,
      epithet: '川原豪杰',
      line: '川原平衍，乡党相护，骑射成风。',
      desc: '武川镇据大青山北麓，部落与军户杂居。这里的人认旗号，更认乡党。只要你肯替同乡出头，便有人愿意跟着你上马。',
      bonuses: ['募兵 -15%', '统御 +2', '乡望 +2'],
      mods: { governance: 2, charisma: 2, recruitDiscount: 0.15, fame: 1 },
    },
    fuming: {
      cityId: 'fuming',
      name: '抚冥镇',
      seal: '抚',
      order: 4,
      epithet: '胡汉互市',
      line: '商旅、马贩与游骑都在此歇脚。',
      desc: '抚冥在阴山南麓，是草原与农耕之间的一处渡口。胡汉互市，消息比货物走得还快。你若会看价，也能从乱世里先挣出一份本钱。',
      bonuses: ['商贾 +5', '机谋 +3', '柔然关系 +5'],
      mods: { commerce: 5, cunning: 3, relation: { rouan: 5 } },
    },
    rouxuan: {
      cityId: 'rouxuan',
      name: '柔玄镇',
      seal: '柔',
      order: 5,
      epithet: '风雪孤戍',
      line: '北风如刀，戍卒以雪水煮粟。',
      desc: '柔玄地近大漠，风雪苦寒，粮道最长。这里的军粮常被层层盘剥，到了卒手里只剩粝粟和雪水。戍卒的忍耐，像冻土一样深。',
      bonuses: ['体质 +10', '储粮 +15', '坚韧'],
      mods: { health: 10, grain: 15, morale: 3 },
    },
    huaihuang: {
      cityId: 'huaihuang',
      name: '怀荒镇',
      seal: '荒',
      order: 6,
      epithet: '烽火最先',
      line: '粮尽，马瘦，怨气最先烧起来。',
      desc: '怀荒在六镇最东，地贫人稀。这里最先断粮，也最先听见远处的马蹄。你从饥民堆里走出来，比谁都清楚：人心一散，城墙再高也守不住。',
      bonuses: ['威望 +5', '民心 +4', '情报'],
      mods: { fame: 5, support: 4, cunning: 1 },
    },
    jiankang: {
      cityId: 'jiankang',
      name: '建康',
      seal: '康',
      order: 7,
      epithet: '台城冠盖',
      line: '江左衣冠，佛寺相望；一座城装着一朝的文教与暮气。',
      desc: '你从乌衣巷的旧宅出来，沿秦淮河走到台城下。建康的市声、佛号与车马混在一起，像一场不肯醒的繁华旧梦。你家中仍有门生故吏，却没有一兵一卒。',
      bonuses: ['治政 +3', '魅力 +3', '银钱 +30'],
      mods: { governance: 3, charisma: 3, commerce: 2, silver: 30, grain: 3, fame: 3 },
    },
    wujun: {
      cityId: 'wujun',
      name: '吴郡',
      seal: '吴',
      order: 8,
      epithet: '顾陆朱张',
      line: '吴中士族，田产、门生与商船铺满太湖东岸。',
      desc: '吴郡的顾、陆、朱、张四姓，连台城里的诏书也要先问一问他们的口气。你家在吴中有一片田、几艘船，还有一箱子没做完的策论。',
      bonuses: ['商贾 +4', '魅力 +2', '银钱 +25'],
      mods: { commerce: 4, charisma: 2, silver: 25, grain: 4, fame: 2 },
    },
    kuaiji: {
      cityId: 'kuaiji',
      name: '会稽',
      seal: '越',
      order: 9,
      epithet: '山阴道上',
      line: '会稽山水，兰亭旧事；士人清谈，也藏着地方的力量。',
      desc: '会稽的山阴道上，名士与僧侣往来不绝。你家世代治《礼》，在乡里有些名望，也和一些不肯入台城的隐士有旧。乱世到来时，清谈救不了人，但门第可以。',
      bonuses: ['治政 +3', '机谋 +2', '声望 +1'],
      mods: { governance: 3, cunning: 2, charisma: 2, silver: 15, grain: 5, fame: 1 },
    },
    jingkou: {
      cityId: 'jingkou',
      name: '京口',
      seal: '京',
      order: 10,
      epithet: '北府旧镇',
      line: '京口酒可饮，兵可用；江防重镇，旧日北府兵的名声还在。',
      desc: '京口据长江南岸，北望广陵，是建康的东门。这里曾出过北府兵，如今军户凋敝，酒肆里仍有老人拍着桌子讲淝水旧事。你家的门第在江左，若想出头，得先有一支自己的兵。',
      bonuses: ['武略 +4', '声望 +2', '战马 +1'],
      mods: { martial: 4, charisma: 2, horses: 1, silver: 10, grain: 4, fame: 2 },
    },
  };

  /* ------------------------------------------------------------------ */
  /* 势力                                                               */
  /* ------------------------------------------------------------------ */
  BW.FACTIONS = {
    wei: {
      id: 'wei',
      name: '大魏',
      short: '魏',
      seal: '魏',
      color: '#c4553f',
      deep: '#77291f',
      capital: 'luoyang',
      ruler: '孝明帝元诩',
      liege: '广阳王元渊',
      court: '洛阳朝堂',
      desc: '拓跋鲜卑所建之魏，都洛阳。胡太后临朝，宗室与权贵相争，边镇军户困苦，天下已有裂痕。',
      starter: '魏军戍卒',
      join: { rank: 1, troops: 300, silver: 45, grain: 35, unitType: '步', title: '队主', minFame: 0 },
      hidden: false,
      active: true,
    },
    rouan: {
      id: 'rouan',
      name: '柔然',
      short: '柔',
      seal: '柔',
      color: '#76927a',
      deep: '#3f5946',
      capital: 'rouan-camp',
      ruler: '阿那瓌',
      liege: '阿那瓌',
      court: '柔然王庭',
      desc: '大漠南北的游牧汗国。骑兵来去如风，以劫掠和互市并养其众。',
      starter: '柔然别部',
      join: { rank: 1, troops: 320, silver: 30, grain: 20, unitType: '骑', title: '别部帅', minFame: 10 },
      hidden: false,
      active: true,
    },
    gaoche: {
      id: 'gaoche',
      name: '高车',
      short: '高',
      seal: '高',
      color: '#a38a56',
      deep: '#5f4d2b',
      capital: 'gaoche-camp',
      ruler: '斛律·野利',
      liege: '斛律·野利',
      court: '高车牙帐',
      desc: '敕勒诸部，善造车、善骑射。柔然与魏皆欲结其众，而诸部自有向背。',
      starter: '高车部众',
      join: { rank: 1, troops: 300, silver: 25, grain: 25, unitType: '骑', title: '部帅', minFame: 8 },
      hidden: false,
      active: true,
    },
    liang: {
      id: 'liang',
      name: '萧梁',
      short: '梁',
      seal: '梁',
      color: '#cda854',
      deep: '#79622c',
      capital: 'jiankang',
      ruler: '梁武帝萧衍',
      liege: '梁武帝萧衍',
      court: '建康台城',
      desc: '萧衍代齐建梁，据江南之地，文教鼎盛。南北相持，淮汉之间烽燧不绝。',
      starter: '梁军客将',
      join: { rank: 1, troops: 350, silver: 70, grain: 40, unitType: '弓', title: '宣威将军', minFame: 15 },
      hidden: false,
      active: true,
    },
    tugu: {
      id: 'tugu',
      name: '吐谷浑',
      short: '浑',
      seal: '浑',
      color: '#8b78a6',
      deep: '#514268',
      capital: 'tugu-camp',
      ruler: '伏连筹',
      liege: '伏连筹',
      court: '伏俟城',
      desc: '据青海之滨，控河湟商道。国小兵悍，常周旋于魏、梁与柔然之间。',
      starter: '吐谷浑骑从',
      join: { rank: 1, troops: 280, silver: 35, grain: 20, unitType: '骑', title: '别部司马', minFame: 12 },
      hidden: false,
      active: true,
    },
    liuzhen: {
      id: 'liuzhen',
      name: '六镇义军',
      short: '镇',
      seal: '镇',
      color: '#d77b46',
      deep: '#84401f',
      capital: 'woye',
      ruler: '破六韩拔陵',
      liege: '破六韩拔陵',
      court: '沃野义军大营',
      desc: '六镇戍卒与镇民不堪饥寒，杀将举义。诸镇响应，烽火连天。',
      starter: '六镇义军',
      join: { rank: 1, troops: 450, silver: 30, grain: 25, unitType: '骑', title: '幢主', minFame: 5 },
      hidden: true,
      active: false,
      rebel: true,
    },
    hebei: {
      id: 'hebei',
      name: '河北义军',
      short: '燕',
      seal: '燕',
      color: '#b86475',
      deep: '#6f3442',
      capital: 'xindu',
      ruler: '葛荣',
      liege: '葛荣',
      court: '信都大营',
      desc: '河北流民与降户并起，众号百万，席卷幽冀。',
      starter: '河北义军',
      join: { rank: 2, troops: 700, silver: 60, grain: 40, unitType: '步', title: '别将', minFame: 25 },
      hidden: true,
      active: false,
      rebel: true,
    },
    guanlong: {
      id: 'guanlong',
      name: '关陇义军',
      short: '秦',
      seal: '秦',
      color: '#9e7953',
      deep: '#60442c',
      capital: 'gaoping',
      ruler: '莫折念生',
      liege: '莫折念生',
      court: '高平大营',
      desc: '秦陇氐羌与戍卒并反，关中西面告急。',
      starter: '关陇义军',
      join: { rank: 2, troops: 600, silver: 45, grain: 35, unitType: '骑', title: '别将', minFame: 20 },
      hidden: true,
      active: false,
      rebel: true,
    },
    erzhu: {
      id: 'erzhu',
      name: '尔朱氏',
      short: '尔',
      seal: '尔',
      color: '#7257a5',
      deep: '#443166',
      capital: 'jinyang',
      ruler: '尔朱荣',
      liege: '尔朱荣',
      court: '晋阳霸府',
      desc: '秀容契胡部帅尔朱荣，以畜牧之资养兵，据晋阳而望洛阳。帐下契胡铁骑冠绝北方，是一方霸主。',
      starter: '尔朱部曲',
      join: { rank: 2, troops: 800, silver: 80, grain: 50, unitType: '骑', title: '统军', minFame: 35 },
      boss: true,
      powerMult: 1.9,
      aggression: 1.5,
      elite: '契胡铁骑',
      rulerStats: { martial: 98, cunning: 93, governance: 87, charisma: 95 },
      hidden: true,
      active: false,
    },
    player: {
      id: 'player',
      name: '你的势力',
      short: '我',
      seal: '我',
      color: '#e2bd70',
      deep: '#8c6a2d',
      capital: null,
      ruler: '你',
      liege: '你',
      court: '幕府',
      desc: '乱世之中，你自己竖起的那面旗。',
      hidden: true,
      active: false,
      player: true,
    },
  };

  /* ------------------------------------------------------------------ */
  /* 军职                                                               */
  /* ------------------------------------------------------------------ */
  BW.RANKS = [
    { name: '戍卒', title: '边镇戍卒', troops: 120, salary: 0, merit: 0 },
    { name: '队主', title: '队主', troops: 1200, salary: 24, merit: 18 },
    { name: '幢主', title: '幢主', troops: 2600, salary: 45, merit: 48 },
    { name: '军主', title: '军主', troops: 5000, salary: 80, merit: 90 },
    { name: '镇将', title: '镇将', troops: 9000, salary: 130, merit: 150 },
    { name: '刺史', title: '州刺史', troops: 15000, salary: 200, merit: 240 },
    { name: '将军', title: '开府将军', troops: 25000, salary: 300, merit: 360 },
  ];

  BW.AMBITIONS = [
    { name: '求生', desc: '在六镇的寒风中活下来。', test: () => true },
    { name: '立身', desc: '拥有一支听命于你的部曲。', test: (st) => BW.State.totalTroops(st) >= 60 || (st.court.liege && st.player.fame >= 12) },
    { name: '入局', desc: '投效一方势力，或名动边镇。', test: (st) => !!st.court.liege || st.player.fame >= 20 },
    { name: '开府', desc: '官至军主，或治理一座城池。', test: (st) => st.player.rank >= 3 || BW.State.territories(st).length > 0 },
    { name: '据州', desc: '掌握三座城池与三千部曲。', test: (st) => BW.State.territories(st).length >= 3 && BW.State.totalTroops(st) >= 3000 },
    { name: '问鼎', desc: '兵临洛阳，或自立为一镇之主。', test: (st) => st.player.faction === 'player' && BW.State.territories(st).length >= 5 },
  ];

  /* 都城陷落后的地方抱团军团；实际生成时由 State 选择可用城池。 */
  BW.LEAGUE_TEMPLATES = {
    luoyang: [
      {
        id: 'league_henan', name: '河南联军', short: '豫', seal: '盟',
        color: '#b76f52', deep: '#673728', capital: 'xuchang',
        regions: ['河南'], leader: '河南诸镇盟主', court: '许昌盟坛',
        desc: '洛阳既失，河南诸镇恐被各个击破，遂奉盟主共保乡里。首要之务，是逐出占据旧都的势力。',
        join: { rank: 2, troops: 520, silver: 50, grain: 45, unitType: '步', title: '盟军别将', minFame: 12 },
      },
      {
        id: 'league_hebei', name: '河北联军', short: '燕', seal: '盟',
        color: '#b86475', deep: '#6f3442', capital: 'xindu',
        regions: ['河北', '幽燕'], leader: '河北诸将盟主', court: '信都盟坛',
        desc: '河北豪帅与流民帅合兵，名为尊王，实各据郡县。旧都陷落，给了他们一个共同的口号。',
        join: { rank: 2, troops: 650, silver: 55, grain: 50, unitType: '骑', title: '盟军骑督', minFame: 15 },
      },
      {
        id: 'league_hedong', name: '并代联军', short: '并', seal: '盟',
        color: '#a38a56', deep: '#5f4d2b', capital: 'jinyang',
        regions: ['并州', '代北'], leader: '并代诸部盟主', court: '晋阳盟坛',
        desc: '山河表里之间，胡汉部曲各拥酋帅。洛阳有变，晋阳便成了北方的另一座枢机。',
        join: { rank: 2, troops: 560, silver: 40, grain: 35, unitType: '骑', title: '盟军部帅', minFame: 12 },
      },
      {
        id: 'league_guanzhong', name: '关陇联军', short: '秦', seal: '盟',
        color: '#9e7953', deep: '#60442c', capital: 'changan',
        regions: ['关中', '陇右', '河西'], leader: '关陇诸豪盟主', court: '长安盟坛',
        desc: '关陇豪帅以长安为根本，西联河陇，东向争关。旧都一失，关中的旗号便不再只有一个。',
        join: { rank: 2, troops: 580, silver: 55, grain: 50, unitType: '步', title: '盟军司马', minFame: 15 },
      },
    ],
    jiankang: [
      {
        id: 'league_jiangdong', name: '江东联军', short: '吴', seal: '盟',
        color: '#cda854', deep: '#79622c', capital: 'wujun',
        regions: ['江东'], leader: '吴会诸族盟主', court: '吴郡盟坛',
        desc: '台城陷落，吴会士族不愿受制于北来强兵，遂联舟结盟。他们要先夺回建康，再谈谁坐台城。',
        join: { rank: 2, troops: 500, silver: 70, grain: 45, unitType: '弓', title: '盟军参军', minFame: 12 },
      },
      {
        id: 'league_huainan', name: '淮南联军', short: '淮', seal: '盟',
        color: '#718a9b', deep: '#3f505b', capital: 'hefei',
        regions: ['淮南'], leader: '淮上诸将盟主', court: '合肥盟坛',
        desc: '淮上诸将本为梁守边，建康有变后各自拥兵。他们合盟自保，也想趁乱取得拥立之功。',
        join: { rank: 2, troops: 540, silver: 55, grain: 45, unitType: '步', title: '盟军别将', minFame: 12 },
      },
      {
        id: 'league_jingxiang', name: '荆襄联军', short: '荆', seal: '盟',
        color: '#789a91', deep: '#42605a', capital: 'jiangling',
        regions: ['荆襄'], leader: '荆襄诸郡盟主', court: '江陵盟坛',
        desc: '江陵、夏口、襄阳之间，舟师与蛮部并立。建康既失，荆襄便推盟主以观天下之变。',
        join: { rank: 2, troops: 580, silver: 50, grain: 50, unitType: '弓', title: '盟军水部督', minFame: 15 },
      },
      {
        id: 'league_bashu', name: '巴蜀联军', short: '蜀', seal: '盟',
        color: '#8b9a73', deep: '#4b5940', capital: 'chengdu',
        regions: ['巴蜀', '汉中'], leader: '巴蜀诸豪盟主', court: '成都盟坛',
        desc: '蜀中沃野，闭关自守。建康陷落的消息传来，巴蜀豪族先推盟主，再决定究竟奉谁为正朔。',
        join: { rank: 2, troops: 600, silver: 65, grain: 60, unitType: '步', title: '盟军都尉', minFame: 15 },
      },
    ],
  };

  /* ------------------------------------------------------------------ */
  /* 气候、天气、地区                                                    */
  /* ------------------------------------------------------------------ */
  BW.WEATHERS = {
    clear: {
      id: 'clear', name: '晴', icon: '☀', text: '天光清冷，斥候可见十里。',
      effects: { cavalry: 1.04, archer: 1.0, infantry: 1.0, siege: 1.0, floodGain: 0, morale: 1 },
    },
    cloudy: {
      id: 'cloudy', name: '阴', icon: '☁', text: '云低风缓，适合行军。',
      effects: { cavalry: 1.0, archer: 1.0, infantry: 1.0, siege: 1.0, floodGain: 1, morale: 0 },
    },
    rain: {
      id: 'rain', name: '雨', icon: '☂', text: '细雨湿甲，弓弦松软，车马难行。',
      effects: { cavalry: 0.92, archer: 0.86, infantry: 0.98, siege: 0.92, floodGain: 4, morale: -1 },
    },
    storm: {
      id: 'storm', name: '暴雨', icon: '⛈', text: '雷雨如注，河水暴涨，营帐尽湿。',
      effects: { cavalry: 0.82, archer: 0.72, infantry: 0.9, siege: 0.85, floodGain: 8, morale: -3 },
    },
    snow: {
      id: 'snow', name: '雪', icon: '❄', text: '风雪蔽野，人马的呼吸都结成白霜。',
      effects: { cavalry: 0.9, archer: 0.88, infantry: 0.94, siege: 0.86, floodGain: 0, morale: -2 },
    },
    wind: {
      id: 'wind', name: '风', icon: '≋', text: '黄风卷地，旗帜猎猎，弓矢难准。',
      effects: { cavalry: 1.06, archer: 0.9, infantry: 0.96, siege: 0.94, floodGain: 1, morale: -1 },
    },
    fog: {
      id: 'fog', name: '雾', icon: '〣', text: '大雾弥野，斥候难辨敌我。',
      effects: { cavalry: 0.96, archer: 0.82, infantry: 1.02, siege: 0.9, floodGain: 1, morale: 0 },
    },
  };

  BW.CLIMATES = {
    塞北: {
      label: '塞北苦寒',
      winter: { snow: 55, clear: 30, wind: 15 },
      spring: { wind: 40, clear: 35, cloudy: 20, rain: 5 },
      summer: { clear: 40, cloudy: 30, rain: 20, storm: 10 },
      autumn: { clear: 45, wind: 30, cloudy: 20, rain: 5 },
    },
    华北: {
      label: '华北平原',
      winter: { snow: 40, clear: 40, wind: 20 },
      spring: { clear: 40, wind: 25, cloudy: 20, rain: 15 },
      summer: { clear: 30, rain: 35, storm: 25, cloudy: 10 },
      autumn: { clear: 50, cloudy: 25, rain: 15, wind: 10 },
    },
    中原: {
      label: '中原四战',
      winter: { snow: 30, clear: 45, wind: 15, cloudy: 10 },
      spring: { clear: 40, rain: 25, cloudy: 25, wind: 10 },
      summer: { rain: 35, storm: 30, clear: 25, cloudy: 10 },
      autumn: { clear: 45, rain: 25, cloudy: 20, wind: 10 },
    },
    关中: {
      label: '关中沃野',
      winter: { clear: 50, snow: 30, cloudy: 15, wind: 5 },
      spring: { clear: 45, rain: 20, cloudy: 25, wind: 10 },
      summer: { clear: 40, rain: 30, storm: 20, cloudy: 10 },
      autumn: { clear: 45, rain: 30, cloudy: 20, wind: 5 },
    },
    陇右: {
      label: '陇右高寒',
      winter: { snow: 50, clear: 35, wind: 15 },
      spring: { clear: 40, wind: 25, rain: 20, cloudy: 15 },
      summer: { clear: 45, rain: 30, storm: 15, cloudy: 10 },
      autumn: { clear: 50, rain: 25, cloudy: 20, wind: 5 },
    },
    河西: {
      label: '河西走廊',
      winter: { clear: 45, snow: 25, wind: 30 },
      spring: { clear: 55, wind: 30, cloudy: 15 },
      summer: { clear: 65, rain: 15, storm: 10, cloudy: 10 },
      autumn: { clear: 60, wind: 20, cloudy: 20 },
    },
    江淮: {
      label: '江淮水乡',
      winter: { clear: 40, cloudy: 25, snow: 20, rain: 15 },
      spring: { rain: 40, cloudy: 30, clear: 25, storm: 5 },
      summer: { rain: 40, storm: 35, clear: 20, cloudy: 5 },
      autumn: { clear: 40, rain: 35, cloudy: 25 },
    },
    荆襄: {
      label: '荆襄卑湿',
      winter: { clear: 40, cloudy: 30, rain: 20, snow: 10 },
      spring: { rain: 45, cloudy: 30, clear: 20, storm: 5 },
      summer: { storm: 35, rain: 40, clear: 20, cloudy: 5 },
      autumn: { clear: 35, rain: 40, cloudy: 25 },
    },
    巴蜀: {
      label: '巴蜀烟雨',
      winter: { cloudy: 35, clear: 30, rain: 25, snow: 10 },
      spring: { rain: 45, cloudy: 30, clear: 25 },
      summer: { rain: 45, storm: 30, clear: 20, cloudy: 5 },
      autumn: { rain: 45, cloudy: 30, clear: 25 },
    },
  };

  BW.REGIONS = {
    朔漠: {
      name: '朔漠', climate: '塞北', terrain: '草原',
      clans: ['贺拔', '独孤', '斛律', '宇文', '慕容', '纥豆陵'],
      market: { grain: 1.45, horse: 0.62, iron: 1.35, silk: 1.5, salt: 1.25, hide: 0.65 },
      lore: '阴山南北，风吹草低。六镇军户与柔然、高车诸部交错而居。',
    },
    河套: {
      name: '河套', climate: '塞北', terrain: '河套',
      clans: ['破六韩', '贺拔', '万俟', '若干', '纥干'],
      market: { grain: 1.25, horse: 0.8, iron: 1.15, silk: 1.3, salt: 1.15, hide: 0.8 },
      lore: '黄河几字弯内，水草丰美而军粮常缺。粮车从内地来，先过边将的手。',
    },
    代北: {
      name: '代北', climate: '塞北', terrain: '盆地',
      clans: ['元', '陆', '穆', '于', '楼', '尉'],
      market: { grain: 1.1, horse: 0.82, iron: 1.05, silk: 1.15, salt: 1.05, hide: 0.9 },
      lore: '拓跋旧壤，平城旧都。宫阙尚在，而王气已随迁洛而去。',
    },
    幽燕: {
      name: '幽燕', climate: '华北', terrain: '平原',
      clans: ['卢', '崔', '封', '祖', '阳', '平'],
      market: { grain: 0.98, horse: 0.9, iron: 0.95, silk: 1.0, salt: 0.88, hide: 0.95 },
      lore: '燕山南麓，幽州重镇。北通塞外，南接河朔，商旅与边骑并行。',
    },
    河北: {
      name: '河北', climate: '华北', terrain: '平原',
      clans: ['崔', '卢', '李', '郑', '高', '封'],
      market: { grain: 0.82, horse: 1.05, iron: 0.92, silk: 0.8, salt: 0.85, hide: 1.05 },
      lore: '冀州沃野，户口殷盛。世家大族盘根错节，流民与降户亦聚于此。',
    },
    并州: {
      name: '并州', climate: '华北', terrain: '山地',
      clans: ['裴', '柳', '薛', '王', '郭', '尔朱'],
      market: { grain: 1.0, horse: 0.88, iron: 0.98, silk: 0.95, salt: 0.95, hide: 1.0 },
      lore: '山河表里，北接代北，东出井陉。晋阳仓城坚固，胡汉部曲杂处。',
    },
    河南: {
      name: '河南', climate: '中原', terrain: '平原',
      clans: ['元', '胡', '杨', '王', '崔', '李'],
      market: { grain: 0.88, horse: 1.1, iron: 0.9, silk: 0.78, salt: 0.82, hide: 1.05 },
      lore: '伊洛之间，天下之中。衣冠所聚，亦是四方攻战之的。',
    },
    关中: {
      name: '关中', climate: '关中', terrain: '平原',
      clans: ['韦', '杜', '杨', '李', '裴', '柳'],
      market: { grain: 0.86, horse: 1.0, iron: 0.88, silk: 0.85, salt: 1.0, hide: 1.0 },
      lore: '八百里秦川，四塞之地。长安经丧乱后户口未复，然形胜犹在。',
    },
    陇右: {
      name: '陇右', climate: '陇右', terrain: '山地',
      clans: ['李', '辛', '赵', '梁', '乞伏', '边'],
      market: { grain: 1.12, horse: 0.72, iron: 1.08, silk: 1.15, salt: 1.2, hide: 0.78 },
      lore: '陇山以西，羌胡杂处。战马与良匠多出其间，粮秣则仰关中转输。',
    },
    河西: {
      name: '河西', climate: '河西', terrain: '走廊',
      clans: ['张', '索', '氾', '令狐', '阴', '段'],
      market: { grain: 1.08, horse: 0.68, iron: 1.1, silk: 0.88, salt: 1.0, hide: 0.72 },
      lore: '祁连山下，走廊千里。姑臧为都会，敦煌通西域，商胡与戍卒同城而居。',
    },
    淮南: {
      name: '淮南', climate: '江淮', terrain: '水乡',
      clans: ['萧', '王', '谢', '袁', '裴', '夏侯'],
      market: { grain: 0.82, horse: 1.28, iron: 1.05, silk: 0.8, salt: 0.72, hide: 1.15 },
      lore: '淮水两岸，水网纵横。南北舟师相持，城池多依水为险。',
    },
    江东: {
      name: '江东', climate: '江淮', terrain: '水乡',
      clans: ['萧', '王', '谢', '庾', '沈', '张'],
      market: { grain: 0.78, horse: 1.4, iron: 1.0, silk: 0.68, salt: 0.7, hide: 1.2 },
      lore: '大江之南，台城冠盖。商舶云集，文教繁华，而武备渐弛。',
    },
    荆襄: {
      name: '荆襄', climate: '荆襄', terrain: '水乡',
      clans: ['庾', '宗', '柳', '韦', '习', '杜'],
      market: { grain: 0.9, horse: 1.15, iron: 1.0, silk: 0.86, salt: 0.85, hide: 1.0 },
      lore: '汉水与长江交汇，舟车四达。襄阳、江陵皆以水为城，以堤为命。',
    },
    巴蜀: {
      name: '巴蜀', climate: '巴蜀', terrain: '盆地',
      clans: ['李', '谯', '侯', '常', '赵', '任'],
      market: { grain: 0.72, horse: 1.35, iron: 0.95, silk: 0.8, salt: 0.78, hide: 1.15 },
      lore: '沃野千里，天府之国。栈道北通汉中，大江东下荆楚。',
    },
    汉中: {
      name: '汉中', climate: '巴蜀', terrain: '盆地',
      clans: ['李', '张', '杨', '赵', '严', '陈'],
      market: { grain: 0.9, horse: 1.18, iron: 1.0, silk: 0.9, salt: 0.92, hide: 1.05 },
      lore: '四塞之地，南北之冲。栈道险绝，粮道一断便成孤城。',
    },
  };

  BW.GOODS = {
    grain: { id: 'grain', name: '粟米', unit: '石', base: 3, icon: '粟' },
    horse: { id: 'horse', name: '战马', unit: '匹', base: 38, icon: '马' },
    iron: { id: 'iron', name: '铁料', unit: '斤', base: 2.2, icon: '铁' },
    silk: { id: 'silk', name: '绢帛', unit: '匹', base: 9, icon: '绢' },
    salt: { id: 'salt', name: '食盐', unit: '斗', base: 1.8, icon: '盐' },
    hide: { id: 'hide', name: '皮张', unit: '张', base: 5, icon: '皮' },
  };

  BW.ROAD_TYPES = {
    驿道: { speed: 1.0, label: '驿道', color: '#b79d6a' },
    河谷道: { speed: 0.9, label: '河谷道', color: '#789a91' },
    草原道: { speed: 1.05, label: '草原道', color: '#8c9a73' },
    山道: { speed: 0.65, label: '山道', color: '#8b7a67' },
    栈道: { speed: 0.55, label: '栈道', color: '#96765d' },
    漕运: { speed: 1.12, label: '漕运', color: '#6b8f9d' },
    沙漠道: { speed: 0.68, label: '沙漠道', color: '#a08d63' },
  };

  /* ------------------------------------------------------------------ */
  /* 城池                                                               */
  /* ------------------------------------------------------------------ */
  const LEVEL = {
    都: { tier: 1, pop: 150000, garrison: 13000, wall: 92, gentry: 30, influence: 72, granary: 150000 },
    州: { tier: 1, pop: 62000, garrison: 5200, wall: 74, gentry: 13, influence: 52, granary: 45000 },
    郡: { tier: 2, pop: 26000, garrison: 2300, wall: 58, gentry: 7, influence: 36, granary: 18000 },
    县: { tier: 3, pop: 10000, garrison: 700, wall: 42, gentry: 3, influence: 24, granary: 5500 },
    镇: { tier: 2, pop: 16000, garrison: 3800, wall: 54, gentry: 4, influence: 28, granary: 9000 },
    关: { tier: 3, pop: 2600, garrison: 1500, wall: 80, gentry: 1, influence: 14, granary: 4500 },
    牙帐: { tier: 2, pop: 9000, garrison: 9000, wall: 8, gentry: 2, influence: 18, granary: 6000 },
  };

  const CITIES = (BW.CITIES = []);
  function C(id, name, level, lon, lat, regionKey, faction, extra = {}) {
    const base = LEVEL[level];
    const region = BW.REGIONS[regionKey];
    const h = U.hashString(id);
    const seed = U.rng(id + name);
    const pop = extra.pop != null ? extra.pop : Math.round(base.pop * (0.85 + seed() * 0.3));
    const tier = extra.tier != null ? extra.tier : base.tier;
    const climate = extra.climate || region.climate;
    const terrain = extra.terrain || region.terrain;
    const grainOutput = extra.output != null
      ? extra.output
      : Math.round(pop * (terrain === '水乡' ? 0.34 : terrain === '草原' ? 0.17 : terrain === '山地' ? 0.24 : 0.3) * (0.9 + seed() * 0.2));
    const gentry = extra.gentry != null ? extra.gentry : base.gentry;
    const clanPool = extra.clans || region.clans;
    const clanCount = Math.max(1, Math.min(gentry, 5));
    const clans = [];
    for (let i = 0; i < clanCount; i++) {
      const nameC = clanPool[(h + i * 7) % clanPool.length];
      if (!clans.includes(nameC)) clans.push(nameC);
    }
    const gentryRelation = extra.gentryRelation != null ? extra.gentryRelation : 8 + Math.round(seed() * 15);
    const clanRelations = {};
    clans.forEach((clan, i) => {
      clanRelations[clan] = U.clamp(gentryRelation + Math.round((seed() * 2 - 1) * 18) + (i % 2 ? -3 : 2), -100, 100);
    });
    const city = {
      id,
      name,
      level,
      tier,
      lon,
      lat,
      region: regionKey,
      climate,
      terrain,
      faction,
      population: pop,
      households: Math.round(pop / (4.2 + seed() * 1.2)),
      ablebodied: Math.round(pop * (extra.ablebodiedRate || 0.27)),
      gentry,
      gentryInfluence: extra.influence != null ? extra.influence : base.influence,
      gentryClans: clans,
      gentryRelation,
      clanRelations,
      seat: extra.seat != null ? !!extra.seat : ['郡', '州', '都'].includes(level),
      commandery: extra.commandery || null,
      commanderyName: extra.commanderyName || null,
      province: extra.province || regionKey,
      granary: extra.granary != null ? extra.granary : base.granary,
      maxGranary: 0,
      grainOutput,
      garrison: extra.garrison != null ? extra.garrison : base.garrison,
      morale: extra.morale != null ? extra.morale : (pop < 15000 ? 48 : 55) + Math.round(seed() * 8),
      training: extra.training != null ? extra.training : 38 + Math.round(seed() * 22),
      wall: extra.wall != null ? extra.wall : base.wall,
      support: extra.support != null ? extra.support : 55 + Math.round(seed() * 10),
      river: extra.river || null,
      hydro: extra.hydro || (extra.river ? '临河' : '无水可依'),
      floodRisk: extra.flood != null ? extra.flood : (extra.river ? 1 : 0),
      trade: extra.trade || 30 + Math.round(seed() * 40),
      note: extra.note || `${region.lore}`,
      tags: extra.tags || [],
      capital: !!extra.capital,
      governor: extra.governor || null,
      siege: null,
    };
    // 军镇常备军按游戏节奏缩放：大城仍远多于边镇，但玩家以数百至千余部曲
    // 也有机会通过围困、断粮、水攻与劝降去争夺一座小城。
    const garrisonScale = { 都: 0.8, 州: 0.55, 郡: 0.38, 县: 0.3, 镇: 0.26, 关: 0.5, 牙帐: 0.85 }[level] || 0.4;
    city.garrison = Math.max(40, Math.round(city.garrison * (extra.garrisonScale || garrisonScale)));
    city.maxGranary = Math.round(city.granary * (2.1 + seed() * 0.7));
    if (extra.specialties) city.specialties = extra.specialties;
    CITIES.push(city);
    return city;
  }

  /* 六镇与朔漠 */
  C('woye', '沃野镇', '镇', 109.0, 41.35, '河套', 'wei', {
    pop: 16800, garrison: 4600, granary: 9000, wall: 53, support: 38, morale: 44,
    gentry: 4, influence: 25, river: '黄河', flood: 1, terrain: '河套',
    note: '沃野为六镇最西。正光五年，镇民破六韩拔陵杀将举义，六镇之乱自此而始。',
    tags: ['六镇', '边镇', '粮道'],
  });
  C('huaishuo', '怀朔镇', '镇', 110.35, 41.2, '朔漠', 'wei', {
    pop: 23600, garrison: 6200, granary: 12800, wall: 60, support: 44, morale: 51,
    gentry: 5, influence: 32, river: '白道溪', flood: 0,
    note: '怀朔控白道北口，六镇骑兵之冠。军户世代为兵，豪强与边将共掌镇务。',
    tags: ['六镇', '边镇', '马场'],
  });
  C('wuchuan', '武川镇', '镇', 111.55, 41.4, '朔漠', 'wei', {
    pop: 20800, garrison: 5400, granary: 10400, wall: 57, support: 43, morale: 50,
    gentry: 5, influence: 34, terrain: '川原', flood: 0,
    note: '武川川原平衍，宇文部旧壤。镇兵耐寒善骑，乡党相护。',
    tags: ['六镇', '边镇', '马场'],
  });
  C('fuming', '抚冥镇', '镇', 112.7, 41.55, '朔漠', 'wei', {
    pop: 15100, garrison: 3900, granary: 7200, wall: 51, support: 37, morale: 43,
    gentry: 4, influence: 27, terrain: '川谷', river: '溪水', flood: 0,
    note: '抚冥在阴山南麓，胡汉互市之所。消息与货物都比军报走得更快。',
    tags: ['六镇', '边镇', '互市'],
  });
  C('rouxuan', '柔玄镇', '镇', 114.0, 41.55, '朔漠', 'wei', {
    pop: 12400, garrison: 3300, granary: 5600, wall: 50, support: 34, morale: 39,
    gentry: 3, influence: 23, terrain: '草原', flood: 0,
    note: '柔玄地近大漠，风雪苦寒，粮道最长。戍卒常以雪水煮粟。',
    tags: ['六镇', '边镇', '苦寒'],
  });
  C('huaihuang', '怀荒镇', '镇', 114.95, 41.15, '朔漠', 'wei', {
    pop: 9200, garrison: 3000, granary: 3900, wall: 47, support: 30, morale: 34,
    gentry: 3, influence: 20, terrain: '草原', flood: 0,
    note: '怀荒地贫，最先断粮。六镇之乱前，镇民已因乏粮怨声载道。',
    tags: ['六镇', '边镇', '缺粮'],
  });
  C('yuyi', '御夷镇', '镇', 115.4, 41.1, '朔漠', 'wei', {
    pop: 11600, garrison: 3100, granary: 5200, wall: 52, support: 35, morale: 40,
    gentry: 3, influence: 22, terrain: '山地', flood: 0,
    note: '御夷镇在六镇之东，屏障燕代。城小而险，常为柔然游骑所窥。',
    tags: ['六镇', '边镇'],
  });
  C('baidao', '白道', '关', 111.62, 40.78, '朔漠', 'wei', {
    pop: 1800, garrison: 900, granary: 2600, wall: 76, support: 52, morale: 62,
    gentry: 1, influence: 12, terrain: '山口', river: '白道溪', flood: 1,
    note: '白道为阴山南北孔道，骑兵南下必经。守白道者，扼六镇之喉。',
    tags: ['关隘', '粮道'],
  });
  C('shengle', '盛乐', '郡', 111.85, 40.45, '朔漠', 'wei', {
    pop: 18800, garrison: 2900, granary: 16200, wall: 56, support: 48, morale: 55,
    gentry: 5, influence: 28, terrain: '草原', flood: 1,
    note: '盛乐为拓跋旧都，城郭犹存。草原与农耕在此交界。',
    tags: ['旧都', '马场'],
  });
  C('yunzhong', '云中', '郡', 111.95, 40.3, '代北', 'wei', {
    pop: 22500, garrison: 3700, granary: 18500, wall: 61, support: 47, morale: 54,
    gentry: 6, influence: 34, river: '黄河', flood: 2,
    note: '云中扼黄河渡口，北接盛乐，南屏朔州。水草丰而军粮薄。',
    tags: ['渡口', '粮道'],
  });
  C('wuyuan', '五原', '郡', 109.7, 40.65, '河套', 'wei', {
    pop: 17200, garrison: 2500, granary: 13200, wall: 55, support: 46, morale: 52,
    gentry: 4, influence: 26, river: '黄河', flood: 2,
    note: '五原在河套腹地，汉时旧郡。黄河灌溉之利与边患并存。',
    tags: ['河套', '粮仓'],
  });
  C('shuozhou', '朔州', '州', 112.45, 39.35, '代北', 'wei', {
    pop: 46000, garrison: 7600, granary: 41000, wall: 71, support: 47, morale: 53,
    gentry: 11, influence: 45, river: '桑干河', flood: 1,
    note: '朔州南屏雁门，北控六镇转输。城中仓廪是北境诸军的命脉。',
    tags: ['州治', '粮仓', '粮道'],
  });
  C('pingcheng', '平城', '州', 113.32, 40.08, '代北', 'wei', {
    pop: 91000, garrison: 12600, granary: 76000, wall: 83, support: 52, morale: 58,
    gentry: 22, influence: 60, climate: '塞北', terrain: '盆地', flood: 0,
    note: '平城为旧都，宫室尚存。迁洛之后商旅渐稀，然武库与仓城仍雄于北境。',
    tags: ['旧都', '坚城', '粮仓'],
  });
  C('rouan-camp', '柔然王庭', '牙帐', 108.6, 42.55, '朔漠', 'rouan', {
    pop: 14000, garrison: 18000, granary: 16000, wall: 8, support: 60, morale: 78,
    gentry: 2, influence: 12, terrain: '草原', climate: '塞北', flood: 0,
    note: '柔然可汗庭帐随水草而迁。控弦之士众多，然无坚城可守。',
    tags: ['牙帐', '马场', '商路'],
  });
  C('gaoche-camp', '高车牙帐', '牙帐', 110.7, 42.8, '朔漠', 'gaoche', {
    pop: 10500, garrison: 12500, granary: 11000, wall: 6, support: 58, morale: 73,
    gentry: 2, influence: 14, terrain: '草原', climate: '塞北', flood: 0,
    note: '高车诸部善造车，逐水草而居。与柔然世有仇怨，亦与魏时战时和。',
    tags: ['牙帐', '马场', '造车'],
  });

  /* 幽燕、河北 */
  C('youzhou', '幽州', '州', 116.45, 39.9, '幽燕', 'wei', {
    pop: 74000, garrison: 8400, granary: 62000, wall: 79, support: 56, morale: 62,
    gentry: 18, influence: 56, climate: '华北', terrain: '平原', flood: 1,
    note: '幽州北接燕山，南通河朔，是中原控御东北的锁钥。',
    tags: ['州治', '坚城', '商路'], capital: false,
  });
  C('fanyang', '范阳', '郡', 115.98, 39.5, '幽燕', 'wei', {
    pop: 31800, garrison: 2900, granary: 22400, wall: 61, support: 54, morale: 58,
    gentry: 10, influence: 45, flood: 1,
    note: '范阳卢氏冠冕之地。郡中世家门生故吏遍布幽冀。',
    tags: ['世家', '商路'],
  });
  C('zhongshan', '中山', '州', 114.98, 38.52, '河北', 'wei', {
    pop: 68000, garrison: 6300, granary: 51000, wall: 73, support: 55, morale: 60,
    gentry: 16, influence: 53, flood: 1,
    note: '中山为冀州重镇，城郭坚厚，河北有变必先争此地。',
    tags: ['州治', '坚城'],
  });
  C('xindu', '信都', '州', 115.6, 37.1, '河北', 'wei', {
    pop: 58000, garrison: 4900, granary: 44000, wall: 69, support: 52, morale: 57,
    gentry: 14, influence: 49, river: '漳水', flood: 2,
    note: '信都据河北腹心，粮道四通。流民多聚于此，民气浮动。',
    tags: ['州治', '粮仓'],
  });
  C('yecheng', '邺城', '州', 114.35, 36.32, '河北', 'wei', {
    pop: 106000, garrison: 9000, granary: 89000, wall: 84, support: 57, morale: 62,
    gentry: 26, influence: 66, river: '漳水', flood: 2,
    note: '邺城为河北都会，铜雀台旧址犹存。漳水贯城，仓廪殷实。',
    tags: ['州治', '坚城', '粮仓'],
  });
  C('hejian', '河间', '郡', 116.1, 38.45, '河北', 'wei', {
    pop: 27200, garrison: 2000, granary: 21000, wall: 57, support: 52, morale: 56,
    gentry: 8, influence: 38, flood: 1,
    note: '河间地处幽冀之间，多盐碱，民以煮盐贩运为业。',
    tags: ['盐场'],
  });
  C('cangzhou', '渤海', '郡', 116.85, 38.15, '河北', 'wei', {
    pop: 24600, garrison: 1800, granary: 18500, wall: 55, support: 53, morale: 56,
    gentry: 7, influence: 34, river: '浮水', flood: 1,
    note: '渤海郡濒海，有渔盐之利。海风盐雾，城垣易蚀。',
    tags: ['盐场', '海路'],
  });
  C('suiyang', '睢阳', '郡', 115.65, 34.4, '河南', 'wei', {
    pop: 30000, garrison: 2400, granary: 25000, wall: 62, support: 55, morale: 58,
    gentry: 9, influence: 41, terrain: '平原', flood: 1,
    note: '睢阳当汴泗之间，梁魏使节与商旅常经此地。',
    tags: ['商路'],
  });

  /* 并州 */
  C('jinyang', '晋阳', '州', 112.55, 37.87, '并州', 'wei', {
    pop: 86000, garrison: 10300, granary: 80000, wall: 82, support: 54, morale: 65,
    gentry: 20, influence: 58, river: '汾水', flood: 1, terrain: '盆地',
    note: '晋阳山河表里，仓城坚固。契胡部帅尔朱氏在此经营畜牧与部曲。',
    tags: ['州治', '坚城', '马场'],
  });
  C('lishi', '离石', '郡', 111.1, 37.52, '并州', 'wei', {
    pop: 16800, garrison: 1600, granary: 12000, wall: 52, support: 48, morale: 52,
    gentry: 5, influence: 28, river: '黄河', flood: 1,
    note: '离石在吕梁山中，扼黄河渡口，山道险狭。',
    tags: ['山城', '渡口'],
  });
  C('shangdang', '上党', '郡', 113.1, 36.2, '并州', 'wei', {
    pop: 25200, garrison: 2200, granary: 19000, wall: 61, support: 51, morale: 55,
    gentry: 7, influence: 35, terrain: '山地', flood: 0,
    note: '上党居太行之脊，号称“天下之脊”。东出滏口可下河北。',
    tags: ['山城', '关隘'],
  });
  C('pingyang', '平阳', '郡', 111.5, 36.08, '并州', 'wei', {
    pop: 33000, garrison: 3100, granary: 27000, wall: 63, support: 52, morale: 56,
    gentry: 9, influence: 39, river: '汾水', flood: 1, terrain: '盆地',
    note: '平阳在汾水下游，北通晋阳，南渡黄河可入关中。',
    tags: ['粮仓', '渡口'],
  });
  C('puban', '蒲坂', '关', 110.45, 34.85, '并州', 'wei', {
    pop: 4200, garrison: 1800, granary: 7000, wall: 70, support: 50, morale: 58,
    gentry: 2, influence: 18, river: '黄河', flood: 2,
    note: '蒲坂为黄河大渡，连接河东与关中。浮桥一断，两军隔河相望。',
    tags: ['渡口', '关隘'],
  });

  /* 河南 */
  C('luoyang', '洛阳', '都', 112.45, 34.62, '河南', 'wei', {
    pop: 182000, garrison: 15200, granary: 176000, wall: 93, support: 58, morale: 62,
    gentry: 38, influence: 78, river: '洛水', flood: 2, terrain: '盆地',
    note: '孝文帝迁都洛阳，天下衣冠所聚。太仓、常平仓并置，然权贵侵渔，府库渐虚。',
    tags: ['都城', '坚城', '粮仓', '朝廷'], capital: true,
  });
  C('hulao', '虎牢关', '关', 113.25, 34.82, '河南', 'wei', {
    pop: 3200, garrison: 1600, granary: 7200, wall: 86, support: 52, morale: 60,
    gentry: 1, influence: 14, terrain: '山地', flood: 0,
    note: '虎牢关扼洛阳东门，一夫当关，万夫莫开。',
    tags: ['关隘', '坚城'],
  });
  C('xuchang', '许昌', '郡', 113.82, 34.0, '河南', 'wei', {
    pop: 32400, garrison: 2700, granary: 28000, wall: 64, support: 54, morale: 57,
    gentry: 9, influence: 39, flood: 1,
    note: '许昌在颍水之滨，曹魏旧都。四野平旷，利于骑兵。',
    tags: ['旧都', '粮仓'],
  });
  C('chenliu', '陈留', '郡', 114.55, 34.7, '河南', 'wei', {
    pop: 28400, garrison: 2100, granary: 23800, wall: 59, support: 54, morale: 57,
    gentry: 8, influence: 37, river: '汴水', flood: 2,
    note: '陈留当汴水要冲，舟车四达，粮秣可由鸿沟转输。',
    tags: ['商路', '粮道'],
  });
  C('huatai', '滑台', '郡', 114.55, 35.5, '河南', 'wei', {
    pop: 24200, garrison: 3300, granary: 18000, wall: 65, support: 50, morale: 55,
    gentry: 6, influence: 32, river: '黄河', flood: 3, terrain: '平原',
    note: '滑台临黄河、当瓠子故道，地势低洼。夏秋大水，城垣常被冲啮。',
    tags: ['河防', '水攻', '粮道'],
  });
  C('puyang', '濮阳', '郡', 115.0, 35.75, '河北', 'wei', {
    pop: 21500, garrison: 2000, granary: 16200, wall: 58, support: 53, morale: 56,
    gentry: 6, influence: 33, river: '瓠子河', flood: 2,
    note: '濮阳在黄河下游，河堤与城池相依。水能护城，也能覆城。',
    tags: ['河防', '水攻'],
  });
  C('wancheng', '宛城', '郡', 112.5, 33.0, '荆襄', 'wei', {
    pop: 48000, garrison: 4300, granary: 39000, wall: 68, support: 53, morale: 58,
    gentry: 12, influence: 46, river: '淯水', flood: 1, terrain: '盆地',
    note: '宛城北通洛都，南下襄汉，是南阳盆地的门户。',
    tags: ['坚城', '粮仓'],
  });
  C('xinye', '新野', '县', 112.36, 32.5, '荆襄', 'wei', {
    pop: 12600, garrison: 900, granary: 8200, wall: 43, support: 52, morale: 55,
    gentry: 4, influence: 24, river: '淯水', flood: 1,
    note: '新野小县，当宛襄驿路。县仓虽薄，却是大军南下的中继。',
    tags: ['县治', '粮道'],
  });
  C('xuanhu', '悬瓠', '郡', 114.4, 33.0, '河南', 'wei', {
    pop: 27400, garrison: 3700, granary: 24200, wall: 67, support: 51, morale: 56,
    gentry: 7, influence: 35, river: '汝水', flood: 2,
    note: '悬瓠城形如垂瓠，三面环水。南北交战，常以此城为淮西根本。',
    tags: ['坚城', '水攻'],
  });
  C('yiyang', '义阳', '郡', 114.1, 32.1, '河南', 'wei', {
    pop: 20100, garrison: 4100, granary: 17200, wall: 71, support: 49, morale: 58,
    gentry: 5, influence: 30, terrain: '山地', flood: 1,
    note: '义阳三关之北，南北必争。城中多军户，习战而贫。',
    tags: ['边城', '关隘'],
  });
  C('guoyang', '涡阳', '县', 116.2, 33.5, '河南', 'wei', {
    pop: 10200, garrison: 1600, granary: 7600, wall: 50, support: 49, morale: 54,
    gentry: 3, influence: 22, river: '涡水', flood: 2,
    note: '涡阳当涡水之阳，城小却扼淮北通道。',
    tags: ['县治', '水攻'],
  });

  /* 齐鲁、徐州 */
  C('jinan', '济南', '郡', 117.0, 36.65, '河北', 'wei', {
    pop: 28200, garrison: 2200, granary: 23200, wall: 58, support: 55, morale: 58,
    gentry: 8, influence: 37, flood: 1,
    note: '济南在济水之南，盐铁之利颇盛。',
    tags: ['盐场'],
  });
  C('guanggu', '青州', '州', 118.45, 36.7, '河北', 'wei', {
    pop: 61000, garrison: 5300, granary: 48000, wall: 73, support: 56, morale: 60,
    gentry: 15, influence: 51, terrain: '平原', flood: 1,
    note: '青州据泰山之东，负海之利。广固城险，昔为南燕都。',
    tags: ['州治', '盐场', '坚城'],
  });
  C('langya', '琅琊', '郡', 118.4, 35.1, '河北', 'wei', {
    pop: 21200, garrison: 1800, granary: 18200, wall: 55, support: 55, morale: 57,
    gentry: 7, influence: 34, terrain: '丘陵', flood: 1,
    note: '琅琊王氏、颜氏旧望所在。山海之间，民风劲悍。',
    tags: ['世家'],
  });
  C('xiaqiu', '兖州', '州', 116.8, 35.6, '河南', 'wei', {
    pop: 40000, garrison: 3100, granary: 32000, wall: 64, support: 54, morale: 58,
    gentry: 10, influence: 42, river: '泗水', flood: 2,
    note: '兖州治瑕丘，泗水贯境。舟运可通淮泗。',
    tags: ['州治', '粮道'],
  });
  C('pengcheng', '彭城', '州', 117.2, 34.3, '河南', 'wei', {
    pop: 54000, garrison: 6200, granary: 43000, wall: 74, support: 53, morale: 59,
    gentry: 12, influence: 47, river: '泗水', flood: 2,
    note: '彭城据泗水，为南北锁钥。城高池深，然屡遭水攻。',
    tags: ['州治', '坚城', '水攻'],
  });
  C('xiapi', '下邳', '郡', 117.95, 34.35, '河南', 'wei', {
    pop: 24400, garrison: 2500, granary: 18200, wall: 62, support: 52, morale: 56,
    gentry: 6, influence: 33, river: '沂水', flood: 3,
    note: '下邳地势低洼，沂泗交汇。昔年曹操决水灌城，城遂破。',
    tags: ['水攻', '低地'],
  });

  /* 淮汉 */
  C('shouyang', '寿阳', '郡', 116.8, 32.6, '淮南', 'wei', {
    pop: 45000, garrison: 7900, granary: 39000, wall: 79, support: 51, morale: 61,
    gentry: 10, influence: 43, river: '淮水', flood: 2,
    note: '寿阳临淮，南北争衡。城北八公山，风声鹤唳之地。',
    tags: ['坚城', '边城', '水攻'],
  });
  C('hefei', '合肥', '郡', 117.27, 31.86, '淮南', 'liang', {
    pop: 30200, garrison: 7000, granary: 26200, wall: 75, support: 57, morale: 64,
    gentry: 7, influence: 37, river: '肥水', flood: 1, terrain: '丘陵',
    note: '合肥为江淮锁钥，梁魏相持。城小而坚，水陆皆便。',
    tags: ['坚城', '边城'],
  });
  C('zhongli', '钟离', '郡', 117.6, 32.9, '淮南', 'liang', {
    pop: 22400, garrison: 4900, granary: 20200, wall: 71, support: 56, morale: 63,
    gentry: 6, influence: 33, river: '淮水', flood: 2,
    note: '钟离在淮水南岸，梁军重镇。淮涨则舟师可直抵城下。',
    tags: ['边城', '水攻'],
  });
  C('guangling', '广陵', '州', 119.4, 32.4, '江东', 'liang', {
    pop: 62000, garrison: 6600, granary: 55000, wall: 72, support: 58, morale: 62,
    gentry: 14, influence: 48, river: '长江', flood: 3, terrain: '水乡',
    note: '广陵当邗沟入江之口，漕运与盐利皆盛。城低水近，最怕江潮。',
    tags: ['州治', '漕运', '水攻'],
  });
  C('jiankang', '建康', '都', 118.8, 32.06, '江东', 'liang', {
    pop: 238000, garrison: 26000, granary: 258000, wall: 92, support: 62, morale: 66,
    gentry: 45, influence: 80, river: '长江', flood: 2, terrain: '水乡',
    note: '梁都建康，台城巍峨，佛寺相望。士庶殷盛，而武备渐为国力所累。',
    tags: ['都城', '坚城', '粮仓', '漕运'], capital: true,
  });
  C('xiangyang', '襄阳', '州', 112.14, 32.0, '荆襄', 'wei', {
    pop: 62000, garrison: 9600, granary: 52000, wall: 82, support: 52, morale: 64,
    gentry: 13, influence: 48, river: '汉水', flood: 3,
    note: '襄阳据汉水之要，南船北马在此交汇。城西万山，城南岘山，易守而难攻。',
    tags: ['州治', '坚城', '水攻', '粮道'],
  });
  C('suijun', '随郡', '郡', 113.4, 31.7, '荆襄', 'liang', {
    pop: 15400, garrison: 1700, granary: 12200, wall: 49, support: 54, morale: 57,
    gentry: 4, influence: 26, terrain: '丘陵', flood: 1,
    note: '随郡在汉东，北接义阳，南蔽江陵。山林间多蛮部。',
    tags: ['山城'],
  });
  C('jiangling', '江陵', '州', 112.2, 30.3, '荆襄', 'liang', {
    pop: 80000, garrison: 10500, granary: 75000, wall: 78, support: 57, morale: 63,
    gentry: 19, influence: 55, river: '长江', flood: 3, terrain: '水乡',
    note: '江陵为荆州治所，长江与沮漳水交汇。城郭卑湿，堤防即城防。',
    tags: ['州治', '坚城', '水攻', '粮仓'],
  });
  C('xiakou', '夏口', '郡', 114.3, 30.6, '荆襄', 'liang', {
    pop: 34400, garrison: 5200, granary: 30000, wall: 68, support: 56, morale: 61,
    gentry: 8, influence: 38, river: '长江', flood: 3, terrain: '水乡',
    note: '夏口当汉水入江之处，双流交汇，舟师所聚。',
    tags: ['水攻', '商路', '漕运'],
  });
  C('jingling', '竟陵', '郡', 113.1, 30.65, '荆襄', 'liang', {
    pop: 25600, garrison: 2200, granary: 22200, wall: 53, support: 56, morale: 58,
    gentry: 6, influence: 31, river: '汉水', flood: 3, terrain: '水乡',
    note: '竟陵水泽环绕，堤垸纵横。水涨则道路尽断。',
    tags: ['水攻', '粮仓'],
  });
  C('xunyang', '寻阳', '郡', 115.98, 29.7, '江东', 'liang', {
    pop: 28400, garrison: 3700, granary: 24000, wall: 58, support: 57, morale: 60,
    gentry: 7, influence: 35, river: '长江', flood: 2, terrain: '水乡',
    note: '寻阳在长江中游，控鄱阳湖口，商旅与粮舟不断。',
    tags: ['漕运', '商路'],
  });

  /* 江东腹地：吴会、京口、宣城、鄱阳 */
  C('wujun', '吴郡', '郡', 120.6, 31.3, '江东', 'liang', {
    pop: 36000, garrison: 2700, granary: 32000, wall: 61, support: 60, morale: 62,
    gentry: 13, influence: 49, river: '太湖', flood: 2, terrain: '水乡',
    note: '吴郡为江左财赋之地，顾、陆、朱、张四姓盘根错节。田庄与商船沿着太湖铺开。',
    tags: ['州治', '粮仓', '商路', '水攻'],
  });
  C('kuaiji', '会稽', '郡', 120.6, 30.0, '江东', 'liang', {
    pop: 30400, garrison: 2300, granary: 28000, wall: 57, support: 59, morale: 61,
    gentry: 11, influence: 45, river: '浙江', flood: 2, terrain: '水乡',
    note: '会稽山水清嘉，山阴道上名士不绝。兰亭旧事之外，还有不肯入朝的乡里豪族。',
    tags: ['郡治', '粮仓', '商路'],
  });
  C('wuxing', '吴兴', '郡', 120.1, 30.9, '江东', 'liang', {
    pop: 22400, garrison: 1700, granary: 21000, wall: 52, support: 58, morale: 59,
    gentry: 8, influence: 38, river: '太湖', flood: 2, terrain: '水乡',
    note: '吴兴枕太湖，堤圩相连。沈氏一族在此经营多年，湖田与船户都是可用之力。',
    tags: ['水乡', '粮仓', '水攻'],
  });
  C('yixing', '义兴', '郡', 119.8, 31.4, '江东', 'liang', {
    pop: 16800, garrison: 1200, granary: 15000, wall: 48, support: 57, morale: 58,
    gentry: 5, influence: 30, river: '荆溪', flood: 1, terrain: '丘陵',
    note: '义兴在太湖西岸，荆溪贯穿。山间多茶园与窑场，商船可直下吴郡。',
    tags: ['县治', '商路'],
  });
  C('jingkou', '京口', '郡', 119.5, 32.2, '江东', 'liang', {
    pop: 28600, garrison: 4600, granary: 24000, wall: 67, support: 56, morale: 64,
    gentry: 9, influence: 42, river: '长江', flood: 2, terrain: '丘陵',
    note: '京口据长江南岸，北望广陵，是建康的东门。北府旧兵虽散，军户与酒肆还在。',
    tags: ['坚城', '军镇', '江防', '水攻'],
  });
  C('jinling', '晋陵', '郡', 119.9, 31.8, '江东', 'liang', {
    pop: 20400, garrison: 1800, granary: 18000, wall: 50, support: 57, morale: 58,
    gentry: 7, influence: 34, river: '运河', flood: 1, terrain: '平原',
    note: '晋陵处江南运河要冲，北接京口，南连吴会，粮舟日夜不绝。',
    tags: ['漕运', '商路', '粮仓'],
  });
  C('xuancheng', '宣城', '郡', 118.8, 30.9, '江东', 'liang', {
    pop: 17200, garrison: 1500, granary: 16000, wall: 49, support: 55, morale: 57,
    gentry: 6, influence: 32, river: '青弋江', flood: 2, terrain: '丘陵',
    note: '宣城在青弋江畔，南接新安，北通采石。山多田少，却有竹木与纸墨之利。',
    tags: ['山城', '商路'],
  });
  C('xinan', '新安', '郡', 118.3, 29.9, '江东', 'liang', {
    pop: 12400, garrison: 1100, granary: 11000, wall: 55, support: 54, morale: 58,
    gentry: 4, influence: 26, river: '新安江', flood: 1, terrain: '山地',
    note: '新安江穿山而过，滩多水急。这里是吴会通鄱阳、豫章的间道，也是山越旧地。',
    tags: ['山城', '间道'],
  });
  C('poyang', '鄱阳', '郡', 116.7, 29.2, '江东', 'liang', {
    pop: 18600, garrison: 1600, granary: 17000, wall: 50, support: 55, morale: 57,
    gentry: 5, influence: 29, river: '鄱阳湖', flood: 3, terrain: '水乡',
    note: '鄱阳控湖口，粮舟由赣水北上。湖面一涨，沿岸村圩便成泽国。',
    tags: ['水攻', '粮仓', '商路'],
  });

  /* 淮南：淮阴、盱眙 */
  C('huaiyin', '淮阴', '郡', 119.0, 33.6, '淮南', 'liang', {
    pop: 21400, garrison: 2500, granary: 20000, wall: 54, support: 55, morale: 60,
    gentry: 6, influence: 32, river: '淮水', flood: 2,
    note: '淮阴当淮泗之交，北趋彭城，南蔽广陵。梁魏在此拉锯，城头旗号换过多次。',
    tags: ['边城', '水攻', '粮道'],
  });
  C('xuyi', '盱眙', '郡', 118.5, 33.0, '淮南', 'liang', {
    pop: 14200, garrison: 1700, granary: 13000, wall: 53, support: 54, morale: 59,
    gentry: 4, influence: 27, river: '淮水', flood: 2,
    note: '盱眙在淮水南岸，隔河便是魏境。城小而坚，粮道一断便只能靠水寨。',
    tags: ['边城', '水攻'],
  });

  /* 荆襄南线：安陆、巴陵 */
  C('anlu', '安陆', '郡', 113.7, 31.3, '荆襄', 'liang', {
    pop: 15200, garrison: 1300, granary: 14000, wall: 47, support: 54, morale: 56,
    gentry: 5, influence: 29, river: '涢水', flood: 2, terrain: '丘陵',
    note: '安陆在涢水之滨，北接随郡，南蔽江陵。山林间蛮部与军户杂处。',
    tags: ['山城', '粮道'],
  });
  C('baling', '巴陵', '郡', 113.1, 29.4, '荆襄', 'liang', {
    pop: 19400, garrison: 1800, granary: 18000, wall: 52, support: 56, morale: 58,
    gentry: 6, influence: 31, river: '洞庭湖', flood: 3, terrain: '水乡',
    note: '巴陵临洞庭，湘水由此入江。湖上舟师与商舶并集，水涨时四野皆泽。',
    tags: ['水攻', '粮仓', '商路'],
  });

  /* 巴蜀：广汉、巴西、巴东 */
  C('guanghan', '广汉', '郡', 104.3, 31.0, '巴蜀', 'liang', {
    pop: 24400, garrison: 1900, granary: 23000, wall: 51, support: 58, morale: 60,
    gentry: 7, influence: 34, river: '湔江', flood: 1,
    note: '广汉在成都北面，沃野相连，是成都的北门与粮仓。',
    tags: ['粮仓', '商路'],
  });
  C('baxi', '巴西', '郡', 105.8, 31.5, '巴蜀', 'liang', {
    pop: 18400, garrison: 1600, granary: 16000, wall: 53, support: 56, morale: 59,
    gentry: 5, influence: 29, river: '嘉陵江', flood: 2, terrain: '丘陵',
    note: '巴西郡治阆中，嘉陵江绕城而过。山高谷深，历来是巴蜀北面的门户。',
    tags: ['山城', '粮道'],
  });
  C('badong', '巴东', '郡', 110.3, 31.0, '巴蜀', 'liang', {
    pop: 12200, garrison: 1400, granary: 10000, wall: 56, support: 53, morale: 57,
    gentry: 3, influence: 24, river: '长江', flood: 3, terrain: '山地',
    note: '巴东在三峡之间，江流湍急。城依山而筑，舟师顺流可下荆门。',
    tags: ['山城', '水攻', '江防'],
  });
  C('bajun', '巴郡', '郡', 106.55, 29.56, '巴蜀', 'liang', {
    pop: 28000, garrison: 2400, granary: 24000, wall: 58, support: 57, morale: 60,
    gentry: 7, influence: 35, river: '长江', flood: 3, terrain: '丘陵',
    note: '巴郡治江州，嘉陵江与长江在此交汇。舟师东下荆楚，商旅南入黔中。',
    tags: ['郡治', '水攻', '商路'],
  });
  C('fuling', '涪陵', '郡', 107.4, 29.7, '巴蜀', 'liang', {
    pop: 14800, garrison: 1300, granary: 12000, wall: 50, support: 55, morale: 58,
    gentry: 4, influence: 26, river: '乌江', flood: 2, terrain: '山地',
    note: '涪陵在乌江入江之处，山高水急。巴人旧部与汉人军户杂处。',
    tags: ['山城', '水攻', '边郡'],
  });
  C('zitong', '梓潼', '郡', 105.2, 31.6, '巴蜀', 'liang', {
    pop: 13600, garrison: 1200, granary: 12000, wall: 55, support: 56, morale: 59,
    gentry: 4, influence: 27, terrain: '丘陵', flood: 0,
    note: '梓潼当剑阁与成都之间，是蜀北的粮道与门户。',
    tags: ['山城', '粮道'],
  });
  C('suining', '遂宁', '郡', 105.6, 30.5, '巴蜀', 'liang', {
    pop: 16400, garrison: 1250, granary: 16000, wall: 47, support: 58, morale: 60,
    gentry: 4, influence: 27, river: '涪江', flood: 1, terrain: '丘陵',
    note: '遂宁居涪江中游，田畴相望，是川中米粮与盐运的集散地。',
    tags: ['粮仓', '商路'],
  });
  C('wanzhou', '万州', '郡', 108.4, 30.8, '巴蜀', 'liang', {
    pop: 11800, garrison: 1300, granary: 10000, wall: 52, support: 54, morale: 57,
    gentry: 3, influence: 23, river: '长江', flood: 3, terrain: '山地',
    note: '万州当三峡西口，江面狭窄，舟师在此候风。城小而险，粮道仰成都。',
    tags: ['山城', '水攻', '江防'],
  });
  C('lizhou', '利州', '郡', 105.8, 32.4, '巴蜀', 'liang', {
    pop: 14200, garrison: 1800, granary: 13000, wall: 57, support: 54, morale: 58,
    gentry: 4, influence: 28, river: '嘉陵江', flood: 1, terrain: '山地',
    note: '利州扼嘉陵江上游，北接汉中，南控阆剑，是蜀道北门。',
    tags: ['山城', '关隘', '粮道'],
  });
  C('yaan', '雅州', '郡', 103.0, 29.98, '巴蜀', 'liang', {
    pop: 9600, garrison: 900, granary: 8000, wall: 46, support: 54, morale: 58,
    gentry: 3, influence: 22, river: '青衣江', flood: 1, terrain: '山地',
    note: '雅州在青衣江畔，西通羌道，南接越嶲。茶马与山货在此交易。',
    tags: ['山城', '茶马', '商路'],
  });

  /* 关中 */
  C('changan', '长安', '州', 108.94, 34.34, '关中', 'wei', {
    pop: 110000, garrison: 9200, granary: 95000, wall: 85, support: 52, morale: 59,
    gentry: 30, influence: 67, river: '渭水', flood: 1, terrain: '平原',
    note: '长安为关中都会，城郭宏阔。丧乱之后户口未复，然关中之粟足以养兵。',
    tags: ['州治', '坚城', '粮仓', '西京'],
  });
  C('tongguan', '潼关', '关', 110.3, 34.6, '关中', 'wei', {
    pop: 4100, garrison: 2700, granary: 9200, wall: 88, support: 52, morale: 62,
    gentry: 1, influence: 13, terrain: '山地', river: '黄河', flood: 1,
    note: '潼关扼关中与中原之间，黄河与崤山夹峙。',
    tags: ['关隘', '坚城'],
  });
  C('lantian', '蓝田', '县', 109.3, 34.15, '关中', 'wei', {
    pop: 9200, garrison: 650, granary: 6100, wall: 41, support: 51, morale: 54,
    gentry: 3, influence: 22, terrain: '山地', flood: 0,
    note: '蓝田出美玉，亦为长安东南门户。',
    tags: ['县治', '山道'],
  });
  C('wuguan', '武关', '关', 110.5, 33.6, '关中', 'wei', {
    pop: 1600, garrison: 900, granary: 2800, wall: 78, support: 49, morale: 55,
    gentry: 1, influence: 11, terrain: '山地', flood: 0,
    note: '武关为秦楚古道要冲，关城依山，粮运艰难。',
    tags: ['关隘'],
  });
  C('shangluo', '上洛', '郡', 109.9, 33.9, '关中', 'wei', {
    pop: 12400, garrison: 1200, granary: 9200, wall: 53, support: 50, morale: 54,
    gentry: 3, influence: 23, terrain: '山地', flood: 0,
    note: '上洛在秦岭深处，商山道险，为关中通南阳之路。',
    tags: ['山城', '商路'],
  });
  C('wudu', '武都', '郡', 104.9, 33.35, '陇右', 'wei', {
    pop: 14200, garrison: 1600, granary: 11000, wall: 58, support: 47, morale: 52,
    gentry: 3, influence: 22, terrain: '山地', flood: 1,
    note: '武都居陇蜀之间，氐羌杂处，山险而粮少。',
    tags: ['山城', '边郡'],
  });

  /* 陇右、河西 */
  C('tianshui', '秦州', '州', 105.7, 34.6, '陇右', 'wei', {
    pop: 32000, garrison: 3900, granary: 23000, wall: 65, support: 47, morale: 53,
    gentry: 8, influence: 36, river: '渭水', flood: 1, terrain: '山地',
    note: '秦州为陇右门户，西通河湟，东屏关中。氐羌豪帅势力盘错。',
    tags: ['州治', '边城'],
  });
  C('longxi', '陇西', '郡', 103.9, 35.0, '陇右', 'wei', {
    pop: 20200, garrison: 1800, granary: 15200, wall: 55, support: 46, morale: 52,
    gentry: 5, influence: 27, terrain: '山地', flood: 0,
    note: '陇西李氏旧望所在，郡境山高谷深，马匹精良。',
    tags: ['马场', '边郡'],
  });
  C('jincheng', '金城', '郡', 103.8, 36.06, '陇右', 'wei', {
    pop: 24600, garrison: 3700, granary: 19000, wall: 63, support: 48, morale: 55,
    gentry: 6, influence: 31, river: '黄河', flood: 2, terrain: '河谷',
    note: '金城控黄河上游，西通河湟，北接凉州。',
    tags: ['渡口', '粮道'],
  });
  C('fuhan', '枹罕', '郡', 103.2, 35.6, '陇右', 'wei', {
    pop: 18400, garrison: 2600, granary: 14200, wall: 60, support: 45, morale: 51,
    gentry: 4, influence: 26, river: '黄河', flood: 1, terrain: '河谷',
    note: '枹罕为河州治所，羌汉杂处，战事频仍。',
    tags: ['边城'],
  });
  C('gaoping', '高平', '郡', 106.2, 36.0, '陇右', 'wei', {
    pop: 26200, garrison: 3500, granary: 22000, wall: 67, support: 44, morale: 51,
    gentry: 5, influence: 29, terrain: '山地', flood: 0,
    note: '高平控六盘山北道，西出陇右，东下关中。正光年间关陇之乱，此城首当其冲。',
    tags: ['坚城', '边城', '粮道'],
  });
  C('bogyul', '薄骨律镇', '镇', 106.3, 38.5, '河套', 'wei', {
    pop: 14600, garrison: 3000, granary: 11200, wall: 57, support: 44, morale: 50,
    gentry: 3, influence: 21, river: '黄河', flood: 2,
    note: '薄骨律镇在宁夏平原，引黄灌溉，粮产颇丰，然孤悬河外。',
    tags: ['军镇', '粮仓'],
  });
  C('tongwan', '统万城', '州', 109.0, 38.1, '朔漠', 'wei', {
    pop: 30200, garrison: 5900, granary: 32000, wall: 85, support: 42, morale: 52,
    gentry: 5, influence: 27, terrain: '荒漠', climate: '塞北', flood: 0,
    note: '统万城为赫连夏旧都，蒸土筑城，坚如铁石。然四野沙碛，粮道脆弱。',
    tags: ['坚城', '边城', '粮道'],
  });
  C('guzang', '姑臧', '州', 102.6, 37.9, '河西', 'wei', {
    pop: 70000, garrison: 7200, granary: 70000, wall: 78, support: 57, morale: 62,
    gentry: 20, influence: 58, river: '谷水', flood: 0, terrain: '绿洲',
    note: '姑臧为河西都会，商胡辐辏，仓廪殷实。北凉旧都，城郭壮丽。',
    tags: ['州治', '坚城', '商路', '粮仓'],
  });
  C('zhangye', '张掖', '郡', 100.45, 38.93, '河西', 'wei', {
    pop: 24400, garrison: 3000, granary: 26000, wall: 61, support: 54, morale: 58,
    gentry: 6, influence: 33, river: '弱水', flood: 1, terrain: '绿洲',
    note: '张掖取“张国臂掖”之意，为河西走廊中段枢机。',
    tags: ['绿洲', '商路'],
  });
  C('jiuquan', '酒泉', '郡', 98.5, 39.7, '河西', 'wei', {
    pop: 18200, garrison: 2400, granary: 20000, wall: 58, support: 55, morale: 59,
    gentry: 5, influence: 29, river: '弱水', flood: 1, terrain: '绿洲',
    note: '酒泉以泉得名，西通敦煌，北望居延。',
    tags: ['绿洲', '商路'],
  });
  C('dunhuang', '敦煌镇', '镇', 94.66, 40.14, '河西', 'wei', {
    pop: 22400, garrison: 4200, granary: 24000, wall: 65, support: 55, morale: 61,
    gentry: 8, influence: 38, terrain: '绿洲', flood: 0,
    note: '敦煌西陲，控西域商道。莫高窟佛寺与戍堡相望，商队由此出入玉门。',
    tags: ['军镇', '商路', '西陲'],
  });
  C('xiping', '西平', '郡', 101.8, 36.6, '陇右', 'wei', {
    pop: 12400, garrison: 2200, granary: 9200, wall: 56, support: 48, morale: 53,
    gentry: 3, influence: 21, river: '湟水', flood: 1, terrain: '河谷',
    note: '西平在湟水之滨，南接吐谷浑，西通青海。',
    tags: ['边郡', '渡口'],
  });
  C('tugu-camp', '伏俟城', '牙帐', 99.3, 35.7, '陇右', 'tugu', {
    pop: 12000, garrison: 11000, granary: 9000, wall: 30, support: 60, morale: 72,
    gentry: 2, influence: 14, terrain: '高原', climate: '陇右', flood: 1,
    note: '伏俟城为吐谷浑王城，依青海而居。城不甚坚，然骑兵飘忽，商路纵横。',
    tags: ['王城', '商路', '马场'],
  });

  /* 汉中、巴蜀 */
  C('hanzhong', '汉中', '州', 107.0, 33.07, '汉中', 'liang', {
    pop: 52000, garrison: 5400, granary: 40000, wall: 71, support: 52, morale: 58,
    gentry: 10, influence: 42, river: '汉水', flood: 2, terrain: '盆地',
    note: '汉中四塞，北依秦岭，南屏巴山。梁置梁州，栈道一断便成孤城。',
    tags: ['州治', '坚城', '粮仓', '边城'],
  });
  C('jiange', '剑阁', '关', 105.5, 32.3, '巴蜀', 'wei', {
    pop: 2200, garrison: 1900, granary: 6200, wall: 89, support: 52, morale: 64,
    gentry: 1, influence: 10, terrain: '山地', flood: 0,
    note: '剑阁居剑门天险，一夫当关。蜀道之难，至此为极。',
    tags: ['关隘', '坚城', '栈道'],
  });
  C('chengdu', '成都', '州', 104.07, 30.66, '巴蜀', 'liang', {
    pop: 152000, garrison: 12200, granary: 128000, wall: 80, support: 61, morale: 64,
    gentry: 32, influence: 70, river: '岷江', flood: 3, terrain: '平原',
    note: '成都沃野千里，天府之国。梁置益州，锦官城与市桥商旅不绝。',
    tags: ['州治', '坚城', '粮仓', '水攻'],
  });

  /* 州郡属县：每个县挂在郡/州治所下，占领治所会触发州郡归附。 */
  const COUNTY_SEEDS = [
    ['shuofang', '朔方', 'shuozhou'], ['linhe', '临河', 'wuyuan'],
    ['guangmu', '广牧', 'wuyuan'], ['dacheng', '大城', 'shuozhou'],
    ['yangshan', '阳山', 'shengle'], ['guyang', '稒阳', 'shengle'],
    ['sanfeng', '三封', 'wuyuan'], ['dingxiang', '定襄', 'yunzhong'],
    ['chengle', '成乐', 'shengle'], ['shanwu', '善无', 'pingcheng'],
    ['mayi', '马邑', 'pingcheng'], ['fanshi', '繁峙', 'pingcheng'],
    ['sanggan', '桑干', 'pingcheng'], ['yuyang', '渔阳', 'youzhou'],
    ['lulong', '卢龙', 'youzhou'], ['yongnu', '雍奴', 'fanyang'],
    ['wuzhong', '无终', 'fanyang'], ['lingzhi', '令支', 'fanyang'],
    ['nangong', '南宫', 'xindu'], ['fuliu', '扶柳', 'xindu'],
    ['xiabo', '下博', 'xindu'], ['wuyi', '武邑', 'xindu'],
    ['guangzong', '广宗', 'xindu'], ['quzhou', '曲周', 'yecheng'],
    ['chizhang', '斥章', 'yecheng'], ['qixian', '祁县', 'jinyang'],
    ['pingtao', '平陶', 'jinyang'], ['zhongdu', '中都', 'jinyang'],
    ['yuxian', '盂县', 'jinyang'], ['yangqu', '阳曲', 'jinyang'],
    ['yanshi', '偃师', 'luoyang'], ['gongxian', '巩县', 'luoyang'],
    ['mianchi', '渑池', 'luoyang'], ['shanxian', '陕县', 'luoyang'],
    ['yiyangx', '宜阳', 'luoyang'], ['weicheng', '渭城', 'changan'],
    ['xianyang', '咸阳', 'changan'], ['xingping', '兴平', 'changan'],
    ['gaoling', '高陵', 'changan'], ['didao', '狄道', 'longxi'],
    ['weiyuan', '渭源', 'longxi'], ['lintao', '临洮', 'longxi'],
    ['xianmei', '显美', 'guzang'], ['fanhe', '番禾', 'guzang'],
    ['linze', '临泽', 'zhangye'], ['zhaowu', '昭武', 'zhangye'],
    ['xiacai', '下蔡', 'shouyang'], ['pinga', '平阿', 'shouyang'],
    ['yicheng', '义成', 'shouyang'], ['xiquyang', '西曲阳', 'shouyang'],
    ['louxian', '娄县', 'wujun'], ['haiyu', '海虞', 'wujun'],
    ['wuxi', '无锡', 'jinling'], ['yangxian', '阳羡', 'yixing'],
    ['wucheng', '乌程', 'wuxing'], ['dangyang', '当阳', 'jiangling'],
    ['zhijiang', '枝江', 'jiangling'], ['yiling', '夷陵', 'jiangling'],
    ['yichengx', '宜城', 'xiangyang'], ['zhonglu', '中庐', 'xiangyang'],
    ['pixian', '郫县', 'chengdu'], ['xindux', '新都', 'chengdu'],
    ['linqiong', '临邛', 'chengdu'], ['shifang', '什邡', 'guanghan'],
    ['luoxian', '雒县', 'guanghan'], ['mianzhu', '绵竹', 'guanghan'],
    ['baozhong', '褒中', 'hanzhong'], ['chenggu', '城固', 'hanzhong'],
    ['mianyang', '沔阳', 'hanzhong'], ['xixiang', '西乡', 'hanzhong'],
  ];
  const COUNTY_ROADS = [];
  COUNTY_SEEDS.forEach((seed, i) => {
    const [id, name, seatId] = seed;
    const parent = CITIES.find((c) => c.id === seatId);
    if (!parent) { console.warn('属县治所不存在', id, seatId); return; }
    const angle = i * 2.399;
    const radius = 0.16 + ((i * 37) % 100) / 300;
    const lon = U.clamp(parent.lon + Math.cos(angle) * radius, 94.2, 121.9);
    const lat = U.clamp(parent.lat + Math.sin(angle) * radius * 0.75, 29.2, 42.8);
    C(id, name, '县', lon, lat, parent.region, parent.faction, {
      pop: 4200 + ((i * 977) % 7600),
      granary: 3600 + ((i * 311) % 6200),
      gentry: 2 + (i % 3),
      wall: 30 + ((i * 7) % 14),
      support: 50 + ((i * 13) % 12),
      morale: 52 + ((i * 7) % 10),
      river: parent.river || null,
      flood: parent.floodRisk || 0,
      terrain: parent.terrain,
      commandery: seatId,
      province: parent.region,
      note: `${name}为${parent.name}属县。治所易手，县中豪族往往随之观望。`,
      tags: ['县治', '属县'],
    });
    COUNTY_ROADS.push({ id, seatId });
  });

  // 州郡归属：郡/州/都治所自成一部，其余城按同区域最近治所归郡。
  const ADMIN_SEATS = CITIES.filter((c) => c.seat);
  CITIES.forEach((c) => {
    if (c.seat) {
      c.commandery = c.id;
      c.commanderyName = c.name;
      c.province = c.region;
      return;
    }
    // 军镇、关隘、牙帐不是郡县属城，不能因为邻近某个郡治就被并入该郡。
    if (['镇', '关', '牙帐'].includes(c.level)) {
      c.commandery = c.id;
      c.commanderyName = c.name;
      c.province = c.region;
      return;
    }
    if (!c.commandery) {
      let best = null;
      ADMIN_SEATS.forEach((s) => {
        if (s.region !== c.region) return;
        const d = Math.hypot(s.lon - c.lon, s.lat - c.lat);
        if (!best || d < best.d) best = { seat: s, d };
      });
      c.commandery = best ? best.seat.id : c.region;
      c.commanderyName = best ? best.seat.name : c.region;
    }
    if (!c.commanderyName) {
      const seat = CITIES.find((x) => x.id === c.commandery);
      c.commanderyName = seat ? seat.name : c.region;
    }
    c.province = c.province || c.region;
  });

  // 城池索引与补全
  BW.CITY_BY_ID = {};
  BwIndex();
  function BwIndex() {
    BW.CITIES.forEach((c) => {
      BW.CITY_BY_ID[c.id] = c;
    });
  }

  BW.INITIAL_KNOWN = [
    'woye', 'huaishuo', 'wuchuan', 'fuming', 'rouxuan', 'huaihuang', 'yuyi',
    'baidao', 'shengle', 'yunzhong', 'shuozhou', 'wuyuan', 'pingcheng',
    'rouan-camp', 'gaoche-camp',
  ];

  BW.MAP_FOCUS = {
    six: ['woye', 'huaishuo', 'wuchuan', 'fuming', 'rouxuan', 'huaihuang', 'yuyi', 'baidao', 'shengle', 'yunzhong', 'shuozhou', 'pingcheng', 'rouan-camp'],
    north: ['woye', 'huaishuo', 'wuchuan', 'fuming', 'rouxuan', 'huaihuang', 'pingcheng', 'shuozhou', 'jinyang', 'youzhou', 'zhongshan', 'xindu', 'yecheng', 'luoyang'],
    all: null,
  };

  /* ------------------------------------------------------------------ */
  /* 道路                                                               */
  /* ------------------------------------------------------------------ */
  const ROADS = (BW.ROADS = []);
  function R(a, b, type = '驿道') {
    if (!BW.CITY_BY_ID[a] || !BW.CITY_BY_ID[b]) {
      console.warn('未知道路节点', a, b);
      return;
    }
    ROADS.push({ a, b, type });
  }

  // 北境
  R('woye', 'wuyuan', '河谷道');
  R('woye', 'huaishuo', '草原道');
  R('woye', 'gaoche-camp', '草原道');
  R('huaishuo', 'baidao', '山道');
  R('huaishuo', 'wuyuan', '草原道');
  R('huaishuo', 'rouan-camp', '草原道');
  R('wuchuan', 'baidao', '山道');
  R('wuchuan', 'shengle', '草原道');
  R('wuchuan', 'fuming', '草原道');
  R('wuchuan', 'rouan-camp', '草原道');
  R('fuming', 'rouxuan', '草原道');
  R('fuming', 'gaoche-camp', '草原道');
  R('rouxuan', 'huaihuang', '草原道');
  R('rouxuan', 'gaoche-camp', '草原道');
  R('huaihuang', 'yuyi', '山道');
  R('yuyi', 'youzhou', '山道');
  R('gaoche-camp', 'rouan-camp', '草原道');
  R('baidao', 'shengle', '河谷道');
  R('shengle', 'yunzhong', '河谷道');
  R('yunzhong', 'shuozhou', '河谷道');
  R('yunzhong', 'wuyuan', '漕运');
  R('yunzhong', 'pingcheng', '驿道');
  R('shuozhou', 'pingcheng', '驿道');
  R('shuozhou', 'jinyang', '河谷道');
  R('pingcheng', 'yuyi', '驿道');
  R('pingcheng', 'zhongshan', '驿道');
  R('pingcheng', 'jinyang', '驿道');
  R('pingcheng', 'shuozhou', '驿道');
  R('tongwan', 'bogyul', '沙漠道');
  R('tongwan', 'lishi', '河谷道');
  R('tongwan', 'changan', '沙漠道');
  R('bogyul', 'gaoping', '驿道');
  R('bogyul', 'jincheng', '沙漠道');
  R('bogyul', 'wuyuan', '漕运');

  // 幽燕、河北
  R('youzhou', 'fanyang', '驿道');
  R('fanyang', 'zhongshan', '驿道');
  R('zhongshan', 'xindu', '驿道');
  R('zhongshan', 'yecheng', '驿道');
  R('zhongshan', 'jinyang', '山道');
  R('xindu', 'hejian', '驿道');
  R('xindu', 'yecheng', '驿道');
  R('hejian', 'cangzhou', '驿道');
  R('hejian', 'youzhou', '驿道');
  R('cangzhou', 'jinan', '驿道');
  R('yecheng', 'huatai', '驿道');
  R('yecheng', 'puyang', '驿道');
  R('yecheng', 'jinyang', '山道');
  R('huatai', 'puyang', '驿道');
  R('puyang', 'jinan', '驿道');
  R('jinan', 'guanggu', '驿道');
  R('jinan', 'xiaqiu', '驿道');
  R('guanggu', 'langya', '驿道');
  R('guanggu', 'jinan', '驿道');
  R('langya', 'xiapi', '驿道');
  R('xiaqiu', 'pengcheng', '驿道');
  R('xiaqiu', 'puyang', '驿道');
  R('pengcheng', 'xiapi', '驿道');
  R('pengcheng', 'suiyang', '驿道');
  R('pengcheng', 'guoyang', '驿道');
  R('xiapi', 'guangling', '驿道');
  R('suiyang', 'chenliu', '驿道');
  R('suiyang', 'xuchang', '驿道');
  R('guoyang', 'xuanhu', '驿道');

  // 并州、河南
  R('jinyang', 'lishi', '山道');
  R('jinyang', 'shangdang', '驿道');
  R('jinyang', 'pingyang', '河谷道');
  R('lishi', 'pingyang', '河谷道');
  R('shangdang', 'luoyang', '山道');
  R('shangdang', 'yecheng', '山道');
  R('pingyang', 'puban', '驿道');
  R('pingyang', 'luoyang', '驿道');
  R('puban', 'tongguan', '漕运');
  R('luoyang', 'hulao', '驿道');
  R('luoyang', 'chenliu', '驿道');
  R('luoyang', 'xuchang', '驿道');
  R('luoyang', 'wancheng', '驿道');
  R('luoyang', 'tongguan', '驿道');
  R('luoyang', 'shangdang', '山道');
  R('hulao', 'chenliu', '驿道');
  R('hulao', 'xuchang', '驿道');
  R('chenliu', 'xuchang', '驿道');
  R('chenliu', 'huatai', '驿道');
  R('xuchang', 'xuanhu', '驿道');
  R('xuchang', 'wancheng', '驿道');
  R('xuanhu', 'yiyang', '驿道');
  R('xuanhu', 'shouyang', '驿道');
  R('xuanhu', 'wancheng', '驿道');
  R('wancheng', 'xinye', '驿道');
  R('wancheng', 'yiyang', '驿道');
  R('xinye', 'xiangyang', '驿道');
  R('yiyang', 'xiangyang', '驿道');
  R('yiyang', 'suijun', '山道');
  R('shouyang', 'hefei', '驿道');
  R('shouyang', 'zhongli', '漕运');
  R('zhongli', 'guangling', '漕运');
  R('hefei', 'jiankang', '驿道');
  R('guangling', 'jiankang', '漕运');

  // 荆襄
  R('xiangyang', 'suijun', '驿道');
  R('xiangyang', 'jiangling', '驿道');
  R('suijun', 'xiakou', '驿道');
  R('jiangling', 'xiakou', '漕运');
  R('jiangling', 'jingling', '漕运');
  R('jingling', 'xiakou', '漕运');
  R('xiakou', 'xunyang', '漕运');
  R('xunyang', 'jiankang', '漕运');
  R('xunyang', 'hefei', '驿道');
  R('anlu', 'suijun', '驿道');
  R('anlu', 'xiakou', '驿道');
  R('anlu', 'jiangling', '驿道');
  R('baling', 'jiangling', '漕运');
  R('baling', 'xiakou', '漕运');

  // 江东腹地与淮南
  R('jiankang', 'jingkou', '漕运');
  R('jiankang', 'jinling', '驿道');
  R('jiankang', 'yixing', '驿道');
  R('jiankang', 'wujun', '漕运');
  R('jiankang', 'xuancheng', '驿道');
  R('jingkou', 'guangling', '漕运');
  R('jingkou', 'jinling', '驿道');
  R('jinling', 'wujun', '漕运');
  R('yixing', 'wuxing', '驿道');
  R('wujun', 'wuxing', '漕运');
  R('wujun', 'kuaiji', '漕运');
  R('wuxing', 'kuaiji', '驿道');
  R('kuaiji', 'xinan', '山道');
  R('xinan', 'xuancheng', '山道');
  R('xuancheng', 'poyang', '山道');
  R('poyang', 'xunyang', '漕运');
  R('huaiyin', 'guangling', '漕运');
  R('huaiyin', 'xuyi', '驿道');
  R('xuyi', 'zhongli', '漕运');

  // 巴蜀南线
  R('guanghan', 'chengdu', '驿道');
  R('baxi', 'guanghan', '驿道');
  R('baxi', 'hanzhong', '山道');
  R('badong', 'baxi', '山道');
  R('badong', 'jiangling', '漕运');
  R('guanghan', 'zitong', '驿道');
  R('guanghan', 'suining', '驿道');
  R('zitong', 'lizhou', '山道');
  R('lizhou', 'hanzhong', '山道');
  R('lizhou', 'baxi', '山道');
  R('suining', 'bajun', '漕运');
  R('bajun', 'fuling', '漕运');
  R('bajun', 'wanzhou', '漕运');
  R('fuling', 'badong', '漕运');
  R('wanzhou', 'badong', '漕运');
  R('chengdu', 'yaan', '驿道');
  R('chengdu', 'suining', '驿道');

  // 关中、陇右、汉中
  R('tongguan', 'changan', '驿道');
  R('changan', 'lantian', '驿道');
  R('lantian', 'wuguan', '山道');
  R('wuguan', 'shangluo', '山道');
  R('shangluo', 'wancheng', '山道');
  R('shangluo', 'changan', '山道');
  R('changan', 'hanzhong', '栈道');
  R('changan', 'tianshui', '驿道');
  R('hanzhong', 'jiange', '栈道');
  R('hanzhong', 'tianshui', '山道');
  R('hanzhong', 'wudu', '山道');
  R('jiange', 'chengdu', '栈道');
  R('wudu', 'tianshui', '山道');
  R('wudu', 'jiange', '山道');
  R('tianshui', 'longxi', '驿道');
  R('longxi', 'jincheng', '驿道');
  R('longxi', 'fuhan', '驿道');
  R('jincheng', 'fuhan', '河谷道');
  R('jincheng', 'gaoping', '驿道');
  R('jincheng', 'guzang', '驿道');
  R('jincheng', 'xiping', '河谷道');
  R('gaoping', 'changan', '驿道');
  R('fuhan', 'xiping', '山道');
  R('xiping', 'tugu-camp', '河谷道');
  R('guzang', 'xiping', '山道');
  R('guzang', 'zhangye', '驿道');
  R('guzang', 'bogyul', '沙漠道');
  R('zhangye', 'jiuquan', '驿道');
  R('jiuquan', 'dunhuang', '驿道');

  // 只保留历史上真正承担粮运与大军调动的干线：
  // 跨州道路、州/都与郡治之间的驿道，以及河漕、栈道、草原道、沙漠道。
  // 同州内部的重复驿道被筛去，避免地图上出现一张过密的交通网。
  const HISTORICAL_TRUNK = ROADS.filter((road) => {
    if (road.type !== '驿道') return true;
    const a = BW.CITY_BY_ID[road.a];
    const b = BW.CITY_BY_ID[road.b];
    if (!a || !b) return false;
    if ((a.province || a.region) !== (b.province || b.region)) return true;
    const parkA = a.level === '州' || a.level === '都';
    const parkB = b.level === '州' || b.level === '都';
    const importantA = a.level === '郡' || a.level === '关' || a.level === '牙帐';
    const importantB = b.level === '郡' || b.level === '关' || b.level === '牙帐';
    // 州/都到郡治、关隘、牙帐的驿道是历次北伐与粮运的干线，必须保留。
    return (parkA && importantB) || (parkB && importantA);
  });
  ROADS.length = 0;
  ROADS.push(...HISTORICAL_TRUNK);

  // 补回被裁掉、但确实是州郡之间唯一通路的几段干线。
  [
    ['cangzhou', 'hejian'],
    ['xinye', 'xiangyang'],
    ['guoyang', 'shouyang'],
    ['jiuquan', 'zhangye'],
    ['dunhuang', 'jiuquan'],
  ].forEach(([a, b]) => R(a, b, '驿道'));

  COUNTY_ROADS.forEach(({ id, seatId }) => R(id, seatId, '驿道'));

  BW.ROAD_ADJ = {};
  BW.CITIES.forEach((c) => { BW.ROAD_ADJ[c.id] = []; });
  ROADS.forEach((r) => {
    BW.ROAD_ADJ[r.a].push({ to: r.b, type: r.type });
    BW.ROAD_ADJ[r.b].push({ to: r.a, type: r.type });
  });

  BW.CITY_COUNT_BY_REGION = {};
  BW.CITIES.forEach((c) => {
    BW.CITY_COUNT_BY_REGION[c.region] = (BW.CITY_COUNT_BY_REGION[c.region] || 0) + 1;
  });

  /* ------------------------------------------------------------------ */
  /* 兵种、战法                                                          */
  /* ------------------------------------------------------------------ */
  BW.UNIT_TYPES = {
    骑: {
      id: '骑', name: '骑兵', icon: '骑', color: '#d08a54',
      strong: '弓', weak: '步',
      desc: '冲击力强，克弓手，惧结阵步卒。受雨水与泥泞影响。',
      base: { atk: 17, def: 9, speed: 18, morale: 4 },
    },
    步: {
      id: '步', name: '步卒', icon: '步', color: '#9aa084',
      strong: '骑', weak: '弓',
      desc: '结阵而战，克骑兵，惧箭雨。守城与持久战更佳。',
      base: { atk: 11, def: 16, speed: 9, morale: 6 },
    },
    弓: {
      id: '弓', name: '弓手', icon: '弓', color: '#87a0a0',
      strong: '步', weak: '骑',
      desc: '远程杀伤，克步卒，惧骑兵近身。雨天战力大减。',
      base: { atk: 15, def: 7, speed: 12, morale: 2 },
    },
    械: {
      id: '械', name: '器械', icon: '械', color: '#b0a078',
      strong: '城', weak: '骑',
      desc: '攻城拔寨之用，野战笨重。可削弱城防。',
      base: { atk: 9, def: 11, speed: 5, morale: 2 },
    },
  };

  BW.MOVES = {
    charge: {
      id: 'charge', name: '突击', icon: '突', cost: 22, power: 46,
      desc: '全力冲击敌阵，伤害高，有几率造成溃乱。',
      tags: ['物理', '骑'],
    },
    guard: {
      id: 'guard', name: '固守', icon: '守', cost: 8, power: 18,
      desc: '收拢阵型，本回合防御提升，恢复气力。',
      tags: ['防御'],
    },
    volley: {
      id: 'volley', name: '齐射', icon: '射', cost: 18, power: 38,
      desc: '远程覆盖，受雨天与大风影响。',
      tags: ['远程'],
    },
    inspire: {
      id: 'inspire', name: '鼓阵', icon: '鼓', cost: 6, power: 0,
      desc: '提振士气，恢复气力，并使下一击更重。',
      tags: ['鼓舞'],
    },
    feint: {
      id: 'feint', name: '诈败', icon: '诈', cost: 14, power: 20,
      desc: '佯退诱敌，降低敌军士气；若敌将鲁莽，可反手重击。',
      tags: ['计谋'],
    },
    desperate: {
      id: 'desperate', name: '死战', icon: '死', cost: 30, power: 64,
      desc: '置之死地而后生。士气低于四十时可用，自身亦受折损。',
      tags: ['决死'],
    },
    reinforce: {
      id: 'reinforce', name: '换阵', icon: '换', cost: 14, power: 0,
      desc: '退入后阵，换一支生力军上阵。',
      tags: ['调度'],
    },
    surrender: {
      id: 'surrender', name: '招降', icon: '降', cost: 20, power: 0,
      desc: '敌军士气低落时喝令其弃械。成功后可不战而胜。',
      tags: ['劝降'],
    },
  };

  BW.HISTORY_NOTES = [
    {
      title: '六镇之乱',
      body: '六镇为北魏北边军镇，戍卒多为拓跋部族与军户。孝文帝迁洛后，六镇地位下降，粮饷不继，镇将与豪强侵渔。正光五年（524），沃野镇民破六韩拔陵杀将起兵，诸镇响应，北魏由盛转衰的序幕由此拉开。',
      source: '《魏书·肃宗纪》',
    },
    {
      title: '边镇军粮',
      body: '六镇军粮多仰内地转输，路远费重。边将常侵夺军资，戍卒“资绢自随，不入公库，任其私用，常苦饥寒”。游戏中的仓廪、军饷、贪墨与粮道，皆由此生发。',
      source: '《魏书》卷四十四',
    },
    {
      title: '舆图与城池',
      body: '游戏按正光五年形势选取州、郡、县、镇、关与牙帐，用近似经纬定位铺陈于平面舆图。城池户口、储粮、城墙、驻军为史势与游戏性结合后的估算，不是精确统计。',
      source: '据《魏书·地形志》及北朝政区研究整理',
    },
    {
      title: '水攻与天时',
      body: '北朝战史中，水攻屡见。寿阳、彭城、下邳、江陵、襄阳等城皆临水低洼，夏秋霖雨时最具水攻条件。游戏中需城池近水、雨季水涨、并付出筑堰与兵力代价，方可决水灌城。',
      source: '据《水经注》与北朝战例概括',
    },
    {
      title: '劝降与许诺',
      body: '乱世之中，守将与豪帅常以官职、财货、保全部曲为条件开城。许诺可以换来城池，也会留下未偿的债。游戏把势力大小、兵力对比、士气、存粮、声望与贿赂一并计入劝降判断。',
      source: '据汉魏南北朝政治与军事惯例概括',
    },
    {
      title: '萧梁与江左',
      body: '萧衍代齐建梁，都建康，据江东、淮南、荆襄与益州。梁武帝崇佛修文，台城冠盖云集；江左士族如吴郡顾陆、会稽虞谢，门第与乡里势力仍是起家的重要资本。南北在淮汉之间长期拉锯，合肥、钟离、寿阳、襄阳皆为争衡之地。',
      source: '据《梁书》《南史》及南朝政区研究概括',
    },
    {
      title: '叙事说明',
      body: '本作没有固定剧情线。事件由“天机”叙事引擎依据人物、势力、地点、资源、因果记忆与近期行动生成；同一局中不会自动重演另一局的剧情。你也可以接入大模型，让天机现写一幕。',
      source: '游戏系统说明',
    },
  ];
})();

