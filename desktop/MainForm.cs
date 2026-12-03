using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

namespace BeiweiXiaoxiong;

public sealed class MainForm : Form
{
    private const string VirtualHost = "game.local";
    private CoreWebView2Controller? _controller;
    private CoreWebView2? _web;
    private readonly Panel _splash;
    private readonly Label _splashTitle;
    private readonly Label _splashSub;
    private readonly Label _splashHint;
    private bool _initialized;
    private bool _isFullscreen;
    private FormWindowState _previousState;
    private FormBorderStyle _previousBorder;
    private Rectangle _previousBounds;
    private StreamWriter? _logWriter;

    public MainForm()
    {
        Text = "北魏枭雄 · 六镇风起";
        StartPosition = FormStartPosition.CenterScreen;
        MinimumSize = new Size(1120, 720);
        ClientSize = new Size(1440, 900);
        WindowState = FormWindowState.Maximized;
        try
        {
            var ico = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            if (ico is not null) Icon = ico;
        }
        catch { /* icon is optional */ }
        BackColor = Color.FromArgb(10, 14, 11);
        ForeColor = Color.FromArgb(231, 221, 199);
        DoubleBuffered = true;
        KeyPreview = true;
        SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer, true);

        _splash = new Panel
        {
            Dock = DockStyle.Fill,
            BackColor = Color.FromArgb(10, 14, 11),
        };
        _splashTitle = new Label
        {
            AutoSize = false,
            Text = "北 魏 枭 雄",
            Font = new Font("KaiTi", 44f, FontStyle.Regular, GraphicsUnit.Point),
            ForeColor = Color.FromArgb(226, 211, 184),
            TextAlign = ContentAlignment.MiddleCenter,
            Dock = DockStyle.None,
            Size = new Size(720, 92),
        };
        _splashSub = new Label
        {
            AutoSize = false,
            Text = "六 镇 风 起",
            Font = new Font("KaiTi", 19f, FontStyle.Regular, GraphicsUnit.Point),
            ForeColor = Color.FromArgb(190, 153, 94),
            TextAlign = ContentAlignment.MiddleCenter,
            Size = new Size(720, 46),
        };
        _splashHint = new Label
        {
            AutoSize = false,
            Text = "正在展开舆图 · 请稍候",
            Font = new Font("Microsoft YaHei UI", 9.5f, FontStyle.Regular, GraphicsUnit.Point),
            ForeColor = Color.FromArgb(116, 107, 91),
            TextAlign = ContentAlignment.MiddleCenter,
            Size = new Size(720, 36),
        };
        _splash.Controls.Add(_splashTitle);
        _splash.Controls.Add(_splashSub);
        _splash.Controls.Add(_splashHint);
        Controls.Add(_splash);
        _splash.Resize += (_, _) => LayoutSplash();
        LayoutSplash();

        Shown += async (_, _) => await InitializeAsync();
        FormClosed += (_, _) => Cleanup();
        Resize += (_, _) => UpdateWebBounds();
        KeyDown += OnKeyDown;
        ApplyDarkTitleBar();
    }

    private void LayoutSplash()
    {
        if (_splash.Width <= 0) return;
        var cx = _splash.Width / 2;
        var cy = _splash.Height / 2;
        _splashTitle.Location = new Point(cx - 300, cy - 108);
        _splashSub.Location = new Point(cx - 300, cy - 14);
        _splashHint.Location = new Point(cx - 300, cy + 78);
    }

    private async Task InitializeAsync()
    {
        if (_initialized) return;
        _initialized = true;
        WriteLog("=== APP START " + DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss") + " version 0.9 ===");
        try
        {
            try
            {
                var available = CoreWebView2Environment.GetAvailableBrowserVersionString();
                WriteLog("WEBVIEW2 RUNTIME: " + (string.IsNullOrWhiteSpace(available) ? "MISSING" : available));
            }
            catch (Exception wex)
            {
                WriteLog("WEBVIEW2 RUNTIME CHECK FAILED: " + wex.Message);
            }
            var webRoot = ResolveWebRoot();
            var dataFolder = ResolveDataFolder();
            Directory.CreateDirectory(dataFolder);

            var environment = await CoreWebView2Environment.CreateAsync(null, dataFolder, new CoreWebView2EnvironmentOptions
            {
                AdditionalBrowserArguments = "--disable-features=msEdgeSidebarV2 --autoplay-policy=no-user-gesture-required --disable-background-networking --disable-component-update --disable-sync --no-pings --disable-domain-reliability",
            });
            _controller = await environment.CreateCoreWebView2ControllerAsync(Handle);
            _controller.AllowExternalDrop = false;
            _controller.DefaultBackgroundColor = Color.FromArgb(10, 14, 11);
            _controller.Bounds = new Rectangle(0, 0, ClientSize.Width, ClientSize.Height);
            _controller.IsVisible = true;
            _web = _controller.CoreWebView2;
            var zoomRaw = Environment.GetEnvironmentVariable("BW_ZOOM");
            if (double.TryParse(zoomRaw, System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out var zoom) && zoom > 0.25 && zoom < 3.0)
            {
                _controller.ZoomFactor = zoom;
            }

            ConfigureWebView(webRoot);
            try
            {
                await _web.AddScriptToExecuteOnDocumentCreatedAsync(
                    "window.__bwErrors=[];window.addEventListener('error',e=>window.__bwErrors.push(e.message+' @'+(e.filename||'')+':'+(e.lineno||'')));" +
                    "window.addEventListener('unhandledrejection',e=>window.__bwErrors.push('promise:'+e.reason));");
            }
            catch { /* ignore */ }
            _web.Navigate($"https://{VirtualHost}/index.html");
        }
        catch (Exception ex)
        {
            _splashHint.Text = "无法启动游戏窗口。若系统提示防火墙/安全软件拦截，请允许本程序与 Microsoft Edge WebView2。若仍失败，请查看程序目录下的 startup.log。";
            _splashHint.ForeColor = Color.FromArgb(204, 112, 89);
            WriteLog("INIT ERROR: " + ex);
            MessageBox.Show(this, "游戏窗口初始化失败。\n\n" + ex.Message +
                "\n\n若系统提示防火墙或安全软件拦截，请允许本程序与 Microsoft Edge WebView2。\n" +
                "若仍失败，请把同目录下的 startup.log 发给开发者。", "北魏枭雄", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }

    private void ConfigureWebView(string webRoot)
    {
        if (_web is null) return;
        var settings = _web.Settings;
        settings.AreDefaultContextMenusEnabled = false;
        settings.AreDevToolsEnabled = false;
        settings.IsStatusBarEnabled = false;
        settings.IsZoomControlEnabled = false;
        settings.AreBrowserAcceleratorKeysEnabled = false;
        settings.AreDefaultScriptDialogsEnabled = false;
        settings.IsSwipeNavigationEnabled = false;
        settings.IsGeneralAutofillEnabled = false;
        settings.IsPasswordAutosaveEnabled = false;
        settings.IsBuiltInErrorPageEnabled = true;

        _web.SetVirtualHostNameToFolderMapping(VirtualHost, webRoot, CoreWebView2HostResourceAccessKind.Allow);
        _web.NewWindowRequested += (_, e) =>
        {
            e.Handled = true;
            var uri = e.Uri;
            if (Uri.TryCreate(uri, UriKind.Absolute, out var parsed) &&
                (parsed.Scheme == Uri.UriSchemeHttp || parsed.Scheme == Uri.UriSchemeHttps) &&
                parsed.Host != VirtualHost)
            {
                try
                {
                    Process.Start(new ProcessStartInfo
                    {
                        FileName = uri,
                        UseShellExecute = true,
                    });
                }
                catch { /* 外链失败不影响游戏 */ }
            }
        };
        _web.NavigationCompleted += async (_, e) =>
        {
            if (!e.IsSuccess)
            {
                _splashHint.Text = "界面载入失败：" + e.WebErrorStatus;
                return;
            }
            await Task.Delay(260);
            _splash.Visible = false;
            try
            {
                _controller?.MoveFocus(CoreWebView2MoveFocusReason.Programmatic);
            }
            catch { /* ignore focus failures */ }
            if (_controller is not null)
            {
                _controller.AcceleratorKeyPressed += OnAcceleratorKeyPressed;
            }
            _ = RunTestFlowAsync();
        };
        _web.ProcessFailed += (_, e) =>
        {
            WriteLog("PROCESS FAILED: " + e.ProcessFailedKind);
            if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.BrowserProcessExited)
            {
                BeginInvoke(new Action(() =>
                {
                    MessageBox.Show(this, "游戏渲染进程意外退出，请重新启动游戏。", "北魏枭雄", MessageBoxButtons.OK, MessageBoxIcon.Error);
                }));
            }
        };
    }

    private void OnAcceleratorKeyPressed(object? sender, CoreWebView2AcceleratorKeyPressedEventArgs e)
    {
        if (e.KeyEventKind != CoreWebView2KeyEventKind.KeyDown && e.KeyEventKind != CoreWebView2KeyEventKind.SystemKeyDown)
            return;
        if (e.VirtualKey == (int)Keys.F11)
        {
            e.Handled = true;
            ToggleFullscreen();
        }
        else if (e.VirtualKey == (int)Keys.F5 || e.VirtualKey == (int)Keys.F12)
        {
            e.Handled = true;
        }
    }

    private void OnKeyDown(object? sender, KeyEventArgs e)
    {
        if (e.KeyCode == Keys.F11)
        {
            e.Handled = true;
            e.SuppressKeyPress = true;
            ToggleFullscreen();
        }
    }

    private void ToggleFullscreen()
    {
        if (!_isFullscreen)
        {
            _previousState = WindowState;
            _previousBorder = FormBorderStyle;
            _previousBounds = Bounds;
            FormBorderStyle = FormBorderStyle.None;
            WindowState = FormWindowState.Normal;
            Bounds = Screen.FromControl(this).Bounds;
            _isFullscreen = true;
        }
        else
        {
            FormBorderStyle = _previousBorder;
            Bounds = _previousBounds;
            WindowState = _previousState;
            _isFullscreen = false;
        }
        UpdateWebBounds();
    }

    private void UpdateWebBounds()
    {
        if (_controller is null) return;
        _controller.Bounds = new Rectangle(0, 0, ClientSize.Width, ClientSize.Height);
    }

    private string ResolveWebRoot()
    {
        var env = Environment.GetEnvironmentVariable("BW_WEBROOT");
        if (!string.IsNullOrWhiteSpace(env) && Directory.Exists(env))
        {
            return Path.GetFullPath(env);
        }

        var appDirWeb = Path.Combine(AppContext.BaseDirectory, "wwwroot");
        if (File.Exists(Path.Combine(appDirWeb, "index.html")))
        {
            return appDirWeb;
        }

        var stamp = GetEmbeddedStamp();
        var candidates = new[]
        {
            Path.Combine(AppContext.BaseDirectory, "wwwroot-" + stamp),
            Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "BeiweiXiaoxiong",
                "wwwroot-" + stamp),
        };
        foreach (var extractDir in candidates)
        {
            try
            {
                if (File.Exists(Path.Combine(extractDir, "index.html")))
                {
                    return extractDir;
                }
                Directory.CreateDirectory(Path.GetDirectoryName(extractDir)!);
                ExtractEmbeddedZip(extractDir);
                return extractDir;
            }
            catch (Exception ex)
            {
                WriteLog("WEBROOT EXTRACT FAILED " + extractDir + " :: " + ex.Message);
            }
        }
        throw new InvalidOperationException("无法展开内置游戏资源，请将程序放在可写目录或检查本地应用数据目录权限。");
    }

    private static string ResolveDataFolder()
    {
        var env = Environment.GetEnvironmentVariable("BW_DATA");
        if (!string.IsNullOrWhiteSpace(env))
        {
            return env;
        }
        // 便携版优先把存档与 WebView2 缓存放在程序目录；目录不可写时回退到本机应用数据。
        var candidates = new[]
        {
            Path.Combine(AppContext.BaseDirectory, "userdata"),
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "BeiweiXiaoxiong", "WebView2"),
        };
        foreach (var candidate in candidates)
        {
            try
            {
                Directory.CreateDirectory(candidate);
                var probe = Path.Combine(candidate, ".writable");
                File.WriteAllText(probe, "ok");
                File.Delete(probe);
                return candidate;
            }
            catch { /* 尝试下一个位置 */ }
        }
        return Path.Combine(Path.GetTempPath(), "BeiweiXiaoxiong", "WebView2");
    }

    private static string GetEmbeddedStamp()
    {
        using var stream = typeof(MainForm).Assembly.GetManifestResourceStream("BeiweiXiaoxiong.wwwroot.zip");
        if (stream is null) return "missing";
        using var sha = System.Security.Cryptography.SHA256.Create();
        var hash = sha.ComputeHash(stream);
        return Convert.ToHexString(hash).Substring(0, 10).ToLowerInvariant();
    }

    private static void ExtractEmbeddedZip(string target)
    {
        using var stream = typeof(MainForm).Assembly.GetManifestResourceStream("BeiweiXiaoxiong.wwwroot.zip")
            ?? throw new InvalidOperationException("内置游戏资源缺失。");
        var temp = target + ".tmp";
        if (Directory.Exists(temp)) Directory.Delete(temp, true);
        Directory.CreateDirectory(temp);
        using (var archive = new ZipArchive(stream, ZipArchiveMode.Read))
        {
            archive.ExtractToDirectory(temp, true);
        }
        if (Directory.Exists(target)) Directory.Delete(target, true);
        Directory.Move(temp, target);
    }

    private async Task RunTestFlowAsync()
    {
        var capturePath = Environment.GetEnvironmentVariable("BW_CAPTURE");
        if (string.IsNullOrWhiteSpace(capturePath) || _web is null) return;
        var screen = Environment.GetEnvironmentVariable("BW_SCREEN") ?? "title";
        try
        {
            await Task.Delay(1000);
            if (screen == "game")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',troops:90,join:'wei',skipIntro:true,revealAll:true});");
            }
            else if (screen == "initial")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',skipIntro:true});");
                await Task.Delay(900);
                await _web.ExecuteScriptAsync("BW.Map.fitKnown(false);");
            }
            else if (screen == "intro")
            {
                await _web.ExecuteScriptAsync(
                    "(()=>{const st=BW.State.newGame({name:'李敢',townId:'huaishuo',originId:'soldier'});BW.state=st;BW.UI.showGameScreen(st);BW.UI.openEvent(BW.Director.intro(st));})();");
            }
            else if (screen == "event")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',troops:90,join:'wei',skipIntro:true});");
                await Task.Delay(600);
                await _web.ExecuteScriptAsync("BW.debug.event();");
            }
            else if (screen == "choice")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',troops:90,join:'wei',skipIntro:true});");
                await Task.Delay(600);
                await _web.ExecuteScriptAsync("BW.debug.event();");
                await Task.Delay(800);
                await _web.ExecuteScriptAsync("document.querySelector('.choice:not(:disabled)')?.click();");
            }
            else if (screen == "create")
            {
                await _web.ExecuteScriptAsync("document.getElementById('btn-new-game').click();");
            }
            else if (screen == "jiangnancreate")
            {
                await _web.ExecuteScriptAsync("document.getElementById('btn-new-game').click();");
                await Task.Delay(300);
                await _web.ExecuteScriptAsync(
                    "var n=document.getElementById('input-name'); if(n){n.value='顾言';n.dispatchEvent(new Event('input',{bubbles:true}));}" +
                    "document.querySelector('[data-origin=\"jiangnan\"]')?.click();" +
                    "document.querySelector('[data-town=\"jiankang\"]')?.click();");
                await Task.Delay(500);
            }
            else if (screen == "jiangnan")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'顾言',townId:'jiankang',originId:'jiangnan',skipIntro:true});");
            }
            else if (screen == "norejoin")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',join:'wei',skipIntro:true});" +
                    "BW.UI.activeTab='world'; BW.UI.renderTabs(); BW.UI.refresh();");
            }
            else if (screen == "autodiag")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',join:'wei',skipIntro:true});" +
                    "var s=BW.state; s.date={year:524,month:3,day:25}; window.__autoResolves=[]; var _resolve=BW.Director.resolve; BW.Director.resolve=function(st,ev,idx){window.__autoResolves.push({title:ev&&ev.title,idx:idx,t:Date.now(),stack:(new Error()).stack}); return _resolve.apply(this,arguments);};" +
                    "BW.UI.refresh(); BW.UI.startAutoTimeline({silent:true});");
                await Task.Delay(9000);
                try
                {
                    var ad = await _web.ExecuteScriptAsync(
                        "JSON.stringify({date:BW.State.dateText(BW.state),eventOpen:BW.UI.eventOpen,modal:!!document.querySelector('.event-modal'),consequence:!!document.querySelector('.consequence-mark'),choices:document.querySelectorAll('.choice').length,resolves:window.__autoResolves||[],autoRunning:BW.UI.auto.running,autoBusy:BW.UI.auto.busy,resources:BW.state.resources})");
                    WriteLog("AUTODIAG " + ad);
                }
                catch (Exception ex) { WriteLog("AUTODIAG ERROR " + ex.Message); }
            }
            else if (screen == "historystart")
            {
                await _web.ExecuteScriptAsync(
                    "(()=>{document.getElementById('btn-new-game').click();const i=document.getElementById('input-name');i.value='李敢';i.dispatchEvent(new Event('input',{bubbles:true}));setTimeout(()=>document.getElementById('btn-start-history').click(),250);})();");
                await Task.Delay(1900);
                await _web.ExecuteScriptAsync("document.querySelector('.choice:not(:disabled)')?.click();");
                await Task.Delay(900);
                await _web.ExecuteScriptAsync("document.querySelector('[data-event-continue]')?.click();");
                await Task.Delay(3000);
                try
                {
                    var hd = await _web.ExecuteScriptAsync(
                        "JSON.stringify({eventOpen:BW.UI.eventOpen,modalChildren:document.querySelector('#modal-root').children.length,side:getComputedStyle(document.querySelector('.side-panel')).opacity,dock:getComputedStyle(document.querySelector('.action-dock')).opacity,section:(()=>{const e=document.querySelector('.side-section');return e?getComputedStyle(e).opacity:null})(),btn:(()=>{const e=document.querySelector('.act-btn');return e?getComputedStyle(e).opacity:null})(),sideFilter:getComputedStyle(document.querySelector('.side-panel')).filter,sideColor:getComputedStyle(document.querySelector('.side-section h3')||document.querySelector('.side-section')).color,dockFilter:getComputedStyle(document.querySelector('.action-dock')).filter,btnColor:(()=>{const e=document.querySelector('.act-btn');return e?getComputedStyle(e).color:null})(),appFilter:getComputedStyle(document.querySelector('#app')).filter,atSide:(()=>{const e=document.elementFromPoint(innerWidth*0.86,innerHeight*0.4);return e?e.className+'|'+e.tagName:null})(),atDock:(()=>{const e=document.elementFromPoint(innerWidth*0.5,innerHeight*0.93);return e?e.className+'|'+e.tagName:null})(),screenHidden:document.querySelector('#screen-game').hidden,body:document.body.className})");
                    WriteLog("HISTDIAG " + hd);
                }
                catch (Exception ex) { WriteLog("HISTDIAG ERROR " + ex.Message); }
            }
            else if (screen == "autoui")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',join:'wei',skipIntro:true});" +
                    "var s=BW.state; s.date={year:524,month:2,day:1}; BW.UI.refresh(); BW.UI.startAutoTimeline({silent:true});");
                await Task.Delay(2300);
            }
            else if (screen == "autoflow")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',join:'wei',skipIntro:true});" +
                    "var s=BW.state; s.date={year:524,month:3,day:25}; BW.UI.refresh(); BW.UI.startAutoTimeline({silent:true});");
                await Task.Delay(7200);
                await _web.ExecuteScriptAsync("document.querySelector('.choice:not(:disabled)')?.click();");
                await Task.Delay(1100);
                await _web.ExecuteScriptAsync("document.querySelector('[data-event-continue]')?.click();");
                await Task.Delay(6000);
                try
                {
                    var af = await _web.ExecuteScriptAsync(
                        "JSON.stringify({court:BW.state.court,faction:BW.state.player.faction,joinedOnce:BW.state.player.joinedOnce,rebellion:BW.state.world.rebellionTriggered,tabVisible:BW.State.suppressionTabVisible(BW.state),tabs:[...document.querySelectorAll('#side-tabs button')].map(b=>b.textContent+':'+b.className),date:BW.State.dateText(BW.state),auto:BW.UI.auto.running})");
                    WriteLog("AUTOFLOWDIAG " + af);
                }
                catch (Exception ex) { WriteLog("AUTOFLOWDIAG ERROR " + ex.Message); }
            }
            else if (screen == "grain")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',join:'wei',skipIntro:true});" +
                    "var s=BW.state; s.resources.silver=300; s.resources.grain=100; BW.UI.selectCity(s.locationId); BW.UI.openGrainMarket(s,s.locationId);");
            }
            else if (screen == "trade")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',join:'wei',skipIntro:true});" +
                    "var s=BW.state; s.resources.silver=500; s.resources.grain=200; BW.UI.openTrade(s);");
            }
            else if (screen == "bulkarmor")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',join:'wei',skipIntro:true});" +
                    "var s=BW.state; s.player.rank=5; s.resources.silver=8000; BW.State.addUnit(s,{type:'步',size:500,cityId:s.locationId,armor:24}); BW.State.addUnit(s,{type:'骑',size:300,cityId:s.locationId,armor:31});" +
                    "BW.UI.activeTab='army'; BW.UI.renderTabs(); BW.UI.refresh(); (async()=>{await new Promise(r=>setTimeout(r,300)); document.querySelector('[data-side-action=\"bulk-armor\"]')?.click();})();");
                await Task.Delay(600);
            }
            else if (screen == "edictmulti")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',join:'wei',skipIntro:true});" +
                    "var s=BW.state; s.player.faction='player'; s.resources.silver=900; var c=s.cityIndex.luoyang; c.faction='player'; c.governor='player'; BW.State.installPuppet(s,'元钊','luoyang'); s.knownCities.push('woye','wuyuan','huaishuo','shuozhou');" +
                    "BW.UI.activeTab='territory'; BW.UI.renderTabs(); BW.UI.refresh(); (async()=>{await new Promise(r=>setTimeout(r,300)); BW.UI.openEdict(s);})();");
                await Task.Delay(700);
            }
            else if (screen == "detachmentsiege")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',troops:300,join:'wei',skipIntro:true});" +
                    "var s=BW.state; s.player.rank=4; s.resources.silver=2000; s.army.siegeGear=40; BW.State.addUnit(s,{type:'步',size:300,cityId:s.locationId}); BW.State.splitArmy(s,120,{});" +
                    "BW.State.activateFaction(s,'liuzhen'); BW.State.setCityFaction(s,'woye','liuzhen'); BW.State.declareWar(s,'wei','liuzhen','测试'); BW.UI.openCampaign(s);" +
                    "(async()=>{await new Promise(r=>setTimeout(r,350)); var tabs=document.querySelectorAll('.campaign-army-tab'); tabs[tabs.length-1]?.click(); await new Promise(r=>setTimeout(r,250)); document.querySelector('[data-target]')?.click();})();");
                await Task.Delay(900);
            }
            else if (screen == "dynasty")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',join:'wei',skipIntro:true});" +
                    "var s=BW.state; s.player.faction='player'; s.player.fame=40; s.player.rank=4; s.resources.silver=900;" +
                    "['woye','huaishuo','wuchuan','fuming','pingcheng'].forEach(function(id){var c=s.cityIndex[id]; if(c){c.faction='player';c.governor='player';}});" +
                    "BW.UI.activeTab='territory'; BW.UI.renderTabs(); BW.UI.refresh(); (async()=>{await new Promise(r=>setTimeout(r,300)); document.querySelector('[data-side-action=\"claim-kingdom\"]')?.click();})();");
                await Task.Delay(600);
            }
            else if (screen == "puppet")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',join:'wei',skipIntro:true});" +
                    "var s=BW.state; s.player.faction='player'; s.player.fame=40; s.player.rank=4; s.resources.silver=900; var c=s.cityIndex.luoyang; c.faction='player'; c.governor='player';" +
                    "BW.UI.activeTab='territory'; BW.UI.renderTabs(); BW.UI.refresh(); (async()=>{await new Promise(r=>setTimeout(r,300)); document.querySelector('[data-side-action=\"install-puppet\"]')?.click();})();");
                await Task.Delay(600);
            }
            else if (screen == "kingdom")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',join:'wei',skipIntro:true});" +
                    "var s=BW.state; s.player.faction='player'; s.player.fame=40; s.player.rank=3; s.resources.silver=600;" +
                    "['woye','huaishuo','wuchuan','fuming','pingcheng'].forEach(function(id){var c=s.cityIndex[id]; if(c){c.faction='player';c.governor='player';}});" +
                    "s.factions.player.active=true; s.factions.player.name='李敢政权'; BW.UI.activeTab='territory'; BW.UI.renderTabs(); BW.UI.refresh();");
            }
            else if (screen == "armor")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',join:'wei',skipIntro:true});" +
                    "var s=BW.state; s.player.rank=3; BW.State.addUnit(s,{type:'步',size:300,cityId:s.locationId,armor:35}); BW.UI.refresh();");
            }
            else if (screen == "bandit")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',join:'wei',skipIntro:true});" +
                    "var s=BW.state; BW.UI.selectCity(s.locationId);");
            }
            else if (screen == "coalition")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',skipIntro:true});" +
                    "var s=BW.state; BW.State.setCityFaction(s,'luoyang','liang'); BW.UI.activeTab='world'; BW.UI.renderTabs(); BW.UI.refresh();");
            }
            else if (screen == "generals")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',join:'wei',skipIntro:true});" +
                    "var s=BW.state; s.player.rank=3; BW.State.addUnit(s,{type:'步',size:300,cityId:s.locationId});" +
                    "var g=BW.State.generateGeneral(s,{seed:'demo-general',traitId:'vanguard'}); BW.State.addGeneral(s,g); BW.State.assignGeneral(s,g.id); BW.UI.refresh();");
            }
            else if (screen == "detachments")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',join:'wei',skipIntro:true});" +
                    "var s=BW.state; s.player.rank=3; BW.State.addUnit(s,{type:'步',size:300,cityId:s.locationId}); BW.State.splitArmy(s,100,{}); BW.UI.refresh();");
            }
            else if (screen == "campaignarmies")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',troops:300,join:'wei',skipIntro:true});" +
                    "var s=BW.state; s.player.rank=3; BW.State.addUnit(s,{type:'步',size:300,cityId:s.locationId}); BW.State.splitArmy(s,100,{});" +
                    "BW.State.activateFaction(s,'liuzhen'); BW.State.setCityFaction(s,'woye','liuzhen'); BW.State.declareWar(s,'wei','liuzhen','测试'); BW.UI.openCampaign(s,BW.Actions.attackTargets(s));");
            }
            else if (screen == "campaign")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',troops:300,join:'wei',skipIntro:true});" +
                    "var s=BW.state; BW.State.activateFaction(s,'liuzhen'); BW.State.setCityFaction(s,'woye','liuzhen'); BW.State.declareWar(s,'wei','liuzhen','测试'); BW.UI.openCampaign(s,BW.Actions.attackTargets(s));");
            }
            else if (screen == "campaignsiege")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',troops:300,join:'wei',skipIntro:true});" +
                    "var s=BW.state; BW.State.activateFaction(s,'liuzhen'); BW.State.setCityFaction(s,'woye','liuzhen'); BW.State.declareWar(s,'wei','liuzhen','测试'); BW.UI.openCampaign(s,BW.Actions.attackTargets(s));");
                await Task.Delay(600);
                await _web.ExecuteScriptAsync("document.querySelector('[data-target]')?.click();");
                await Task.Delay(1000);
            }
            else if (screen == "earlytask")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',skipIntro:true});" +
                    "var s=BW.state; BW.Director.ensure(s); var d=BW.State.dayIndex(s);" +
                    "BW.Director.allEventKeys.forEach(k=>{if(!BW.Director.earlyTaskKeys.includes(k)) s.story.eventsSeen[k]=d;});" +
                    "BW.Director.next(s,{force:true}).then(ev=>ev&&BW.UI.openEvent(ev));");
                await Task.Delay(1100);
            }
            else if (screen == "grainbuy")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',join:'wei',skipIntro:true});" +
                    "var s=BW.state; s.resources.silver=300; s.resources.grain=100; BW.UI.selectCity(s.locationId); BW.UI.openGrainMarket(s,s.locationId);");
                await Task.Delay(700);
                await _web.ExecuteScriptAsync("document.querySelector('[data-grain-buy]')?.click();");
                await Task.Delay(700);
            }
            else if (screen == "rejoin")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',join:'wei',skipIntro:true});" +
                    "var s=BW.state; BW.State.leaveFaction(s); BW.State.activateFaction(s,'liuzhen'); BW.UI.activeTab='court'; BW.UI.renderTabs(); BW.UI.refresh();");
            }
            else if (screen == "suppress")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',join:'wei',skipIntro:true});" +
                    "var s=BW.state; s.world.rebellionTriggered=true; s.world.liuzhenActive=true; s.player.merit=20; s.court.merit=20;" +
                    "BW.State.activateFaction(s,'liuzhen'); BW.State.declareWar(s,'wei','liuzhen','平叛');" +
                    "['woye','fuming','rouxuan'].forEach(id=>{var c=s.cityIndex[id]; c.faction='liuzhen'; c.garrison=400; c.morale=44;});" +
                    "BW.State.startSuppression(s); BW.UI.activeTab='suppress'; BW.UI.renderTabs(); BW.UI.refresh();");
            }
            else if (screen == "auto")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',join:'wei',skipIntro:true});" +
                    "var s=BW.state; s.date={year:524,month:3,day:25}; BW.UI.refresh(); BW.UI.startAutoTimeline({silent:true});");
                await Task.Delay(7000);
            }
            else if (screen == "newgame")
            {
                await _web.ExecuteScriptAsync(
                    "(()=>{document.getElementById('btn-new-game').click();const i=document.getElementById('input-name');i.value='李敢';i.dispatchEvent(new Event('input',{bubbles:true}));setTimeout(()=>document.getElementById('btn-start-game').click(),200);})();");
            }
            else if (screen == "newgamechoice")
            {
                await _web.ExecuteScriptAsync(
                    "(()=>{document.getElementById('btn-new-game').click();const i=document.getElementById('input-name');i.value='李敢';i.dispatchEvent(new Event('input',{bubbles:true}));setTimeout(()=>document.getElementById('btn-start-game').click(),200);})();");
                await Task.Delay(1800);
                await _web.ExecuteScriptAsync("document.querySelector('.choice:not(:disabled)')?.click();");
                await Task.Delay(800);
            }
            else if (screen == "recruitafter")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',skipIntro:true});");
                await Task.Delay(500);
                await _web.ExecuteScriptAsync("BW.UI.openRecruit(BW.state);");
                await Task.Delay(500);
                await _web.ExecuteScriptAsync("document.querySelector('[data-recruit-confirm]')?.click();");
            }
            else if (screen == "adviceafter")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',troops:90,join:'wei',skipIntro:true});");
                await Task.Delay(500);
                await _web.ExecuteScriptAsync("BW.UI.openCourt(BW.state);");
                await Task.Delay(500);
                await _web.ExecuteScriptAsync("document.querySelector('[data-advice]:not(:disabled)')?.click();");
                await Task.Delay(800);
            }
            else if (screen == "travelafter")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',skipIntro:true});");
                await Task.Delay(500);
                await _web.ExecuteScriptAsync("BW.UI.openTravel(BW.state);");
                await Task.Delay(500);
                await _web.ExecuteScriptAsync("document.querySelector('[data-travel]:not(:disabled)')?.click();");
                await Task.Delay(800);
            }
            else if (screen == "siegeencircle")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',troops:600,join:'wei',skipIntro:true});" +
                    "var s=BW.state; s.cityIndex['woye'].faction='liuzhen'; s.factions.liuzhen.active=true; BW.Map.setState(s); BW.Battle.openSiege(s,'woye');");
                await Task.Delay(1000);
                await _web.ExecuteScriptAsync("document.querySelector('[data-siege=\"encircle\"]')?.click();");
                await Task.Delay(900);
            }
            else if (screen == "court")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',troops:90,join:'wei',skipIntro:true});");
                await Task.Delay(500);
                await _web.ExecuteScriptAsync("BW.UI.openCourt(BW.state);");
            }
            else if (screen == "recruit")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',skipIntro:true});");
                await Task.Delay(500);
                await _web.ExecuteScriptAsync("BW.UI.openRecruit(BW.state);");
            }
            else if (screen == "recruitcustom")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',skipIntro:true});");
                await Task.Delay(500);
                await _web.ExecuteScriptAsync(
                    "BW.UI.openRecruit(BW.state); setTimeout(()=>{const i=document.querySelector('#recruit-count-input'); if(i){i.value='37';i.dispatchEvent(new Event('input',{bubbles:true}));}},200);");
                await Task.Delay(700);
                await _web.ExecuteScriptAsync("document.querySelector('[data-recruit-confirm]')?.click();");
                await Task.Delay(900);
            }
            else if (screen == "travel")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',skipIntro:true});");
                await Task.Delay(500);
                await _web.ExecuteScriptAsync("BW.UI.openTravel(BW.state);");
            }
            else if (screen == "city")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',skipIntro:true});");
                await Task.Delay(500);
                await _web.ExecuteScriptAsync("BW.UI.selectCity('pingcheng');");
            }
            else if (screen == "battle")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',troops:120,join:'wei',skipIntro:true});");
                await Task.Delay(600);
                await _web.ExecuteScriptAsync("BW.debug.battle({enemySize:80,enemyType:'骑',terrain:'草原'});");
            }
            else if (screen == "battlehit")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',troops:120,join:'wei',skipIntro:true});");
                await Task.Delay(500);
                await _web.ExecuteScriptAsync("BW.debug.battle({enemySize:80,enemyType:'骑',terrain:'草原'});");
                await Task.Delay(1400);
                await _web.ExecuteScriptAsync("document.querySelector('[data-move=\"charge\"]')?.click();");
            }
            else if (screen == "battleresult")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',troops:160,join:'wei',skipIntro:true});");
                await Task.Delay(500);
                await _web.ExecuteScriptAsync("BW.debug.battle({enemySize:8,enemyType:'步',terrain:'草原'});");
                await Task.Delay(1300);
                await _web.ExecuteScriptAsync("setInterval(()=>document.querySelector('[data-move=\"charge\"]')?.click(),700);");
                await Task.Delay(2600);
            }
            else if (screen == "siege")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',troops:120,join:'wei',skipIntro:true});" +
                    "var s=BW.state; s.cityIndex['woye'].faction='liuzhen'; s.factions.liuzhen.active=true; BW.Map.setState(s); BW.Map.updateLegend(); BW.Battle.openSiege(s,'woye');");
            }
            else if (screen == "surrendersiege" || screen == "watersiege")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',troops:300,join:'wei',skipIntro:true});" +
                    "var s=BW.state; s.date.month=7; s.weather=BW.WEATHERS.storm; var c=s.cityIndex['shouyang']; c.faction='liuzhen'; c.granary=7000; c.morale=38; s.factions.liuzhen.active=true; BW.Map.setState(s); BW.Battle.openSiege(s,'shouyang');");
                await Task.Delay(1200);
                if (screen == "surrendersiege") await _web.ExecuteScriptAsync("document.querySelector('[data-siege=\"surrender\"]')?.click();");
                else await _web.ExecuteScriptAsync("document.querySelector('[data-siege=\"water\"]')?.click();");
            }
            else if (screen == "majorgame")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',troops:90,join:'wei',skipIntro:true});");
                await Task.Delay(500);
                await _web.ExecuteScriptAsync("BW.debug.major('six_garrisons');");
                await Task.Delay(1200);
                await _web.ExecuteScriptAsync("document.querySelector('.choice[data-choice=\"0\"]')?.click();");
                await Task.Delay(1000);
                await _web.ExecuteScriptAsync("document.querySelector('[data-event-continue]')?.click();");
                await Task.Delay(2400);
            }
            else if (screen == "capture")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',troops:800,join:'wei',skipIntro:true});" +
                    "var s=BW.state; var c=s.cityIndex['woye']; c.faction='liuzhen'; c.garrison=30; c.wall=0; c.morale=5; c.granary=100; s.factions.liuzhen.active=true; BW.Map.setState(s); BW.Battle.openSiege(s,'woye');");
                await Task.Delay(1100);
                await _web.ExecuteScriptAsync("document.querySelector('[data-siege=\"assault\"]')?.click();");
                await Task.Delay(1600);
                await _web.ExecuteScriptAsync("setInterval(()=>document.querySelector('[data-move=\"charge\"]')?.click(),800);");
                await Task.Delay(3600);
                await _web.ExecuteScriptAsync("document.querySelector('[data-result=\"close\"]')?.click();");
                await Task.Delay(1000);
            }
            else if (screen == "waterrelease")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',troops:500,join:'wei',skipIntro:true});" +
                    "var s=BW.state; s.date.month=7; s.weather=BW.WEATHERS.storm; var c=s.cityIndex['shouyang']; c.faction='liuzhen'; c.granary=3000; c.morale=28; s.factions.liuzhen.active=true; BW.Map.setState(s); BW.Battle.openSiege(s,'shouyang');");
                await Task.Delay(1000);
                await _web.ExecuteScriptAsync("document.querySelector('[data-siege=\"water\"]')?.click();");
                await Task.Delay(700);
                await _web.ExecuteScriptAsync("document.querySelector('[data-water=\"prepare\"]')?.click();");
                await Task.Delay(800);
                await _web.ExecuteScriptAsync("document.querySelector('[data-water=\"release\"]')?.click();");
                await Task.Delay(2600);
            }
            else if (screen == "defense")
            {
                await _web.ExecuteScriptAsync(
                    "BW.debug.start({name:'李敢',townId:'huaishuo',originId:'soldier',troops:160,join:'wei',skipIntro:true});" +
                    "var s=BW.state; s.cityIndex['huaishuo'].faction='player'; s.cityIndex['huaishuo'].governor='player'; s.player.faction='player'; s.factions.player.active=true; BW.Map.setState(s); BW.Battle.openDefense(s,'huaishuo',{attackerFaction:'liuzhen',enemySize:1200});");
            }
            await Task.Delay(3000);
            try
            {
                var diag = await _web.ExecuteScriptAsync(
                    "JSON.stringify({iw:innerWidth,ih:innerHeight,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight," +
                    "css:[...document.styleSheets].map(s=>s.href),body:getComputedStyle(document.body).overflow," +
                    "hero:(()=>{const e=document.querySelector('.title-hero');if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,pos:getComputedStyle(e).position,disp:getComputedStyle(e).display}})()," +
                    "content:(()=>{const e=document.querySelector('.title-content');if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,vis:getComputedStyle(e).visibility,op:getComputedStyle(e).opacity}})()," +
                    "svg:(()=>{const e=document.querySelector('.title-hero svg');if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}})()," +
                    "sheet:(()=>{try{const s=document.styleSheets[0];return {rules:s.cssRules.length,first:[...s.cssRules].slice(0,4).map(r=>r.cssText.slice(0,80))}}catch(e){return String(e)}})()," +
                    "bodyStyle:(()=>{const s=getComputedStyle(document.body);return {bg:s.backgroundColor,ff:s.fontFamily,ov:s.overflow}})() ," +
                    "errors:window.__bwErrors||[]})");
                WriteLog("DIAG " + diag);
            }
            catch (Exception ex)
            {
                WriteLog("DIAG ERROR " + ex.Message);
            }
            using var fs = File.Create(capturePath);
            await _web.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, fs);
            fs.Close();
            WriteLog("CAPTURE " + capturePath);
            if (Environment.GetEnvironmentVariable("BW_EXIT") == "1")
            {
                await Task.Delay(300);
                Close();
            }
        }
        catch (Exception ex)
        {
            WriteLog("CAPTURE ERROR: " + ex);
        }
    }

    private void WriteLog(string line)
    {
        try
        {
            var logPath = Environment.GetEnvironmentVariable("BW_LOG");
            if (string.IsNullOrWhiteSpace(logPath))
            {
                logPath = Path.Combine(AppContext.BaseDirectory, "startup.log");
            }
            try
            {
                _logWriter ??= new StreamWriter(logPath, append: true, Encoding.UTF8) { AutoFlush = true };
            }
            catch
            {
                logPath = Path.Combine(Path.GetTempPath(), "beiwei-xiaoxiong-startup.log");
                _logWriter ??= new StreamWriter(logPath, append: true, Encoding.UTF8) { AutoFlush = true };
            }
            _logWriter.WriteLine($"{DateTime.Now:HH:mm:ss.fff} {line}");
        }
        catch { /* 日志失败不影响游戏 */ }
    }

    private void Cleanup()
    {
        try
        {
            _web?.Stop();
            _controller?.Close();
            _controller = null;
            _web = null;
            _logWriter?.Dispose();
            _logWriter = null;
        }
        catch { /* ignore */ }
    }

    [DllImport("dwmapi.dll")]
    private static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int attrValue, int attrSize);

    private void ApplyDarkTitleBar()
    {
        if (!OperatingSystem.IsWindowsVersionAtLeast(10, 0, 17763)) return;
        var useDark = 1;
        // DWMWA_USE_IMMERSIVE_DARK_MODE (20 on current Windows)
        DwmSetWindowAttribute(Handle, 20, ref useDark, sizeof(int));
        // caption / text colors for older builds
        var caption = 0x000F120A;
        var text = 0x00E7DAC7;
        DwmSetWindowAttribute(Handle, 35, ref caption, sizeof(int));
        DwmSetWindowAttribute(Handle, 36, ref text, sizeof(int));
    }

    protected override void OnHandleCreated(EventArgs e)
    {
        base.OnHandleCreated(e);
        ApplyDarkTitleBar();
    }
}

