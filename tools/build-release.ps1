param(
  [switch]$SkipTests,
  [switch]$SkipDesktop
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

# 允许用 NODE_EXE 指定 Node；否则从 PATH 找。Windows PowerShell 5.1 下也避免依赖 npm。
$node = $env:NODE_EXE
if (-not $node -or -not (Test-Path $node)) {
  $nodeCmd = Get-Command node -ErrorAction SilentlyContinue
  if ($nodeCmd) { $node = $nodeCmd.Source }
}
if (-not $node -or -not (Test-Path $node)) {
  throw '找不到 node.exe。请安装 Node.js 18+，或设置 NODE_EXE 指向 node.exe。'
}

$pkg = Get-Content (Join-Path $root 'package.json') -Raw | ConvertFrom-Json
$version = $pkg.version
$date = Get-Date -Format 'yyyy-MM-dd'
$buildId = 'release-' + (Get-Date -Format 'yyyyMMdd-HHmm')
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$utf8Bom = New-Object System.Text.UTF8Encoding($true)

if (-not $SkipTests) {
  Write-Host '== 工程检查 =='
  & $node tools/check.cjs
  if ($LASTEXITCODE -ne 0) { throw 'check failed' }
  Write-Host '== 回归测试 =='
  & $node tests/run.cjs
  if ($LASTEXITCODE -ne 0) { throw 'tests failed' }
}

Write-Host '== 构建 Web =='
$env:BUILD_CHANNEL = 'release'
$env:BUILD_ID = $buildId
$env:BUILD_DATE = $date
& $node tools/build-web.cjs
if ($LASTEXITCODE -ne 0) { throw 'web build failed' }

$web = Join-Path $root 'build\web'
$dist = Join-Path $root 'dist'
New-Item -ItemType Directory -Force -Path $dist | Out-Null

function New-Zip($source, $destination) {
  if (Test-Path $destination) { Remove-Item $destination -Force }
  Compress-Archive -Path $source -DestinationPath $destination -CompressionLevel Optimal
}

$webZip = Join-Path $dist ("北魏枭雄-v$version-网页版.zip")
if (Test-Path $webZip) { Remove-Item $webZip -Force }
Compress-Archive -Path (Join-Path $web '*') -DestinationPath $webZip -CompressionLevel Optimal
Write-Host "Web package -> $webZip"

if (-not $SkipDesktop) {
  Write-Host '== 重建内嵌 wwwroot =='
  $embeddedZip = Join-Path $root 'desktop\Resources\wwwroot.zip'
  New-Zip (Join-Path $web '*') $embeddedZip

  Write-Host '== 发布桌面运行时 =='
  $env:DOTNET_CLI_HOME = Join-Path $root '.dotnet-home'
  $env:NUGET_PACKAGES = Join-Path $root '.nuget-packages'
  $env:DOTNET_SKIP_FIRST_TIME_EXPERIENCE = '1'
  $env:DOTNET_NOLOGO = '1'
  $desktopBuild = Join-Path $root 'build\desktop'
  if (Test-Path $desktopBuild) { Remove-Item $desktopBuild -Recurse -Force }
  dotnet publish (Join-Path $root 'desktop\BeiweiXiaoxiong.csproj') `
    -c Release -r win-x64 --self-contained true `
    -p:PublishSingleFile=false -p:PublishTrimmed=false -p:DebugType=None `
    -p:Version=$version -o $desktopBuild
  if ($LASTEXITCODE -ne 0) { throw 'desktop publish failed' }

  Copy-Item $web (Join-Path $desktopBuild 'wwwroot') -Recurse -Force

  $portable = Join-Path $dist ("北魏枭雄-v$version-便携版")
  if (Test-Path $portable) { Remove-Item $portable -Recurse -Force }
  Copy-Item $desktopBuild $portable -Recurse -Force

  Copy-Item (Join-Path $root 'README.md') (Join-Path $portable 'README.md') -Force
  Copy-Item (Join-Path $root '如果打不开请看这里.txt') (Join-Path $portable '如果打不开请看这里.txt') -Force
  foreach ($name in @('launch.ps1', 'fix_firewall.ps1')) {
    $text = [System.IO.File]::ReadAllText((Join-Path $root $name), [System.Text.Encoding]::UTF8)
    [System.IO.File]::WriteAllText((Join-Path $portable $name), $text, $utf8Bom)
  }

  $launchCmd = Get-Content (Join-Path $root 'launch.cmd') -Raw
  $fixCmd = Get-Content (Join-Path $root 'fix_firewall.cmd') -Raw
  [System.IO.File]::WriteAllText((Join-Path $portable '启动游戏.cmd'), ($launchCmd.TrimEnd() -replace "`r?`n", "`r`n") + "`r`n", $utf8NoBom)
  [System.IO.File]::WriteAllText((Join-Path $portable '修复防火墙并启动.cmd'), ($fixCmd.TrimEnd() -replace "`r?`n", "`r`n") + "`r`n", $utf8NoBom)

  $launchNote = @"
北魏枭雄 · 六镇风起 v$version
Windows x64 单机版

【启动】
解压整个文件夹，双击 启动游戏.cmd 或 北魏枭雄.exe。
请勿只移动 exe；需要同目录运行库与 wwwroot。

【系统】
需要 Microsoft Edge WebView2 Runtime。
若防火墙/安全软件拦截，使用 修复防火墙并启动.cmd，或手动允许 WebView2。

【存档】
程序目录 userdata；目录只读时回退到本机应用数据目录。
主存档损坏时会自动尝试上一份备份。

【玩法】
落子入局 = 手动推进；循史入局 = 史线自动推进。
自动史线会暂停在剧情、战斗、守城与抉择处。
在任时不可改投；辞官后可重新择主；自立后不可再以臣属身份投人。
城邑页的“城中粮市”与“行商”弹层可买粮/卖粮。
出征弹层可自定带兵人数；行商卡片可自定商队随行人数。
募兵人数可直接输入，快捷数量仍保留。
起家可选六镇，也可选建康、吴郡、会稽、京口，以江南士族身份入局。
洛阳/建康陷落后会有地方盟军自立；将府可招贤、收降俘虏敌将；别部可独立调往他城。
每个地区匪患有固定股数，剿尽不再生；自领城池需要声望、银钱、部曲与领城名额。
自立后不能再自立；据五城可称王，据平城或州、都级城池可称帝。
每座城世家各有亲疏，关系会影响粮税收入；巴蜀新增巴郡、涪陵、梓潼、遂宁、万州、利州、雅州。
每支部曲有披甲率，高披甲会同时提高攻防；部曲详情可花银打造甲胄。
自立后收入城市无上限；出征时可勾选一支或多支别部与主力合编。
称王/称帝可自定国号；占据洛阳可奉傀儡皇帝，以圣旨收复城池或逼反守将。
全国新增 70 座属县；占领州郡治所后，同郡属县必降，邻郡城池会择主或投邻郡。
军府可一次为全军补甲，费用按人数；傀儡皇帝可对多城下诏，占据建康可奉梁帝。
各军可在不同城池驻军、各设主帅；只能攻击粮道相邻敌城，攻城保留围城步骤。
守军按人口绑定；军府可打造攻城器械，装备度越高强攻越易。
辖区匪患全部肃清后，不再刷新小规模交战任务。
尔朱荣为霸主级势力；晋阳陷落后，旧部分裂为尔朱派、武川派与怀朔派。
行商与行军只能到本势力控制或邻近城池，路线不能借道深入敌境。
军队可进攻与本势力边境相邻的地方城市，不必紧挨当前驻地。
打开出击面板会揭示本势力边境，南梁的汉中、合肥等边境城市会直接列出。
可以行军到非本势力的邻近城池，抵达后就地攻城。
投效六镇义军后，魏廷平叛与相关朝堂剧情会立即关闭。
军镇、关隘、牙帐不再误算作郡县属城；攻下盛乐不会连锁带走六镇。
开局即可见全图；历史大事按年月推进，投尔朱荣后有三场影响时间线的军议。
魏廷与建康梁廷都可以请缨平叛六镇；梁廷未宣战时会先下诏宣战。
有主上时向未交战势力宣战需本势力认可；宣战后敌方会主动进攻你的边境。
独立势力可遣使求援，借兵、借粮或请人牵制敌军；援军显示主将与人数。
战斗默认自动结算；围城中守城方可收兵弃城。
顶栏“档”可读取主存档、自动备份和三个手动档案槽，并支持导入导出。
国灭与一统有水墨动画；其他势力更强，剿匪有战损，独立势力可按钱粮募兵解围。
玩家战死后由主将接掌继续；没有主将才会终局。
每支别部都能任命将领或代领；主力主帅保留。
南梁出身角色走江左独立史线，不会再接到六镇主剧情。
北方角色会经历东西魏分裂、沙苑、邙山、玉壁、北齐代魏、北周代魏与周灭齐。
普通劝降更难，守将见疑或粮尽才易开城；披甲对战斗力增益更大。
每座城有军阀与守将；治所失守且主帅未突围时，小军阀会独立；自立后可任命城守。
舆图按地域、山脉、河流与势力重新上色，不再是一整片墨绿。
所有按钮悬停或键盘聚焦都有说明；禁用按钮会说明当前不可用。
治所失守后按州部分裂，最多三个州级军府，避免出现十几个一城小国。
本势力城池归附或陷落会弹出警讯；南朝出身不显示平叛六镇；道路只保留历史干线。
自领城池有月税，剿匪会增税；可向邻近势力买城，购价随城市规模上升；每城屯田最多五次。
玩家所在城池失守时会自动突围，退往最近的本势力边境城。
顶栏“撰”可自定剧情：史实模式审核后写入偶发事件池并结算参数，穿越者模式只写不存；面板内可直接接入 AI 接口与 API Key。围城须有两倍守军兵力，否则只能断粮道。

【版本】
v$version · build $buildId
"@
  [System.IO.File]::WriteAllText((Join-Path $portable '启动说明.txt'), $launchNote, $utf8Bom)

  $portableExe = Join-Path $portable '北魏枭雄.exe'
  if (Test-Path (Join-Path $portable 'BeiweiXiaoxiong.exe')) {
    Copy-Item (Join-Path $portable 'BeiweiXiaoxiong.exe') $portableExe -Force
    Remove-Item (Join-Path $portable 'BeiweiXiaoxiong.exe') -Force
  }
  Remove-Item (Join-Path $portable 'userdata'), (Join-Path $portable 'startup.log') -Recurse -Force -ErrorAction SilentlyContinue

  $portableZip = Join-Path $dist ("北魏枭雄-v$version-便携版.zip")
  New-Zip $portable $portableZip

  $steam = Join-Path $dist ("北魏枭雄-v$version-Steam仓库")
  if (Test-Path $steam) { Remove-Item $steam -Recurse -Force }
  Copy-Item $portable $steam -Recurse -Force
  Remove-Item (Join-Path $steam '启动游戏.cmd'),(Join-Path $steam '修复防火墙并启动.cmd'),(Join-Path $steam 'launch.ps1'),(Join-Path $steam 'fix_firewall.ps1'),(Join-Path $steam 'README.md'),(Join-Path $steam '启动说明.txt'),(Join-Path $steam '如果打不开请看这里.txt') -Force -ErrorAction SilentlyContinue
  $steamExe = Join-Path $steam 'BeiweiXiaoxiong.exe'
  Copy-Item (Join-Path $steam '北魏枭雄.exe') $steamExe -Force
  Remove-Item (Join-Path $steam '北魏枭雄.exe') -Force
  $steamReadme = @"
北魏枭雄 · 六镇风起 v$version
Steam depot 构建

启动：BeiweiXiaoxiong.exe
依赖：Microsoft Edge WebView2 Runtime
存档：程序目录 userdata；目录只读时回退到本机应用数据目录。
说明：未接入 Steamworks SDK/成就/云存档/AppID；上传前请在 Steamworks 配置启动项。
构建：$buildId
"@
  [System.IO.File]::WriteAllText((Join-Path $steam 'README.txt'), $steamReadme, $utf8NoBom)
  $steamZip = Join-Path $dist ("北魏枭雄-v$version-Steam仓库.zip")
  New-Zip $steam $steamZip

  # 保持桌面快捷方式指向的活动目录为最新版。
  $live = Join-Path $dist '北魏枭雄'
  if (Test-Path $live) { Remove-Item $live -Recurse -Force }
  Copy-Item $portable $live -Recurse -Force

  $hashLines = @()
  foreach ($file in @($webZip, $portableZip, $steamZip)) {
    $hash = Get-FileHash $file -Algorithm SHA256
    $hashLines += ("{0}  {1}" -f $hash.Hash, (Split-Path $file -Leaf))
  }
  [System.IO.File]::WriteAllLines((Join-Path $dist 'SHA256SUMS.txt'), $hashLines, $utf8Bom)

  Write-Host "Portable -> $portableZip"
  Write-Host "Steam   -> $steamZip"
}

Write-Host '== 发布完成 =='
Write-Host "版本：v$version  build $buildId"
