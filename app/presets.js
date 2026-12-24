'use strict';
/* Ajustes prontos, separados em abas.
   Pontos de partida tirados de guias de áudio e adaptados às medidas deste programa:
   - corte do grave em 75 a 100 Hz, abafado em 200 a 500 Hz, clareza em 2 a 6 kHz, S em 5 a 10 kHz
   - compressão da voz entre 2:1 e 4:1 (Rode); em live, 4:1 com ataque rápido (StreamHub)
   - silêncio nas pausas com fechamento curto para esconder teclado e mouse (OBS, Streamlabs)
   Cada linha: explicação, tom em 6 pontos (dB), corte do grave (Hz) e a força dos 9 efeitos na ordem de ORDEM (0 = desligado). */
const ORDEM = ['melhora', 'corpo', 'elegante', 'tune', 'grito', 'pausa', 'nivel', 'esse', 'final'];
const FREQ = [[60, .7], [130, 1], [350, 1.2], [1200, 1.41], [4000, 1], [10000, 1.41]], PADRAO = { melhora: 60, corpo: 30, elegante: 30, tune: 70, grito: -3, pausa: 30, nivel: 40, esse: 40, final: 4 };
const pr = (diz, eq, hp, v) => ({ diz, s: { eqOn: true, hp: hp || 80, hpOn: hp > 0, puff: hp > 0, auto: false, eq: FREQ.map(([f, q], i) => ({ f, g: eq[i], q })), tom: 9, escala: 'menor', fx: Object.fromEntries(ORDEM.map((k, i) => [k, { on: v[i] !== 0, v: v[i] || PADRAO[k] }])) } });
const video = pr('os números do vídeo, um por um', [0, 0, 0, 0, 0, 0], 0, [12, 10, 0, 0, -3, 60, 30, 0, 8.5]);
video.s.eq = [[42, 7.5], [83, 5.5], [166, 3.5], [4000, -3], [8000, -3.2], [16000, 1.9]].map(([f, g]) => ({ f, g, q: 1.41 }));
Object.assign(video.s.fx.melhora, { x: { nr: 10 } }); Object.assign(video.s.fx.corpo, { x: { sat: 1, g: 0 } }); Object.assign(video.s.fx.pausa, { x: { thr: -33, range: 80 } }); Object.assign(video.s.fx.nivel, { x: { thr: -15.5, ratio: 2, att: 70, rel: 100, knee: 1 } });

const ABAS = {
  Gameplay: {
    'Jogo limpo': pr('voz clara e pouco barulho, serve para quase tudo', [-3, 0, -3, 1, 3, 0], 90, [80, 0, 20, 0, -3, 40, 50, 30, 5]),
    'Mouse e teclado': pr('segura ao máximo os cliques entre as frases', [-4, 0, -2, 1, 2, -2], 100, [100, 0, 0, 0, -3, 40, 40, 40, 5]),
    'Chamar o time': pr('voz na frente, para ser entendido no meio dos tiros', [-6, -2, -4, 2.5, 4.5, 0], 120, [90, 0, 20, 0, -2, 45, 75, 40, 6]),
    'Susto e grito': pr('segura os gritos sem abaixar a fala normal', [-3, 1, -4, 1.5, 1, -2], 90, [75, 20, 0, 0, -8, 35, 55, 50, 4]),
  },
  Podcast: {
    Podcast: pr('cheia, próxima e com volume parecido o tempo todo', [-3, 2, -3, 0, 2.5, 1], 80, [70, 35, 25, 0, -3, 25, 50, 45, 5]),
    Conversa: pr('leve, quase sem parecer tratada', [-1, 3, -1.5, 0, .5, 1], 70, [50, 30, 0, 0, -3, 0, 25, 30, 4]),
    'Voz de rádio': pr('grave e firme, estilo locutor', [0, 4, -4, 0, 3, 1.5], 70, [75, 65, 30, 0, -3, 30, 80, 60, 5]),
    Narração: pr('clara e calma, para vídeos e audiolivros', [-3, 1.5, -2.5, .5, 2, 1], 75, [80, 20, 30, 0, -3, 35, 45, 60, 4]),
  },
  Live: {
    Live: pr('volume firme para falar horas com o jogo ou a música tocando', [-3, 1.5, -3, 1, 3, 1], 85, [75, 25, 25, 0, -3, 35, 80, 50, 5]),
    'Só conversando': pr('voz quente e próxima', [-1, 3.5, -2, -.5, 1, 0], 75, [70, 55, 10, 0, -3, 25, 60, 45, 4]),
    Energia: pr('brilhante e animada', [-4, 0, -3, 1, 4, 2.5], 95, [75, 15, 40, 0, -3, 30, 85, 65, 6]),
    'Quarto barulhento': pr('ventilador, rua ou umidificador por perto', [-5, 0, -2, 1, 2, -2], 110, [100, 10, 0, 0, -3, 40, 40, 30, 5]),
  },
  Música: {
    Canto: pr('natural, para voz e violão', [-3, 0, -2, 0, 2, 2], 80, [30, 10, 25, 0, -3, 0, 40, 45, 3]),
    Funk: pr('autotune forte, bem na cara', [-6, 2, -3, 1, 3, 2.5], 90, [60, 40, 50, 95, -2, 0, 75, 60, 5]),
    Trap: pr('autotune médio e brilho', [-6, 0, -4, 0, 3, 4], 100, [60, 15, 50, 80, -2, 0, 80, 70, 5]),
    Rap: pr('seca, forte e na frente da batida', [-5, 1, -4, 1.5, 3.5, 1.5], 90, [60, 30, 30, 0, -2, 20, 85, 65, 5]),
  },
  Natural: {
    Natural: pr('a sua voz, só mais limpa', [-6, 1.5, -2, 0, 1.5, 0], 75, [60, 20, 20, 0, -3, 0, 40, 0, 4]),
    Reunião: pr('fácil de entender no Meet, no Zoom e no Discord', [-6, -1, -3, 1.5, 3, 0], 100, [90, 0, 15, 0, -3, 40, 60, 40, 5]),
    Suave: pr('para voz fina ou microfone que chia', [-2, 2.5, -1, 0, -2, -2.5], 75, [65, 40, 0, 0, -3, 20, 45, 70, 4]),
    'Do vídeo': video,
  },
};
// tirar eco, em %: na música fica desligado, porque ele atrasa um pouco o som para quem se escuta
const ECO = { Gameplay: 50, Podcast: 50, Live: 50, Música: 0, Natural: 30, Conversa: 30, Reunião: 55, 'Quarto barulhento': 65, 'Do vídeo': 0 };
for (const [a, l] of Object.entries(ABAS)) for (const [n, p] of Object.entries(l)) { const v = ECO[n] ?? ECO[a]; p.s.fx.eco = { on: v > 0, v: v || 30 }; }
// ajustes guardados por versões antigas não têm os efeitos novos
const completa = s => {
  const n = JSON.parse(JSON.stringify(ABAS.Natural.Natural.s)), t = { ...n, hpOn: false, puff: false, ...s, fx: {} }; if (!Array.isArray(t.eq) || t.eq.length !== 6) t.eq = n.eq;
  for (const k in n.fx) t.fx[k] = Number.isFinite(s?.fx?.[k]?.v) ? s.fx[k] : { ...n.fx[k], on: false }; t.hp ||= 80; return t;
};
const achaPreset = n => { for (const [aba, l] of Object.entries(ABAS)) if (l[n]) return { aba, ...l[n] }; };
