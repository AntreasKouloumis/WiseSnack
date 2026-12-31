using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace WiseSnack;

/// <summary>
/// The link to VitaGrade, the hub that holds the tabs of all its apps in one. While the hub runs, the folded tab stays away,
/// a note in the data folder tells the hub where this app is and what its tab would show, and the page opens inside the hub's window.
/// </summary>
static class Hub
{
    // Beside the folder in use, so "--data" moves the hub along for tests
    static readonly string Id = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(Path.Combine(Path.GetDirectoryName(Program.Folder) ?? "", "VitaGrade").ToLowerInvariant())))[..16];
    static readonly string Sign = @"Local\VitaGrade.here." + Id;
    static string told = "";

    /// <summary>The message both sides send: the hub to hold or let go of the page, the app when it was clicked or folds by itself.</summary>
    public static readonly int Hold = RegisterWindowMessage("VitaGrade.hold");
    /// <summary>What stays free of the hub's window around the page.</summary>
    public const int Rim = 4;

    /// <summary>Asks a running hub to open this app inside its window. False when no hub is there that can.</summary>
    public static bool Ask(Panel panel)
    {
        if (!EventWaitHandle.TryOpenExisting(@"Local\VitaGrade.open.WiseSnack." + Id, out var open)) return false;
        using (open)
        {
            Tell(panel, panel.Badge);
            AllowSetForegroundWindow(-1); // otherwise Windows leaves the keyboard here
            return open.Set();
        }
    }

    /// <summary>The hub runs. A hub that crashed is gone too, because Windows takes its sign away with it.</summary>
    public static bool Here { get; private set; } = Look();

    static bool Look()
    {
        if (!EventWaitHandle.TryOpenExisting(Sign, out var sign)) return false;
        sign.Dispose();
        return true;
    }

    /// <summary>Once a second, on the window's own thread.</summary>
    public static System.Windows.Forms.Timer Watch(Panel panel, Func<(string Text, Color Color)> badge, Action changed)
    {
        var clock = new System.Windows.Forms.Timer { Interval = 1000 };
        clock.Tick += (_, _) =>
        {
            Tell(panel, badge());
            bool now = Look();
            if (now == Here) return;
            Here = now;
            changed();
        };
        clock.Start();
        return clock;
    }

    static void Tell(Panel panel, (string Text, Color Color) badge)
    {
        string note = JsonSerializer.Serialize(new { exe = Environment.ProcessPath, process = Environment.ProcessId, window = (long)panel.Handle, badge = badge.Text, color = badge.Color.ToArgb() });
        if (note == told) return;
        string file = Path.Combine(Program.Folder, "hub.json");
        try
        {
            File.WriteAllText(file + ".new", note);
            File.Move(file + ".new", file, true);
            told = note;
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException) { } // the hub is reading it, so the next second tries again
    }

    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int RegisterWindowMessage(string name);
    [DllImport("user32.dll")] static extern bool AllowSetForegroundWindow(int process);
}
