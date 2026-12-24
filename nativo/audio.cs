// Lê e muda as opções de microfone do Windows. Uso: audio status|volume|fx|duck|cabo|padrao|esconde <nome do microfone> [valor]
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
  [PreserveSig] int GetProp([MarshalAs(UnmanagedType.LPWStr)] string id, int fx, ref PKey k, out PVar v); [PreserveSig] int SetProp([MarshalAs(UnmanagedType.LPWStr)] string id, int fx, ref PKey k, ref PVar v); [PreserveSig] int SetDefault([MarshalAs(UnmanagedType.LPWStr)] string id, int papel); [PreserveSig] int SetVisivel([MarshalAs(UnmanagedType.LPWStr)] string id, int v); }
[ComImport, Guid("870af99c-171d-4f9e-af0d-e63df40c2bc9")] class Pol { }
static class VM {   // controla o Voicemeeter pela biblioteca oficial dele
  const string D = "VoicemeeterRemote64.dll";
  [DllImport(D)] public static extern int VBVMR_Login(); [DllImport(D)] public static extern int VBVMR_Logout(); [DllImport(D)] public static extern int VBVMR_RunVoicemeeter(int t);
  [DllImport(D)] public static extern int VBVMR_GetVoicemeeterType(out int t); [DllImport(D)] public static extern int VBVMR_IsParametersDirty();
  [DllImport(D, CharSet = CharSet.Ansi)] public static extern int VBVMR_SetParameterFloat(string n, float v); [DllImport(D, CharSet = CharSet.Ansi)] public static extern int VBVMR_GetParameterFloat(string n, out float v);
  [DllImport("kernel32", CharSet = CharSet.Unicode)] public static extern bool SetDllDirectory(string p);
  public static string Pasta() { return Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86) + @"\VB\Voicemeeter"; }
  public static void Prepara() {
    if (!System.IO.File.Exists(Pasta() + "\\" + D)) throw new Exception("O Voicemeeter não está instalado");
    SetDllDirectory(Pasta()); int l = VBVMR_Login(); if (l < 0) throw new Exception("O Voicemeeter não respondeu (" + l + ")");
    try {
      int t = 0; bool abriu = false;
      if (l == 1 || VBVMR_GetVoicemeeterType(out t) != 0) { abriu = true; if (VBVMR_RunVoicemeeter(2) != 0) throw new Exception("Não consegui abrir o Voicemeeter"); }
      for (int i = 0; i < 60 && (VBVMR_GetVoicemeeterType(out t) != 0 || t == 0); i++) System.Threading.Thread.Sleep(200);
      if (t == 0) throw new Exception("O Voicemeeter demorou para abrir");
      if (abriu) System.Threading.Thread.Sleep(1500); VBVMR_IsParametersDirty();
      string f = "Strip[" + (t == 1 ? 2 : t == 2 ? 3 : 5) + "]."; float v = 0;
      foreach (var c in new[] { "A1", "A2", "A3", "B2" }) if (t > 1 || c == "A1") VBVMR_SetParameterFloat(f + c, 0);
      VBVMR_SetParameterFloat(f + "B1", 1); VBVMR_SetParameterFloat(f + "Mute", 0); VBVMR_SetParameterFloat(f + "Gain", 0);
      for (int i = 0; i < 20 && v != 1; i++) { System.Threading.Thread.Sleep(100); VBVMR_IsParametersDirty(); VBVMR_GetParameterFloat(f + "B1", out v); }
      if (v != 1) throw new Exception("O canal B1 do Voicemeeter não ligou"); if (abriu) { VBVMR_SetParameterFloat("Command.Show", 0); System.Threading.Thread.Sleep(300); }
    } finally { VBVMR_Logout(); }
  }
}
static class P {
  static string B1() { var e = (IEnum)new En(); IColl c; e.EnumAudioEndpoints(1, 1, out c); int q; c.GetCount(out q); for (int i = 0; i < q; i++) { IDev d; c.Item(i, out d); if (Nome(d).StartsWith("Voicemeeter Out B1")) { string s; d.GetId(out s); return s; } } return ""; }
  // o Voicemeeter cria 16 aparelhos de som e só 2 são usados aqui; os outros são desativados (ou devolvidos)
  static bool Extra(string n) { return n.StartsWith("Voicemeeter ") && !n.StartsWith("Voicemeeter Input") && !n.StartsWith("Voicemeeter Out B1"); }
  static int Extras(int estado, int mudar) {
    int n = 0; for (int f = 0; f < 2; f++) { IColl c; ((IEnum)new En()).EnumAudioEndpoints(f, estado, out c); int q; c.GetCount(out q); for (int i = 0; i < q; i++) { IDev d; c.Item(i, out d); if (!Extra(Nome(d))) continue; string s; d.GetId(out s); if (mudar >= 0) { int h = ((IPol)new Pol()).SetVisivel(s, mudar); if (h != 0) throw new Exception("0x" + h.ToString("X8")); } n++; } } return n;
  }
  static string Padrao() { IDev d; ((IEnum)new En()).GetDefaultAudioEndpoint(1, 0, out d); string s; d.GetId(out s); return s; }
  const string DUCK = @"Software\Microsoft\Multimedia\Audio";
  static PKey NOME = new PKey("a45c254e-df1c-4efd-8020-67d146a850e0", 14), SYSFX = new PKey("1da5d803-d492-4edd-8c23-e0c0ffee7f0e", 5);
  static string Nome(IDev d) { IStore s; d.OpenPropertyStore(0, out s); PVar v; s.GetValue(ref NOME, out v); return v.vt == 31 ? Marshal.PtrToStringUni(v.ptr) : ""; }
  static IDev Acha(string n) { var e = (IEnum)new En(); IColl c; e.EnumAudioEndpoints(1, 1, out c); int q; c.GetCount(out q); for (int i = 0; i < q; i++) { IDev d; c.Item(i, out d); if (n != "" && n.StartsWith(Nome(d), StringComparison.OrdinalIgnoreCase)) return d; } if (n != "") throw new Exception("microfone não encontrado"); IDev p; e.GetDefaultAudioEndpoint(1, 0, out p); return p; }
  static IVol Vol(IDev d) { var g = typeof(IVol).GUID; object o; d.Activate(ref g, 23, IntPtr.Zero, out o); return (IVol)o; }
  static bool Clareza(string id) { using (var k = Registry.LocalMachine.OpenSubKey(@"SOFTWARE\Microsoft\Windows\CurrentVersion\MMDevices\Audio\Capture\" + id.Substring(id.LastIndexOf('{')) + @"\FxProperties")) { if (k != null) foreach (var n in k.GetValueNames()) if ((k.GetValue(n) + "").Contains("VocaEffect")) return true; } return false; }
  static int Main(string[] a) {
    try {
      Console.OutputEncoding = new System.Text.UTF8Encoding(false); string cmd = a[0]; var d = Acha(a.Length > 1 ? a[1] : ""); string id; d.GetId(out id); int hr = 0; var g = Guid.Empty;
      if (cmd == "volume") hr = Vol(d).SetVol(Math.Max(0, Math.Min(100, int.Parse(a[2]))) / 100f, ref g);
      if (cmd == "fx") { var v = new PVar { vt = 19, u = a[2] == "1" ? 0u : 1u }; hr = ((IPol)new Pol()).SetProp(id, 1, ref SYSFX, ref v); }
      if (cmd == "duck") using (var k = Registry.CurrentUser.CreateSubKey(DUCK)) { if (a[2] == "1") k.DeleteValue("UserDuckingPreference", false); else k.SetValue("UserDuckingPreference", 3, RegistryValueKind.DWord); }
      if (cmd == "cabo") VM.Prepara();
      if (cmd == "padrao") for (int r = 0; r < 3 && hr == 0; r++) hr = ((IPol)new Pol()).SetDefault(a[2], r);
      if (cmd == "esconde") { bool e = a[2] == "1"; Extras(e ? 1 : 2, e ? 0 : 1); }
      if (hr != 0) throw new Exception("0x" + hr.ToString("X8"));
      float vol; Vol(d).GetVol(out vol); PVar f; int hf = ((IPol)new Pol()).GetProp(id, 1, ref SYSFX, out f); object du; using (var k = Registry.CurrentUser.OpenSubKey(DUCK)) du = k == null ? null : k.GetValue("UserDuckingPreference");
      Console.WriteLine("{{\"nome\":\"{0}\",\"volume\":{1},\"fx\":{2},\"clareza\":{3},\"duck\":{4},\"padrao\":\"{5}\",\"b1\":\"{6}\",\"id\":\"{7}\",\"extras\":{8}}}", Nome(d).Replace("\"", ""), Math.Round(vol * 100), hf == 0 && f.vt == 19 && f.u == 1 ? "false" : "true", Clareza(id) ? "true" : "false", du != null && (int)du == 3 ? "false" : "true", Padrao(), B1(), id, Extras(1, -1));
      return 0;
    } catch (Exception e) { Console.WriteLine("{\"erro\":\"" + e.Message.Replace("\"", "'").Replace("\\", "/").Replace("\r", "").Replace("\n", " ") + "\"}"); return 1; }
  }
}
