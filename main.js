const { app, BrowserWindow, ipcMain, protocol, net, session, screen, Tray, Menu, Notification, nativeImage } = require('electron');
const path = require('path'), { execFile, execFileSync } = require('child_process'), { pathToFileURL } = require('url');
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
let win, bandeja, ativo = null, saindo = false, avisou = false;   // ativo: microfone real, devolvido ao sair
app.setAppUserModelId('br.audioflow.app');
if (!app.requestSingleInstanceLock()) app.exit();   // já está aberto: a outra janela vem para a frente
const mostra = () => { if (!win) return; if (win.isMinimized()) win.restore(); win.show(); win.focus(); };
app.on('second-instance', mostra);
const exe = app.isPackaged ? path.join(process.resourcesPath, 'audio.exe') : path.join(__dirname, 'audio.exe');
const PERMITIDOS = ['status', 'volume', 'fx', 'duck', 'cabo', 'padrao', 'esconde'];
let fila = Promise.resolve();   // um pedido por vez, na ordem
ipcMain.handle('windows', (_, cmd, nome, valor) => fila = fila.then(() => new Promise(ok => {
  if (!PERMITIDOS.includes(cmd)) return ok({ erro: 'comando inválido' });
  execFile(exe, [cmd, String(nome || ''), String(valor ?? '')], { windowsHide: true, timeout: cmd === 'cabo' ? 40000 : 8000 }, (e, out) => { try { ok(JSON.parse(out)); } catch { ok({ erro: e ? e.message : 'sem resposta' }); } });
})));
ipcMain.on('janela', (_, a) => a === 'fechar' ? win.close() : a === 'min' ? win.minimize() : win.isMaximized() ? win.unmaximize() : win.maximize());
ipcMain.on('ativo', (_, id) => {   // com a voz tratada em todos os programas, abre escondido junto com o Windows
  ativo = id || null; if (app.isPackaged) app.setLoginItemSettings({ openAtLogin: !!ativo, args: ['--oculto'] });
  bandeja?.setToolTip(ativo ? 'AudioFlow Brasil: voz tratada em todos os programas' : 'AudioFlow Brasil');
});
app.on('before-quit', () => {      // ao sair de verdade, o Windows volta para o microfone normal
  saindo = true; if (!ativo) return; try { execFileSync(exe, ['padrao', '', ativo], { windowsHide: true, timeout: 5000 }); } catch {} ativo = null;
});
app.whenReady().then(() => {
  const raiz = path.join(__dirname, 'app');
  protocol.handle('app', r => { const f = path.normalize(path.join(raiz, decodeURIComponent(new URL(r.url).pathname))); return f.startsWith(raiz + path.sep) ? net.fetch(pathToFileURL(f).href) : new Response('', { status: 404 }); });
  const ok = p => ['media', 'speaker-selection'].includes(p);
  session.defaultSession.setPermissionRequestHandler((w, p, cb) => cb(ok(p)));
  session.defaultSession.setPermissionCheckHandler((w, p) => ok(p));
  const area = screen.getPrimaryDisplay().workAreaSize;
  win = new BrowserWindow({ width: Math.min(1270, area.width), height: Math.min(730, area.height), minWidth: 1040, minHeight: 650, frame: false, backgroundColor: '#0a2a2c', show: false, title: 'AudioFlow Brasil', icon: path.join(__dirname, 'icone.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false, sandbox: true } });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); win.webContents.on('will-navigate', e => e.preventDefault());
  win.once('ready-to-show', () => { if (!process.argv.includes('--oculto')) win.show(); });
  win.on('close', e => {
    if (saindo || !ativo) return; e.preventDefault(); win.hide();
    if (!avisou) { avisou = true; new Notification({ title: 'AudioFlow Brasil continua ligado', body: 'Sua voz segue tratada em todos os programas. Para abrir ou sair, use o ícone perto do relógio.' }).show(); }
  });
  win.webContents.on('render-process-gone', () => { if (!saindo) setTimeout(() => win.reload(), 1000); });   // a tela caiu: abre de novo
  win.on('session-end', () => { saindo = true; });
  bandeja = new Tray(nativeImage.createFromPath(path.join(__dirname, 'icone.png')).resize({ width: 32, height: 32 })); bandeja.setToolTip('AudioFlow Brasil'); bandeja.on('click', mostra);
  bandeja.setContextMenu(Menu.buildFromTemplate([{ label: 'Abrir', click: mostra }, { type: 'separator' }, { label: 'Sair e voltar ao microfone normal', click: () => app.quit() }]));
  win.loadURL('app://audioflow/index.html');
});
app.on('window-all-closed', () => app.quit());
