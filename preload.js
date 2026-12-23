const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('pc', { windows: (c, n, v) => ipcRenderer.invoke('windows', c, n, v), ativo: id => ipcRenderer.send('ativo', id), janela: a => ipcRenderer.send('janela', a) });
