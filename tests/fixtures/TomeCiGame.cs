// CI-only external game window. Built after installing Tome; never shipped.
using System;
using System.IO;
using System.Windows.Forms;

internal static class TomeCiGame
{
    [STAThread]
    private static int Main(string[] args)
    {
        if (args.Length != 1) return 2;
        string marker = args[0];
        try
        {
            Application.SetUnhandledExceptionMode(UnhandledExceptionMode.ThrowException);
            Application.EnableVisualStyles();
            using (Form form = new Form())
            {
                form.Text = "Tome CI game";
                form.Width = 640;
                form.Height = 480;
                form.StartPosition = FormStartPosition.CenterScreen;
                form.Shown += delegate { File.WriteAllText(marker, "ready"); };
                Application.Run(form);
            }
            return 0;
        }
        catch (Exception ex)
        {
            try { File.WriteAllText(marker + ".error", ex.ToString()); } catch { }
            return 1;
        }
    }
}
