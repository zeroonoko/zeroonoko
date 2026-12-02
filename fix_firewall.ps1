$ErrorActionPreference = 'SilentlyContinue'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$principal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Write-Host 'Requesting administrator permission...'
    Start-Process -FilePath 'powershell.exe' -Verb RunAs -ArgumentList @(
        '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ('"' + $PSCommandPath + '"')
    )
    exit 0
}

$exe = Join-Path $root '北魏枭雄.exe'
if (-not (Test-Path -LiteralPath $exe)) {
    $exe = Join-Path $root 'BeiweiXiaoxiong.exe'
}
if (-not (Test-Path -LiteralPath $exe)) {
    Write-Host 'Game executable not found. Please extract the whole ZIP.'
    Read-Host 'Press Enter to close'
    exit 1
}

Write-Host 'Adding local Windows Firewall allow rules for this game...'
& netsh advfirewall firewall delete rule name="BeiweiXiaoxiong Game" | Out-Null
& netsh advfirewall firewall delete rule name="BeiweiXiaoxiong Game Out" | Out-Null
& netsh advfirewall firewall add rule name="BeiweiXiaoxiong Game" dir=in action=allow program="$exe" enable=yes profile=any | Out-Null
& netsh advfirewall firewall add rule name="BeiweiXiaoxiong Game Out" dir=out action=allow program="$exe" enable=yes profile=any | Out-Null

$webRoots = @(
    (Join-Path ${env:ProgramFiles(x86)} 'Microsoft\EdgeWebView\Application'),
    (Join-Path $env:ProgramFiles 'Microsoft\EdgeWebView\Application'),
    (Join-Path $env:LOCALAPPDATA 'Microsoft\EdgeWebView\Application')
)
foreach ($webRoot in $webRoots) {
    if ($webRoot -and (Test-Path -LiteralPath $webRoot)) {
        Get-ChildItem -LiteralPath $webRoot -Directory | ForEach-Object {
            $wv = Join-Path $_.FullName 'msedgewebview2.exe'
            if (Test-Path -LiteralPath $wv) {
                $rule = 'BeiweiXiaoxiong WebView2 ' + $_.Name
                & netsh advfirewall firewall delete rule name="$rule" | Out-Null
                & netsh advfirewall firewall add rule name="$rule" dir=in action=allow program="$wv" enable=yes profile=any | Out-Null
            }
        }
    }
}

Write-Host 'Unblocking files...'
Get-ChildItem -LiteralPath $root -Recurse -File | Unblock-File -ErrorAction SilentlyContinue
Write-Host 'Starting the game...'
$env:BW_LOG = Join-Path $root 'startup.log'
Start-Process -FilePath $exe -WorkingDirectory $root
Start-Sleep -Seconds 2
