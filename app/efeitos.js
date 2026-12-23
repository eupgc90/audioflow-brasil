// Efeitos de voz escritos do zero. Ordem: saturação, ruído/eco, S suave, autotune, compressor, portão, ganho, limitador.
const db = x => 20 * Math.log10(Math.max(x, 1e-9));
const lin = d => Math.pow(10, d / 20);
const N = 1024, HOP = 256, BINS = N / 2 + 1;

class Limpeza {               // redução de ruído e de eco por espectro
  constructor(sr) {
    this.win = Float32Array.from({ length: N }, (_, i) => Math.sqrt(0.5 - 0.5 * Math.cos(2 * Math.PI * i / N)));
    this.cos = Float32Array.from({ length: N / 2 }, (_, i) => Math.cos(2 * Math.PI * i / N));
    this.sin = Float32Array.from({ length: N / 2 }, (_, i) => Math.sin(2 * Math.PI * i / N));
    this.inb = new Float32Array(N); this.out = new Float32Array(N);
    this.re = new Float32Array(N); this.im = new Float32Array(N);
    this.P = new Float32Array(BINS); this.noise = new Float32Array(BINS); this.g = new Float32Array(BINS).fill(1);
    this.late = new Float32Array(BINS); this.tmp = new Float32Array(BINS);
    this.hist = Array.from({ length: 10 }, () => new Float32Array(BINS));
    this.pos = 0; this.frames = 0; this.decay = Math.exp(-13.8 * HOP / (0.4 * sr));
  }
  fft(re, im) {
    for (let i = 1, j = 0; i < N; i++) {
      let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b;
      if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
    }
    for (let len = 2; len <= N; len <<= 1) {
      const h = len >> 1, st = N / len;
      for (let i = 0; i < N; i += len) for (let k = 0; k < h; k++) {
        const c = this.cos[k * st], s = -this.sin[k * st], a = i + k, b = a + h;
        const xr = re[b] * c - im[b] * s, xi = re[b] * s + im[b] * c;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
      }
    }
  }
  frame(nr, rv) {
    const { re, im, win, P, noise, g, tmp, late } = this;
    for (let i = 0; i < N; i++) { re[i] = this.inb[i] * win[i]; im[i] = 0; }
    this.fft(re, im);
    let energy = 0;
    const old = this.hist[this.frames % 10];
    const nFloor = lin(-30 * nr), rFloor = lin(-24 * rv);
    for (let k = 0; k < BINS; k++) {
      const p = re[k] * re[k] + im[k] * im[k]; energy += p;
      P[k] = 0.8 * P[k] + 0.2 * p;
      late[k] = late[k] * this.decay + (1 - this.decay) * old[k]; old[k] = p;
    }
    if (energy > 1e-7) {
      this.frames++;
      for (let k = 0; k < BINS; k++) {
        if (this.frames < 25) noise[k] = noise[k] ? Math.min(noise[k] * 1.05, P[k]) : P[k];
        else if (P[k] < noise[k]) noise[k] = 0.9 * noise[k] + 0.1 * P[k];
        else noise[k] *= 1.003;
        const gn = Math.max(nFloor, Math.sqrt(Math.max(0, 1 - 3 * noise[k] / (P[k] + 1e-12))));
        const gr = Math.max(rFloor, Math.sqrt(Math.max(0, 1 - 0.7 * late[k] / (P[k] + 1e-12))));
        tmp[k] = gn * gr;
      }
      for (let k = 0; k < BINS; k++) {
        const a = tmp[Math.max(0, k - 1)], c = tmp[Math.min(BINS - 1, k + 1)];
        const alvo = 0.25 * a + 0.5 * tmp[k] + 0.25 * c;
        g[k] += (alvo - g[k]) * (alvo > g[k] ? 0.7 : 0.25);
      }
    }
    for (let k = 0; k < BINS; k++) {
      re[k] *= g[k]; im[k] *= g[k];
      if (k && k < N / 2) { re[N - k] = re[k]; im[N - k] = -im[k]; }
    }
    for (let i = 0; i < N; i++) im[i] = -im[i];
    this.fft(re, im);
    this.out.copyWithin(0, HOP); this.out.fill(0, N - HOP);
    for (let i = 0; i < N; i++) this.out[i] += re[i] / N * win[i] * 0.5;
  }
  run(x, nr, rv) {
    this.inb[N - HOP + this.pos] = x;
    const y = this.out[this.pos];
    if (++this.pos === HOP) { this.pos = 0; this.frame(nr, rv); this.inb.copyWithin(0, HOP); }
    return y;
  }
}

class Autotune {              // acha a nota da voz e a puxa para a nota mais próxima da escala
  constructor(sr) {
    this.sr = sr; this.b = new Float32Array(8192); this.w = 0; this.d = 300; this.d2 = 0; this.xf = 0; this.xn = 1;
    this.r = 1; this.T = sr / 150; this.corr = 0; this.f0 = 0; this.alvo = 0; this.nota = -1;
    this.dec = new Float32Array(512); this.dn = 0; this.acc = 0; this.ac = 0; this.conta = 0; this.lp = 0; this.y = new Float32Array(180);
  }
  le(d) {
    const p = this.w - d + 8192, i = Math.floor(p), t = p - i, b = this.b;
    const a = b[(i - 1) & 8191], c = b[i & 8191], e = b[(i + 1) & 8191], f = b[(i + 2) & 8191];
    return c + .5 * t * (e - a + t * (2 * a - 5 * c + 4 * e - f + t * (3 * (c - e) + f - a)));
  }
  acha() {                    // método YIN em 12 kHz, de 70 a 600 Hz
    const x = this.dec, y = this.y, s = this.dn, W = 330, sr = this.sr / 4; let en = 0, soma = 0;
    for (let i = 0; i < W; i++) en += x[(s + i) & 511] ** 2;
    if (en / W < 1e-5) return 0;
    let ach = 0; y[0] = 1;
    for (let l = 1; l < 180; l++) {
      let d = 0; for (let i = 0; i < W; i++) { const q = x[(s + i) & 511] - x[(s + i + l) & 511]; d += q * q; }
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
    if (++this.conta >= 256) {
      this.conta = 0; const f = this.acha(); this.f0 = f; let c = 0;
      if (f) {
        const m = 69 + 12 * Math.log2(f / 440); let melhor = 99, n = 0;
        for (let k = Math.floor(m) - 3; k <= m + 4; k++) if (p.escala[((k - p.tom) % 12 + 12) % 12]) { const d = Math.abs(k - m) - (k === this.nota ? .25 : 0); if (d < melhor) { melhor = d; n = k; } }
        this.nota = n; this.T = this.sr / f; this.alvo = 440 * 2 ** ((n - 69) / 12); c = (n - m) * Math.min(1, p.v / 60);
      } else { this.nota = -1; this.alvo = 0; }
      const ms = 1 + (100 - p.v) * 1.5; this.corr += (c - this.corr) * (1 - Math.exp(-256000 / (ms * this.sr))); this.r = 2 ** (this.corr / 12);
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
    this.port.onmessage = e => { this.p = e.data; };
    this.limpa = new Limpeza(sampleRate);
    this.tune = new Autotune(sampleRate); this.h = new Float64Array(8); this.antes = 0; this.eh = 0; this.ef = 0; this.eg = 1;
    const w = 2 * Math.PI * 5000 / sampleRate, al = Math.sin(w) / 1.414, a0 = 1 + al, cw = Math.cos(w);
    this.hc = [-2 * cw / a0, (1 - al) / a0, (1 + cw) / 2 / a0, (1 - cw) / 2 / a0];
    this.nv = { ent: 0, limpo: 0, comp: 0, ess: 1 };
    this.rms = 0; this.cg = 0; this.env = 0; this.gg = 0; this.hold = 0; this.aberto = false;
    this.L = Math.round(sampleRate * 0.002);
    this.dl = new Float32Array(this.L); this.mn = new Float32Array(this.L).fill(1); this.av = new Float32Array(this.L).fill(1);
    this.li = 0; this.lr = 1; this.gan = 1; this.n = 0; this.pico = 0; this.minComp = 0; this.antes = 0;
  }
  process(inp, outp) {
    const x = inp[0][0], out = outp[0][0], p = this.p, sr = sampleRate, L = this.L;
    const co = ms => 1 - Math.exp(-1000 / (Math.max(ms, 0.05) * sr));
    const sat = p.sat.on ? p.sat.v * 0.4 : 0, limpar = p.nr.on || p.rv.on;
    const nr = p.nr.on ? p.nr.v / 100 : 0, rv = p.rv.on ? p.rv.v / 100 : 0;
    const c = p.comp, cR = co(5), cA = co(c.att), cS = co(c.rel);
    const g = p.gate, gA = co(g.att), gS = co(g.rel / 3), eD = co(20);
    const abre = lin(g.thr), fecha = lin(g.thr - 4), chao = lin(-g.range);
    const alvoG = p.gain.on ? lin(p.gain.v) : 1, teto = lin(p.lim.v), lS = co(80), sG = co(20);
    const nv = this.nv, cE = co(8), cA1 = co(1), pisoS = lin(-.15 * p.esse.v);
    for (let i = 0; i < out.length; i++) {
      let v = x ? x[i] : 0;
      if (Math.abs(v) > nv.ent) nv.ent = Math.abs(v);
      if (sat > 0) v = Math.tanh(v * sat) / sat;
      if (limpar) v = this.limpa.run(v, nr, rv);
      if (Math.abs(v) > nv.limpo) nv.limpo = Math.abs(v);
      // S suave: abaixa só o agudo quando ele domina a fala
      if (p.esse.on) {
        const [a1, a2, bh, bl] = this.hc, z = this.h; let hf = v, lo = v;   // divide em 5 kHz sem buraco no meio
        for (let j = 0; j < 8; j += 2) {
          const alto = j < 4, x0 = alto ? hf : lo, b = alto ? bh : bl, y0 = b * x0 + z[j];
          z[j] = (alto ? -2 : 2) * b * x0 - a1 * y0 + z[j + 1]; z[j + 1] = b * x0 - a2 * y0; if (alto) hf = y0; else lo = y0;
        }
        this.eh += (Math.abs(hf) - this.eh) * cE; this.ef += (Math.abs(v) - this.ef) * cE;
        const q = this.eh / (this.ef + 1e-6), t = q > .35 && this.ef > .001 ? Math.max(pisoS, .35 / q) : 1;
        this.eg += (t - this.eg) * (t < this.eg ? cA1 : cE); v = lo + hf * this.eg; if (this.eg < nv.ess) nv.ess = this.eg;
      }
      if (p.tune.on) v = this.tune.run(v, p.tune);
      // compressor
      this.rms += (v * v - this.rms) * cR;
      let red = 0;
      if (c.on) {
        const over = 10 * Math.log10(this.rms + 1e-12) - c.thr, k = c.knee, sl = 1 / c.ratio - 1;
        if (k > 0 && Math.abs(over) < k / 2) red = sl * (over + k / 2) ** 2 / (2 * k);
        else if (over > 0) red = sl * over;
      }
      this.cg += (red - this.cg) * (red < this.cg ? cA : cS);
      if (this.cg < this.minComp) this.minComp = this.cg;
      v *= lin(this.cg);
      if (Math.abs(v) > nv.comp) nv.comp = Math.abs(v);
      // portão
      const a = Math.abs(v); this.env = a > this.env ? a : this.env + (a - this.env) * eD;
      if (this.env >= abre) { this.aberto = true; this.hold = 0.08 * sr; }
      else if (this.env < fecha && --this.hold <= 0) this.aberto = false;
      const ag = !g.on || this.aberto ? 1 : chao;
      this.gg += (ag - this.gg) * (ag > this.gg ? gA : gS);
      v *= this.gg;
      this.gan += (alvoG - this.gan) * sG; v *= this.gan;
      // limitador com antecipação de 2 ms: a saída nunca passa do teto
      const li = this.li, ab = Math.abs(v);
      if (ab > this.antes) this.antes = ab;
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
      this.port.postMessage({ ...nv, sai: this.pico, antes: this.antes, red: this.minComp, aberto: this.aberto, f0: p.tune.on ? this.tune.f0 : 0, alvo: this.tune.alvo });
      this.n = 0; this.pico = this.antes = this.minComp = 0; nv.ent = nv.limpo = nv.comp = 0; nv.ess = 1;
    }
    return true;
  }
}

class Captura extends AudioWorkletProcessor {   // grava o microfone sem compactar
  process(inp) { if (inp[0][0]) this.port.postMessage(inp[0][0].slice()); return true; }
}
registerProcessor('efeitos', Efeitos);
registerProcessor('captura', Captura);
