using System;
using System.ComponentModel;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Threading.Tasks;
using System.Windows.Forms;
using MoonwellEditor.Core;
using MoonwellEditor.Files.Game;
using MoonwellEditor.Session;
using MoonwellEditor.Settings;

namespace MoonwellEditor.App;

internal partial class MainForm
{
    private bool lobbyDialog;
    private OpenMap? LobbyMap => _core.Subjects.OfType<MapSubject>().Single().Current;

    private async void SendTreeHints(int token)
    {
        try {
            var current=LobbyMap;
            if(current==null)return;
            var path=current.Store.Path;
            var data=await Task.Run(()=>JsonSerializer.Serialize(TreeHints.From(path)));
            if(current==LobbyMap && _page.Browser is { } browser)
                await browser.ExecuteScriptAsync($"window.mwTreeHints?.({token},{data})");
        } catch(Exception ex){ Report.Log("Tree hints: "+ex.GetType().Name); }
    }

    private void ReceiveLobby(string text)
    {
        if (text.StartsWith("MWTree:", StringComparison.Ordinal) && int.TryParse(text.Substring(7), out int token)) { Later(()=>SendTreeHints(token)); return; }
        if (text == "MWLobbyOpen") { Later(ShowLobby); return; }
        if (!IsSave(text) || LobbyMap is not { } map) { _core.Receive(text, _page.Post); return; }
        string from = map.Store.Path;
        _core.Receive(text, answer =>
        {
            try
            {
                using var json = JsonDocument.Parse(answer);
                var result = json.RootElement;
                if (result.GetProperty("ok").GetBoolean() &&
                    result.GetProperty("result").ValueKind == JsonValueKind.Object &&
                    LobbyMap is { } current && Lobby.Saved(from, current.Store.Path))
                    Later(_page.LobbyStatus);
            }
            catch (Exception ex)
            {
                Later(() => Say("Working map saved. Lobby export failed.\n\n" + ex.Message));
            }
            finally { _page.Post(answer); }
        });
    }

    private static bool IsSave(string text)
    {
        if (!text.Contains("map.save", StringComparison.Ordinal)) return false;
        try
        {
            using var json = JsonDocument.Parse(text);
            return json.RootElement.ValueKind == JsonValueKind.Object &&
                json.RootElement.TryGetProperty("command", out var name) &&
                name.ValueKind == JsonValueKind.String && name.GetString() is "map.save" or "map.saveAs";
        }
        catch (JsonException) { return false; }
    }

    private void ShowLobby()
    {
        if (lobbyDialog)
        {
            return;
        }
        lobbyDialog = true;
        Form form;
        PictureBox picture;
        try
        {
            OpenMap? map = LobbyMap;
            if (map == null || !map.Store.IsArchive)
            {
                Say("Open a JASS .w3x or .w3m map.");
                return;
            }
            string path = map.Store.Path;
            if (Path.GetFileNameWithoutExtension(path).EndsWith("_Lobby", StringComparison.OrdinalIgnoreCase))
            {
                Say("Return to the working map to edit the cover.");
                return;
            }
            form = new Form
            {
                Text = "Lobby preview · F7",
                StartPosition = FormStartPosition.CenterParent,
                Font = new Font("Segoe UI", 13f),
                BackColor = Color.FromArgb(21, 27, 37),
                ForeColor = Color.White,
                ClientSize = new Size(720, 504),
                MinimizeBox = false,
                MaximizeBox = false,
                FormBorderStyle = FormBorderStyle.FixedDialog,
                AutoScaleMode = AutoScaleMode.Dpi,
                AutoScaleDimensions = new SizeF(96f, 96f)
            };
            try
            {
                Lobby.Options? options = Lobby.Read(path);
                byte[]? cover = options?.Cover;
                picture = new PictureBox
                {
                    Bounds = new Rectangle(20, 66, 256, 256),
                    BackColor = Color.Black,
                    SizeMode = PictureBoxSizeMode.Zoom
                };
                Label status = new Label
                {
                    Bounds = new Rectangle(20, 14, 680, 43),
                    ForeColor = Color.FromArgb(133, 234, 217),
                    Text = ((options?.Active == true) ? "Automatic export enabled" : "Choose an image to enable automatic export.")
                };
                Label label = new Label
                {
                    Bounds = new Rectangle(298, 65, 402, 260),
                    Text = "Each save updates a playable copy beside your working map.\n\nEdit the original and host the copy shown below.\n\nThe image is cropped to a centered square and converted to a 256 × 256 BLP."
                };
                TextBox textBox = new TextBox
                {
                    ReadOnly = true,
                    Text = Lobby.Output(path),
                    Bounds = new Rectangle(20, 335, 680, 40),
                    BackColor = Color.FromArgb(39, 51, 67),
                    ForeColor = Color.White
                };
                Button choose = Add("Choose image…", 20, 390, 256);
                Button apply = Add("Export and enable", 290, 390, 240);
                Button close = Add("Close", 540, 390, 160);
                Button off = Add("Disable automatic export", 20, 448, 510);
                apply.Enabled = cover != null;
                off.Enabled = options?.Active ?? false;
                close.DialogResult = DialogResult.Cancel;
                form.CancelButton = close;
                form.Controls.AddRange([picture, status, label, textBox]);
                if (cover != null)
                {
                    Preview(cover);
                }
                choose.Click += delegate
                {
                    using OpenFileDialog openFileDialog = new OpenFileDialog
                    {
                        Title = "Lobby artwork",
                        Filter = "Images|*.png;*.jpg;*.jpeg;*.bmp;*.blp;*.tga;*.dds",
                        RestoreDirectory = true
                    };
                    if (openFileDialog.ShowDialog(form) != DialogResult.OK)
                    {
                        return;
                    }
                    try
                    {
                        byte[] array = ConvertCover(openFileDialog.FileName);
                        Preview(array);
                        cover = array;
                        apply.Enabled = true;
                        status.Text = "Cover preview";
                    }
                    catch (Exception ex2)
                    {
                        MessageBox.Show(form, ex2.Message, "Image");
                    }
                };
                off.Click += delegate
                {
                    try
                    {
                        Lobby.Disable(path);
                        status.Text = "Export disabled. Existing copy retained.";
                        off.Enabled = false;
                    }
                    catch (Exception ex2)
                    {
                        MessageBox.Show(form, ex2.Message, "Lobby");
                    }
                };
                apply.Click += delegate
                {
                    if (cover != null)
                    {
                        if (LobbyMap == map && !_core.Dirty)
                        {
                            try
                            {
                                form.UseWaitCursor = true;
                                Lobby.Generate(path, cover);
                                off.Enabled = true;
                                status.Text = "Copy verified. Automatic export enabled.";

                                return;
                            }
                            catch (Exception ex2)
                            {
                                MessageBox.Show(form, ex2.Message, "Lobby export");
                                return;
                            }
                            finally
                            {
                                form.UseWaitCursor = false;
                            }
                        }
                        MessageBox.Show(form, "Save the working map before enabling export.", "Lobby");
                    }
                };
                try
                {
                    form.ShowDialog(this);
                }
                finally
                {
                    picture.Image?.Dispose();
                }
            }
            finally
            {
                if (form != null)
                {
                    ((IDisposable)form).Dispose();
                }
            }
        }
        catch (Exception ex)
        {
            Say(ex.Message);
        }
        finally
        {
            lobbyDialog = false;
        }
        Button Add(string text, int x, int y, int width)
        {
            Button control = new Button
            {
                Text = text,
                Bounds = new Rectangle(x, y, width, 45),
                FlatStyle = FlatStyle.Flat,
                BackColor = Color.FromArgb(40, 61, 84),
                ForeColor = Color.White
            };
            form.Controls.Add(control);
            return control;
        }
        void Preview(byte[] bytes)
        {
            Rgba rgba = Textures.Decode(bytes) ?? throw new InvalidDataException("Cannot decode BLP preview.");
            Bitmap bitmap = new Bitmap(rgba.Width, rgba.Height);
            for (int i = 0; i < rgba.Height; i++)
            {
                for (int j = 0; j < rgba.Width; j++)
                {
                    int num = (i * rgba.Width + j) * 4;
                    bitmap.SetPixel(j, i, Color.FromArgb(rgba.Pixels[num], rgba.Pixels[num + 1], rgba.Pixels[num + 2]));
                }
            }
            picture.Image?.Dispose();
            picture.Image = bitmap;
        }
    }

    private static byte[] ConvertCover(string path)
    {
        if (new FileInfo(path).Length > 64000000)
        {
            throw new InvalidDataException("Image too large (64 MB maximum).");
        }
        using Bitmap bitmap = new Bitmap(256, 256);
        Graphics g = Graphics.FromImage(bitmap);
        try
        {
            g.Clear(Color.Black);
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;
            bool flag;
            switch (Path.GetExtension(path).ToLowerInvariant())
            {
            case ".blp":
            case ".tga":
            case ".dds":
                flag = true;
                break;
            default:
                flag = false;
                break;
            }
            if (flag)
            {
                byte[] array = File.ReadAllBytes(path);
                Rgba rgba = Textures.Decode(array) ?? throw new InvalidDataException("Unsupported texture.");
                if (rgba.Width == 256 && rgba.Height == 256 && ((ReadOnlySpan<byte>)array.AsSpan()).StartsWith("BLP1"u8))
                {
                    return array;
                }
                if (rgba.Width > 4096 || rgba.Height > 4096)
                {
                    throw new InvalidDataException("Reduce the texture to 4096 pixels per side or less.");
                }
                using Bitmap bitmap2 = new Bitmap(rgba.Width, rgba.Height);
                Rectangle rect = new Rectangle(0, 0, bitmap2.Width, bitmap2.Height);
                BitmapData bitmapData = bitmap2.LockBits(rect, ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
                try
                {
                    byte[] pixels = rgba.Pixels;
                    for (int i = 0; i < pixels.Length; i += 4)
                    {
                        (pixels[i], pixels[i + 2]) = (pixels[i + 2], pixels[i]);
                        pixels[i + 3] = byte.MaxValue;
                    }
                    Marshal.Copy(pixels, 0, bitmapData.Scan0, pixels.Length);
                }
                finally
                {
                    bitmap2.UnlockBits(bitmapData);
                }
                Crop(bitmap2);
            }
            else
            {
                using Image b3 = Image.FromFile(path);
                Crop(b3);
            }
        }
        finally
        {
            if (g != null)
            {
                ((IDisposable)g).Dispose();
            }
        }
        byte[] array2 = new byte[262144];
        for (int j = 0; j < 256; j++)
        {
            for (int k = 0; k < 256; k++)
            {
                Color pixel = bitmap.GetPixel(k, j);
                int num = (j * 256 + k) * 4;
                array2[num] = pixel.R;
                array2[num + 1] = pixel.G;
                array2[num + 2] = pixel.B;
                array2[num + 3] = byte.MaxValue;
            }
        }
        return BlpWriter.Write(new Rgba(256, 256, array2));
        void Crop(Image image)
        {
            int num2 = Math.Min(image.Width, image.Height);
            g.DrawImage(image, new Rectangle(0, 0, 256, 256), (image.Width - num2) / 2, (image.Height - num2) / 2, num2, num2, GraphicsUnit.Pixel);
        }
    }
}
