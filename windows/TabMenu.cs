using System.Drawing.Text;

namespace WiseSnack;

/// <summary>The colours of the menu, from the app's own tab.</summary>
record struct MenuColors(Color Paper, Color Line, Color Ink, Color Muted, Color Accent);

/// <summary>
/// The menu behind a right click on the tab or the tray icon. All foldable tabs, LaunchWick included, have the same one:
/// open or fold, settings, position, start with Windows, quit. This file is the same in every app.
/// </summary>
class TabMenu : ContextMenuStrip
{
    public TabMenu(Shell shell, Panel panel)
    {
        string name = Application.ProductName!;
        var open = new ToolStripMenuItem("Open " + name, null, (_, _) => shell.Toggle());
        var place = new ToolStripMenuItem("Position");
        foreach (var (key, text) in Settings.Corners) place.DropDownItems.Add(text, null, (_, _) => panel.MoveTo(key, shell.Settings.PadX, shell.Settings.PadY)).Tag = key;
        var start = new ToolStripMenuItem("Start with Windows", null, (_, _) => { Startup.On = !Startup.On; panel.Tell(); });
        Items.AddRange([open, new ToolStripMenuItem("Settings", null, (_, _) => panel.ShowSettings()), place, start, new ToolStripSeparator(), new ToolStripMenuItem("Quit", null, (_, _) => shell.Quit())]);

        var paint = new Painter(() => panel.MenuColors);
        foreach (var menu in new[] { this, (ToolStripDropDownMenu)place.DropDown }) (menu.Renderer, menu.ShowImageMargin, menu.ShowCheckMargin) = (paint, false, true);
        Opening += (_, _) =>
        {
            Font = new Font(TextFont, 9.5f * panel.DeviceDpi / 72, GraphicsUnit.Pixel);
            open.Text = (panel.Unfolded ? "Fold " : "Open ") + name;
            start.Checked = Startup.On;
            foreach (ToolStripMenuItem item in place.DropDownItems) item.Checked = (string?)item.Tag == shell.Settings.Corner;
        };
    }

    static readonly string TextFont = Has("Segoe UI Variable Text") ? "Segoe UI Variable Text" : "Segoe UI",
        IconFont = Has("Segoe Fluent Icons") ? "Segoe Fluent Icons" : "Segoe MDL2 Assets";

    static bool Has(string font) { using var all = new InstalledFontCollection(); return all.Families.Any(f => f.Name == font); }

    class Painter(Func<MenuColors> look) : ToolStripProfessionalRenderer
    {
        /// <summary>A little lighter than the tab, so the menu stands out from it.</summary>
        Color Back { get { var l = look(); return Color.FromArgb(Mix(l.Paper.R, l.Ink.R), Mix(l.Paper.G, l.Ink.G), Mix(l.Paper.B, l.Ink.B)); } }
        static int Mix(int a, int b) => a + (b - a) * 6 / 100;

        protected override void OnRenderToolStripBackground(ToolStripRenderEventArgs e) => e.Graphics.Clear(Back);
        protected override void OnRenderImageMargin(ToolStripRenderEventArgs e) { }

        protected override void OnRenderToolStripBorder(ToolStripRenderEventArgs e)
        {
            using var pen = new Pen(look().Line);
            e.Graphics.DrawRectangle(pen, 0, 0, e.AffectedBounds.Width - 1, e.AffectedBounds.Height - 1);
        }

        protected override void OnRenderMenuItemBackground(ToolStripItemRenderEventArgs e)
        {
            if (!e.Item.Selected || !e.Item.Enabled) return;
            using var fill = new SolidBrush(look().Line);
            e.Graphics.FillRectangle(fill, 2, 0, e.Item.Width - 4, e.Item.Height);
        }

        protected override void OnRenderSeparator(ToolStripSeparatorRenderEventArgs e)
        {
            using var pen = new Pen(look().Line);
            e.Graphics.DrawLine(pen, 4, e.Item.Height / 2, e.Item.Width - 4, e.Item.Height / 2);
        }

        protected override void OnRenderItemText(ToolStripItemTextRenderEventArgs e)
        {
            e.TextColor = e.Item.Enabled ? look().Ink : look().Muted;
            base.OnRenderItemText(e);
        }

        protected override void OnRenderItemCheck(ToolStripItemImageRenderEventArgs e)
        {
            using var font = new Font(IconFont, e.Item.Font.Size * 7f / 9.5f, GraphicsUnit.Pixel);
            TextRenderer.DrawText(e.Graphics, "\uE73E", font, e.ImageRectangle, look().Accent, TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter | TextFormatFlags.NoPadding);
        }

        protected override void OnRenderArrow(ToolStripArrowRenderEventArgs e)
        {
            e.ArrowColor = look().Muted;
            base.OnRenderArrow(e);
        }
    }
}
