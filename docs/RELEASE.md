# 发布流程

## 前置

- Node.js >= 18（仅用于检查/测试/Web 构建）。
- .NET SDK 10（桌面发布）。
- Windows x64。
- 首次桌面发布需要 WebView2 运行时；开发机还应能访问 Visual Studio 的 WebView2 程序集（见 `desktop/BeiweiXiaoxiong.csproj`）。

## 版本

1. 修改 `package.json` 的 `version`。
2. 同步修改 `js/version.js` 的 `version`。
3. 在 `CHANGELOG.md` 记录。
4. `node tools/check.cjs` 会校验两者一致。

## 验证

```powershell
node tools/check.cjs
node tests/run.cjs
```

`check` 会做：JS 语法编译、入口文件检查、版本一致性、世界数据校验。
`tests` 是无 DOM 核心回归测试，覆盖数据、投主、存档备份、平叛、历史事件、月结与自动史线状态。

## 构建

```powershell
# 只构建 Web 静态目录 -> build/web
node tools/build-web.cjs

# 完整发布：检查、测试、Web、桌面、便携包、Steam depot、网页包、SHA256
powershell -NoProfile -ExecutionPolicy Bypass -File tools/build-release.ps1
```

产物在 `dist/`：

- `北魏枭雄-v<version>-网页版.zip`
- `北魏枭雄-v<version>-便携版.zip`
- `北魏枭雄-v<version>-Steam仓库.zip`
- `SHA256SUMS.txt`
- 活动目录 `dist/北魏枭雄/`（桌面快捷方式指向这里）

## 桌面构建细节

`tools/build-release.ps1` 会：

1. 从 `build/web` 重新生成 `desktop/Resources/wwwroot.zip`；
2. `dotnet publish` 自包含、非单文件、x64；
3. 复制 `wwwroot`、启动脚本、说明；
4. 生成便携包；
5. 生成去掉脚本/说明的 Steam depot；
6. 更新活动目录与校验和。

## 冒烟测试

Windows 桌面壳支持 `BW_*` 环境变量。至少验收：

| 模式 | 内容 |
|---|---|
| `title` | 标题页/版本标识 |
| `create` | 建角页、循史入局按钮 |
| `initial` | 主界面、行动栏 |
| `event` | 事件弹层 |
| `battle` | 野战 |
| `siegeencircle` | 围城 |
| `armor` | 军府披甲率与部曲披甲显示 |
| `campaignarmies` | 各军分驻、独立主帅的出击面板 |
| `campaignsiege` | 围城步骤 |
| `detachmentsiege` | 别部独立围城与器械装备度 |
| `kingdom` | 自立后的称王称帝面板 |
| `dynasty` / `puppet` | 自定国号与奉迎傀儡皇帝面板 |
| `commandery` | 州郡治所与属县归附面板 |
| `bulkarmor` | 全军一次补甲与按人数计费面板 |
| `coalition` | 洛阳陷落后的地方盟军 |
| `generals` / `detachments` | 将府与别部界面 |
| `bandit` | 地区匪患与剿匪入口 |
| `jiangnancreate` / `jiangnan` | 江南士族建角与建康开局 |
| `recruit` / `recruitcustom` | 募兵弹层与自定义人数成军 |
| `campaign` / `campaignsiege` | 出征兵力输入与带 100 人围城 |
| `trade` | 行商随行人数输入 |
| `earlytask` | 无城池时的边镇任务弹层 |
| `grain` / `grainbuy` | 粮市弹层与买入事务 |
| `rejoin` | 辞官后的重新择主界面 |
| `suppress` | 平叛页 |
| `historystart` | 自动史线启动 |
| `autoflow` | 事件后自动恢复 |

发布前还要检查：

- `userdata` 与 `startup.log` 未被打进包；
- 便携包内 `启动游戏.cmd`、`修复防火墙并启动.cmd` 使用 CRLF 且为 ASCII 内容；
- `launch.ps1`/`fix_firewall.ps1` 保存为 UTF-8 BOM（脚本内含中文 exe 文件名）；
- Web 通过 HTTP 服务访问，而不是 `file://`。

## 已知发布阻塞

- 正式商业发行仍需处理版号、主体、内容审核（国内）。
- Steam 上架前需 Steamworks AppID、商店素材、WebView2 运行时前置检查。
- 手机 Web 需要单独完成响应式/触控适配。
