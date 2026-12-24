# Como ajudar

**Dica ou erro:** abra uma Issue. Para erros, diga o que você fez, o que aconteceu, o seu Windows e o seu microfone.

**Código:** envie um Pull request pequeno, explicando o que muda.

| Arquivo | Conteúdo |
|---|---|
| `app/efeitos.js` | Efeitos de som |
| `app/app.js`, `index.html`, `estilo.css` | Tela |
| `app/presets.js` | Presets prontos |
| `app/previa.js` | Calcula a gravação tratada para comparar |
| `nativo/audio.cs` | Controle das opções do Windows |
| `main.js`, `preload.js` | Janela do programa (Electron) |
| `testes/` | Medições dos efeitos |

Com o Node.js instalado:

```powershell
npm install
npm start
npm test
npm run dist
```

`npm start` abre o programa, `npm test` mede os efeitos e `npm run dist` gera o instalador na pasta `dist`. Se mudar `nativo/audio.cs`, compile antes:

```powershell
C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe -optimize -codepage:65001 -out:audio.exe nativo\audio.cs
```

O controle dos aprimoramentos usa uma função do Windows sem documentação oficial, que pode mudar em atualizações.
