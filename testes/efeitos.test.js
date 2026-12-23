const fs=require('fs'),R={};global.sampleRate=48000;global.AudioWorkletProcessor=class{constructor(){this.port={postMessage(){}}}};global.registerProcessor=(n,c)=>R[n]=c;
(0,eval)(fs.readFileSync(process.argv[2],'utf8'));
const off=()=>({sat:{on:0,v:0},nr:{on:0,v:0},rv:{on:0,v:0},comp:{on:0,thr:-20,ratio:2,att:5,rel:100,knee:1},gate:{on:0,thr:-33,att:3,rel:300,range:80},gain:{on:0,v:0},lim:{on:0,v:-3},esse:{on:0,v:50},tune:{on:0,v:100,tom:9,escala:[1,0,1,1,0,1,0,1,1,0,1,0]}});
const run=(x,mod)=>{const p=off();mod(p);const e=new R.efeitos({processorOptions:p}),o=new Float32Array(x.length);for(let i=0;i+128<=x.length;i+=128){const b=new Float32Array(128);e.process([[x.subarray(i,i+128)]],[[b]]);o.set(b,i)}return o};
const rms=(x,a,b)=>{let s=0;for(let i=a*48000|0;i<b*48000;i++)s+=x[i]*x[i];return 10*Math.log10(s/((b-a)*48000)+1e-20)};
const peak=x=>20*Math.log10(x.reduce((m,v)=>Math.max(m,Math.abs(v)),0));
const mk=(s,f)=>Float32Array.from({length:s*48000},(_,i)=>f(i/48000));
const sin=a=>mk(3,t=>a*Math.sin(2*Math.PI*440*t));const f=n=>n.toFixed(2);
let x=sin(.5),y=run(x,()=>{});console.log('neutro muda nível (0):',f(rms(y,1,2)-rms(x,1,2)));
y=run(x,p=>{p.nr={on:1,v:0}});let e=0;for(let i=48000;i<96000;i++)e=Math.max(e,Math.abs(y[i+1024+95-0]-x[i]));
let best=9,bl=0;for(let d=900;d<1300;d++){let m=0;for(let i=48000;i<49000;i++)m=Math.max(m,Math.abs(y[i+d]-x[i]));if(m<best){best=m;bl=d}}console.log('limpeza 0% reconstrói: erro',best.toExponential(1),'atraso',bl);
y=run(x,p=>{p.comp={on:1,thr:-15.5,ratio:2,att:70,rel:100,knee:1}});console.log('compressor: esperado',f((-15.5-rms(x,1,2))/2),'medido',f(rms(y,2,3)-rms(x,2,3)));
y=run(sin(.9),p=>{p.gain={on:1,v:20};p.lim.on=1});console.log('limitador pico (<=-3):',f(peak(y)));
y=run(mk(3,t=>(t%.3<.01?1:.05)*(Math.random()*2-1)),p=>{p.gain={on:1,v:20};p.lim.on=1});console.log('limitador em estalos:',f(peak(y)));
x=mk(4,t=>(t<2?.3:.005)*Math.sin(2*Math.PI*300*t));y=run(x,p=>{p.gate.on=1});console.log('portão: aberto',f(rms(y,1,2)-rms(x,1,2)),'fechado',f(rms(y,3,4)-rms(x,3,4)));
// "voz" em sílabas + ventilador 13 dB abaixo
const nz=mk(12,()=>(Math.random()*2-1));let l=0;for(let i=0;i<nz.length;i++){l+=.1*(nz[i]-l);nz[i]=l}
const vz=mk(12,t=>{if(t%3<1)return 0;const e=Math.max(0,Math.sin(2*Math.PI*3*t));let s=0;for(let h=1;h<15;h++)s+=Math.sin(2*Math.PI*130*h*t)/h;return .15*e*s});
const k=10**((rms(vz,7,9)-13-rms(nz,7,9))/20);x=nz.map((n,i)=>n*k+vz[i]);
for(const v of[10,30,60,100]){y=run(x,p=>{p.nr={on:1,v}});console.log('ruído',v+'%: ventilador',f(rms(y,9.2,9.9)-rms(x,9.2,9.9)),'voz',f(rms(y,7,9)-rms(x,7,9)))}
let t0=Date.now();run(x,p=>{p.nr={on:1,v:10};p.rv={on:1,v:1};p.comp.on=p.gate.on=p.lim.on=1;p.sat={on:1,v:1}});console.log('12 s processados em',Date.now()-t0,'ms');
const f0=(x,a,n=9600)=>{let b=0,bl=0;const s=a*48000|0;const L=[];for(let l=70;l<700;l++){let d=0,p=0;for(let i=0;i<n;i+=2){d+=x[s+i]*x[s+i+l];p+=x[s+i+l]**2+x[s+i]**2}L[l]=2*d/p}const m=Math.max(...L.filter(v=>v!==undefined));for(let l=71;l<699;l++)if(L[l]>m*.97&&L[l]>=L[l-1]&&L[l]>=L[l+1]){const q=L[l-1]-2*L[l]+L[l+1];return 48000/(l+.5*(L[l-1]-L[l+1])/q)}};
const saw=f=>{let ph=0;return mk(3,t=>{ph+=f(t)/48000;let s=0;for(let h=1;h<10;h++)s+=Math.sin(2*Math.PI*h*ph)/h;return .15*s})};
const cents=(a,b)=>f(1200*Math.log2(a/b));
for(const [e,a]of[[110*1.02,110],[225,220],[250,246.94],[340,349.23]]){x=saw(()=>e);y=run(x,p=>p.tune.on=1);console.log('autotune',f(e),'->',f(f0(y,2)),'erro em cents',cents(f0(y,2),a),'nível',f(rms(y,1,2.9)-rms(x,1,2.9)))}
x=saw(t=>220*2**(.5/12*Math.sin(2*Math.PI*1.5*t)));y=run(x,p=>p.tune.on=1);const v2=(z)=>{const r=[];for(let t=.8;t<2.7;t+=.05)r.push(1200*Math.log2(f0(z,t,2400)/220));return f(Math.max(...r)-Math.min(...r))};console.log('variação da nota em cents: antes',v2(x),'depois',v2(y));
let mj=0;for(let i=48000;i<130000;i++)mj=Math.max(mj,Math.abs(y[i]-y[i-1]));let mx=0;for(let i=48000;i<130000;i++)mx=Math.max(mx,Math.abs(x[i]-x[i-1]));console.log('maior salto entre amostras: antes',f(mx),'depois',f(mj));
x=mk(2,t=>.2*Math.sin(2*Math.PI*7000*t));y=run(x,p=>p.esse.on=1);console.log('S suave: 7 kHz',f(rms(y,1,2)-rms(x,1,2)));x=mk(2,t=>.2*Math.sin(2*Math.PI*300*t));y=run(x,p=>p.esse.on=1);console.log('S suave: 300 Hz',f(rms(y,1,2)-rms(x,1,2)));
x=saw(()=>200);t0=Date.now();run(x,p=>p.tune.on=1);console.log('autotune: 3 s em',Date.now()-t0,'ms');
