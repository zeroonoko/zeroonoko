# 架构说明

## 目标

把《北魏枭雄·六镇风起》当作一个可持续维护的单机游戏工程，而不是一次性演示页。当前基线优先保证：

1. 世界数据可校验；
2. 核心状态可测试；
3. 存档可恢复、可迁移；
4. Web / Windows 两个目标从同一份源码构建；
5. 发布物可重复生成。

## 运行分层

```text
index.html
  ├─ styles/base.css        基础布局、标题页、主界面、响应式断点
  ├─ styles/main.css        弹层、事件、战斗、围城、平叛等模块样式
  └─ js/
      ├─ version.js         产品版本/构建标记
      ├─ utils.js           随机、格式化、存储、事件总线、日期
      ├─ data.js            静态世界数据：城池、道路、势力、六镇、兵种、战法
      ├─ state.js           游戏状态、经济、仕途、存读档、平叛、世界模拟
      ├─ director.js        「天机」事件导演、历史大事件、后果结算
      ├─ actions.js         行动定义与执行：募兵、行军、商行、朝堂……
      ├─ battle.js          野战、围城、守城、水攻、劝降、俘虏
      ├─ map.js             Canvas 舆图、投影、势力色块、路线、交互
      ├─ ui.js              页面渲染、弹层、HUD、输入、自动史线
      └─ main.js            启动、标题页、调试入口
```

运行时不使用打包器，全部脚本按顺序加载到全局 `window.BW` 命名空间。这是为了保持 WebView2 桌面壳、静态 Web 与调试工具共用同一套文件。工程脚本只负责校验、构建、发布，不改变运行时加载方式。

## 核心不变量

- `BW.CITIES` 中城池 `id` 唯一，`BW.CITY_BY_ID` 与之一致。
- 每条道路双向可达，`BW.ROAD_ADJ` 不允许自连。
- `BW.TOWNS` 六镇必须指向存在的城池。
- 活跃势力必须有存在的都城。
- `S.VERSION` 是存档 schema 版本；`BW.BUILD.version` 是产品版本，二者不要混用。
- 投主状态由 `S.canJoinFaction` 统一约束：在任时不可改投；辞官后可重新择主；自立后不可再以臣属身份投人。`player.joinedOnce` 仅作历史标记，不再作为永久禁令。
- 平叛状态保存在 `world.suppression`；只有玩家主导的攻城（`playerLed`）才计入平叛进度。
- 粮市交易由 `S.grainMarket` / `S.tradeGrain` 统一处理；买粮减少城中仓廪，卖粮增加城中仓廪，价格来自 `S.market` 的当月粮价。
- 出征兵力由 `B.openSiege(st, cityId, { forceSize })` 记录；`B.openField` 用 `spec.playerForceSize` 只生成出征部分的临时战斗单位，伤亡回写到真实部曲，留守部曲不参加战斗。
- 围城以 `s.forceSize` 计算强攻、断粮、援军战、军粮与劝降；`s.reserveSize` 用于战斗后重算剩余出征兵力。
- 行商随行人数由 `A.doTrade` 的 `people` 参数处理，影响工钱与遇劫风险；不改变常备军编制。
- 出生地来自 `BW.TOWNS`，可对应北魏六镇或萧梁的建康/吴郡/会稽/京口；江南起家会按所在城池势力将玩家初始阵营设为梁。
- 世界城池定义在 `js/data.js`，新增城池须同时补齐 `BW.ROADS`，否则会成为孤城；旧存档由 `S.migrate` 补入缺失城池。
- 都城陷落由 `S.checkCapitalFall` 处理：记录 `world.capitalFall`，按 `BW.LEAGUE_TEMPLATES` 生成动态盟军，写入 `world.coalitions` 与战争列表；盟军目标保存在 `faction.goal`。
- 将帅系统以 `st.generals` 与 `st.army.generalId` 保存；`B.openField` 按 `S.generalBonus` 调整部曲攻击、防御、士气与训练。
- 部曲披甲率保存在 `unit.armor`（0–95）；`B.computeDamage` 使用 `S.armorAttackMultiplier` 与 `S.armorDefenseMultiplier` 同时放大攻防，敌军在 `buildEnemyUnits` 中按训练/城防生成披甲。
- 自立势力 `S.maxTerritories` 返回无限名额；出征多军编组由 `S.mergeArmiesForCampaign` 把选中的别部并入主力，战后再由玩家重新分兵。
- 称王/称帝的国号写入 `player.dynastyName`、称号与 `factions.player.name`；`S.claimKingdom`/`S.claimEmpire` 接收并格式化国号。
- 傀儡朝政保存在 `world.puppetEmperor`；`S.isWeiBloc` 定义北魏/地方盟军，`S.isAtWar` 在奉迎期间对玩家与魏系返回非交战；`S.issueEdict` 负责圣旨归顺与创建 `anti_puppet` 讨逆军。
- 每座城有 `seat`、`commandery`、`commanderyName`、`province`；`S.triggerCommanderySurrender` 在占领治所后把同郡属县直接归入玩家，邻郡城按民心/声望概率选择降玩家或转投邻郡。镇、关、牙帐作为独立军事节点，不参与郡县属城分配，避免盛乐治所误并六镇。
- 属县由 `COUNTY_SEEDS` 在数据层生成，每个属县通过 `COUNTY_ROADS` 连回治所；旧存档由 `S.ensureCityAdministration` 补全行政归属。
- 全军补甲由 `S.upgradeArmyArmor` 结算，`S.armorUpgradeCost` 按部曲人数与当前披甲计价；多城圣旨由 `S.issueEdicts` 统一扣费、冷却并逐城判定；`S.territoryAdminBonus` 把城市数量转换为每月额外银收；`S.maxFarmOutput`/`S.maxCityWall` 约束城池开发。
- 军队模型由 `S.armyList` 统一暴露主力与别部；`S.assignDetachmentGeneral` 让各军独立任命主帅；`S.isNearFactionTerritory`/`S.pathWithinFactionReach` 定义本势力控制范围与可走路线；`S.isFactionBorderCity`/`S.canArmyAttack` 允许进攻与本势力边境相邻的城市，但禁止未接壤的远方目标；`S.revealFactionBorder` 在打开出击面板时揭示全部边境目标；行军可抵达本势力控制城池或与其相邻的非本势力城池，`S.canArmyAttack` 允许军队在目标城下就地攻城；攻城通过 `B.openSiege` 保留围城步骤，并通过临时换入别部实现别部独立围城。
- 守军由 `S.maxCityGarrison` 按人口与等级计算，`S.syncCityGarrisons` 在非围城时补足；守军不进入 `S.totalTroops`，不能调出野战。
- `st.army.siegeGear` 保存攻城器械装备度；`S.upgradeSiegeGear` 提升装备度，`S.siegeGearFactor` 与 `S.surrenderAssessment` 的器械项影响强攻与劝降。
- 匪患按地区有限计数；`S.isRegionBanditryCleared` 判定清零，`D.buildLocal` 用 `cfg.combat` 过滤柔然游骑、粮道伏击、雪夜袭屯等小规模交战事件，非交战事件不受影响。
- 尔朱氏在 `BW.FACTIONS.erzhu` 带 `boss/powerMult/rulerStats` 霸主参数，`S.factionStats` 应用战力倍率；`S.checkErzhuCollapse` 在晋阳失守或最后一城丢失时调用 `S.splitErzhuSuccessors`，把剩余城池按武川/怀朔/尔朱旧部分配并建立三派势力。
- 阵营一致性由 `S.isRebelAligned`/`S.isWeiCourt`/`S.isSuppressionCourt` 统一判定；平叛页签、请缨与平叛目标允许魏廷或建康梁廷，魏廷专属朝堂事件仍只对魏廷开放。`S.joinFaction` 改换阵营时撤销平叛诏书，`S.ensureWorldExtras` 修复旧存档“已投六镇却仍是魏臣”的错位。
- `S.warAuthorization`/`S.declareWarByPlayer` 为玩家请战入口：有主上时检查恩宠与军功并扣政治成本，无主时自主宣战；`S.enemyOffensive` 在月结中让敌方从边境主动进攻玩家势力，城中有玩家则转入守城战，否则按城防自动结算。
- `S.isIndependentFaction`/`S.aidCandidates`/`S.requestAid` 为独立势力外交求援：消耗礼银粮秣，按关系、声望与共同敌人计算成算，可获援军别部、粮银或请对方牵制敌军；援军从 `S.aidCommander` 取具体主将并记录人数。
- `B.autoResolveField` 默认接替手动战阵，按双方单位战力、士气、训练与披甲结算；`UI.settings.autoBattle` 可关闭。围城守军可在 `defenseWithdraw` 中收兵弃城，低士气守军也会在 `advanceSiegeDays` 中自行收兵。
- 档案存储使用主存档、自动备份键与 `S.slotKey(i)` 三个手动槽；`S.saveSlot`/`S.listSlots`/`S.loadSlot`/`S.deleteSlot` 管理槽位，`S.exportSave`/`S.importSave` 处理 Base64 文本或原始 JSON 的导入导出，导入仍走 `S.migrate` 迁移。
- `S.factionDestroyed` 在势力最后一座城易手后把国灭事件写入 `world.factionFallQueue`，`S.checkUnification` 在玩家占尽全城时写入 `world.unified`；`UI.playWorldAnimations` 负责国灭与一统动画。`S.independentReliefCapacity` 以 `(银+粮)/2` 计算独立势力募兵上限，`S.spendReliefResources` 实际扣钱粮。
- 玩家体质归零时，`UI.trySuccession` 取主力主将调用 `S.succeedWithGeneral`：继承势力、部曲与局面，移除该将并恢复体质；无主将才进入 `showGameOver`。
- 每支别部通过 `d.generalId` 或 `d.commanderName` 拥有将领/代领；`S.detachmentCommander` 负责补齐代领，`S.assignDetachmentGeneral` 禁止把主力主帅同时调去别部，`S.splitArmy` 在拆兵时保留主力主帅。
- `S.isSouthernOrigin` 判定江左出身；`S.checkTimers` 为其改排 `liang_northern_expedition`、`liang_chen_qingzhi`、`liang_houjing`、`liang_taicheng` 四段南梁主剧情，并用 `S.advanceNorthernBackground` 只推进北方背景；`D.major` 对江左角色屏蔽六镇/关陇/河北/尔朱主事件。
- 北朝后期由 `S.ensureNorthernFactions` 建立东魏、西魏、北齐、北周四套势力模板；`S.splitNorthernWei` 按城位置分治，`S.foundNorthernQi`/`S.foundNorthernZhou`/`S.unifyNorthernDynasties` 完成代魏、灭齐与国灭入队。`S.checkTimers` 依次排入 `northern_split`、沙苑、邙山、玉壁、齐代魏、周代魏与周灭齐。
- `S.cityCommander` 为每座敌城生成守将与“上面猜忌”值；`S.surrenderAssessment` 普通状态把劝降压到约 2%–38%，守将猜忌 ≥60 或粮尽才提高到 76% 以上。`S.armorAttackMultiplier`/`S.armorDefenseMultiplier` 与 `S.playerFieldPower` 同步放大披甲权重。
- `S.ensureFactionWarlords` 以 `city.province` 为州单位建立军阀并把每座城挂到军阀与守将；`S.checkFactionSeatFall` 在治所失守且未突围时调用 `S.splitFactionWarlords`。后者只保留最大的三个州级军府，其余州部按经纬度并入最近军府，并给新军府打 `successorWarlord` 标记以避免二次无限碎裂。`S.assignCityGovernor` 允许自立玩家把将领任命为城守，城邑页与天下页分别显示守将与军阀排名。
- `map.js` 按 `REGION_COLORS` 绘制地域色层与纹理，山脉加入暖色山脊/雪线，河流使用青蓝渐变，势力光晕、边界与道路提高色彩层次；所有绘制保持在 Canvas 单帧内完成。
- `UI.installButtonTips` 用事件委托为所有按钮显示 `#ui-tip` 说明浮层，`UI.tipData` 按 `data-side-action`/`data-tab`/`id` 等取 `UI.BUTTON_TIPS`，无配置时从按钮名、`title`、`aria-label` 和禁用状态兜底；MutationObserver 覆盖动态弹层按钮。
- `UI.installCityAlerts` 监听 `cityChanged`，只对本势力得失城生成右上角警讯卡；`data.js` 在建县道前按“跨州/州都至郡关牙帐”筛选历史干线，`map.js` 的 `isMajorRoad` 再决定舆图是否绘制，保证存档路网连通而画面不过密。南朝出身由 `S.isSouthernOrigin` 统一阻断平叛目标和请缨。
- `S.cityFiscalIncome` 按人口、民心、城池等级与 `S.cityBanditSecurity` 计算每城月税，`S.monthTick` 汇总；每清一股匪患 `S.cityBanditSecurity` 提高一档。`S.cityPurchasePrice` 以人口、守军、城墙、粮产与等级计算购价，`S.canBuyCity`/`S.buyCity` 负责邻近、未交战、非都城限制与成交。`S.canTuntian` 和 `city.tuntianCount` 限制每城五次屯田。
- `S.nearestBorderCity` 按“本势力边境 → 本势力任意城 → 非敌对边境 → 非敌对城”的优先级按经纬度距离选退路；`S.escapePlayerToNearestBorder` 在玩家所在城易帜、守城突围/收兵或自动时间线弃城时移动 `st.locationId`，扣少量体质与士气并发出 `playerEscaped` 事件。
- `D.authorStory` 调 `D.remoteStory`（复用 `D.config.endpoint`，可带 `D.config.apiKey` 的 Bearer 鉴权）或本地兜底，`D.storyAudit` 分史实审核与穿越者安全检查；史实通过后 `D.saveCustomStory` 写入 `st.story.customStories`，同时由 `D.applyStoryEffects` 按白名单上限结算银粮、声望、军功、士气、猜疑、四维与当前城池参数；`D.pickCustomStory` 以 20% 概率在 `D.next` 中注入偶发事件。`D.removeCustomStory` 删除设定，但已结算参数不回滚。`S.siegeForceCheck` 以守军两倍为门槛，`B.openSiege` 标记 `underStrength` 后只保留断粮道，`advanceSiegeDays`/`defenseRecoverSupply` 支持守军恢复粮道。
- `S.revealAllCities` 在初始化和迁移时揭示全图；`S.checkTimers` 按年月自动排入六镇、关陇、河北与尔朱荣大事件；尔朱荣军议链 `erzhu_council → erzhu_capital → erzhu_talent` 将军议选择写入 `world.erzhuChoices`，并影响势力战力、洛阳归属与三派分化。
- 别部保存在 `st.detachments`，每支有自己的 units/general/location/status；`S.advanceDetachments` 随 `S.advanceDays` 推进，敌城抵达时调用 `S.resolveDetachmentAssault`。
- 匪患保存在 `world.banditry[region]`，以 total/cleared 计数，清零后不再补充。
- 世家分族关系保存在 `city.clanRelations`；`S.gentryGrainFactor` 混合分族与总体关系，月结粮税与城中粮产增长都乘此系数。
- 自立后 `S.canIndependence` 永久返回 false；称王/称帝由 `S.canClaimKingdom`、`S.canClaimEmpire` 控制，分别要求五城与平城/州都级城池。
- 自动史线只推进时间与剧情，不替玩家选择事件选项。

## 存档

- 主键：`BW.SAVE_KEY`。
- 备份键：`S.SAVE_BACKUP_KEY`。
- 每次保存先备份上一份主存档；主存档解析失败时自动尝试备份，并在 UI 提示。
- `S.migrate` 负责补全旧字段；新增字段必须在这里给默认值。
- 存档保留 `version`（schema）与 `buildVersion`（产品版本）。

## 世界模拟

- 玩家行动通过 `S.advanceDays` 推进时间。
- 每月触发 `S.monthTick`：俸禄、赋税、军饷、军粮、民心、守军、世界战事、平叛期限。
- 历史大事件由 `S.checkTimers` 在日期/局势条件满足时写入 `world.pendingMajor`；`Director.next` 消费。
- 自动史线由 `UI.startAutoTimeline` 驱动：每刻推进 2 日，遇到弹层、事件、战斗、守城即暂停。

## 构建目标

| 目标 | 入口 | 产物 |
|---|---|---|
| Web | `tools/build-web.cjs` | `build/web`、网页 zip |
| Windows 便携 | `tools/build-release.ps1` | `dist/*-便携版.zip` |
| Steam depot | `tools/build-release.ps1` | `dist/*-Steam仓库.zip` |
| 桌面开发调试 | `desktop/MainForm.cs` + `BW_*` 环境变量 | 截图/日志 |

## 已知限制

- Web 当前桌面优先，手机触控与竖屏布局未完成。
- 远程大模型叙事接口未纳入静态 Web 构建；默认本地导演。
- Steamworks SDK、成就、云存档未接入。
- 没有账号系统、云存档、排行榜。
- 美术仍以程序化 SVG/CSS 为主，未进入正式商业美术管线。
