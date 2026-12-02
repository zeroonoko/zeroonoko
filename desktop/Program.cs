using System;
using System.IO;
using System.Text;
using System.Windows.Forms;

namespace BeiweiXiaoxiong;

internal static class Program
{
    [STAThread]
    private static void Main()
    {
        try
        {
            ApplicationConfiguration.Initialize();
            Application.ThreadException += (_, e) => LogFatal(e.Exception, "ThreadException");
            AppDomain.CurrentDomain.UnhandledException += (_, e) => LogFatal(e.ExceptionObject as Exception, "UnhandledException");
            Application.Run(new MainForm());
        }
        catch (Exception ex)
        {
            LogFatal(ex, "Main");
            throw;
        }
    }

    private static void LogFatal(Exception? ex, string source)
    {
        try
        {
            var logPath = Environment.GetEnvironmentVariable("BW_LOG");
            if (string.IsNullOrWhiteSpace(logPath))
            {
                logPath = Path.Combine(Path.GetTempPath(), "beiwei-xiaoxiong-crash.log");
            }
            File.AppendAllText(logPath,
                $"{DateTime.Now:yyyy-MM-dd HH:mm:ss} [{source}]\n{ex}\n\n",
                Encoding.UTF8);
        }
        catch { /* ignore */ }
    }
}
