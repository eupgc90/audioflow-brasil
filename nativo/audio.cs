// Lê e muda as opções de microfone do Windows. Uso: audio status|volume|fx|duck <nome do microfone> [valor]
using System; using System.Runtime.InteropServices; using Microsoft.Win32;
[StructLayout(LayoutKind.Sequential, Pack = 4)] public struct PKey { public Guid f; public int p; public PKey(string g, int i) { f = new Guid(g); p = i; } }
[StructLayout(LayoutKind.Explicit, Size = 24)] public struct PVar { [FieldOffset(0)] public short vt; [FieldOffset(8)] public IntPtr ptr; [FieldOffset(8)] public uint u; }
[ComImport, Guid("886d8eeb-8cf2-4446-8d02-cdba1dbdcf99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IStore { int GetCount(out int c); int GetAt(int i, out PKey k); int GetValue(ref PKey k, out PVar v); }
[ComImport, Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IVol { int r1(IntPtr a); int r2(IntPtr a); int r3(out int c); int r4(float a, ref Guid g); [PreserveSig] int SetVol(float v, ref Guid g); int r5(out float v); int GetVol(out float v); }
[ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IDev { int Activate(ref Guid i, int c, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object o); int OpenPropertyStore(int m, out IStore s); int GetId([MarshalAs(UnmanagedType.LPWStr)] out string s); }
[ComImport, Guid("0BD7A1BE-7A1A-44DB-8397-CC5392387B5E"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IColl { int GetCount(out int c); int Item(int i, out IDev d); }
[ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IEnum { int EnumAudioEndpoints(int f, int s, out IColl c); int GetDefaultAudioEndpoint(int f, int r, out IDev d); }
[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class En { }
[ComImport, Guid("f8679f50-850a-41cf-9c72-430f290290c8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IPol { int a(); int b(); int c(); int d(); int e(); int f(); int g(); int h();
  [PreserveSig] int GetProp([MarshalAs(UnmanagedType.LPWStr)] string id, int fx, ref PKey k, out PVar v); [PreserveSig] int SetProp([MarshalAs(UnmanagedType.LPWStr)] string id, int fx, ref PKey k, ref PVar v); }
[ComImport, Guid("870af99c-171d-4f9e-af0d-e63df40c2bc9")] class Pol { }
static class P {
  const string DUCK = @"Software\Microsoft\Multimedia\Audio";
  static PKey NOME = new PKey("a45c254e-df1c-4efd-8020-67d146a850e0", 14), SYSFX = new PKey("1da5d803-d492-4edd-8c23-e0c0ffee7f0e", 5);
  static string Nome(IDev d) { IStore s; d.OpenPropertyStore(0, out s); PVar v; s.GetValue(ref NOME, out v); return v.vt == 31 ? Marshal.PtrToStringUni(v.ptr) : ""; }
  static IDev Acha(string n) { var e = (IEnum)new En(); IColl c; e.EnumAudioEndpoints(1, 1, out c); int q; c.GetCount(out q); for (int i = 0; i < q; i++) { IDev d; c.Item(i, out d); if (n != "" && n.StartsWith(Nome(d), StringComparison.OrdinalIgnoreCase)) return d; } IDev p; e.GetDefaultAudioEndpoint(1, 0, out p); return p; }
  static IVol Vol(IDev d) { var g = typeof(IVol).GUID; object o; d.Activate(ref g, 23, IntPtr.Zero, out o); return (IVol)o; }
  static bool Clareza(string id) { using (var k = Registry.LocalMachine.OpenSubKey(@"SOFTWARE\Microsoft\Windows\CurrentVersion\MMDevices\Audio\Capture\" + id.Substring(id.LastIndexOf('{')) + @"\FxProperties")) { if (k != null) foreach (var n in k.GetValueNames()) if ((k.GetValue(n) + "").Contains("VocaEffect")) return true; } return false; }
  static int Main(string[] a) {
    try {
      Console.OutputEncoding = new System.Text.UTF8Encoding(false); string cmd = a[0]; var d = Acha(a.Length > 1 ? a[1] : ""); string id; d.GetId(out id); int hr = 0; var g = Guid.Empty;
      if (cmd == "volume") hr = Vol(d).SetVol(Math.Max(0, Math.Min(100, int.Parse(a[2]))) / 100f, ref g);
      if (cmd == "fx") { var v = new PVar { vt = 19, u = a[2] == "1" ? 0u : 1u }; hr = ((IPol)new Pol()).SetProp(id, 1, ref SYSFX, ref v); }
      if (cmd == "duck") using (var k = Registry.CurrentUser.CreateSubKey(DUCK)) { if (a[2] == "1") k.DeleteValue("UserDuckingPreference", false); else k.SetValue("UserDuckingPreference", 3, RegistryValueKind.DWord); }
      if (hr != 0) throw new Exception("0x" + hr.ToString("X8"));
      float vol; Vol(d).GetVol(out vol); PVar f; int hf = ((IPol)new Pol()).GetProp(id, 1, ref SYSFX, out f); object du; using (var k = Registry.CurrentUser.OpenSubKey(DUCK)) du = k == null ? null : k.GetValue("UserDuckingPreference");
      Console.WriteLine("{{\"nome\":\"{0}\",\"volume\":{1},\"fx\":{2},\"clareza\":{3},\"duck\":{4}}}", Nome(d).Replace("\"", ""), Math.Round(vol * 100), hf == 0 && f.vt == 19 && f.u == 1 ? "false" : "true", Clareza(id) ? "true" : "false", du != null && (int)du == 3 ? "false" : "true");
      return 0;
    } catch (Exception e) { Console.WriteLine("{\"erro\":\"" + e.Message.Replace("\"", "'").Replace("\\", "/").Replace("\r", "").Replace("\n", " ") + "\"}"); return 1; }
  }
}
