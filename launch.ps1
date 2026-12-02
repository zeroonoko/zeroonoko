$ErrorActionPreference = 'SilentlyContinue'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$exe = Join-Path $root '北魏枭雄.exe'
if (-not (Test-Path -LiteralPath $exe)) {
    $exe = Join-Path $root 'BeiweiXiaoxiong.exe'
}
if (-not (Test-Path -LiteralPath $exe)) {
    Write-Host ''
    Write-Host 'Game executable not found.'
    Write-Host 'Please extract the whole ZIP first, then keep this file beside the game folder.'
    Write-Host ''
    Read-Host 'Press Enter to close'
    exit 1
}

Write-Host 'Unblocking game files...'
Get-ChildItem -LiteralPath $root -Recurse -File | Unblock-File -ErrorAction SilentlyContinue

$webviewKey = 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}'
if (-not (Test-Path $webviewKey)) {
    $webviewKey = 'HKLM:\SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}'
}
if (-not (Test-Path $webviewKey)) {
    Write-Host 'Microsoft Edge WebView2 Runtime was not detected.'
    Write-Host 'If the game does not open, install WebView2 Runtime from Microsoft.'
    Write-Host ''
}

Write-Host 'Starting Beiwei Xiaoxiong...'
$env:BW_LOG = Join-Path $root 'startup.log'
Start-Process -FilePath $exe -WorkingDirectory $root
Start-Sleep -Seconds 1
