const { app, BrowserWindow, ipcMain, protocol, net, session, screen } = require('electron');
const path = require('path'), { execFile } = require('child_process'), { pathToFileURL } = require('url');
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
let win;
if (!app.requestSingleInstanceLock()) app.exit();   // já está aberto: a outra janela vem para a frente
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
const exe = app.isPackaged ? path.join(process.resourcesPath, 'audio.exe') : path.join(__dirname, 'audio.exe');
const PERMITIDOS = ['status', 'volume', 'fx', 'duck'];
let fila = Promise.resolve();   // um pedido por vez, na ordem
ipcMain.handle('windows', (_, cmd, nome, valor) => fila = fila.then(() => new Promise(ok => {
  if (!PERMITIDOS.includes(cmd)) return ok({ erro: 'comando inválido' });
  execFile(exe, [cmd, String(nome || ''), String(valor ?? '')], { windowsHide: true, timeout: 8000 }, (e, out) => { try { ok(JSON.parse(out)); } catch { ok({ erro: e ? e.message : 'sem resposta' }); } });
})));
ipcMain.on('janela', (_, a) => a === 'fechar' ? win.close() : a === 'min' ? win.minimize() : win.isMaximized() ? win.unmaximize() : win.maximize());
app.whenReady().then(() => {
  const raiz = path.join(__dirname, 'app');
  protocol.handle('app', r => { const f = path.normalize(path.join(raiz, decodeURIComponent(new URL(r.url).pathname))); return f.startsWith(raiz + path.sep) ? net.fetch(pathToFileURL(f).href) : new Response('', { status: 404 }); });
  const ok = p => ['media', 'speaker-selection'].includes(p);
  session.defaultSession.setPermissionRequestHandler((w, p, cb) => cb(ok(p)));
  session.defaultSession.setPermissionCheckHandler((w, p) => ok(p));
  const area = screen.getPrimaryDisplay().workAreaSize;
  win = new BrowserWindow({ width: Math.min(1500, Math.round(area.width * .95)), height: Math.min(960, Math.round(area.height * .97)), minWidth: 980, minHeight: 640, frame: false, backgroundColor: '#0a2a2c', show: false, title: 'AudioFlow Brasil', icon: path.join(__dirname, 'icone.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false, sandbox: true, zoomFactor: .9 } });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); win.webContents.on('will-navigate', e => e.preventDefault());
  win.once('ready-to-show', () => win.show()); win.loadURL('app://audioflow/index.html');
});
app.on('window-all-closed', () => app.quit());
