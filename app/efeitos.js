// Efeitos de voz escritos do zero. Ordem: ruído, eco, equalizador, anti-puff, ganho automático, saturação, S suave, autotune, compressor, portão, ganho, limitador.
const db = x => 20 * Math.log10(Math.max(x, 1e-9));
const lin = d => Math.pow(10, d / 20);

const N = 1024, HOP = 256, BINS = N / 2 + 1;
class Eco {                   // tira o eco do quarto: em cada faixa, calcula o rastro que o som de instantes atrás deixou e o abaixa
  constructor(sr) {
    const t = f => Float32Array.from({ length: N / 2 }, (_, i) => f(2 * Math.PI * i / N));
    this.win = Float32Array.from({ length: N }, (_, i) => Math.sqrt(.5 - .5 * Math.cos(2 * Math.PI * i / N))); this.cos = t(Math.cos); this.sin = t(Math.sin);
    for (const k of ['inb', 'out', 're', 'im']) this[k] = new Float32Array(N); for (const k of ['P', 'tmp', 'rastro']) this[k] = new Float32Array(BINS); this.g = new Float32Array(BINS).fill(1);
    this.hist = Array.from({ length: 8 }, () => new Float32Array(BINS)); this.n = 0; this.pos = 0; this.cai = Math.exp(-13.8 * HOP / (.5 * sr));   // eco que some em 0,5 s
  }
  fft(re, im) {
    for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let len = 2; len <= N; len <<= 1) for (let i = 0, h = len >> 1, st = N / len; i < N; i += len) for (let k = 0; k < h; k++) {
      const c = this.cos[k * st], s = -this.sin[k * st], a = i + k, b = a + h, xr = re[b] * c - im[b] * s, xi = re[b] * s + im[b] * c; re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
    }
  }
  quadro(v) {
    const { re, im, win, P, g, tmp, rastro } = this, velho = this.hist[this.n++ % 8], forca = .6 * Math.sqrt(v), piso = lin(-14 * v);
    for (let i = 0; i < N; i++) { re[i] = this.inb[i] * win[i]; im[i] = 0; } this.fft(re, im);
    for (let k = 0; k < BINS; k++) {
      const p = re[k] * re[k] + im[k] * im[k]; P[k] = .55 * P[k] + .45 * p; rastro[k] = rastro[k] * this.cai + (1 - this.cai) * velho[k]; velho[k] = p;
      tmp[k] = Math.max(piso, Math.sqrt(Math.max(0, 1 - forca * rastro[k] / (P[k] + 1e-12))));
    }
    for (let k = 0; k < BINS; k++) { const al = .25 * tmp[Math.max(0, k - 1)] + .5 * tmp[k] + .25 * tmp[Math.min(BINS - 1, k + 1)]; g[k] += (al - g[k]) * (al > g[k] ? .85 : .4); re[k] *= g[k]; im[k] *= g[k]; if (k && k < N / 2) { re[N - k] = re[k]; im[N - k] = -im[k]; } }
    for (let i = 0; i < N; i++) im[i] = -im[i]; this.fft(re, im); this.out.copyWithin(0, HOP); this.out.fill(0, N - HOP); for (let i = 0; i < N; i++) this.out[i] += re[i] / N * win[i] * .5;
  }
  zera() { for (const k of ['inb', 'out', 'P', 'rastro']) this[k].fill(0); for (const h of this.hist) h.fill(0); this.g.fill(1); this.pos = this.n = 0; }
  run(x, v) { this.inb[N - HOP + this.pos] = x; const y = this.out[this.pos]; if (++this.pos === HOP) { this.pos = 0; this.quadro(v); this.inb.copyWithin(0, HOP); } return y; }
}

class Ruido extends AudioWorkletProcessor {   // separa a voz do ruído com a rede neural RNNoise, antes dos outros efeitos
  constructor(o) {
    super(); this.p = o.processorOptions.p; this.vivo = true;
    this.port.onmessage = e => { if (e.data === 'fim') this.vivo = false; else this.p = e.data; };
    const w = new WebAssembly.Instance(o.processorOptions.modulo, { env: { __assert_fail() { throw new Error('rnnoise'); }, emscripten_resize_heap: () => 0 }, wasi_snapshot_preview1: { fd_write: () => 0 } }).exports;
    w.emscripten_stack_init(); w.__wasm_call_ctors(); this.w = w; this.st = w.rnnoise_create(0); this.a = w.malloc(1920); this.b = w.malloc(1920);
    this.pos = 0; this.out = new Float32Array(480); this.seco = new Float32Array(1440); this.sp = 0; this.m = this.p.on ? lin(-.3 * this.p.v) : 1;
    this.h = this.p.on ? 1 : 0; this.quente = 0; this.en = 0; this.alto = 0;   // h: mistura para ligar sem estalo; alto: tempo de grito
    this.ent = 0; this.n = 0; this.eco = new Eco(sampleRate);
    this.em = this.eq = this.p.eco ? 1 : 0; this.ev = 0;   // eco: mistura de 0 a 1, para ligar e desligar sem estalo
  }
  process(inp, outp) {
    if (!this.vivo) { this.w = this.out = this.seco = null; return false; }   // solta a memória
    const x = inp[0][0], out = outp[0][0], alvo = lin(-.3 * this.p.v), on = this.p.on; let e = new Float32Array(this.w.memory.buffer, this.a, 480);
    for (let i = 0; i < out.length; i++) {
      const v = x ? x[i] : 0; let y = v;
      const s = this.seco[this.sp]; this.seco[this.sp] = v; this.sp = (this.sp + 1) % 1440;
      if (on || this.h > 0) {  // mistura um pouco do som original, atrasado igual, para a voz ficar natural; no grito, passa o original
        e[this.pos] = v * 32768; this.en += v * v; this.m += this.alto > 0 ? (1 - this.m) * .005 : (alvo - this.m) * .0005;
        const t = this.out[this.pos] * (1 - this.m) + s * this.m;
        this.h = Math.max(0, Math.min(1, this.h + (on && (this.h > 0 || this.quente >= 1920) ? 1 : -1) / 960)); y = v + (t - v) * this.h; this.quente++;
        if (++this.pos === 480) { this.pos = 0; this.alto = this.en > 48 ? 15 : this.alto - 1; this.en = 0; this.w.rnnoise_process_frame(this.st, this.b, this.a); const r = new Float32Array(this.w.memory.buffer, this.b, 480); for (let k = 0; k < 480; k++) this.out[k] = r[k] / 32768; e = new Float32Array(this.w.memory.buffer, this.a, 480); }
      } else this.quente = 0;
      if (this.p.eco) this.ev = this.p.eco / 100;
      if (this.p.eco || this.em > 0) {
        if (!this.eq++) this.eco.zera(); const z = this.eco.run(y, this.ev);
        if (!this.p.eco) this.em = Math.max(0, this.em - 1 / 480); else if (this.eq > 2048) this.em = Math.min(1, this.em + 1 / 480); y += (z - y) * this.em;
      } else this.eq = 0;
      out[i] = y; if (Math.abs(v) > this.ent) this.ent = Math.abs(v);
    }
    if ((this.n += out.length) >= 1536) { this.port.postMessage({ ent: this.ent }); this.n = this.ent = 0; }
    return this.vivo;
  }
}

class Autotune {              // acha a nota da voz e a puxa para a nota mais próxima da escala
  constructor(sr) {
    this.sr = sr; this.b = new Float32Array(8192); this.w = 0; this.d = 300; this.d2 = 0; this.xf = 0; this.xn = 1;
    this.r = 1; this.T = sr / 150; this.corr = 0;  this.nota = -1;
    this.dec = new Float32Array(512); this.dn = 0; this.acc = 0; this.ac = 0; this.conta = 0; this.lp = 0; this.y = new Float32Array(180);
  }
  le(d) {
    const p = this.w - d + 8192, i = Math.floor(p), t = p - i, b = this.b;
    const a = b[(i - 1) & 8191], c = b[i & 8191], e = b[(i + 1) & 8191], f = b[(i + 2) & 8191];
    return c + .5 * t * (e - a + t * (2 * a - 5 * c + 4 * e - f + t * (3 * (c - e) + f - a)));
  }
  acha() {                    // método YIN em 12 kHz, de 70 a 600 Hz
    const x = this.dec, y = this.y, s = this.dn, W = 180, sr = this.sr / 4; let en = 0, soma = 0;
    for (let i = 0; i < W; i++) en += x[(s - 1 - i) & 511] ** 2;
    if (en / W < 1e-5) return 0;
    let ach = 0; y[0] = 1;
    for (let l = 1; l < 180; l++) {
      let d = 0; for (let i = 0; i < W; i++) { const q = x[(s - 1 - i) & 511] - x[(s - 1 - i - l) & 511]; d += q * q; }
      soma += d; y[l] = d * l / (soma + 1e-12);
      if (l > 21 && y[l - 1] < .18 && y[l] >= y[l - 1]) { ach = l - 1; break; }
    }
    if (!ach) return 0;
    const a = y[ach - 1], b = y[ach], c = y[ach + 1], q = a - 2 * b + c;
    return sr / (ach + (q > 0 ? .5 * (a - c) / q : 0));
  }
  run(v, p) {
    this.b[this.w] = v; this.lp += (v - this.lp) * .35; this.acc += this.lp;
    if (++this.ac === 4) { this.dec[this.dn] = this.acc / 4; this.dn = (this.dn + 1) & 511; this.acc = this.ac = 0; }
    if (++this.conta >= 128) {
      this.conta = 0; const f = this.acha(); let c = 0;
      if (f) {
        const m = 69 + 12 * Math.log2(f / 440); let melhor = 99, n = 0;
        for (let k = Math.floor(m) - 3; k <= m + 4; k++) if (p.escala[((k - p.tom) % 12 + 12) % 12]) { const d = Math.abs(k - m) - (k === this.nota ? .25 : 0); if (d < melhor) { melhor = d; n = k; } }
        this.nota = n; this.T = this.sr / f; c = (n - m) * Math.min(1, p.v / 60);
      } else this.nota = -1;
      const ms = 1 + (100 - p.v) * .4; this.corr += (c - this.corr) * (1 - Math.exp(-128000 / (ms * this.sr))); this.r = 2 ** (this.corr / 12);
    }
    let o = this.le(this.d);
    if (this.xf > 0) { const t = this.xf / this.xn; o = o * (1 - t) + this.le(this.d2) * t; this.xf--; this.d2 += 1 - this.r; }
    else if (this.d < 260 || this.d > 280 + 2 * this.T) { this.d2 = this.d; this.d += this.d < 260 ? this.T : -this.T; this.xn = this.xf = Math.min(256, Math.round(this.T)); }
    this.d += 1 - this.r; this.w = (this.w + 1) & 8191; return o;
  }
}

class Efeitos extends AudioWorkletProcessor {
  constructor(o) {
    super();
    this.p = o.processorOptions;
    this.vivo = true; this.port.onmessage = e => { if (e.data === 'fim') this.vivo = false; else this.p = e.data; };
    this.tune = new Autotune(sampleRate); this.h = new Float64Array(8); this.eh = 0; this.ef = 0; this.eg = 1;
    const w = 2 * Math.PI * 4000 / sampleRate, al = Math.sin(w) / 1.414, a0 = 1 + al, cw = Math.cos(w);
    this.hc = [-2 * cw / a0, (1 - al) / a0, (1 + cw) / 2 / a0, (1 - cw) / 2 / a0];
    this.dv = new Divide(150, sampleRate); this.pg = 1; this.pe = 0; this.fala = .01; this.nf = 2400; this.ae = 0; this.ag = 0; this.ap = -120; this.am = -99; this.st = 0; this.gr = 0; this.gc = 0; this.pm = this.p.puff ? 1 : 0; this.tm = this.p.tune.on ? 1 : 0;
    this.rms = 0; this.cg = 0; this.env = 0; this.gg = 0; this.hold = 0; this.aberto = false;
    this.L = Math.round(sampleRate * 0.002);
    this.dl = new Float32Array(this.L); this.mn = new Float32Array(this.L).fill(1); this.av = new Float32Array(this.L).fill(1);
    this.li = 0; this.lr = 1; this.gan = 1; this.n = 0; this.pico = 0;
  }
  process(inp, outp) {
    const x = inp[0][0], out = outp[0][0], p = this.p, sr = sampleRate, L = this.L;
    const co = ms => 1 - Math.exp(-1000 / (Math.max(ms, 0.05) * sr));
    const sat = p.sat.on ? p.sat.v * 0.4 : 0;
    const c = p.comp, cR = co(5), cA = co(c.att), cS = co(c.rel);
    const g = p.gate, gA = co(g.att), gS = co(g.rel / 3), eD = co(20);
    const abre = lin(g.thr), fecha = lin(g.thr - 4), chao = lin(-g.range);
    const alvoG = p.gain.on ? lin(p.gain.v) : 1, teto = lin(p.lim.v), lS = co(80), sG = co(20);
    const cE = co(8), cA1 = co(1), pisoS = lin(-.15 * p.esse.v), cP = co(30), cF = co(1500), cG = co(200), cG2 = co(20), passo = 4 / sr;
    for (let i = 0; i < out.length; i++) {
      let v = x ? x[i] : 0;
      // anti-puff: abaixa o sopro do P e do B, que é grave e muito mais forte que a fala
      this.dv.run(v); this.pm = p.puff ? Math.min(1, this.pm + 1 / 480) : Math.max(0, this.pm - 1 / 480);
      if (this.pm > 0) {
        const { lo, hi } = this.dv, l = Math.abs(lo), h = Math.abs(hi); this.pe = l > this.pe ? this.pe + (l - this.pe) * cA1 : this.pe + (l - this.pe) * cP;
        if (h > .0015) this.fala += (h - this.fala) * Math.max(cF, 1 / ++this.nf); const lim = this.fala * 3.5, t = this.pe > lim ? Math.max(.08, lim / this.pe) : 1; this.pg += (t - this.pg) * (t < this.pg ? cA1 : cP); v += (lo * this.pg + hi - v) * this.pm;
      }
      // ganho automático: leva a fala devagar para -20 dB e para de mexer nas pausas
      if (p.auto) {
        this.ae += (v * v - this.ae) * cG; const n = 10 * Math.log10(this.ae + 1e-12);
        this.ap = Math.max(n, this.ap - 12 / sr); this.am = Math.max(p.auto - 6, Math.min(n, this.am + .4 / sr)); if (n > this.am + 6 && n > this.ap - 5) { const d = Math.max(-15, Math.min(15, -20 - n)) - this.ag; this.ag += Math.max(-passo * 2, Math.min(passo, d * passo)); }
      } else if (this.ag) this.ag *= .9995;
      if (this.ag) v *= lin(this.ag);
      this.st += (sat - this.st) * sG; if (this.st > .001) v = Math.tanh(v * this.st) / this.st;
      // S suave: abaixa só o agudo quando ele domina a fala
      {
        const [a1, a2, bh, bl] = this.hc, z = this.h; let hf = v, lo = v;   // divide em 4 kHz sem buraco no meio
        for (let j = 0; j < 8; j += 2) {
          const alto = j < 4, x0 = alto ? hf : lo, b = alto ? bh : bl, y0 = b * x0 + z[j];
          z[j] = (alto ? -2 : 2) * b * x0 - a1 * y0 + z[j + 1]; z[j + 1] = b * x0 - a2 * y0; if (alto) hf = y0; else lo = y0;
        }
        this.eh += (Math.abs(hf) - this.eh) * cE; this.ef += (Math.abs(v) - this.ef) * cE;
        const q = this.eh / (this.ef + 1e-6), t = p.esse.on && q > .35 && this.ef > .001 ? Math.max(pisoS, (.35 / q) ** (1 + p.esse.v / 50)) : 1;
        this.eg += (t - this.eg) * (t < this.eg ? cA1 : cE); v = lo + hf * this.eg;
      }
      this.tm = p.tune.on ? Math.min(1, this.tm + 1 / 480) : Math.max(0, this.tm - 1 / 480);
      if (this.tm > 0) v += (this.tune.run(v, p.tune) - v) * this.tm; else { const t = this.tune; t.b[t.w] = v; t.w = (t.w + 1) & 8191; }
      // compressor
      this.rms += (v * v - this.rms) * cR;
      let red = 0;
      if (c.on) {
        const over = 10 * Math.log10(this.rms + 1e-12) - c.thr, k = c.knee, sl = 1 / c.ratio - 1;
        if (k > 0 && Math.abs(over) < k / 2) red = sl * (over + k / 2) ** 2 / (2 * k);
        else if (over > 0) red = sl * over;
      }
      this.cg += (red - this.cg) * (red < this.cg ? cA : cS);
      v *= lin(this.cg);
      // portão
      const a = Math.abs(v); this.env = a > this.env ? a : this.env + (a - this.env) * eD;
      if (this.env >= abre) { this.aberto = true; this.hold = 0.08 * sr; }
      else if (this.env < fecha && --this.hold <= 0) this.aberto = false;
      const ag = !g.on || this.aberto ? 1 : chao;
      this.gg += (ag - this.gg) * (ag > this.gg ? gA : gS);
      v *= this.gg;
      this.gan += (alvoG - this.gan) * sG; v *= this.gan;
      // anti-grito: abaixa o grito inteiro pelo volume médio, e o limitador cuida só dos picos
      this.gr += (v * v - this.gr) * cG2; const passou = p.lim.medio ? Math.min(0, p.lim.v - 9 - 10 * Math.log10(this.gr + 1e-12)) : 0;
      this.gc += (passou - this.gc) * (passou < this.gc ? cR : cG); if (this.gc < -.001) v *= lin(this.gc);
      // limitador com antecipação de 2 ms: a saída nunca passa do teto
      const li = this.li, ab = Math.abs(v);
      this.mn[li] = p.lim.on && ab > teto ? teto / ab : 1;
      let m = 1; for (let k = 0; k < L; k++) if (this.mn[k] < m) m = this.mn[k];
      this.lr = Math.min(m, this.lr + (1 - this.lr) * lS);
      this.av[li] = this.lr;
      let s = 0; for (let k = 0; k < L; k++) s += this.av[k];
      this.dl[li] = v;
      this.li = (li + 1) % L;
      v = this.dl[this.li] * s / L;
      out[i] = v; if (Math.abs(v) > this.pico) this.pico = Math.abs(v);
    }
    if ((this.n += out.length) >= 1536) {
      this.port.postMessage({ sai: this.pico });
      this.n = this.pico = 0;
    }
    return this.vivo;
  }
}

class Divide {                // separa grave e agudo sem buraco no meio
  constructor(fc, sr) { const w = 2 * Math.PI * fc / sr, al = Math.sin(w) / 1.414, a0 = 1 + al, c = Math.cos(w); this.c = [-2 * c / a0, (1 - al) / a0, (1 + c) / 2 / a0, (1 - c) / 2 / a0]; this.z = new Float64Array(8); this.lo = this.hi = 0; }
  run(v) {
    const [a1, a2, bh, bl] = this.c, z = this.z; this.hi = this.lo = v;
    for (let j = 0; j < 8; j += 2) { const alto = j < 4, x = alto ? this.hi : this.lo, b = alto ? bh : bl, y = b * x + z[j]; z[j] = (alto ? -2 : 2) * b * x - a1 * y + z[j + 1]; z[j + 1] = b * x - a2 * y; if (alto) this.hi = y; else this.lo = y; }
  }
}

class Captura extends AudioWorkletProcessor {   // grava o microfone sem compactar
  constructor() { super(); this.vivo = true; this.port.onmessage = () => this.vivo = false; }
  process(inp) { if (inp[0][0] && this.vivo) this.port.postMessage(inp[0][0].slice()); return this.vivo; }
}
registerProcessor('ruido', Ruido);
registerProcessor('efeitos', Efeitos);
registerProcessor('captura', Captura);
