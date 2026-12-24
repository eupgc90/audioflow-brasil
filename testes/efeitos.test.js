const fs=require('fs'),R={};global.sampleRate=48000;global.AudioWorkletProcessor=class{constructor(){this.port={postMessage(){}}}};global.registerProcessor=(n,c)=>R[n]=c;
(0,eval)(fs.readFileSync(process.argv[2],'utf8'));
const off=()=>({sat:{on:0,v:0},comp:{on:0,thr:-20,ratio:2,att:5,rel:100,knee:1},gate:{on:0,thr:-33,att:3,rel:300,range:80},gain:{on:0,v:0},lim:{on:0,v:-3},esse:{on:0,v:50},tune:{on:0,v:100,tom:9,escala:[1,0,1,1,0,1,0,1,1,0,1,0]}});
const run=(x,mod)=>{const p=off();mod(p);const e=new R.efeitos({processorOptions:p}),o=new Float32Array(x.length);for(let i=0;i+128<=x.length;i+=128){const b=new Float32Array(128);e.process([[x.subarray(i,i+128)]],[[b]]);o.set(b,i)}return o};
const rms=(x,a,b)=>{let s=0;for(let i=a*48000|0;i<b*48000;i++)s+=x[i]*x[i];return 10*Math.log10(s/((b-a)*48000)+1e-20)};
const peak=x=>20*Math.log10(x.reduce((m,v)=>Math.max(m,Math.abs(v)),0));
const mk=(s,f)=>Float32Array.from({length:s*48000},(_,i)=>f(i/48000));
const sin=a=>mk(3,t=>a*Math.sin(2*Math.PI*440*t));const f=n=>n.toFixed(2);
let falhas=0;const ok=(nome,v,min,max)=>{if(!(v>=min&&v<=max)){falhas++;console.log('FALHOU:',nome,f(v),'fora de',min,'a',max)}};
let x=sin(.5),y=run(x,()=>{});console.log('neutro muda nível (0):',f(rms(y,1,2)-rms(x,1,2)));
y=run(x,p=>{p.comp={on:1,thr:-15.5,ratio:2,att:70,rel:100,knee:1}});console.log('compressor: esperado',f((-15.5-rms(x,1,2))/2),'medido',f(rms(y,2,3)-rms(x,2,3)));
y=run(sin(.9),p=>{p.gain={on:1,v:20};p.lim.on=1});console.log('limitador pico (<=-3):',f(peak(y)));
y=run(mk(3,t=>(t%.3<.01?1:.05)*(Math.random()*2-1)),p=>{p.gain={on:1,v:20};p.lim.on=1});console.log('limitador em estalos:',f(peak(y)));
x=mk(4,t=>(t<2?.3:.005)*Math.sin(2*Math.PI*300*t));y=run(x,p=>{p.gate.on=1});console.log('portão: aberto',f(rms(y,1,2)-rms(x,1,2)),'fechado',f(rms(y,3,4)-rms(x,3,4)));
// "voz" em sílabas + ventilador 13 dB abaixo
const nz=mk(12,()=>(Math.random()*2-1));let l=0;for(let i=0;i<nz.length;i++){l+=.1*(nz[i]-l);nz[i]=l}
const vz=mk(12,t=>{if(t%3<1)return 0;const e=Math.max(0,Math.sin(2*Math.PI*3*t));let s=0;for(let h=1;h<15;h++)s+=Math.sin(2*Math.PI*130*h*t)/h;return .15*e*s});
const k=10**((rms(vz,7,9)-13-rms(nz,7,9))/20);x=nz.map((n,i)=>n*k+vz[i]);
const modulo=new WebAssembly.Module(fs.readFileSync(require('path').join(require('path').dirname(process.argv[2]),'rnnoise.wasm')));
for(const v of[0,30,60,100]){const e=new R.ruido({processorOptions:{modulo,p:{on:true,v}}}),o=new Float32Array(x.length);for(let i=0;i+128<=x.length;i+=128){const b=new Float32Array(128);e.process([[x.subarray(i,i+128)]],[[b]]);o.set(b,i)}console.log('ruído',v+'%: ventilador nas pausas',f(rms(o,9.3,9.9)-rms(x,9.3,9.9)),'dB')}
const f0=(x,a,n=9600)=>{let b=0,bl=0;const s=a*48000|0;const L=[];for(let l=70;l<700;l++){let d=0,p=0;for(let i=0;i<n;i+=2){d+=x[s+i]*x[s+i+l];p+=x[s+i+l]**2+x[s+i]**2}L[l]=2*d/p}const m=Math.max(...L.filter(v=>v!==undefined));for(let l=71;l<699;l++)if(L[l]>m*.97&&L[l]>=L[l-1]&&L[l]>=L[l+1]){const q=L[l-1]-2*L[l]+L[l+1];return 48000/(l+.5*(L[l-1]-L[l+1])/q)}};
const saw=f=>{let ph=0;return mk(3,t=>{ph+=f(t)/48000;let s=0;for(let h=1;h<10;h++)s+=Math.sin(2*Math.PI*h*ph)/h;return .15*s})};
const cents=(a,b)=>f(1200*Math.log2(a/b));
for(const [e,a]of[[110*1.02,110],[225,220],[250,246.94],[340,349.23]]){x=saw(()=>e);y=run(x,p=>p.tune.on=1);console.log('autotune',f(e),'->',f(f0(y,2)),'erro em cents',cents(f0(y,2),a),'nível',f(rms(y,1,2.9)-rms(x,1,2.9)))}
x=saw(t=>220*2**(.5/12*Math.sin(2*Math.PI*1.5*t)));y=run(x,p=>p.tune.on=1);const v2=(z)=>{const r=[];for(let t=.8;t<2.7;t+=.05)r.push(1200*Math.log2(f0(z,t,2400)/220));return f(Math.max(...r)-Math.min(...r))};console.log('variação da nota em cents: antes',v2(x),'depois',v2(y));
let mj=0;for(let i=48000;i<130000;i++)mj=Math.max(mj,Math.abs(y[i]-y[i-1]));let mx=0;for(let i=48000;i<130000;i++)mx=Math.max(mx,Math.abs(x[i]-x[i-1]));console.log('maior salto entre amostras: antes',f(mx),'depois',f(mj));
x=mk(2,t=>.2*Math.sin(2*Math.PI*7000*t));y=run(x,p=>p.esse.on=1);console.log('S suave: 7 kHz',f(rms(y,1,2)-rms(x,1,2)));x=mk(2,t=>.2*Math.sin(2*Math.PI*300*t));y=run(x,p=>p.esse.on=1);console.log('S suave: 300 Hz',f(rms(y,1,2)-rms(x,1,2)));
x=saw(()=>200);t0=Date.now();run(x,p=>p.tune.on=1);console.log('autotune: 3 s em',Date.now()-t0,'ms');

// eco: fala em sílabas num quarto que ressoa 0,5 s
const quarto=T=>{const L=T*48000|0,r=new Float32Array(L);for(let i=240;i<L;i++)r[i]=(Math.random()*2-1)*Math.exp(-6.9*i/L);let e=0;for(const v of r)e+=v*v;for(let i=0;i<L;i++)r[i]*=.7/Math.sqrt(e);return r};
const ir=quarto(.5),seco=mk(6,t=>{const e=t%.9<.35?1:0;let s=0;for(let h=1;h<20;h++)s+=Math.sin(2*Math.PI*(130+20*Math.sin(t*2))*h*t)/h;return .12*e*s}),mol=new Float32Array(seco.length);
const pares=[];for(let k=0;k<ir.length;k+=7)pares.push([k,ir[k]*Math.sqrt(7)]);for(let i=0;i<mol.length;i++){let s=seco[i];for(const [k,v]of pares)if(i>=k)s+=seco[i-k]*v;mol[i]=s}
const ecoRun=(x,v)=>{const e=new R.ruido({processorOptions:{modulo,p:{on:false,v:0,eco:v}}}),o=new Float32Array(x.length);for(let i=0;i+128<=x.length;i+=128){const b=new Float32Array(128);e.process([[x.subarray(i,i+128)]],[[b]]);o.set(b,i)}return o};
const media=(x,a,b)=>{let s=0,c=0;for(let k=1;k<6;k++){s+=10**(rms(x,k*.9+a,k*.9+b)/10);c++}return 10*Math.log10(s/c)};
for(const v of[20,50,100]){const y=ecoRun(mol,v),z=ecoRun(seco,v),d=1024/48000;console.log('tirar eco',v+'%: rastro depois da palavra',f(media(y,.45+d,.8)-media(mol,.45,.8)),'dB, palavra',f(media(y,.05+d,.33+d)-media(mol,.05,.33)),'dB, voz sem eco perde',f(media(z,.05+d,.33+d)-media(seco,.05,.33)),'dB')}
x=mk(4,t=>{let s=0;for(let h=1;h<15;h++)s+=Math.sin(2*Math.PI*120*h*t)/h;const p=t%1;return .08*s+(t>2&&p>.5&&p<.62?.6*Math.sin(2*Math.PI*55*t)*Math.sin(Math.PI*(p-.5)/.12):0)});y=run(x,p=>p.puff=true);console.log('anti-puff: sopro',f(rms(y,2.5,2.62)-rms(x,2.5,2.62)),'dB, fala',f(rms(y,1.2,1.9)-rms(x,1.2,1.9)),'dB');
for(const a of[.02,.3]){x=mk(12,t=>a*(t<9?1:.002)*Math.sin(2*Math.PI*300*t));y=run(x,p=>p.auto=-55);console.log('ganho automático: entra',f(rms(x,7,8)),'sai',f(rms(y,7,8)),'| pausa muda',f(rms(y,10,11)-rms(x,10,11)-(rms(y,7,8)-rms(x,7,8))),'dB')}

// limites: se algum efeito sair do esperado, o teste falha e o instalador não é gerado
x=sin(.5);ok('neutro',rms(run(x,()=>{}),1,2)-rms(x,1,2),-.05,.05);ok('compressor',rms(run(x,p=>{p.comp={on:1,thr:-15.5,ratio:2,att:70,rel:100,knee:1}}),2,3)-rms(x,2,3),-3.4,-3.1);
ok('limitador',peak(run(sin(.9),p=>{p.gain={on:1,v:20};p.lim.on=1})),-3.2,-2.99);ok('anti-grito',rms(run(sin(.9),p=>{p.lim={on:1,medio:1,v:-6}}),1,2),-16,-14);
ok('S em 7 kHz',(x=mk(2,t=>.2*Math.sin(2*Math.PI*7000*t)),rms(run(x,p=>p.esse.on=1),1,2)-rms(x,1,2)),-12,-5);x=sin(.1);ok('S em 440 Hz',rms(run(x,p=>p.esse.on=1),1,2)-rms(x,1,2),-.1,.1);
{const y=ecoRun(mol,50),d=1024/48000;ok('eco, rastro',media(y,.45+d,.8)-media(mol,.45,.8),-20,-5);ok('eco, palavra',media(y,.05+d,.33+d)-media(mol,.05,.33),-3,.1)}
x=saw(()=>225);ok('autotune',1200*Math.log2(f0(run(x,p=>p.tune.on=1),2)/220),-5,5);
{const e=new R.ruido({processorOptions:{modulo,p:{on:true,v:60}}}),n=mk(4,()=>.02*(Math.random()*2-1)),o=new Float32Array(n.length);for(let i=0;i+128<=n.length;i+=128){const b=new Float32Array(128);e.process([[n.subarray(i,i+128)]],[[b]]);o.set(b,i)}ok('ruído',rms(o,2,4)-rms(n,2,4),-25,-12)}
console.log(falhas?falhas+' teste(s) falharam':'Tudo certo');process.exitCode=falhas?1:0;
