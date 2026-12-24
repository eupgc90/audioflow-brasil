'use strict';
const $ = i => document.getElementById(i), SR = 48000, copia = o => JSON.parse(JSON.stringify(o));
const guarda = (k, v) => localStorage.setItem(k, JSON.stringify(v)), ler = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const num = (v, c = 1) => String(+v.toFixed(c)).replace('.', ','), dB = x => 20 * Math.log10(Math.max(x, 1e-6)), cor = n => getComputedStyle(document.documentElement).getPropertyValue(n);
const NOTAS = ['Dó', 'Dó#', 'Ré', 'Ré#', 'Mi', 'Fá', 'Fá#', 'Sol', 'Sol#', 'Lá', 'Lá#', 'Si'];
const ESCALAS = { menor: [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0], maior: [1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1], livre: Array(12).fill(1) };

/* ---------- efeitos e ajustes prontos ---------- */
const FX = [   // chave, nome, ícone, cor, para que serve
  ['melhora', 'Ruído', 'onda', 'verde', 'Tira o barulho de fundo: ventilador, umidificador, ar-condicionado, teclado. Usa inteligência artificial para separar a sua voz. Se a voz ficar estranha, diminua.'],
  ['eco', 'Tirar eco', 'eco', 'azul', 'Diminui o eco do quarto, aquele som de banheiro. Entre 30% e 60% costuma bastar. Muito alto, a voz fica seca demais.'],
  ['pausa', 'Pausas', 'pausa', 'lima', 'Corta o som quando você para de falar. Esconde o clique do mouse junto com o Ruído forte. Acima de 50% pode comer o começo das palavras.'],
  ['corpo', 'Graves', 'grave', 'ouro', 'Deixa a voz mais grave e cheia, estilo locutor. Acima de 75% ela começa a ficar abafada.'],
  ['elegante', 'Clareza', 'brilho', 'ceu', 'Deixa as palavras mais fáceis de entender e a voz menos abafada.'],
  ['nivel', 'Compressor', 'comp', 'lima', 'Aproxima a fala baixa da fala alta, para o volume ficar parecido o tempo todo.'],
  ['esse', 'De-esser', 'esse', 'azul', 'Suaviza o chiado do S, do X e do CH.'],
  ['grito', 'Anti-grito', 'escudo', 'ouro', 'Abaixa gritos e risadas para não machucar o ouvido de quem escuta. Em 50% quase não mexe na fala normal.'],
  ['tune', 'Autotune', 'tune', 'verde', 'Prende a voz na nota certa, como no funk e no trap. Escolha o tom da música em Ajustes finos.'],
];
const IC = {
  mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6', mudo: 'M4 9h3l5-4v14l-5-4H4zM16 9l5 6M21 9l-5 6', som: 'M4 9h3l5-4v14l-5-4H4zM15.5 9a4 4 0 0 1 0 6M18.5 6.500a8 8 0 0 1 0 11',
  onda: 'M3 10v4M7 7v10M11 4v16M15 8v8M19 6v12M22.500 11v2', eco: 'M12 11v2M8.500 8.500a5 5 0 0 0 0 7M15.500 8.500a5 5 0 0 1 0 7M5.500 5.500a9 9 0 0 0 0 13M18.500 5.500a9 9 0 0 1 0 13', pausa: 'M12 3a9 9 0 1 0 .01 0M10 9v6M14 9v6', grave: 'M2 18c5 0 5-12 9-12s4 9 7 9 2-1 4-1',
  brilho: 'M12 3c1 6 3 8 9 9-6 1-8 3-9 9-1-6-3-8-9-9 6-1 8-3 9-9', comp: 'M14 10l6-6M15 4h5v5M10 14l-6 6M4 15v5h5', esse: 'M7 4c-3 4 3 5 0 9s2 4 0 7M12.500 4c-3 4 3 5 0 9s2 4 0 7M18 4c-3 4 3 5 0 9s2 4 0 7', escudo: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM9 12h.01M12 9.500a4 4 0 0 1 0 5M15 8a6.500 6.500 0 0 1 0 8', tune: 'M10 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3M4 11a6 6 0 0 0 12 0M10 17v4M7 21h6M19 2v6M16 5h6',
  engre: 'M12 9a3 3 0 1 0 .01 0M12 3v2.500M12 18.500V21M3 12h2.500M18.500 12H21M5.600 5.600l1.800 1.800M16.600 16.600l1.800 1.800M18.400 5.600l-1.800 1.800M7.400 16.600l-1.800 1.800', varinha: 'M4 20L15 9M17 3v4M15 5h4M20 10v3M18.500 11.500h3M9 4v3M7.500 5.500h3', corte: 'M3 18h3c5 0 4-11 9-11h6', vento: 'M3 9h10a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7', barras: 'M4 20v-3M9 20v-7M14 20V9M19 20V4', finos: 'M4 6h16M4 12h16M4 18h16M9 4v4M15 10v4M8 16v4', volta: 'M4 12a8 8 0 1 0 3-6M4 4v5h5', fone: 'M4 15v-2a8 8 0 0 1 16 0v2M4 14h3v6H5a1 1 0 0 1-1-1zM20 14h-3v6h2a1 1 0 0 0 1-1z',
};
const icone = n => `<svg viewBox="0 0 24 24"><path d="${IC[n]}"/></svg>`; document.querySelectorAll('[data-i]').forEach(e => e.innerHTML = icone(e.dataset.i));
let S = completa(ler('atual') || copia(ABAS.Natural.Natural.s)), nome = ler('nome') ?? 'Natural', base = ler('base') || nome, mudo = false;
const meus = ler('meus') || (ler('meu') ? { 'Meu ajuste': ler('meu') } : {});
if (nome && !achaPreset(nome) && !meus[nome]) nome = ''; if (achaPreset(nome) && ler('presets') !== 13) S = copia(achaPreset(nome).s); guarda('presets', 13);   // preset antigo recebe os números novos

function calcula(s, ca = cal()) {          // transforma os controles simples nos números de cada efeito
  const { melhora: m, corpo: c, elegante: e, tune: t, grito: g, pausa: p, nivel: n, esse: z, final: f } = s.fx;
  const mx = m.x || { nr: m.v }, cx = c.x || { sat: c.v * .02, g: c.v * .09 };
  return {
    ruido: { on: m.on, v: mx.nr, eco: s.fx.eco.on ? s.fx.eco.v : 0 },
    bq: [...s.eq.map(b => ['peaking', b.f, b.q, s.eqOn ? b.g : 0]), ['peaking', 150, .7, c.on ? cx.g : 0], ['peaking', 320, 1, e.on ? -e.v * .04 : 0], ['peaking', 3000, .8, e.on ? e.v * .05 : 0],
      ['highpass', s.hpOn ? s.hp : 10, -5.33, 0], ['highpass', s.hpOn ? s.hp : 10, 2.32, 0], ...FAIXAS.map((x, i) => [x[2], x[3], x[4], ca ? ca.tom[i] : 0])],
    pre: ca ? 10 ** (ca.g / 20) : 1,
    p: {
      puff: s.puff, auto: s.auto ? Math.max(-55, ca ? ca.ruido + ca.g - (m.on ? .3 * mx.nr : 0) + 10 : -50) : 0,
      sat: { on: c.on && cx.sat > 0, v: cx.sat }, esse: { on: z.on, v: z.v },
      tune: { on: t.on, v: t.v, tom: s.tom, escala: ESCALAS[s.escala] },
      comp: { on: n.on, ...(n.x || { thr: -12 - .2 * n.v, ratio: 1.5 + .03 * n.v, att: 10, rel: 120, knee: 6 }) },
      gate: { on: p.on, att: 3, rel: 200, ...(p.x || { thr: -65 + .5 * p.v, range: 12 + .6 * p.v }) },
      gain: { on: true, v: (f.on ? f.v : 0) + (n.on && !n.x ? .00098 * n.v ** 2 : 0) },   // devolve o volume que o compressor tira
      lim: { on: true, medio: g.on, v: g.on ? g.v : -.5 },   // mesmo desligada, nunca deixa estourar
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
function corrente(c, s, ca) {   // ca: ajuste do microfone (null = nenhum)
  const d = calcula(s, ca), pre = c.createGain(), bq = d.bq.map(() => c.createBiquadFilter()), um = { outputChannelCount: [1], channelCount: 1, channelCountMode: 'explicit' };
  const ru = new AudioWorkletNode(c, 'ruido', { ...um, processorOptions: { modulo: c.modulo, p: d.ruido } }); pre.connect(ru).connect(bq[0]);
  const fx = new AudioWorkletNode(c, 'efeitos', { ...um, processorOptions: d.p });
  bq.forEach((b, i) => b.connect(bq[i + 1] || fx));
  const muda = (s, ja) => {
    const d = calcula(s, ca), por = (p, v) => ja ? p.value = v : p.setTargetAtTime(v, c.currentTime, .02);
    por(pre.gain, d.pre); d.bq.forEach(([t, f, q, g], i) => { bq[i].type = t; por(bq[i].frequency, f); por(bq[i].Q, q); por(bq[i].gain, g); }); if (!ja) { ru.port.postMessage(d.ruido); fx.port.postMessage(d.p); }
  };
  muda(s, true); let ult = { ent: 0 }; ru.port.onmessage = e => { ult = e.data; };
  return { ent: pre, sai: fx, muda, ouve: f => { fx.port.onmessage = e => f({ ...e.data, ...ult }); }, fim: () => { fx.port.onmessage = null; fx.disconnect(); ru.port.postMessage('fim'); fx.port.postMessage('fim'); } };
}
let previa, espera = {}, nPrev = 0, guardado = null;
function abrePrevia() {
  previa = new Worker('previa.js'); previa.onmessage = ({ data: d }) => { const e = espera[d.id]; delete espera[d.id]; d.erro ? e?.nao(new Error(d.erro)) : e?.ok(d.som); };
  previa.onerror = () => { const l = Object.values(espera); espera = {}; previa.terminate(); abrePrevia(); l.forEach(e => e.nao(new Error('a prévia parou'))); };
}
abrePrevia(); const passa = m => new Promise((ok, nao) => { const id = ++nPrev; espera[id] = { ok, nao }; previa.postMessage({ ...m, id }); });
async function render(dados, s, ca) {   // ruído e eco são a parte demorada: só refaz quando eles mudam
  const d = calcula(s, ca), ch = JSON.stringify([d.pre, d.ruido]);
  if (guardado?.dados !== dados || guardado.ch !== ch) guardado = { dados, ch, som: await passa({ tipo: 'ruido', som: dados, ganho: d.pre, op: { modulo: await modelo, p: d.ruido } }) };
  const c = new OfflineAudioContext(1, dados.length, SR), b = c.createBuffer(1, dados.length, SR), src = c.createBufferSource(); b.copyToChannel(guardado.som, 0); src.buffer = b; let n = src;
  for (const [t, f, q, g] of d.bq) { const x = c.createBiquadFilter(); x.type = t; x.frequency.value = f; x.Q.value = q; x.gain.value = g; n.connect(x); n = x; } n.connect(c.destination); src.start();
  return passa({ tipo: 'efeitos', som: (await c.startRendering()).getChannelData(0), op: d.p });
}
const blocos = d => { const r = []; for (let i = 0; i + 2400 <= d.length; i += 2400) { let s = 0; for (let j = i; j < i + 2400; j++) s += d[j] * d[j]; r.push(10 * Math.log10(s / 2400 + 1e-12)); } return r; };
const pct = (r, p) => [...r].sort((a, b) => a - b)[Math.floor((r.length - 1) * p)] ?? -120;
const nivelVoz = d => { const r = blocos(d), t = pct(r, .95) - 15, v = r.filter(x => x > t); return v.reduce((a, b) => a + b, 0) / (v.length || 1); };
const picoDe = d => d.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
let stGrav = null, fazendo = null; const processa = () => { vez++; if (!cru) return Promise.resolve(); return fazendo ??= (async () => { try { let eu, r; do { eu = vez; if (!cru) return; r = await render(cru, S); } while (eu !== vez); tratado = r; mixa(); desenhaOnda(); } catch (e) { tratado = null; aviso('Não consegui preparar a comparação: ' + e.message); } finally { fazendo = null; } })(); };   // um cálculo por vez
function mixa() {              // compara no mesmo volume: a versão mais alta é abaixada
  const vai = (n, v, c) => n.gain.setTargetAtTime(v, c.currentTime, .012);
  if (toca) { let o = 1, t = 1; if (tratado) { const d = nivelVoz(tratado) - nivelVoz(cru); d > 0 ? t = 10 ** (-d / 20) : o = 10 ** (d / 20); } vai(toca.o, versao === 'O' ? o : 0, ctx); vai(toca.t, versao === 'T' ? t : 0, ctx); }
  if (ao.fone) { vai(ao.fone.o, versao === 'O' ? 1 : 0, ao.fone.c); vai(ao.fone.t, versao === 'T' ? 1 : 0, ao.fone.c); }
}
function liga(c, src, s) {
  const k = corrente(c, s), o = c.createGain(), t = c.createGain(), an = c.createAnalyser(); an.fftSize = 4096; o.gain.value = t.gain.value = 0;
  src.connect(k.ent); src.connect(o).connect(c.destination); k.sai.connect(t).connect(c.destination); k.sai.connect(an); return { c, k, o, t, an };
}
let vezT = 0;
async function tocar(de = 0) {
  const eu = ++vezT; parar(); await desliga('fone'); const c = await contexto(); if (eu !== vezT) return; const src = c.createBufferSource(), b = c.createBuffer(1, cru.length, SR); b.copyToChannel(cru, 0); src.buffer = b; src.loop = true;
  toca = liga(c, src, S); Object.assign(toca, { src, t0: c.currentTime - de }); toca.k.ouve(d => toca && mede(d)); src.start(0, de); mixa(); estado();
}
function parar() { if (!toca) return; toca.src.stop(); toca.k.fim(); toca.o.disconnect(); toca = null; zera(); estado(); }
async function abreMic() {
  const id = $('mic').value; if (!id) throw new DOMException('sem microfone', 'NotFoundError'); const st = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: id ? { exact: id } : undefined, echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } }); return st;
}
const erroMic = e => aviso(e.name === 'NotAllowedError' ? 'O Windows bloqueou o microfone. Abra Configurações, Privacidade, Microfone e libere os aplicativos.' : /NotFound|Overconstrained/.test(e.name) ? 'Nenhum microfone encontrado. Confira o cabo USB.' : e.name === 'NotReadableError' ? 'O microfone está ocupado por outro programa. Feche o outro programa e tente de novo.' : 'Não consegui abrir o som: ' + e.message);
async function ligaAo(q) {
  let st, c;
  try {
    st = await abreMic(); st.getAudioTracks()[0].enabled = !mudo; c = await novo(AudioContext, { sampleRate: SR, latencyHint: 'interactive' }); if (q === 'app') await c.setSinkId(cabo); await c.resume();
    const m = liga(c, c.createMediaStreamSource(st), S); m.st = st; ao[q] = m; st.getAudioTracks()[0].enabled = !mudo; if (q === 'app') m.t.gain.value = 1; else mixa();
    m.k.ouve(d => { if (!toca && (q === 'fone' || !ao.fone)) mede(d); });
    st.getAudioTracks()[0].onended = () => { desliga(q); aviso('O microfone foi desconectado.'); };
  } catch (e) { st?.getTracks().forEach(t => t.stop()); await c?.close(); erroMic(e); } estado();
}
async function desliga(q) { const m = ao[q]; if (!m) return; ao[q] = null; m.st.getTracks().forEach(t => t.stop()); await m.c.close(); if (!ao.fone && !ao.app) zera(); estado(); }
let ocup = false; const vaga = async () => { while (ocup) await new Promise(r => setTimeout(r, 50)); };
async function religa() { await vaga(); ocup = true; const tinha = !!ao.app; try { for (const q of ['fone', 'app']) if (ao[q]) { await desliga(q); await ligaAo(q); } } finally { ocup = false; } if (tinha && !ao.app) voltaTudo(); } const umaVez = f => async (...a) => { if (ocup) return; ocup = true; try { await f(...a); } finally { ocup = false; } };
$('vivo').onclick = umaVez(async () => { if (ao.fone) return desliga('fone'); parar(); await ligaAo('fone'); if (ao.fone) aviso('Use fone de ouvido. Na caixa de som o microfone apita.', 5000); });
async function ligaTudo() {     // abre o cabo virtual, manda a voz para ele e faz o Windows usar esse microfone
  $('enviar').disabled = true; $('situ').textContent = 'Ligando, leva alguns segundos';
  try {
    if (!await pedeWin('cabo')) return; await listas(); if (!cabo || !win.b1) return aviso('Não encontrei o microfone virtual. Reinicie o PC e tente de novo.');
    const real = win.id; if (!nomeMic() || real === win.b1) return aviso('Ligue o seu microfone e tente de novo.'); if (!ao.app) await ligaAo('app'); if (!ao.app) return;
    if (!await pedeWin('padrao', win.b1)) return desliga('app'); guarda('todos', true); guarda('real', real); window.pc.ativo(real);
  } finally { $('enviar').disabled = false; estado(); }
}
async function desligaTudo() { if (!await pedeWin('padrao', ler('real') || win?.id) && ao.app) return estado(); guarda('todos', false); window.pc.ativo(null); await desliga('app'); estado(); }
async function voltaTudo() {   // ao abrir ou religar o microfone: tenta algumas vezes, porque junto com o Windows o som demora a ficar pronto
  if (ler('todos') && win && win.padrao === win.b1) window.pc.ativo(ler('real') || win.id);
  for (let i = 0; i < 5 && ler('todos') && !ao.app; i++) { if (i) await new Promise(r => setTimeout(r, 6000)); if (!nomeMic() || ocup || ao.app || !ler('todos')) continue; ocup = true; try { await ligaTudo(); } finally { ocup = false; } }
  if (ler('todos') && !ao.app && !ocup && nomeMic() && await pedeWin() && !ao.app && win.padrao === win.b1) await pedeWin('padrao', win.id);   // não deu: o Windows volta ao microfone real
}
$('enviar').onchange = async () => { if (ocup) return estado(); ocup = true; try { if ($('enviar').checked) { await ligaTudo(); if (ao.app) aviso('Pronto. Pode fechar esta janela: a voz continua tratada em todos os programas.'); } else await desligaTudo(); } finally { ocup = false; } };

$('rec').onclick = umaVez(() => grava());
async function grava(depois) {   // com "depois", para sozinha aos 11 segundos
  if (grav) return grav(); if (mudo) return aviso('O microfone está mutado. Clique em Mutado e grave de novo.'); parar(); await desliga('fone'); let st;
  try {
    const c = await contexto(); st = stGrav = await abreMic(); st.getAudioTracks()[0].onended = () => { if (grav) { grav(); aviso('O microfone foi desconectado.'); } }; const src = c.createMediaStreamSource(st), cap = new AudioWorkletNode(c, 'captura', { channelCount: 1, channelCountMode: 'explicit', numberOfOutputs: 0 }), partes = []; let n = 0;
    cap.port.onmessage = e => { if (!grav) return; partes.push(e.data); n += e.data.length; if (n % 9600 < 128) { $('nvT').textContent = n < 2 * SR ? 'Fique em silêncio…' : `Agora fale: ${Math.floor(n / SR)} s`; } if (n > (depois ? 11 : 60) * SR) grav(); };
    grav = () => { grav = null; st.getTracks().forEach(t => t.stop()); src.disconnect(); cap.port.postMessage('fim'); const d = new Float32Array(n); let i = 0; for (const p of partes) { d.set(p, i); i += p.length; } estado(); if (n < (depois ? 6 : 1) * SR) return aviso(`A gravação ficou curta demais. Grave pelo menos ${depois ? 8 : 5} segundos.`); carrega(d).then(() => depois?.(d)); };
    src.connect(cap); estado(); if (depois) aviso('Fique 2 segundos em silêncio. Depois fale normalmente até parar sozinho.', 11000);
  } catch (e) { st?.getTracks().forEach(t => t.stop()); erroMic(e); }
}
async function carrega(d) {
  cru = d; tratado = null; const p = picoDe(d), r = blocos(d), dif = pct(r, .9) - pct(r, .1); estado();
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
  const tx = (b, t) => $(b).querySelector('span').textContent = t;
  $('vivo').classList.toggle('on', !!ao.fone); tx('vivo', ao.fone ? 'Parar de escutar' : 'Escutar minha voz');
  $('rec').classList.toggle('on', !!grav); tx('rec', grav ? 'Parar gravação' : cru ? 'Gravar de novo' : 'Gravar e comparar');
  $('play').hidden = $('salvar').hidden = !cru || !!grav; $('play').textContent = toca ? 'Parar' : 'Ouvir'; $('enviar').checked = !!(ao.app || ler('todos')); $('acha').disabled = !cru; $('cal').disabled = !!grav;
  $('mudo').setAttribute('aria-pressed', mudo); tx('mudo', mudo ? 'Mutado' : 'Mutar');
  $('situ').textContent = mudo ? 'Microfone mutado' : ao.app ? 'Ligado em todos os programas' : ao.fone ? 'Escutando ao vivo' : grav ? 'Gravando' : ler('todos') ? 'Esperando o microfone' : 'Pronto'; $('envT').textContent = ao.app ? 'Ligado. Pode fechar a janela.' : ler('todos') ? 'Esperando o microfone. Desligue a chave para cancelar.' : 'Desligado. A chave fica no alto da janela.';
  if (!toca && !ao.fone && !ao.app && !grav) { $('nv').textContent = ''; $('nvT').textContent = 'Som desligado'; } anima();
}
$('mudo').onclick = () => { mudo = !mudo; for (const st of [ao.fone?.st, ao.app?.st, stGrav]) st?.getAudioTracks().forEach(t => t.enabled = !mudo); estado(); };

/* ---------- Windows ---------- */
let cabo = '', win = null, trava = ler('trava') ?? null, ocupado = false;
const nomeMic = () => $('mic').value ? $('mic').selectedOptions[0].text : '';
async function pedeWin(cmd = 'status', v) { const r = await window.pc.windows(cmd, nomeMic(), v); if (r.erro) { if (cmd !== 'status') aviso(cmd === 'cabo' ? r.erro + '.' : 'O Windows não aceitou a mudança: ' + r.erro); return false; } win = r; mostraWin(); return true; }
function mostraWin() {
  if (!win) return; if (!ocupado) $('vol').value = win.volume; pinta($('vol')); $('volT').textContent = $('vol').value + '%';
  $('wfx').checked = win.fx; $('wvol').checked = trava == null; $('wduck').checked = win.duck; $('fxT').textContent = win.clareza ? '(Clareza de Voz encontrada neste microfone)' : '(o Windows filtra a voz)';
  const n = win.fx + (trava == null) + win.duck; $('lig').textContent = n ? `${n} ${n > 1 ? 'efeitos do Windows ainda ligados' : 'efeito do Windows ainda ligado'}` : 'Tudo desligado. Só este programa mexe na voz.'; $('tudo').disabled = !n; $('ext').hidden = !win.b1; $('ext').textContent = win.extras ? `Esconder ${win.extras} aparelhos extras` : 'Mostrar aparelhos extras';
}
const travar = v => { trava = v; guarda('trava', v); };
$('wfx').onchange = async () => { await pedeWin('fx', $('wfx').checked ? 1 : 0); mostraWin(); await religa(); };
$('wduck').onchange = async () => { await pedeWin('duck', $('wduck').checked ? 1 : 0); mostraWin(); };
$('wvol').onchange = () => { travar($('wvol').checked ? null : +$('vol').value); mostraWin(); };
$('ext').onclick = async () => { const e = win?.extras > 0; $('ext').disabled = true; if (await pedeWin('esconde', e ? 1 : 0)) aviso(e ? 'Pronto. A lista de som do Windows ficou só com o que é usado.' : 'Os aparelhos extras do Voicemeeter voltaram para a lista do Windows.'); $('ext').disabled = false; };
$('tudo').onclick = async () => { travar(+$('vol').value); await pedeWin('fx', 0); await pedeWin('duck', 0); await religa(); };
$('vol').oninput = () => { ocupado = true; pinta($('vol')); $('volT').textContent = $('vol').value + '%'; };
$('vol').onpointerup = () => setTimeout(() => { if (+$('vol').value === win?.volume) ocupado = false; });
$('vol').onchange = async () => { if (trava != null) travar(+$('vol').value); await pedeWin('volume', $('vol').value); ocupado = false; };
setInterval(async () => { if (ocupado || !nomeMic()) return; await pedeWin(); if (trava != null && win && !ocupado && nomeMic() === (ler('mic') || nomeMic()) && Math.abs(win.volume - trava) > 1) await pedeWin('volume', trava); }, 4000);
async function listas() {
  const d = await navigator.mediaDevices.enumerateDevices(), so = k => d.filter(x => x.kind === k && x.label && !['default', 'communications'].includes(x.deviceId));
  const padrao = d.find(x => x.kind === 'audioinput' && x.deviceId === 'default')?.label || '', limpa = s => s.replace(/ \([0-9a-f]{4}:[0-9a-f]{4}\)$/i, ''), enche = (el, l, chave) => { const de = el.value, vistos = {}; el.replaceChildren(...l.map(x => { const t = limpa(x.label), n = vistos[t] = (vistos[t] || 0) + 1; return new Option(n > 1 ? `${t} (${n})` : t, x.deviceId); })); const o = [...el.options], acha = f => o.findIndex(f); el.selectedIndex = l.length ? Math.max(0, [acha(x => x.value === ler(chave + 'Id')), acha(x => x.text === ler(chave)), acha(x => x.value === de), acha(x => padrao.includes(x.text))].find(i => i >= 0) ?? 0) : -1; };
  enche($('mic'), so('audioinput').filter(x => !/voicemeeter|cable output|vb-audio/i.test(x.label)), 'mic'); if (!$('mic').options.length) $('mic').append(new Option('Nenhum microfone ligado', '')); else if (!ler('mic')) guarda('mic', nomeMic()); $('vol').disabled = !$('mic').value;
  const vs = so('audiooutput').filter(x => /voicemeeter (aux |vaio3 )?input|cable input/i.test(x.label)); cabo = vs.find(x => /^voicemeeter input/i.test(x.label))?.deviceId || ''; $('vir').hidden = !cabo;
  $('virT').textContent = cabo ? 'O Windows passa a usar o microfone "Voicemeeter Out B1", com a sua voz já tratada.' : 'Precisa do Voicemeeter instalado. Ele é gratuito e cria o microfone virtual.';
}
$('mic').onchange = async () => { guarda('mic', nomeMic()); guarda('micId', $('mic').value); if (trava != null) travar(null); mostraCal(); await pedeWin(); await religa(); if (ao.app && win) { guarda('real', win.id); window.pc.ativo(win.id); } };
navigator.mediaDevices.addEventListener('devicechange', async () => { const antes = $('mic').value; await listas(); mostraCal(); if (nomeMic()) await pedeWin(); if ($('mic').value && $('mic').value !== antes) { await religa(); if (ao.app && win) { guarda('real', win.id); window.pc.ativo(win.id); } } await voltaTudo(); });
document.querySelectorAll('[data-j]').forEach(b => b.onclick = () => window.pc.janela(b.dataset.j));

/* ---------- controles ---------- */
const pinta = r => r.style.setProperty('--p', (r.value - r.min) / (r.max - r.min) * 100 + '%');
function mudou(manual = true) {
  if (manual) { nome = ''; marca(); } guarda('atual', S); guarda('nome', nome); guarda('base', base); toca?.k.muda(S); ao.fone?.k.muda(S); ao.app?.k.muda(S);
  desenhaEq(); clearTimeout(tproc); tproc = setTimeout(processa, 150);
}
const marca = () => { document.querySelectorAll('#pres [data-p]').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === nome)); const p = achaPreset(nome); $('diz').textContent = p ? `${nome}: ${p.diz}` : nome ? `${nome}: guardado por você` : 'Mexido por você. Para não perder, guarde na aba Meus.'; };
let aba = achaPreset(nome)?.aba || (meus[nome] ? 'Meus' : ler('aba')); if (aba !== 'Meus' && !ABAS[aba]) aba = 'Natural';
function prontos() {
  const bt = (n, on, f) => { const b = document.createElement('button'); b.textContent = n; b.setAttribute('aria-pressed', on); b.onclick = f; return b; };
  $('abas').replaceChildren(...['Natural', 'Gameplay', 'Podcast', 'Live', 'Música', 'Meus'].map(n => bt(n, n === aba, () => { aba = n; guarda('aba', n); prontos(); $('abas').querySelector('[aria-pressed=true]').focus(); })));
  $('pres').replaceChildren(...Object.keys(aba === 'Meus' ? meus : ABAS[aba]).flatMap(n => {
    const b = bt(n, n === nome, () => usa(n)); b.dataset.p = n; b.title = achaPreset(n)?.diz || ''; if (aba !== 'Meus') return b;
    const x = bt('×', false, () => { delete meus[n]; guarda('meus', meus); if (nome === n) { nome = ''; guarda('nome', ''); } prontos(); }); x.className = 'tira'; x.title = 'Apagar ' + n; x.ariaLabel = x.title; return [b, x];
  }));
  if (aba === 'Meus') {
    const c = document.createElement('input'); c.className = 'txt'; c.placeholder = 'Nome do ajuste'; c.maxLength = 24; c.ariaLabel = c.placeholder;
    const g = () => { let n = c.value.trim() || 'Meu ajuste'; if (achaPreset(n)) n += ' (meu)'; meus[n] = copia(S); guarda('meus', meus); nome = base = n; guarda('nome', n); guarda('base', n); prontos(); aviso(`Guardado: ${n}.`, 3000); };
    c.onkeydown = e => { if (e.key === 'Enter') g(); }; $('pres').append(c, bt('Guardar o de agora', false, g));
  }
  marca();
}
function usa(n) {              // aplica um ajuste pronto, já acertado para o microfone da pessoa
  const p = achaPreset(n), s = p ? p.s : meus[n]; if (!s) return; S = completa(copia(s)); nome = base = n; sel = -1;
  const c = cal(), f = S.fx; if (p && c) {
    if (f.melhora.on && !f.melhora.x) f.melhora.v = Math.round(Math.min(100, f.melhora.v + Math.max(0, 30 - c.voz + c.ruido) * 1.5));
    if (f.pausa.on && !f.pausa.x) { const resto = c.ruido + c.g - .3 * f.melhora.v; f.pausa.v = Math.round(Math.min(45, Math.max(f.pausa.v, (resto + 12 + 65) * 2))); }
  }
  marca(); cartoes(); mudou(false); if (cru && !toca && !ao.fone && !grav) tocar(); else if (!cru && !ao.fone) aviso('Para ouvir a diferença, clique em Escutar minha voz ou em Ajuste automático.', 5000);
}

/* ---------- ajuste automático ao microfone ---------- */
const cals = ler('cals') || {}, cal = () => cals[nomeMic()];
// faixa do som, filtro que corrige e nível médio aproximado da fala humana nessa faixa
const FAIXAS = [[100, 280, 'lowshelf', 200, .7, 65], [280, 720, 'peaking', 480, .9, 67.1], [720, 1800, 'peaking', 1200, .9, 60.3], [1800, 4500, 'peaking', 3000, .9, 53.5], [4500, 11000, 'highshelf', 5200, .7, 50]];
async function mideVoz(d) {
  const r = blocos(d), voz = nivelVoz(d), ruido = Math.min(pct(blocos(d.slice(SR / 2, 2.5 * SR)), .5), pct(r, .1)); if (voz - ruido < 8) return null;
  const s = copia(ABAS.Natural.Natural.s); s.eqOn = s.hpOn = s.puff = false; s.fx.eco.on = false; for (const k of ORDEM) s.fx[k].on = k === 'melhora'; s.fx.melhora.v = 100; const limpo = await render(d, s, null), fala = [];
  if (nivelVoz(limpo) < voz - 6 || blocos(limpo).filter(v => v > voz - 15).length < 30) return null;   // era barulho, não voz
  for (const [a, b] of FAIXAS) {
    const c = new OfflineAudioContext(1, limpo.length, SR), bu = c.createBuffer(1, limpo.length, SR), src = c.createBufferSource(); bu.copyToChannel(limpo, 0); src.buffer = bu; let n = src;
    for (const [t, f] of [['highpass', a], ['highpass', a], ['lowpass', b], ['lowpass', b]]) { const q = c.createBiquadFilter(); q.type = t; q.frequency.value = f; q.Q.value = -3; n.connect(q); n = q; } n.connect(c.destination); src.start();
    const l = blocos((await c.startRendering()).getChannelData(0)), lim = pct(r, .95) - 15; let e = 0, k = 0; l.forEach((v, i) => { if (r[Math.max(0, i - 1)] > lim) { e += 10 ** (v / 10); k++; } }); fala.push(10 * Math.log10(e / k + 1e-12));
  }
  const dif = FAIXAS.map((f, i) => f[5] - fala[i]), meio = (dif[1] + dif[2]) / 2;      // corrige só metade, para não apagar o jeito da voz
  return { g: +Math.max(-12, Math.min(24, -22 - voz)).toFixed(1), voz, ruido, tom: dif.map(v => +Math.max(-6, Math.min(6, (v - meio) / 2)).toFixed(1)) };
}
function mostraCal() {
  const c = cal(); $('calT').textContent = c ? `Acertado para este microfone (${c.g > 0 ? '+' : ''}${num(c.g, 0)} dB)` : '';
  $('cal').innerHTML = `<i>${icone('varinha')}</i>` + (c ? 'Ajustar de novo' : 'Ajuste automático'); $('cal').title = 'Fale por alguns segundos: o programa mede o volume, o barulho e o timbre do seu microfone e acerta os presets para ele.'; $('calX').hidden = !c;
}
$('cal').onclick = umaVez(() => grava(async d => {
  const c = await mideVoz(d); if (!c) return aviso('Não deu para separar a sua voz do barulho. Chegue mais perto do microfone e tente de novo.');
  cals[nomeMic()] = c; guarda('cals', cals); mostraCal(); if (achaPreset(nome)) usa(nome); else mudou(false); aviso(picoDe(d) > .985 ? 'Acertei, mas o som estourou na gravação. Baixe um pouco o volume da Entrada e ajuste de novo.' : c.voz - c.ruido < 20 ? `Pronto, mas sua voz está só ${num(c.voz - c.ruido, 0)} dB acima do barulho. Chegar mais perto do microfone ajuda bastante.` : 'Pronto. Clique nos ajustes e ouça a sua própria voz mudando.');
}));
$('calX').onclick = () => { delete cals[nomeMic()]; guarda('cals', cals); mostraCal(); if (achaPreset(nome)) usa(nome); else mudou(false); };
const doGrito = v => Math.round((-1 - v) / .11), oGrito = p => -1 - p * .11;    // 0% segura em -1 dB, 100% em -12 dB
function cartoes() {
  $('fx').replaceChildren(...FX.map(([k, tit, ic, c, d]) => {
    const e = document.createElement('section'), s = S.fx[k], g = k === 'grito'; e.className = `canal ef ${c}` + (s.on ? '' : ' off');
    e.innerHTML = `<i>${icone(ic)}</i><h2>${tit}<span class="i" tabindex="0" data-d="${d}"></span></h2><input type="checkbox" class="t" aria-label="Ligar ${tit}"><div class="corpo"><div class="trilho"><input type="range" min="0" max="100" aria-label="Força: ${tit}"></div></div><b class="val"></b>`;
    const t = e.querySelector('.t'), r = e.querySelector('[type=range]'), b = e.querySelector('.val'), m = () => { b.textContent = s.x ? 'vídeo' : r.value + '%'; pinta(r); }, on = v => { s.on = t.checked = v; e.classList.toggle('off', !v); };
    t.checked = s.on; r.value = g ? doGrito(s.v) : s.v; m(); t.onchange = () => { on(t.checked); mudou(); }; r.oninput = () => { delete s.x; s.v = g ? oGrito(+r.value) : +r.value; if (!s.on) on(true); m(); mudou(); }; return e;
  }));
  const f = S.fx.final; $('final').value = f.on ? f.v : 0; mostraFinal(); $('hpOn').checked = S.hpOn; $('puff').checked = S.puff; $('auto').checked = S.auto; $('hp').value = S.hp; $('tomN').value = S.tom; $('esc').value = S.escala;
}
const mostraFinal = () => { pinta($('final')); $('finalT').textContent = '+' + num(+$('final').value) + ' dB'; };
$('final').oninput = () => { const v = +$('final').value; S.fx.final = { on: v > 0, v }; mostraFinal(); mudou(); };
[60, 70, 75, 80, 85, 90, 95, 100, 110, 120, 150].forEach(f => $('hp').append(new Option(f + ' Hz', f))); NOTAS.forEach((n, i) => $('tomN').append(new Option('Tom: ' + n, i)));
for (const k of ['hpOn', 'puff', 'auto']) $(k).onchange = () => { S[k] = $(k).checked; mudou(); };
$('hp').onchange = () => { S.hp = +$('hp').value; S.hpOn = $('hpOn').checked = true; mudou(); }; $('tomN').onchange = () => { S.tom = +$('tomN').value; mudou(); }; $('esc').onchange = () => { S.escala = $('esc').value; mudou(); };
$('zeraEq').onclick = () => { S.eq = copia((achaPreset(base)?.s || meus[base] || ABAS.Natural.Natural.s).eq); sel = -1; $('ponto').textContent = ''; const p = achaPreset(base)?.s || meus[base]; if (!nome && p) { const c = copia(completa(p)); if (JSON.stringify([c.fx, c.hp, c.hpOn, c.puff, c.auto]) === JSON.stringify([S.fx, S.hp, S.hpOn, S.puff, S.auto])) nome = base; } marca(); mudou(!nome); };
$('acha').onclick = () => achaPausa();
for (const [b, p] of [['abreCfg', 'cfg'], ['abreFin', 'fin']]) { const m = v => { $(p).hidden = !v; $(b).setAttribute('aria-expanded', v); if (v && p === 'fin') $(p).style.bottom = innerHeight - $(b).getBoundingClientRect().top + 8 + 'px'; }; $(b).onclick = () => m($(p).hidden); $(p).querySelector('[data-fecha]').onclick = () => m(false); addEventListener('keydown', e => { if (e.key === 'Escape') m(false); }); addEventListener('pointerdown', e => { if (!$(p).hidden && !$(p).contains(e.target) && !$(b).contains(e.target)) m(false); }); }
{ const some = () => $('dica').hidden = true, mostra = e => { const a = e.target.closest?.('.i'); if (!a) return some(); const d = $('dica'), r = a.getBoundingClientRect(); d.textContent = a.dataset.d; d.hidden = false; d.style.left = Math.max(8, Math.min(innerWidth - d.offsetWidth - 8, r.left - d.offsetWidth / 2)) + 'px'; d.style.top = (r.bottom + d.offsetHeight + 12 > innerHeight ? r.top - d.offsetHeight - 7 : r.bottom + 7) + 'px'; };
  addEventListener('pointerover', mostra); addEventListener('focusin', mostra); addEventListener('focusout', some); addEventListener('click', e => { if (e.target.closest?.('.i')) e.preventDefault(); }); document.querySelectorAll('.i').forEach(a => a.tabIndex = 0); }
async function achaPausa() {
  const s = copia(S); s.fx.pausa.on = s.fx.final.on = s.fx.grito.on = false; const r = blocos(await render(cru, s)), ru = pct(r, .1), vo = pct(r, .9);
  if (vo - ru < 10) return aviso('A voz e o barulho estão com quase o mesmo volume, então o corte comeria sua fala. Grave mais perto do microfone.');
  const thr = Math.min(ru + 14, vo - 4), v = Math.max(0, Math.min(100, Math.round((thr + 65) * 2))); S.fx.pausa = { on: true, v }; cartoes(); mudou(); aviso(`Barulho em ${num(ru, 0)} dB e voz em ${num(vo, 0)} dB. O corte ficou entre os dois.`);
}

/* ---------- desenhos ---------- */
function tela(c) { const r = devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight, W = Math.round(w * r), H = Math.round(h * r); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const g = c.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); return [g, w, h]; }
let H = [], novoDado = false; const zera = () => { H = []; desenhaCartoes(); desenhaOnda(); };
function mede(d) { H.push(d); if (H.length > 180) H.shift(); novoDado = true; }
const F0 = 30, F1 = 18000, fX = (f, w) => Math.log(f / F0) / Math.log(F1 / F0) * w, xF = (x, w) => F0 * (F1 / F0) ** (x / w);
const oc = new OfflineAudioContext(1, 1, SR), curva = (lista, n) => { const fs = Float32Array.from({ length: n }, (_, i) => xF(i, n - 1)), t = new Float32Array(n), m = new Float32Array(n), p = new Float32Array(n); for (const [ty, f, q, g] of lista) { const b = oc.createBiquadFilter(); b.type = ty; b.frequency.value = f; b.Q.value = q; b.gain.value = g; b.getFrequencyResponse(fs, m, p); m.forEach((v, i) => t[i] += dB(v)); } return t; };
function linha(g, pts, w, h, estilo) { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.strokeStyle = estilo; g.lineWidth = 3; g.lineJoin = 'round'; g.stroke(); g.lineTo(w, h); g.lineTo(0, h); g.globalAlpha = .16; g.fillStyle = estilo; g.fill(); g.globalAlpha = 1; }
function desenhaCartoes() {        // barras de nível da entrada e da saída, de -60 a 0 dB
  for (const [id, k] of [['mEnt', 'ent'], ['mSai', 'sai']]) {
    const [g, w, h] = tela($(id)), n = Math.max(8, Math.floor((h - 8) / 9)), a = (h - 8) / n, v = H.length ? (dB(Math.max(...H.slice(-4).map(d => d[k]))) + 60) / 60 : 0;
    for (let i = 0; i < n; i++) { const f = (i + .5) / n; g.fillStyle = f > .95 ? '#ff4a3a' : f > .8 ? cor('--ouro') : cor('--verde'); g.globalAlpha = f <= v ? 1 : .13; g.fillRect(5, h - 4 - (i + 1) * a + 1.5, w - 10, a - 3); } g.globalAlpha = 1;
  }
}
const ZONAS = [[30, 90, 'Ronco'], [90, 250, 'Corpo'], [250, 700, 'Abafado'], [700, 2500, 'Fala'], [2500, 6000, 'Clareza'], [6000, 18000, 'Brilho']], GM = 15, PE = 20, gY = (v, h) => (h - PE) / 2 - v / GM * ((h - PE) / 2 - 12);
let sel = -1;
function desenhaEq() {
  const [g, w, h] = tela($('eq')), B = h - PE; g.font = '12.5px "Segoe UI"'; g.textAlign = 'center';
  ZONAS.forEach(([a, b, n], i) => { const x = fX(a, w), y = fX(b, w); if (i) { g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x, 0, 1, B); } g.fillStyle = cor('--sub'); g.fillText(n, (x + y) / 2, h - 6); }); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(0, gY(0, h), w, 1);
  const an = (toca || ao.fone || ao.app)?.an; if (an) { const d = new Float32Array(an.frequencyBinCount); an.getFloatFrequencyData(d); g.beginPath(); g.moveTo(0, B); for (let x = 0; x <= w; x += 3) { let v = -200; for (let j = Math.floor(xF(x, w) / SR * 4096), f = xF(x + 3, w) / SR * 4096; j <= f; j++) v = Math.max(v, d[j] ?? -200); g.lineTo(x, B - Math.max(0, Math.min(1, (v + 105) / 85)) * B); } g.lineTo(w, B); g.fillStyle = 'rgba(255,255,255,.15)'; g.fill(); }
  const e = g.createLinearGradient(0, 0, w, 0); [['--verde', 0], ['--verde', .3], ['--azul', .45], ['--lima', .62], ['--ouro', .8]].forEach(([c, p]) => e.addColorStop(p, cor(c)));
  const n = Math.max(2, Math.round(w / 3)), t = curva(calcula(S).bq.filter((b, i) => i < 6 || b[0] === 'highpass'), n); linha(g, [...t].map((v, i) => [i / (n - 1) * w, Math.min(B, gY(v, h))]), w, B, e);
  S.eq.forEach((p, i) => { const x = fX(p.f, w), y = gY(p.g, h), r = i === sel ? 10 : 8, q = g.createRadialGradient(x - 3, y - 4, 1, x, y, r); q.addColorStop(0, '#fff'); q.addColorStop(1, x < w * .4 ? '#2f9f78' : '#c2a23c'); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = q; g.fill(); g.lineWidth = i === sel ? 3 : 1.5; g.strokeStyle = 'rgba(255,255,255,.85)'; g.stroke(); });
}
{ const c = $('eq'); let arr = false;
  const diz = () => { const e = S.eq[sel]; if (e) $('ponto').textContent = `${(ZONAS.find(z => e.f <= z[1]) || ZONAS[5])[2]}: ${e.g > 0 ? '+' : ''}${num(e.g)} dB em ${e.f >= 1000 ? num(e.f / 1000) + ' kHz' : Math.round(e.f) + ' Hz'}`; };
  const perto = v => { let m = 28, r = -1; S.eq.forEach((e, i) => { const d = Math.hypot(fX(e.f, c.clientWidth) - v.offsetX, gY(e.g, c.clientHeight) - v.offsetY); if (d < m) { m = d; r = i; } }); return r; };
  c.onpointerdown = v => { sel = perto(v); arr = sel >= 0; if (arr) { c.setPointerCapture(v.pointerId); diz(); } desenhaEq(); };
  c.onpointermove = v => { if (!arr) { c.style.cursor = perto(v) >= 0 ? 'grab' : 'default'; return; } c.style.cursor = 'grabbing'; const e = S.eq[sel], m = (c.clientHeight - PE) / 2; e.f = Math.max(F0 + 3, Math.min(F1 - 1500, xF(v.offsetX, c.clientWidth))); e.g = Math.max(-GM, Math.min(GM, Math.round((m - v.offsetY) / (m - 12) * GM * 2) / 2)); diz(); mudou(); };
  c.onpointerup = c.onpointercancel = () => arr = false;
  c.ondblclick = v => { const i = perto(v); if (i >= 0) { sel = i; S.eq[i].g = 0; diz(); mudou(); } };
  c.addEventListener('wheel', v => { const i = perto(v); if (i < 0) return; v.preventDefault(); sel = i; S.eq[i].q = Math.max(.3, Math.min(8, S.eq[i].q * (v.deltaY > 0 ? .9 : 1.1))); mudou(); }, { passive: false });
  c.onkeydown = v => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, .5], ArrowDown: [0, -.5] }[v.key]; if (!d) return; v.preventDefault(); if (d[0] || sel < 0) { sel = sel < 0 ? 0 : (sel + d[0] + 6) % 6; desenhaEq(); } else { S.eq[sel].g = Math.max(-GM, Math.min(GM, S.eq[sel].g + d[1])); mudou(); } diz(); };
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
prontos(); cartoes(); mostraCal(); desenhaEq(); desenhaCartoes(); estado(); listas().then(() => { mostraCal(); mudou(false); return pedeWin(); }).then(voltaTudo);
