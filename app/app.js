'use strict';
const $ = i => document.getElementById(i), SR = 48000, copia = o => JSON.parse(JSON.stringify(o));
const guarda = (k, v) => localStorage.setItem(k, JSON.stringify(v)), ler = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const num = (v, c = 1) => String(+v.toFixed(c)).replace('.', ','), dB = x => 20 * Math.log10(Math.max(x, 1e-6)), cor = n => getComputedStyle(document.documentElement).getPropertyValue(n);
const F = (...a) => a.map(([f, g, q]) => ({ f, g, q: q || 1.41 }));
const NOTAS = ['Dó', 'Dó#', 'Ré', 'Ré#', 'Mi', 'Fá', 'Fá#', 'Sol', 'Sol#', 'Lá', 'Lá#', 'Si'];
const ESCALAS = { menor: [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0], maior: [1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1], livre: Array(12).fill(1) };

/* ---------- efeitos e ajustes prontos ---------- */
const FX = [   // chave, nome, explicação, cor, rótulo, mínimo, máximo, texto do valor
  ['melhora', 'Melhoramento da voz', 'tira o ruído de fundo com IA', 'verde'],
  ['corpo', 'Encorpamento da voz', 'deixa mais grave e cheia', 'ouro'],
  ['elegante', 'Voz elegante', 'mais clara e suave', 'azul'],
  ['tune', 'Autotune estilo funk', 'prende a voz na nota certa', 'lima'],
  ['grito', 'Proteção contra grito', 'segura o volume no limite', 'ouro', 'Limite:', -12, -1, v => num(v) + ' dB'],
  ['pausa', 'Silêncio nas pausas', 'corta o som quando você para', 'azul'],
  ['nivel', 'Volume equilibrado', 'aproxima o sussurro da fala alta', 'verde'],
  ['esse', 'S mais suave', 'tira o chiado do S e do X', 'azul'],
  ['final', 'Volume final', 'deixa tudo mais alto', 'ouro', 'Aumento:', 0, 18, v => '+' + num(v) + ' dB'],
];
const monta = (eq, l, tom = 9) => ({ eqOn: true, eq, tom, escala: 'menor', fx: Object.fromEntries(FX.map(([k]) => [k, { on: !!l[k][0], v: l[k][1], ...(l[k][2] ? { x: l[k][2] } : {}) }])) });
const PRONTOS = {
  Natural: monta(F([60, -6, .7], [130, 1.5, 1], [350, -2, 1.2], [1200, 0], [4000, 1.5, 1], [10000, 0]), { melhora: [1, 60], corpo: [1, 20], elegante: [1, 20], tune: [0, 70], grito: [1, -3], pausa: [0, 30], nivel: [1, 40], esse: [0, 40], final: [1, 4] }),
  Podcast: monta(F([60, -4, .7], [130, 3, 1], [350, -3, 1.2], [1200, 0], [4000, 2.5, 1], [10000, 1]), { melhora: [1, 75], corpo: [1, 50], elegante: [1, 40], tune: [0, 70], grito: [1, -3], pausa: [1, 25], nivel: [1, 65], esse: [1, 50], final: [1, 6] }),
  Funk: monta(F([60, -6, .7], [130, 2, 1], [350, -3, 1.2], [1200, 1], [4000, 3, 1], [10000, 2.5]), { melhora: [1, 60], corpo: [1, 40], elegante: [1, 50], tune: [1, 95], grito: [1, -2], pausa: [0, 30], nivel: [1, 75], esse: [1, 60], final: [1, 6] }),
  'Do vídeo': monta(F([42, 7.5], [83, 5.5], [166, 3.5], [4000, -3], [8000, -3.2], [16000, 1.9]), { melhora: [1, 12, { nr: 10 }], corpo: [1, 10, { sat: 1, g: 0 }], elegante: [0, 40], tune: [0, 70], grito: [1, -3], pausa: [1, 60, { thr: -33, range: 80 }], nivel: [1, 30, { thr: -15.5, ratio: 2, att: 70, rel: 100, knee: 1 }], esse: [0, 40], final: [1, 8.5] }),
};
let S = ler('atual') || copia(PRONTOS.Natural), nome = ler('nome') || 'Natural';

function calcula(s) {          // transforma os controles simples nos números de cada efeito
  const { melhora: m, corpo: c, elegante: e, tune: t, grito: g, pausa: p, nivel: n, esse: z, final: f } = s.fx;
  const mx = m.x || { nr: m.v }, cx = c.x || { sat: c.v * .02, g: c.v * .09 };
  return {
    ruido: { on: m.on, v: mx.nr },
    bq: [...s.eq.map(b => ['peaking', b.f, b.q, s.eqOn ? b.g : 0]), ['peaking', 150, .7, c.on ? cx.g : 0], ['peaking', 320, 1, e.on ? -e.v * .04 : 0], ['highshelf', 5500, 1, e.on ? e.v * .07 : 0]],
    p: {
      sat: { on: c.on && cx.sat > 0, v: cx.sat }, esse: { on: z.on, v: z.v },
      tune: { on: t.on, v: t.v, tom: s.tom, escala: ESCALAS[s.escala] },
      comp: { on: n.on, ...(n.x || { thr: -12 - .2 * n.v, ratio: 1.5 + .03 * n.v, att: 10, rel: 120, knee: 6 }) },
      gate: { on: p.on, att: 3, rel: 300, ...(p.x || { thr: -65 + .5 * p.v, range: 12 + .6 * p.v }) },
      gain: { on: f.on, v: f.v }, lim: { on: true, v: g.on ? g.v : -.5 },   // mesmo desligada, nunca deixa estourar
    }
  };
}

/* ---------- som ---------- */
let ctx, cru = null, tratado = null, toca = null, versao = 'T', grav = null, vez = 0, tproc, tmsg;
const ao = { fone: null, app: null };
const aviso = (t, ms = 9000) => { $('msg').textContent = t; $('msg').hidden = !t; clearTimeout(tmsg); if (t) tmsg = setTimeout(() => $('msg').hidden = true, ms); };
const modelo = fetch('rnnoise.wasm').then(r => r.arrayBuffer()).then(b => WebAssembly.compile(b));
async function novo(C, ...a) { const c = new C(...a); c.modulo = await modelo; await c.audioWorklet.addModule('efeitos.js'); return c; }
const contexto = async () => { ctx ??= await novo(AudioContext, { sampleRate: SR }); await ctx.resume(); return ctx; };
function corrente(c, s) {
  const d = calcula(s), bq = d.bq.map(() => c.createBiquadFilter()), um = { outputChannelCount: [1], channelCount: 1, channelCountMode: 'explicit' };
  const ru = new AudioWorkletNode(c, 'ruido', { ...um, processorOptions: { modulo: c.modulo, p: d.ruido } }); ru.connect(bq[0]);
  const fx = new AudioWorkletNode(c, 'efeitos', { ...um, processorOptions: d.p });
  bq.forEach((b, i) => b.connect(bq[i + 1] || fx));
  const muda = (s, ja) => {
    const d = calcula(s), por = (p, v) => ja ? p.value = v : p.setTargetAtTime(v, c.currentTime, .02);
    d.bq.forEach(([t, f, q, g], i) => { bq[i].type = t; por(bq[i].frequency, f); por(bq[i].Q, q); por(bq[i].gain, g); }); if (!ja) { ru.port.postMessage(d.ruido); fx.port.postMessage(d.p); }
  };
  muda(s, true); let ult = { ent: 0, voz: 0 }; ru.port.onmessage = e => { ult = e.data; };
  return { ent: ru, sai: fx, muda, ouve: f => { fx.port.onmessage = e => f({ ...e.data, ...ult }); }, fim: () => { fx.port.onmessage = null; fx.disconnect(); ru.port.postMessage('fim'); fx.port.postMessage('fim'); } };
}
async function render(dados, s) {
  const c = await novo(OfflineAudioContext, 1, dados.length, SR), b = c.createBuffer(1, dados.length, SR), src = c.createBufferSource(); b.copyToChannel(dados, 0); src.buffer = b;
  const k = corrente(c, s); src.connect(k.ent); k.sai.connect(c.destination); src.start(); return (await c.startRendering()).getChannelData(0);
}
const blocos = d => { const r = []; for (let i = 0; i + 2400 <= d.length; i += 2400) { let s = 0; for (let j = i; j < i + 2400; j++) s += d[j] * d[j]; r.push(10 * Math.log10(s / 2400 + 1e-12)); } return r; };
const pct = (r, p) => [...r].sort((a, b) => a - b)[Math.floor((r.length - 1) * p)] ?? -120;
const nivelVoz = d => { const r = blocos(d), t = pct(r, .95) - 15, v = r.filter(x => x > t); return v.reduce((a, b) => a + b, 0) / (v.length || 1); };
const picoDe = d => d.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
async function processa() { if (!cru) return; const eu = ++vez, r = await render(cru, S); if (eu !== vez) return; tratado = r; mixa(); desenhaOnda(); }
function mixa() {              // compara no mesmo volume: a versão mais alta é abaixada
  const vai = (n, v, c) => n.gain.setTargetAtTime(v, c.currentTime, .012);
  if (toca) { let o = 1, t = 1; if (tratado) { const d = nivelVoz(tratado) - nivelVoz(cru); d > 0 ? t = 10 ** (-d / 20) : o = 10 ** (d / 20); } vai(toca.o, versao === 'O' ? o : 0, ctx); vai(toca.t, versao === 'T' ? t : 0, ctx); }
  if (ao.fone) { vai(ao.fone.o, versao === 'O' ? 1 : 0, ao.fone.c); vai(ao.fone.t, versao === 'T' ? 1 : 0, ao.fone.c); }
}
function liga(c, src, s) {
  const k = corrente(c, s), o = c.createGain(), t = c.createGain(), an = c.createAnalyser(); an.fftSize = 4096; o.gain.value = t.gain.value = 0;
  src.connect(k.ent); src.connect(o).connect(c.destination); k.sai.connect(t).connect(c.destination); k.sai.connect(an); return { c, k, o, t, an };
}
async function tocar(de = 0) {
  parar(); await desliga('fone'); const c = await contexto(), src = c.createBufferSource(), b = c.createBuffer(1, cru.length, SR); b.copyToChannel(cru, 0); src.buffer = b; src.loop = true;
  toca = liga(c, src, S); Object.assign(toca, { src, t0: c.currentTime - de }); toca.k.ouve(d => toca && mede(d)); src.start(0, de); mixa(); estado();
}
function parar() { if (!toca) return; toca.src.stop(); toca.k.fim(); toca.o.disconnect(); toca = null; zera(); estado(); }
async function abreMic() {
  const id = $('mic').value, st = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: id ? { exact: id } : undefined, echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } }); return st;
}
const erroMic = e => aviso(e.name === 'NotAllowedError' ? 'O Windows bloqueou o microfone. Abra Configurações, Privacidade, Microfone e libere os aplicativos.' : /NotFound|Overconstrained/.test(e.name) ? 'Nenhum microfone encontrado. Confira o cabo USB.' : e.name === 'NotReadableError' ? 'O microfone está ocupado por outro programa. Feche o outro programa e tente de novo.' : 'Não consegui abrir o som: ' + e.message);
async function ligaAo(q) {
  let st, c;
  try {
    st = await abreMic(); c = await novo(AudioContext, { sampleRate: SR, latencyHint: 'interactive' }); if (q === 'app') await c.setSinkId(cabo); await c.resume();
    const m = liga(c, c.createMediaStreamSource(st), S); m.st = st; ao[q] = m; if (q === 'app') m.t.gain.value = 1; else mixa();
    m.k.ouve(d => { if (!toca && (q === 'fone' || !ao.fone)) mede(d); });
    st.getAudioTracks()[0].onended = () => { desliga(q); aviso('O microfone foi desconectado.'); };
  } catch (e) { st?.getTracks().forEach(t => t.stop()); await c?.close(); erroMic(e); } estado();
}
async function desliga(q) { const m = ao[q]; if (!m) return; ao[q] = null; m.st.getTracks().forEach(t => t.stop()); await m.c.close(); if (!ao.fone && !ao.app) zera(); estado(); }
async function religa() { for (const q of ['fone', 'app']) if (ao[q]) { await desliga(q); await ligaAo(q); } }
let ocup = false; const umaVez = f => async (...a) => { if (ocup) return; ocup = true; try { await f(...a); } finally { ocup = false; } };
$('vivo').onclick = umaVez(async () => { if (ao.fone) return desliga('fone'); parar(); await ligaAo('fone'); if (ao.fone) aviso('Use fone de ouvido. Na caixa de som o microfone apita.', 5000); });
async function ligaTudo() {     // abre o cabo virtual, manda a voz para ele e faz o Windows usar esse microfone
  $('enviar').disabled = true; $('envT').textContent = '(ligando, leva alguns segundos)';
  try {
    if (!await pedeWin('cabo')) return; await listas(); if (!cabo || !win.b1) return aviso('Não encontrei o microfone virtual. Reinicie o PC e tente de novo.');
    const real = win.id; if (!ao.app) await ligaAo('app'); if (!ao.app) return;
    if (!await pedeWin('padrao', win.b1)) return desliga('app'); guarda('todos', true); window.pc.ativo(real);
  } finally { $('enviar').disabled = false; estado(); }
}
async function desligaTudo() { guarda('todos', false); if (win) await pedeWin('padrao', win.id); window.pc.ativo(null); await desliga('app'); }
$('enviar').onchange = async () => { if (ocup) return estado(); ocup = true; try { if ($('enviar').checked) { await ligaTudo(); if (ao.app) aviso('Pronto. Pode fechar esta janela: a voz continua tratada em todos os programas.'); } else await desligaTudo(); } finally { ocup = false; } };

$('rec').onclick = umaVez(async () => {
  if (grav) return grav(); parar(); await desliga('fone'); let st;
  try {
    const c = await contexto(); st = await abreMic(); const src = c.createMediaStreamSource(st), cap = new AudioWorkletNode(c, 'captura', { channelCount: 1, channelCountMode: 'explicit', numberOfOutputs: 0 }), partes = []; let n = 0;
    cap.port.onmessage = e => { if (!grav) return; partes.push(e.data); n += e.data.length; if (n % 9600 < 128) { $('nvT').textContent = n < 2 * SR ? 'Fique em silêncio…' : `Agora fale: ${Math.floor(n / SR)} s`; } if (n > 60 * SR) grav(); };
    grav = () => { grav = null; st.getTracks().forEach(t => t.stop()); src.disconnect(); const d = new Float32Array(n); let i = 0; for (const p of partes) { d.set(p, i); i += p.length; } estado(); if (n < SR) return aviso('A gravação ficou curta demais. Grave pelo menos 5 segundos.'); carrega(d); };
    src.connect(cap); estado();
  } catch (e) { st?.getTracks().forEach(t => t.stop()); erroMic(e); }
});
async function carrega(d) {
  cru = d; tratado = null; const p = picoDe(d), r = blocos(d), dif = pct(r, .9) - pct(r, .1); cartoes();
  if (p > .985) aviso('O som estourou na gravação. Baixe um pouco o Volume no Windows e grave de novo.');
  else if (p < .03) aviso('A voz ficou muito baixa. Chegue mais perto ou aumente o Volume no Windows.');
  else if (dif < 15) aviso(`Sua voz está só ${num(dif, 0)} dB acima do barulho do ambiente. Chegar mais perto do microfone ajuda mais do que qualquer efeito.`);
  await processa(); await tocar();
}
$('play').onclick = () => toca ? parar() : tocar();
for (const [i, v] of [['aO', 'O'], ['aT', 'T']]) $(i).onclick = () => { versao = v; $('aO').setAttribute('aria-pressed', v === 'O'); $('aT').setAttribute('aria-pressed', v === 'T'); mixa(); desenhaOnda(); };
$('onda').onclick = e => cru && !ao.fone && tocar(e.offsetX / $('onda').clientWidth * cru.length / SR);
$('salvar').onclick = async () => {
  const d = await render(cru, S), v = new DataView(new ArrayBuffer(44 + d.length * 2)), t = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt()));
  t(0, 'RIFF'); v.setUint32(4, 36 + d.length * 2, true); t(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, SR, true); v.setUint32(28, SR * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); t(36, 'data'); v.setUint32(40, d.length * 2, true);
  d.forEach((x, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 32767, true));
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([v], { type: 'audio/wav' })); a.download = 'minha-voz.wav'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
};
function estado() {
  $('vivo').classList.toggle('on', !!ao.fone); $('vivo').textContent = ao.fone ? 'Parar de escutar' : 'Escutar minha voz ao vivo';
  $('rec').classList.toggle('on', !!grav); $('rec').textContent = grav ? 'Parar gravação' : cru ? 'Gravar de novo' : 'Gravar e comparar';
  $('play').hidden = $('salvar').hidden = !cru || !!grav; $('play').textContent = toca ? 'Parar' : 'Ouvir'; $('enviar').checked = !!ao.app;
  $('situ').textContent = ao.app ? 'Ligado em todos os programas' : ao.fone ? 'Escutando ao vivo' : grav ? 'Gravando' : 'Pronto'; $('envT').textContent = ao.app ? '(ligado, pode fechar a janela)' : '(Gravador, Discord, OBS, navegador)';
  if (!toca && !ao.fone && !ao.app && !grav) { $('nv').textContent = ''; $('nvT').textContent = 'Som desligado'; } anima();
}

/* ---------- Windows ---------- */
let cabo = '', win = null, trava = ler('trava') ?? null, ocupado = false;
const nomeMic = () => $('mic').selectedOptions[0]?.text || '';
async function pedeWin(cmd = 'status', v) { const r = await window.pc.windows(cmd, nomeMic(), v); if (r.erro) { aviso(cmd === 'cabo' ? r.erro + '.' : 'O Windows não aceitou a mudança: ' + r.erro); return false; } win = r; mostraWin(); return true; }
function mostraWin() {
  if (!win) return; if (!ocupado) $('vol').value = win.volume; pinta($('vol')); $('volT').textContent = $('vol').value + '%';
  $('wfx').checked = win.fx; $('wvol').checked = trava == null; $('wduck').checked = win.duck; $('fxT').textContent = win.clareza ? '(Clareza de Voz encontrada neste microfone)' : '(o Windows filtra a voz)';
  const n = win.fx + (trava == null) + win.duck; $('lig').textContent = n ? `${n} ${n > 1 ? 'efeitos do Windows ainda ligados' : 'efeito do Windows ainda ligado'}` : 'Tudo desligado. Só este programa mexe na voz.'; $('tudo').disabled = !n;
}
const travar = v => { trava = v; guarda('trava', v); };
$('wfx').onchange = async () => { await pedeWin('fx', $('wfx').checked ? 1 : 0); mostraWin(); await religa(); };
$('wduck').onchange = () => pedeWin('duck', $('wduck').checked ? 1 : 0);
$('wvol').onchange = () => { travar($('wvol').checked ? null : +$('vol').value); mostraWin(); };
$('tudo').onclick = async () => { travar(+$('vol').value); await pedeWin('fx', 0); await pedeWin('duck', 0); await religa(); };
$('vol').oninput = () => { ocupado = true; pinta($('vol')); $('volT').textContent = $('vol').value + '%'; };
$('vol').onchange = async () => { if (trava != null) travar(+$('vol').value); await pedeWin('volume', $('vol').value); ocupado = false; };
setInterval(async () => { if (ocupado || !nomeMic()) return; await pedeWin(); if (trava != null && win && !ocupado && Math.abs(win.volume - trava) > 1) await pedeWin('volume', trava); }, 4000);
async function listas() {
  const d = await navigator.mediaDevices.enumerateDevices(), so = k => d.filter(x => x.kind === k && x.label && !['default', 'communications'].includes(x.deviceId));
  const limpa = s => s.replace(/ \([0-9a-f]{4}:[0-9a-f]{4}\)$/i, ''), enche = (el, l, chave, pref) => { const q = el.selectedOptions[0]?.text || ler(chave); el.replaceChildren(...l.map(x => new Option(limpa(x.label), x.deviceId))); const i = [...el.options].findIndex(o => o.text === q), j = [...el.options].findIndex(o => pref.test(o.text)); el.selectedIndex = l.length ? Math.max(0, i >= 0 ? i : j) : -1; };
  enche($('mic'), so('audioinput').filter(x => !/voicemeeter|cable output/i.test(x.label)), 'mic', /fifine/i);
  const vs = so('audiooutput').filter(x => /voicemeeter (aux |vaio3 )?input|cable input/i.test(x.label)); cabo = vs.find(x => /^voicemeeter input/i.test(x.label))?.deviceId || ''; $('vir').hidden = !cabo;
  $('virT').textContent = cabo ? 'O Windows passa a usar o microfone "Voicemeeter Out B1", com a sua voz já tratada.' : 'Precisa do Voicemeeter instalado. Ele é gratuito e cria o microfone virtual.';
}
$('mic').onchange = async () => { guarda('mic', nomeMic()); if (trava != null) travar(null); await pedeWin(); await religa(); if (ao.app) window.pc.ativo(win.id); };
navigator.mediaDevices.addEventListener('devicechange', async () => { await listas(); if (ler('todos') && !ao.app && !ocup && nomeMic()) { ocup = true; try { await ligaTudo(); } finally { ocup = false; } } });
document.querySelectorAll('[data-j]').forEach(b => b.onclick = () => window.pc.janela(b.dataset.j));

/* ---------- controles ---------- */
const pinta = r => r.style.setProperty('--p', (r.value - r.min) / (r.max - r.min) * 100 + '%');
function mudou(manual = true) {
  if (manual) { nome = ''; marca(); } guarda('atual', S); guarda('nome', nome); toca?.k.muda(S); ao.fone?.k.muda(S); ao.app?.k.muda(S);
  desenhaEq(); desenhaCartoes(); clearTimeout(tproc); tproc = setTimeout(processa, 250);
}
const marca = () => document.querySelectorAll('#pres [data-p]').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === nome));
function prontos() {
  $('pres').replaceChildren(...[...Object.keys(PRONTOS), 'Meu ajuste'].map(n => { const b = document.createElement('button'); b.textContent = b.dataset.p = n; b.onclick = () => { const s = n === 'Meu ajuste' ? ler('meu') : PRONTOS[n]; if (!s) return aviso('Você ainda não guardou um ajuste. Mexa nos controles e clique em Guardar.'); S = copia(s); nome = n; sel = -1; marca(); cartoes(); mudou(false); }; return b; }));
  const g = document.createElement('button'); g.textContent = 'Guardar'; g.title = 'Guarda os controles de agora em Meu ajuste'; g.onclick = () => { guarda('meu', S); nome = 'Meu ajuste'; marca(); guarda('nome', nome); aviso('Guardado em Meu ajuste.', 3000); }; $('pres').append(g); marca();
}
function cartoes() {
  $('fx').replaceChildren(...FX.map(([k, tit, exp, c, rot = 'Força:', mi = 0, ma = 100, txt = v => num(v, 0) + '%']) => {
    const e = document.createElement('section'), s = S.fx[k]; e.className = 'v ef' + (s.on ? '' : ' off');
    e.innerHTML = `<div class="r cab"><div><h2>${tit}</h2><p class="s">(${exp})</p></div><input type="checkbox" class="t" aria-label="${tit}"></div><canvas data-k="${k}"></canvas><label class="faixa"><span class="r s"><span>${rot}</span><b></b></span><input type="range" class="${c}" min="${mi}" max="${ma}" step="${ma > 50 ? 1 : .5}"></label>`;
    const t = e.querySelector('.t'), r = e.querySelector('[type=range]'), b = e.querySelector('b'), m = () => { b.textContent = s.x ? 'igual ao vídeo' : txt(s.v); pinta(r); }, on = v => { s.on = t.checked = v; e.classList.toggle('off', !v); };
    t.checked = s.on; r.value = s.v; m(); t.onchange = () => { on(t.checked); mudou(); }; r.oninput = () => { delete s.x; s.v = +r.value; if (!s.on) on(true); m(); mudou(); };
    const op = document.createElement('div'); op.className = 'op';
    if (k === 'tune') {
      const a = document.createElement('select'), z = document.createElement('select'); a.ariaLabel = 'Tom'; z.ariaLabel = 'Escala'; NOTAS.forEach((n, i) => a.append(new Option('Tom: ' + n, i))); z.append(new Option('menor', 'menor'), new Option('maior', 'maior'), new Option('todas as notas', 'livre')); a.value = S.tom; z.value = S.escala;
      a.onchange = () => { S.tom = +a.value; mudou(); }; z.onchange = () => { S.escala = z.value; mudou(); }; op.append(a, z); e.append(op);
    }
    if (k === 'pausa' && cru) { const q = document.createElement('button'); q.className = 'b'; q.textContent = 'Acertar pela minha gravação'; q.onclick = achaPausa; op.append(q); e.append(op); }
    return e;
  })); desenhaCartoes();
}
async function achaPausa() {
  const s = copia(S); s.fx.pausa.on = s.fx.final.on = s.fx.grito.on = false; const r = blocos(await render(cru, s)), ru = pct(r, .1), vo = pct(r, .9);
  if (vo - ru < 10) return aviso('A voz e o barulho estão com quase o mesmo volume, então o corte comeria sua fala. Grave mais perto do microfone.');
  const thr = Math.min(ru + 14, vo - 4), v = Math.max(0, Math.min(100, Math.round((thr + 65) * 2))); S.fx.pausa = { on: true, v }; cartoes(); mudou(); aviso(`Barulho em ${num(ru, 0)} dB e voz em ${num(vo, 0)} dB. O corte ficou entre os dois.`);
}

/* ---------- desenhos ---------- */
function tela(c) { const r = devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight, W = Math.round(w * r), H = Math.round(h * r); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const g = c.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); return [g, w, h]; }
const CORES = { verde: ['--verde', '--ouro'], ouro: ['--ouro', '--ouro'], azul: ['--azul', '--verde'], lima: ['--lima', '--ouro'] };
const grad = (g, w, [a, b]) => { const x = g.createLinearGradient(0, 0, w, 0); x.addColorStop(0, cor(a)); x.addColorStop(1, cor(b)); return x; };
const PT = 60, exemplo = i => { const x = i / PT, v = .75 * Math.abs(Math.sin(x * 9.5)) * (.5 + .5 * Math.abs(Math.sin(i * 2.3))); const m = 57 + 2.6 * Math.sin(x * 7); return { ent: v + .1, voz: v, limpo: v, comp: v * .7, antes: i > 24 && i < 40 ? 1.1 : v * .6, sai: v * .6, red: -v * 9, ess: 1 - .5 * (i % 13 < 3), aberto: v > .22, f0: 440 * 2 ** ((m - 69) / 12), alvo: 440 * 2 ** ((Math.round(m) - 69) / 12), ex: 1 }; };
let H = [], novoDado = false; const zera = () => { H = []; desenhaCartoes(); desenhaOnda(); };
function mede(d) { H.push(d); if (H.length > 180) H.shift(); novoDado = true; }
const F0 = 30, F1 = 18000, fX = (f, w) => Math.log(f / F0) / Math.log(F1 / F0) * w, xF = (x, w) => F0 * (F1 / F0) ** (x / w);
const oc = new OfflineAudioContext(1, 1, SR), curva = (lista, n) => { const fs = Float32Array.from({ length: n }, (_, i) => xF(i, n - 1)), t = new Float32Array(n), m = new Float32Array(n), p = new Float32Array(n); for (const [ty, f, q, g] of lista) { const b = oc.createBiquadFilter(); b.type = ty; b.frequency.value = f; b.Q.value = q; b.gain.value = g; b.getFrequencyResponse(fs, m, p); m.forEach((v, i) => t[i] += dB(v)); } return t; };
function linha(g, pts, w, h, estilo) { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.strokeStyle = estilo; g.lineWidth = 3; g.lineJoin = 'round'; g.stroke(); g.lineTo(w, h); g.lineTo(0, h); g.globalAlpha = .16; g.fillStyle = estilo; g.fill(); g.globalAlpha = 1; }
function desenhaCartoes() {
  const vivo = H.length > 0, dados = vivo ? [...Array(Math.max(0, PT - H.length)).fill(null), ...H.slice(-PT)] : Array.from({ length: PT }, (_, i) => exemplo(i));
  const alt = v => Math.max(0, Math.min(1, (dB(v) + 60) / 60)), A = v => vivo ? alt(v) : Math.min(1, v);
  document.querySelectorAll('.ef canvas').forEach(c => {
    const k = c.dataset.k, f = FX.find(x => x[0] === k), [g, w, h] = tela(c), m = h / 2, e = grad(g, w, CORES[f[3]]), px = w / PT, bar = (i, v, a) => { const y = Math.max(1, v * (m - 3)); g.globalAlpha = a; g.fillStyle = e; g.fillRect(i * px, m - y, Math.max(2, px * .5), 2 * y); g.globalAlpha = 1; };
    if (k === 'corpo' || k === 'elegante') { const l = calcula({ ...S, fx: { ...S.fx, [k]: { ...S.fx[k], on: true } } }).bq, t = curva(k === 'corpo' ? [l[6]] : l.slice(7), 90); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, h * .62, w, 1); linha(g, [...t].map((v, i) => [i / 89 * w, h * .62 - v * h * .058]), w, h, e); return; }
    if (k === 'tune') {
      const ns = dados.filter(d => d?.f0).map(d => 69 + 12 * Math.log2(d.f0 / 440)), md = ns.length ? pct(ns, .5) : 57, y = f => m - (69 + 12 * Math.log2(f / 440) - md) * h * .1;
      for (const [q, a, l] of [['f0', .45, 2], ['alvo', 1, 3.5]]) { g.beginPath(); let pen = false; dados.forEach((d, i) => { if (!d?.f0) { pen = false; return; } const Y = y(d[q]); pen ? g.lineTo(i * px, Y) : g.moveTo(i * px, Y); pen = true; }); g.globalAlpha = a; g.lineWidth = l; g.lineJoin = 'round'; g.strokeStyle = q === 'f0' ? '#fff' : e; g.stroke(); g.globalAlpha = 1; } return;
    }
    dados.forEach((d, i) => { if (!d) return;
      if (k === 'melhora') { bar(i, A(d.ent), .3); bar(i, A(d.voz), 1); }
      if (k === 'grito') { bar(i, A(d.antes), .3); bar(i, A(d.ex ? Math.min(d.antes, .72) : d.sai), 1); }
      if (k === 'pausa') bar(i, A(d.comp), d.aberto ? 1 : .22);
      if (k === 'nivel') { bar(i, A(d.limpo), .3); bar(i, A(d.ex ? .2 + d.limpo * .45 : d.comp), 1); }
      if (k === 'esse') { bar(i, A(d.limpo), .3); bar(i, A(d.limpo) * (d.ess ?? 1), 1); }
      if (k === 'final') bar(i, A(d.sai), 1); });
    if (k === 'grito') { const y = (vivo ? alt(10 ** (S.fx.grito.v / 20)) : .72) * (m - 3); g.strokeStyle = cor('--ouro'); g.setLineDash([6, 5]); g.lineWidth = 1.5; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, m + s * (y + 1)); g.lineTo(w, m + s * (y + 1)); g.stroke(); } g.setLineDash([]); }
  });
}
const ZONAS = [[30, 90, 'Ronco'], [90, 250, 'Corpo'], [250, 700, 'Abafado'], [700, 2500, 'Fala'], [2500, 6000, 'Clareza'], [6000, 18000, 'Brilho']], GM = 15, PE = 26, gY = (v, h) => (h - PE) / 2 - v / GM * ((h - PE) / 2 - 12);
let sel = -1;
function desenhaEq() {
  const [g, w, h] = tela($('eq')), B = h - PE; g.font = '14px "Segoe UI"'; g.textAlign = 'center';
  ZONAS.forEach(([a, b, n], i) => { const x = fX(a, w), y = fX(b, w); if (i) { g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x, 0, 1, B); } g.fillStyle = cor('--sub'); g.fillText(n, (x + y) / 2, h - 6); }); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(0, gY(0, h), w, 1);
  const an = (toca || ao.fone || ao.app)?.an; if (an) { const d = new Float32Array(an.frequencyBinCount); an.getFloatFrequencyData(d); g.beginPath(); g.moveTo(0, B); for (let x = 0; x <= w; x += 3) { let v = -200; for (let j = Math.floor(xF(x, w) / SR * 4096), f = xF(x + 3, w) / SR * 4096; j <= f; j++) v = Math.max(v, d[j] ?? -200); g.lineTo(x, B - Math.max(0, Math.min(1, (v + 105) / 85)) * B); } g.lineTo(w, B); g.fillStyle = 'rgba(255,255,255,.15)'; g.fill(); }
  const e = g.createLinearGradient(0, 0, w, 0); [['--verde', 0], ['--verde', .3], ['--azul', .45], ['--lima', .62], ['--ouro', .8]].forEach(([c, p]) => e.addColorStop(p, cor(c)));
  const n = Math.max(2, Math.round(w / 3)), t = curva(calcula(S).bq.slice(0, 6), n); linha(g, [...t].map((v, i) => [i / (n - 1) * w, gY(v, h)]), w, B, e);
  S.eq.forEach((p, i) => { const x = fX(p.f, w), y = gY(p.g, h), r = i === sel ? 12 : 10, q = g.createRadialGradient(x - 3, y - 4, 1, x, y, r); q.addColorStop(0, '#fff'); q.addColorStop(1, x < w * .4 ? '#2f9f78' : '#c2a23c'); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = q; g.fill(); g.lineWidth = i === sel ? 3 : 1.5; g.strokeStyle = 'rgba(255,255,255,.85)'; g.stroke(); });
}
{ const c = $('eq'); let arr = false;
  const diz = () => { const e = S.eq[sel]; if (e) $('ponto').textContent = `${(ZONAS.find(z => e.f <= z[1]) || ZONAS[5])[2]}: ${e.g > 0 ? '+' : ''}${num(e.g)} dB em ${e.f >= 1000 ? num(e.f / 1000) + ' kHz' : Math.round(e.f) + ' Hz'}`; };
  const perto = v => { let m = 28, r = -1; S.eq.forEach((e, i) => { const d = Math.hypot(fX(e.f, c.clientWidth) - v.offsetX, gY(e.g, c.clientHeight) - v.offsetY); if (d < m) { m = d; r = i; } }); return r; };
  c.onpointerdown = v => { sel = perto(v); arr = sel >= 0; if (arr) { c.setPointerCapture(v.pointerId); diz(); } desenhaEq(); };
  c.onpointermove = v => { if (!arr) { c.style.cursor = perto(v) >= 0 ? 'grab' : 'default'; return; } c.style.cursor = 'grabbing'; const e = S.eq[sel], m = (c.clientHeight - PE) / 2; e.f = Math.max(F0 + 3, Math.min(F1 - 1500, xF(v.offsetX, c.clientWidth))); e.g = Math.max(-GM, Math.min(GM, Math.round((m - v.offsetY) / (m - 12) * GM * 2) / 2)); diz(); mudou(); };
  c.onpointerup = c.onpointercancel = () => arr = false;
  c.ondblclick = v => { const i = perto(v); if (i >= 0) { sel = i; S.eq[i].g = 0; diz(); mudou(); } };
  c.addEventListener('wheel', v => { const i = perto(v); if (i < 0) return; v.preventDefault(); sel = i; S.eq[i].q = Math.max(.3, Math.min(8, S.eq[i].q * (v.deltaY > 0 ? .9 : 1.1))); mudou(); }, { passive: false });
  c.onkeydown = v => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, .5], ArrowDown: [0, -.5] }[v.key]; if (!d) return; v.preventDefault(); if (d[0] || sel < 0) { sel = (Math.max(sel, 0) + d[0] + 6) % 6; desenhaEq(); } else { S.eq[sel].g = Math.max(-GM, Math.min(GM, S.eq[sel].g + d[1])); mudou(); } diz(); };
}
function desenhaOnda() {
  const [g, w, h] = tela($('onda')), m = h / 2, n = Math.floor(w / 7), e = g.createLinearGradient(0, 0, w, 0); [['--verde', 0], ['--ouro', .45], ['--azul', .8]].forEach(([c, p]) => e.addColorStop(p, cor(c)));
  const bar = (i, v, a) => { const y = Math.max(1.5, v * (m - 2)); g.globalAlpha = a; g.fillStyle = e; g.fillRect(i * 7, m - y, 4, 2 * y); g.globalAlpha = 1; };
  if (cru && !ao.fone && !grav && (toca || !ao.app)) { const d = versao === 'T' && tratado || cru, q = d.length / n, on = toca ? ((ctx.currentTime - toca.t0) * SR % cru.length) / q : n; for (let i = 0; i < n; i++) { let p = 0; for (let j = i * q | 0; j < (i + 1) * q && j < d.length; j += 24) p = Math.max(p, Math.abs(d[j])); bar(i, Math.min(1, p * 1.3), i <= on ? 1 : .35); } return; }
  for (let i = 0; i < n; i++) { const d = H[H.length - n + i]; bar(i, d ? Math.max(0, (dB(d.sai) + 60) / 60) : 0, d ? 1 : .35); }
}
let rodando = false, tn = 0;
function anima() { if (rodando) return; rodando = true; const q = t => {
  if (!toca && !ao.fone && !ao.app) { rodando = false; desenhaEq(); desenhaOnda(); return; }
  if (novoDado) { novoDado = false; desenhaEq(); desenhaCartoes(); desenhaOnda(); if (t - tn > 250) { tn = t; const p = dB(Math.max(...H.slice(-15).map(d => d.sai))); $('nv').textContent = p < -90 ? '' : num(p, 0) + ' dB'; $('nvT').textContent = p < -50 ? 'Silêncio' : p < -24 ? 'Volume baixo' : p > -1 ? 'Estourando' : 'Volume bom'; } } requestAnimationFrame(q); }; requestAnimationFrame(q); }
addEventListener('resize', () => { desenhaEq(); desenhaCartoes(); desenhaOnda(); });
prontos(); cartoes(); desenhaEq(); estado(); listas().then(() => pedeWin()).then(async () => { if (!ler('todos')) return; ocup = true; try { await ligaTudo(); } finally { ocup = false; } });
