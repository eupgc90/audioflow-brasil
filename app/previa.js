'use strict';
// Calcula a gravação tratada fora da tela, com os mesmos efeitos do som ao vivo.
const tipos = {}; self.sampleRate = 48000;
self.AudioWorkletProcessor = class { constructor() { this.port = { postMessage() {} }; } }; self.registerProcessor = (n, c) => tipos[n] = c;
importScripts('efeitos.js');
onmessage = ({ data: { id, tipo, som, ganho = 1, op } }) => {
  try {
    const p = new tipos[tipo]({ processorOptions: op }), o = new Float32Array(som.length), a = new Float32Array(128), b = new Float32Array(128);
    for (let i = 0; i < som.length; i += 128) { a.fill(0); for (let k = 0; k < 128 && i + k < som.length; k++) a[k] = som[i + k] * ganho; p.process([[a]], [[b]]); o.set(b.subarray(0, Math.min(128, som.length - i)), i); }
    postMessage({ id, som: o }, [o.buffer]);
  } catch (e) { postMessage({ id, erro: String(e) }); }
};
