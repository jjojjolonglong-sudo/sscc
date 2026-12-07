/* sscc 스와치 도구 — 헤어 .package의 스와치(CASP)를 읽고, EA 24색과 맞춰 보고, 빼기·색 태그 고치기·빈 색 채우기(시험) 후 새 .package로 다시 씀.
   브라우저와 Node(시험용) 둘 다에서 돌아가게 바깥 것에 기대지 않음. */
(function(G){
'use strict';
const T={CASP:0x034AEECB,RLE2:0x3453CF95,RLES:0xBA856C78,DST:0x00B2D882,LRLE:0x2BC04EDF,GEOM:0x015A1849,THUMB:0x3C1AF1F2,THUMB2:0x5B282D45,THUMB3:0x9C925813};
const IMG=new Set([T.RLE2,T.RLES,T.DST,T.LRLE]);
const HAIRCOLOR_CAT=75;
/* EA 헤어 24색: 색 태그(분류 75) 값, 스와치 색(ARGB), 이름 — 실제 EA 기준 CC 여러 개에서 확인한 값 */
const EA=[
 [2528,0xff0e0e10,'NeutralBlack','내추럴 블랙'],[131,0xff111111,'Black','블랙'],[133,0xff3a251d,'DarkBrown','다크 브라운'],[2529,0xff3d2a24,'WarmBrown','웜 브라운'],
 [132,0xff604733,'Brown','브라운'],[2530,0xff6f5544,'LightBrown','라이트 브라운'],[136,0xffac3832,'Red','레드'],[896,0xffac5333,'Auburn','오번'],
 [135,0xffc8762e,'Orange','오렌지'],[2531,0xffa18056,'NeutralBlonde','내추럴 블론드'],[2532,0xffbaa17f,'LightBlonde','라이트 블론드'],[94,0xffd1b350,'Blonde','블론드'],
 [900,0xffd5a96c,'DirtyBlonde','더티 블론드'],[96,0xfffff2c8,'Platinum','플래티넘'],[2533,0xffc5c0ba,'WhiteBlonde','화이트 블론드'],[905,0xffe3e4e4,'White','화이트'],
 [134,0xffabaeb6,'Gray','그레이'],[897,0xff525252,'BlackSaltAndPepper','블랙 희끗'],[898,0xff78644b,'BrownSaltAndPepper','브라운 희끗'],[903,0xffca9dca,'PurplePastel','파스텔 퍼플'],
 [902,0xffeb5fae,'HotPink','핫핑크'],[899,0xff2742b0,'DarkBlue','다크 블루'],[904,0xff32d4b9,'Turquoise','터콰이즈'],[901,0xff21bb3b,'Green','그린']
].map(([tag,argb,en,ko],i)=>({tag,argb:argb>>>0,en,ko,i}));
/* EA 색마다 '실제 텍스처'의 평균 Lab (EA 스와치를 쓴 CC 16개쯤에서 잰 가운데값) — 칠할 때 목표로 씀 */
const EA_TEX={NeutralBlack:[8.8,0.1,0],Black:[6.8,0.6,-3.9],DarkBrown:[10.6,6.1,6.2],WarmBrown:[20,9,7.3],Brown:[19.6,12.4,23.3],LightBrown:[25.5,6.5,12.8],Red:[20.8,38,23.9],Auburn:[22.1,30.7,25.4],
 Orange:[29.3,33.5,34.8],NeutralBlonde:[43.6,7.2,25.4],LightBlonde:[59.1,5.3,20],Blonde:[50.6,12,47.4],DirtyBlonde:[55.2,11.7,25.3],Platinum:[67.1,-0.6,23.5],WhiteBlonde:[62.9,2.2,8.1],White:[60.5,2,-7.5],
 Gray:[45.6,-0.3,-0.3],BlackSaltAndPepper:[18.3,0,-3.1],BrownSaltAndPepper:[23.5,5.7,14.8],PurplePastel:[49.2,30.8,-9.3],HotPink:[49.7,59,9.4],DarkBlue:[24.9,16.2,-44.4],Turquoise:[45.3,-23.1,-11.6],Green:[36,-25.4,13.4]};
EA.forEach(e=>e.tex=EA_TEX[e.en]);
const EA_BY_TAG=Object.fromEntries(EA.map(e=>[e.tag,e]));
const rgbOf=a=>[(a>>16)&255,(a>>8)&255,a&255];
const hex=a=>'#'+((a>>>0)&0xffffff).toString(16).padStart(6,'0');
const eaByColor=a=>{const[r,g,b]=rgbOf(a);let best=null,bd=99;for(const e of EA){const[R,Gg,B]=rgbOf(e.argb);const d=Math.max(Math.abs(r-R),Math.abs(g-Gg),Math.abs(b-B));if(d<bd){bd=d;best=e}}return bd<=3?best:null};

/* ---------- DBPF ---------- */
function readPkg(buf){const u=new Uint8Array(buf),d=new DataView(buf);
  if(d.getUint32(0,true)!==0x46504244)throw new Error('DBPF 아님');
  const cnt=d.getUint32(36,true),ip=d.getUint32(64,true)||d.getUint32(40,true);let p=ip;const fl=d.getUint32(p,true);p+=4;const cst={};
  for(let i=0;i<3;i++)if(fl>>i&1){cst[i]=d.getUint32(p,true);p+=4}
  const es=[];
  for(let n=0;n<cnt;n++){const f=[];for(let i=0;i<3;i++){if(i in cst)f.push(cst[i]);else{f.push(d.getUint32(p,true));p+=4}}
    const il=d.getUint32(p,true),off=d.getUint32(p+4,true),fs=d.getUint32(p+8,true),ms=d.getUint32(p+12,true),cp=d.getUint16(p+16,true),cm=d.getUint16(p+18,true);p+=20;
    es.push({t:f[0]>>>0,g:f[1]>>>0,i:(BigInt(f[2]>>>0)<<32n)|BigInt(il>>>0),off,fs:fs&0x7fffffff,ms,cp,cm})}
  return{u,d,es,header:u.slice(0,96),use64:!!d.getUint32(64,true)}}
function refpack(b){const big=b[0]&0x80,n=big?4:3;let size=0;for(let i=0;i<n;i++)size=size*256+b[2+i];
  const o=new Uint8Array(size);let p=2+n,q=0;
  while(p<b.length){const c0=b[p];let pl,cl=0,off=0;
    if(c0<0x80){const c1=b[p+1];p+=2;pl=c0&3;cl=((c0>>2)&7)+3;off=((c0&0x60)<<3)+c1+1}
    else if(c0<0xc0){const c1=b[p+1],c2=b[p+2];p+=3;pl=c1>>6;cl=(c0&0x3f)+4;off=((c1&0x3f)<<8)+c2+1}
    else if(c0<0xe0){const c1=b[p+1],c2=b[p+2],c3=b[p+3];p+=4;pl=c0&3;cl=((c0&0x0c)<<6)+c3+5;off=((c0&0x10)<<12)+(c1<<8)+c2+1}
    else if(c0<0xfc){p+=1;pl=((c0&0x1f)<<2)+4}
    else{p+=1;pl=c0&3;for(let i=0;i<pl;i++)o[q++]=b[p++];break}
    for(let i=0;i<pl;i++)o[q++]=b[p++];
    for(let i=0;i<cl;i++){o[q]=o[q-off];q++}}
  return o}
async function inflate(raw){const s=new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate'));return new Uint8Array(await new Response(s).arrayBuffer())}
async function deflate(raw){const s=new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'));return new Uint8Array(await new Response(s).arrayBuffer())}
async function getData(P,e){const raw=P.u.subarray(e.off,e.off+e.fs);if(e.cp===0x5a42)return inflate(raw);if(e.cp===0xffff)return refpack(raw);return raw}
const key=(t,g,i)=>t.toString(16)+':'+g.toString(16)+':'+i.toString(16);

/* ---------- CASP ---------- */
function rd(b){const d=new DataView(b.buffer,b.byteOffset,b.byteLength);let p=0;return{
  get p(){return p},set p(v){p=v},u8(){return b[p++]},u16(){const v=d.getUint16(p,true);p+=2;return v},u32(){const v=d.getUint32(p,true);p+=4;return v},
  i32(){const v=d.getInt32(p,true);p+=4;return v},u64(){const v=d.getBigUint64(p,true);p+=8;return v},f32(){const v=d.getFloat32(p,true);p+=4;return v},skip(n){p+=n}}}
function tailAt(b,q,v,tgio,tgi,tx,z){const r=rd(b);r.p=q;const o={};
  o.naked=r.u8();o.parent=r.u8();o.sortLayer=r.i32();const lc=r.u8();if((!lc&&!z)||lc>8)return null;const lods=[];
  for(let i=0;i<lc;i++){if(r.p+7>tgio)return null;const lv=r.u8();r.skip(4);const na=r.u8();if(na>8)return null;r.skip(12*na);const nk=r.u8();if(nk>16)return null;const ks=[];for(let k=0;k<nk;k++)ks.push(r.u8());lods.push({lv,ks})}
  const ns=r.u8();r.skip(ns);o.diffuse=r.u8();o.shadow=r.u8();o.comp=r.u8();o.regmap=r.u8();const no=r.u8();r.skip(5*no);o.normal=r.u8();o.spec=r.u8();
  if(v>=0x1B)r.skip(4);if(v>=0x1E)o.emis=r.u8();if(v>=42)r.skip(1);r.skip(tx);
  if(r.p!==tgio)return null;const n=tgi.length;
  const all=[...lods.flatMap(l=>l.ks),o.diffuse,o.shadow,o.regmap,o.normal,o.spec];if(all.some(k=>k>=n))return null;
  if(lc&&(!lods[0].ks.length||tgi[lods[0].ks[0]].t!==T.GEOM))return null;
  if(!lc&&(o.diffuse>=n||!tgi[o.diffuse]||!tgi[o.diffuse].t))return null;
  o.lods=lods;return o}
function parseCASP(b){const r=rd(b),o={};const v=o.ver=r.u32();o.tgio=r.u32()+8;const pc=r.u32();if(pc)throw new Error('presets');
  {let n=0,s=0;for(;;){const c=r.u8();n|=(c&127)<<s;s+=7;if(c<128)break}let nm='';for(let i=0;i+1<n;i+=2)nm+=String.fromCharCode(b[r.p+i]<<8|b[r.p+i+1]);r.skip(n);o.name=nm}
  {const dv=new DataView(b.buffer,b.byteOffset,b.byteLength);o.sortP=dv.getFloat32(r.p,true);o.sort2=dv.getUint16(r.p+4,true)}r.skip(4+2+4+4);o.pfPos=r.p;o.pf=b[r.p];r.skip(1);if(v>=39){o.pf2=b[r.p];r.skip(1)}else o.pf2=null;r.skip(8);if(v>=41)r.skip(8);r.skip(v>=36?8:4);if(v>=50)r.skip(2);if(v>=51)r.skip(12);
  o.tagCountPos=r.p;const tc=r.u32();o.tagSize=v>=37?6:4;o.tags=[];
  for(let i=0;i<tc;i++){const pos=r.p,c=r.u16(),val=v>=37?r.u32():r.u16();o.tags.push({c,v:val,pos})}
  r.skip(12);if(v>=43)r.skip(4);r.skip(1);o.bodyPos=r.p;o.body=r.u32();o.bodySub=r.i32();o.ag=r.u32();if(v>=0x20)o.species=r.u32();
  if(v>=34)r.skip(12);else{const u=r.u8();if(u>0)r.skip(1)}
  o.colPos=r.p;const nc=r.u8();o.colors=[];for(let i=0;i<nc;i++)o.colors.push(r.u32()>>>0);
  r.skip(2);if(v>=28)r.skip(8);if(v>=30){const n=r.u8();if(n>0)r.skip(12)}if(v>=31)r.skip(4);if(v>=38)r.skip(8);if(v>=39)r.skip(8);
  const optpos=r.p;
  const t=rd(b);t.p=o.tgio;const nt=t.u8();o.tgi=[];for(let i=0;i<nt;i++){const ins=t.u64(),g=t.u32()>>>0,ty=t.u32()>>>0;o.tgi.push({i:ins,g,t:ty})}
  let tail=null;
  const guess=v>=46?53:0,txs=v>=52?[2,1,0,3]:v>=49?[1,2,0,3]:[0,1,2,3];
  for(const tx of txs){tail=tailAt(b,optpos+guess,v,o.tgio,o.tgi,tx);if(tail)break}
  if(!tail)outer:for(const tx of txs)for(let q=optpos;q<o.tgio-14;q++){tail=tailAt(b,q,v,o.tgio,o.tgi,tx);if(tail)break outer}
  /* 모양 없는 CASP(메이크업 등, LOD 0개)는 마지막에만 시도 */
  if(!tail)for(const tx of txs){tail=tailAt(b,optpos+guess,v,o.tgio,o.tgi,tx,1);if(tail)break}
  if(!tail)outer2:for(const tx of txs)for(let q=optpos;q<o.tgio-14;q++){tail=tailAt(b,q,v,o.tgio,o.tgi,tx,1);if(tail)break outer2}
  if(!tail)throw new Error('CASP 뒷부분을 못 읽음 (판 '+v+')');
  Object.assign(o,tail);o.hairTags=o.tags.filter(x=>x.c===HAIRCOLOR_CAT);return o}

/* ---------- RLE2 텍스처 → DXT5 블록 → RGBA ---------- */
function rle2Info(d){const v=new DataView(d.buffer,d.byteOffset,d.byteLength);if(v.getUint32(4,true)!==0x32454C52)return null;
  const w=v.getUint16(8,true),h=v.getUint16(10,true),mc=v.getUint16(12,true);const M=[];let p=16;
  for(let i=0;i<mc;i++){M.push([0,1,2,3,4].map(k=>v.getInt32(p+4*k,true)));p+=20}
  M.push([M[0][1],M[0][2],M[0][3],M[0][4],d.length]);return{w,h,mc,M}}
function rle2Blocks(d,info,mip){const v=new DataView(d.buffer,d.byteOffset,d.byteLength);let[cmd,o2,o3,o0,o1]=info.M[mip];const end=info.M[mip+1][0];
  const w=Math.max(1,info.w>>mip),h=Math.max(1,info.h>>mip),nb=Math.ceil(w/4)*Math.ceil(h/4),out=new Uint8Array(nb*16);let q=0;
  while(cmd<end&&q<out.length){const c=v.getUint16(cmd,true);cmd+=2;const op=c&3,n=c>>2;
    for(let k=0;k<n&&q<out.length;k++){
      if(op===0){out.fill(0,q,q+8);out[q+8]=255;out[q+9]=255;out[q+10]=255;out[q+11]=255;out.fill(0,q+12,q+16)}
      else if(op===1){out.set(d.subarray(o0,o0+2),q);out.set(d.subarray(o1,o1+6),q+2);out.set(d.subarray(o2,o2+4),q+8);out.set(d.subarray(o3,o3+4),q+12);o0+=2;o1+=6;o2+=4;o3+=4}
      else if(op===2){out[q]=255;out[q+1]=255;out.fill(0,q+2,q+8);out.set(d.subarray(o2,o2+4),q+8);out.set(d.subarray(o3,o3+4),q+12);o2+=4;o3+=4}
      q+=16}}
  return{w,h,blocks:out}}
const c565=v=>[((v>>11)&31)*255/31|0,((v>>5)&63)*255/63|0,(v&31)*255/31|0];
function dxt5(w,h,b){const img=new Uint8ClampedArray(w*h*4),bw=Math.ceil(w/4),bh=Math.ceil(h/4);let p=0;
  for(let by=0;by<bh;by++)for(let bx=0;bx<bw;bx++,p+=16){
    const a0=b[p],a1=b[p+1];let ab=0n;for(let i=5;i>=0;i--)ab=(ab<<8n)|BigInt(b[p+2+i]);
    const al=a0>a1?[a0,a1,...[1,2,3,4,5,6].map(i=>((7-i)*a0+i*a1)/7|0)]:[a0,a1,...[1,2,3,4].map(i=>((5-i)*a0+i*a1)/5|0),0,255];
    const k0=b[p+8]|b[p+9]<<8,k1=b[p+10]|b[p+11]<<8,ci=(b[p+12]|b[p+13]<<8|b[p+14]<<16|b[p+15]<<24)>>>0;
    const r0=c565(k0),r1=c565(k1),cl=[r0,r1,r0.map((x,j)=>(2*x+r1[j])/3|0),r0.map((x,j)=>(x+2*r1[j])/3|0)];
    for(let i=0;i<16;i++){const x=bx*4+(i&3),y=by*4+(i>>2);if(x>=w||y>=h)continue;const q=(y*w+x)*4,c=cl[(ci>>(2*i))&3];
      img[q]=c[0];img[q+1]=c[1];img[q+2]=c[2];img[q+3]=al[Number((ab>>BigInt(3*i))&7n)]}}
  return img}
/* 미리보기: 폭이 maxW 이하인 가장 큰 밉으로 → {w,h,rgba,avg} */
function rle2Preview(d,maxW=128){const info=rle2Info(d);if(!info)return null;let mip=0;while(mip<info.mc-1&&(info.w>>mip)>maxW)mip++;
  const{w,h,blocks}=rle2Blocks(d,info,mip),rgba=dxt5(w,h,blocks);let r=0,g=0,b=0,n=0;
  for(let i=0;i<rgba.length;i+=4)if(rgba[i+3]>160){r+=rgba[i];g+=rgba[i+1];b+=rgba[i+2];n++}
  return{w,h,rgba,avg:n?[r/n|0,g/n|0,b/n|0]:null,cover:n/(w*h)}}

/* ---------- 색 바꾸기 (Lab) ---------- */
const s2l=c=>{c/=255;return c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4)},l2s=c=>{c=c<=.0031308?12.92*c:1.055*Math.pow(c,1/2.4)-.055;return Math.max(0,Math.min(255,Math.round(c*255)))};
function lab([r,g,b]){r=s2l(r);g=s2l(g);b=s2l(b);let x=(r*.4124+g*.3576+b*.1805)/.95047,y=r*.2126+g*.7152+b*.0722,z=(r*.0193+g*.1192+b*.9505)/1.08883;
  const f=t=>t>.008856?Math.cbrt(t):7.787*t+16/116;x=f(x);y=f(y);z=f(z);return[116*y-16,500*(x-y),200*(y-z)]}
function rgb([L,a,bb]){let y=(L+16)/116,x=a/500+y,z=y-bb/200;const f=t=>t*t*t>.008856?t*t*t:(t-16/116)/7.787;x=f(x)*.95047;y=f(y);z=f(z)*1.08883;
  return[l2s(x*3.2406+y*-1.5372+z*-.4986),l2s(x*-.9689+y*1.8758+z*.0415),l2s(x*.0557+y*-.204+z*1.057)]}
/* 원본 텍스처 평균 Lab(S)에서 목표 평균 Lab(Tt)으로: 밝기는 음영 비율을 지키며 밀고, 색감은 옮기되 회색·흰색 쪽이면 채도를 줄임 */
function mapper(S,Tt){const Cs=Math.hypot(S[1],S[2]),Ct=Math.hypot(Tt[1],Tt[2]);const cr=Math.max(.3,Math.min(1.6,(Ct+4)/(Cs+4)));
  return c=>{const P=lab(c);let L;if(Tt[0]<=S[0])L=P[0]*Tt[0]/Math.max(1,S[0]);else L=100-(100-P[0])*(100-Tt[0])/Math.max(1,100-S[0]);
    const a=Tt[1]+(P[1]-S[1])*cr,bb=Tt[2]+(P[2]-S[2])*cr;return rgb([Math.max(0,Math.min(100,L)),a,bb])}}
const to565=([r,g,b])=>((r*31/255+.5|0)<<11)|((g*63/255+.5|0)<<5)|(b*31/255+.5|0);
/* RLE2의 색 끝점(565) 스트림만 바꿔서 새 텍스처를 만듦 — 모양·투명도·압축 구조는 그대로 */
function recolorRLE2(d,f){const info=rle2Info(d);if(!info)return null;const o=new Uint8Array(d);const v=new DataView(o.buffer);const a=info.M[0][1],z=info.M[0][2];const cache=new Map();
  for(let p=a;p+1<z;p+=2){const k=v.getUint16(p,true);let n=cache.get(k);if(n===undefined){n=to565(f(c565(k)));cache.set(k,n)}v.setUint16(p,n,true)}
  return o}

/* 리컬러: 색조(도)·채도(-100~100)·밝기(-100~100), 색 입히기면 색조를 그 값으로 고정(회색·흰색에도 색이 들어감) — Lab/LCh에서 */
function adjust(o){const h=(o.h||0)*Math.PI/180,sc=1+(o.s||0)/100,l=(o.l||0)/100,cz=!!o.cz,cache=new Map();
  return c=>{const k=(c[0]<<16)|(c[1]<<8)|c[2];let r=cache.get(k);if(r)return r;const[L,a,b]=lab(c);let C=Math.hypot(a,b),H=Math.atan2(b,a);
    if(cz){H=h;C=(C+22)*sc}else{H+=h;C*=sc}C=Math.max(0,C);const L2=l>=0?L+(100-L)*l:L*(1+l);
    r=rgb([Math.max(0,Math.min(100,L2)),C*Math.cos(H),C*Math.sin(H)]);cache.set(k,r);return r}}
/* 텍스처의 평균 Lab (불투명한 곳만) */
function rgbaLab(p){let L=0,a=0,b=0,n=0;for(let k=0;k<p.rgba.length;k+=4)if(p.rgba[k+3]>200){const q=lab([p.rgba[k],p.rgba[k+1],p.rgba[k+2]]);L+=q[0];a+=q[1];b+=q[2];n++}return n?[L/n,a/n,b/n]:null}
async function texLab(A,i){const s=A.sw[i];if(s.tlab!==undefined)return s.tlab;const p=await texPreview(A,i,64);s.tlab=p?rgbaLab(p):null;return s.tlab}
/* 색 태그가 한 가지 값뿐이면 그 값 (같은 값이 여러 번 들어 있어도 하나로 봄), 여러 색이 섞였으면 null */
const oneTag=c=>{const u=[...new Set(c.hairTags.map(t=>t.v))];return u.length===1?u[0]:null};
/* 반대 성별 금지 = parmFlags 0x80, 반대 체형(frame) 금지 = parmFlags2 0x01 (스튜디오 'Restrict opposite gender/frame') */
const lockOf=c=>((c.pf&0x80)?1:0)|((c.pf2!=null&&(c.pf2&1))?2:0);
function setLock(b,c,want){const o=new Uint8Array(b);if(want.g!=null)o[c.pfPos]=want.g?(o[c.pfPos]|0x80):(o[c.pfPos]&0x7f);
  if(want.f!=null&&c.pf2!=null)o[c.pfPos+1]=want.f?(o[c.pfPos+1]|1):(o[c.pfPos+1]&0xfe);return o}
/* ---------- 분석 ---------- */
async function analyze(buf){const P=readPkg(buf);const have=new Map(P.es.map(e=>[key(e.t,e.g,e.i),e]));const sw=[];
  for(const e of P.es){if(e.t!==T.CASP)continue;let c;try{c=parseCASP(await getData(P,e))}catch(er){sw.push({e,err:er.message});continue}
    const dt=c.tgi[c.diffuse],de=dt&&dt.t?(have.get(key(dt.t,dt.g,dt.i))||[T.RLE2,T.LRLE,T.DST].map(t=>have.get(key(t,dt.g,dt.i))).find(Boolean)||null):null;   /* CASP는 RLE2라고 적어 두고 실제는 LRLE로 들어 있는 경우(메이크업 등) */
    const col=c.colors[0]??null,byC=col!=null?eaByColor(col):null,tag=oneTag(c),byT=tag!=null?EA_BY_TAG[tag]:null;
    sw.push({e,c,col,ea:byC,tagEA:byT,tagOK:!!(byC&&byT&&byC.tag===byT.tag),diffuse:dt,diffE:de,ext:!!(dt&&dt.t===T.RLE2&&!de),thumb:P.es.find(x=>(x.t===T.THUMB||x.t===T.THUMB2)&&x.i===e.i)||null})}
  /* 같은 EA 색이 둘 이상이면 첫 번째(태그까지 맞는 것 우선)만 EA로 */
  const seen=new Map();for(const s of sw.filter(s=>s.ea).sort((a,b)=>(b.tagOK-a.tagOK))){if(seen.has(s.ea.tag))s.dup=true;else seen.set(s.ea.tag,s)}
  const body=sw.find(s=>s.c)?.c.body??0;
  return{P,sw,body,eaHave:seen,missing:EA.filter(e=>!seen.has(e.tag)),ext:sw.some(s=>s.ext)}}
/* 스캔용 가벼운 요약: 파일 전체 대신 색인과 CASP만 읽음 */
async function quick(file){const h=new DataView(await file.slice(0,96).arrayBuffer());if(h.getUint32(0,true)!==0x46504244)return null;
  const ip=h.getUint32(64,true)||h.getUint32(40,true),isz=h.getUint32(44,true);const ib=await file.slice(ip,ip+isz).arrayBuffer();
  const fake=new Uint8Array(96+isz);fake.set(new Uint8Array(await file.slice(0,96).arrayBuffer()),0);fake.set(new Uint8Array(ib),96);const fv=new DataView(fake.buffer);fv.setUint32(64,96,true);fv.setUint32(40,96,true);
  const P=readPkg(fake.buffer),have=new Set(P.es.map(e=>key(e.t,e.g,e.i)));const A={sw:[],eaHave:new Map(),ext:false};
  for(const e of P.es){if(e.t!==T.CASP)continue;let c;try{const raw=new Uint8Array(await file.slice(e.off,e.off+e.fs).arrayBuffer());c=parseCASP(e.cp===0x5a42?await inflate(raw):e.cp===0xffff?refpack(raw):raw)}catch(er){A.sw.push({err:1});continue}
    const dt=c.tgi[c.diffuse],col=c.colors[0]??null,byC=col!=null?eaByColor(col):null,tag=oneTag(c),byT=tag!=null?EA_BY_TAG[tag]:null;
    if(dt&&dt.t===T.RLE2&&!have.has(key(dt.t,dt.g,dt.i)))A.ext=true;A.sw.push({c,ea:byC,tagOK:!!(byC&&byT&&byC.tag===byT.tag)})}
  for(const s of A.sw.filter(s=>s.ea).sort((a,b)=>b.tagOK-a.tagOK)){if(A.eaHave.has(s.ea.tag))s.dup=true;else A.eaHave.set(s.ea.tag,s)}
  return summary(A)}
const summary=A=>({v:2,n:A.sw.length,ea:A.eaHave.size,x:A.sw.filter(s=>!s.ea||s.dup).length,bt:A.sw.filter(s=>s.ea&&!s.dup&&!s.tagOK).length,ref:A.ext?1:0});

/* ---------- 고쳐 쓰기 ---------- */
function setTag(b,c,val){/* 색 태그를 val 하나로: 있으면 값만, 없으면 끼워 넣음 */const d=new DataView(b.buffer,b.byteOffset,b.byteLength);
  const h=c.hairTags;if(h.length){const t0=h[0];if(c.ver>=37)d.setUint32(t0.pos+2,val,true);else d.setUint16(t0.pos+2,val,true);if(h.length===1)return b;
    /* 색 태그가 여러 개(제작자가 모든 색을 다 달아 둔 경우)면 첫 번째만 남기고 나머지는 지움 */
    const rm=new Set(h.slice(1).map(t=>t.pos)),sz=c.tagSize,o=new Uint8Array(b.length-sz*rm.size);let q=0;
    for(let p=0;p<b.length;){if(rm.has(p)){p+=sz;continue}o[q++]=b[p++]}
    const v=new DataView(o.buffer);v.setUint32(c.tagCountPos,v.getUint32(c.tagCountPos,true)-rm.size,true);v.setUint32(4,v.getUint32(4,true)-sz*rm.size,true);return o}
  const ins=new Uint8Array(c.tagSize),iv=new DataView(ins.buffer);iv.setUint16(0,HAIRCOLOR_CAT,true);if(c.ver>=37)iv.setUint32(2,val,true);else iv.setUint16(2,val,true);
  const at=c.tagCountPos+4,o=new Uint8Array(b.length+ins.length);o.set(b.subarray(0,at));o.set(ins,at);o.set(b.subarray(at),at+ins.length);
  const v=new DataView(o.buffer);v.setUint32(c.tagCountPos,v.getUint32(c.tagCountPos,true)+1,true);v.setUint32(4,v.getUint32(4,true)+ins.length,true);return o}
function rnd64(){const a=new Uint32Array(2);(G.crypto||require('crypto').webcrypto).getRandomValues(a);return(BigInt((a[0]|0x80000000)>>>0)<<32n)|BigInt(a[1]>>>0)}
/* plan: {drop:Set(swatch index), fixTags:true, fill:[{ea, src:swatch index}]} → 새 .package 바이트 + 기록 */
async function rebuild(A,plan){const P=A.P,keep=A.sw.filter((s,i)=>!plan.drop.has(i)),drop=A.sw.filter((s,i)=>plan.drop.has(i));
  const repl=new Map(),add=[],log={drop:drop.map(s=>name(s)),fixed:[],filled:[],matched:[]};const asg=plan.assign||new Map();
  /* 텍스처를 보고 사용자가 고른 EA 색으로: 스와치 칸 색과 색 태그를 그 EA 색으로 */
  for(const[i,tag]of asg){const s=A.sw[i],ea=EA_BY_TAG[tag];if(!s||!s.c||!ea||plan.drop.has(i))continue;
    let b=new Uint8Array(await getData(P,s.e));if(s.c.colors.length)new DataView(b.buffer,b.byteOffset,b.byteLength).setUint32(s.c.colPos+1,ea.argb,true);b=setTag(b,s.c,ea.tag);
    repl.set(key(s.e.t,s.e.g,s.e.i),b);log.matched.push((s.col!=null?hex(s.col):'?')+' → '+ea.ko)}
  if(plan.fixTags)for(const s of keep)if(s.c&&s.ea&&!s.dup&&!s.tagOK&&!asg.has(A.sw.indexOf(s))){repl.set(key(s.e.t,s.e.g,s.e.i),setTag(new Uint8Array(await getData(P,s.e)),s.c,s.ea.tag));log.fixed.push(s.ea.ko)}
  for(const f of plan.fill||[]){const s=A.sw[f.src];if(!s||!s.c||!s.diffE)continue;
    const S0=await texLab(A,f.src);if(!S0)continue;const tex=await getData(P,s.diffE),nt=recolorRLE2(tex,mapper(S0,f.ea.tex));if(!nt)continue;
    const ti=rnd64(),ci=rnd64();add.push({t:T.RLE2,g:s.diffE.g,i:ti,data:nt});
    let cb=new Uint8Array(await getData(P,s.e));const c=parseCASP(cb);const dv=new DataView(cb.buffer,cb.byteOffset,cb.byteLength);
    if(c.colors.length)dv.setUint32(c.colPos+1,f.ea.argb,true);
    dv.setBigUint64(c.tgio+1+16*c.diffuse,ti,true);
    cb=setTag(cb,c,f.ea.tag);add.push({t:T.CASP,g:s.e.g,i:ci,data:cb,tgi:c.tgi.filter((t,k)=>k!==c.diffuse)});log.filled.push(f.ea.ko)}
  for(const rc of plan.recolor||[]){const s=A.sw[rc.src];if(!s||!s.c||!s.diffE)continue;const f=adjust(rc);
    const nt=recolorRLE2(await getData(P,s.diffE),f);if(!nt)continue;const ti=rnd64(),ci=rnd64();add.push({t:T.RLE2,g:s.diffE.g,i:ti,data:nt});
    let cb=new Uint8Array(await getData(P,s.e));const c=parseCASP(cb);const dv=new DataView(cb.buffer,cb.byteOffset,cb.byteLength);
    let argb=null;if(c.colors.length){const o=c.colors[0]>>>0,n=f([(o>>16)&255,(o>>8)&255,o&255]);argb=((o&0xff000000)|(n[0]<<16)|(n[1]<<8)|n[2])>>>0;dv.setUint32(c.colPos+1,argb,true)}
    dv.setBigUint64(c.tgio+1+16*c.diffuse,ti,true);add.push({t:T.CASP,g:s.e.g,i:ci,data:cb,tgi:c.tgi.filter((t,k)=>k!==c.diffuse)});
    if(rc.thumb&&s.thumb)add.push({t:s.thumb.t,g:s.thumb.g,i:ci,data:rc.thumb});
    (log.recolored=log.recolored||[]).push(`${name(s)} → ${argb!=null?hex(argb):'?'} (색조 ${rc.cz?'입히기 ':''}${rc.h||0}°, 채도 ${rc.s||0}, 밝기 ${rc.l||0})`)}
  if(plan.lock){let n=0;for(const s of keep){if(!s.c)continue;const k=key(s.e.t,s.e.g,s.e.i);const cur=repl.get(k)||new Uint8Array(await getData(P,s.e));const c=parseCASP(cur);
      const nb=setLock(cur,c,plan.lock);if(lockOf(parseCASP(nb))!==lockOf(c)){repl.set(k,nb);n++}}
    for(const a of add)if(a.t===T.CASP){const c=parseCASP(a.data);a.data=setLock(a.data,c,plan.lock)}
    log.lock=n}
  /* 게임 분류(부위, BodyType) 바꾸기: 남는 모든 스와치 CASP의 body 값만 */
  if(plan.body!=null){let n=0,from=new Set();for(const s of keep){if(!s.c)continue;const k=key(s.e.t,s.e.g,s.e.i);const cur=repl.get(k)||new Uint8Array(await getData(P,s.e));const c=parseCASP(cur);
      if(c.body!==plan.body){from.add(c.body);const nb=new Uint8Array(cur);new DataView(nb.buffer).setUint32(c.bodyPos,plan.body,true);repl.set(k,nb);n++}}
    for(const a of add)if(a.t===T.CASP){const c=parseCASP(a.data);new DataView(a.data.buffer,a.data.byteOffset,a.data.byteLength).setUint32(c.bodyPos,plan.body,true)}
    log.body=n;log.bodyFrom=[...from]}
  /* 남는 CASP가 안 쓰는 텍스처·썸네일은 같이 뺌 (뼈대·메시는 그대로) */
  const used=new Set();for(const s of keep)if(s.c)for(const t of s.c.tgi)used.add(key(t.t,t.g,t.i));for(const a of add){if(a.t===T.RLE2)used.add(key(a.t,a.g,a.i));if(a.tgi)for(const t of a.tgi)used.add(key(t.t,t.g,t.i))}
  const dropI=new Set(drop.map(s=>s.e.i)),dropRef=new Set();for(const s of drop)if(s.c)for(const t of s.c.tgi)dropRef.add(key(t.t,t.g,t.i));
  const outE=P.es.filter(e=>{if(e.t===T.CASP)return!dropI.has(e.i);if((e.t===T.THUMB||e.t===T.THUMB2||e.t===T.THUMB3)&&dropI.has(e.i))return false;const k=key(e.t,e.g,e.i);if(IMG.has(e.t)&&dropRef.has(k)&&!used.has(k))return false;return true});
  const parts=[],idx=[];let off=96;
  for(const e of outE){const k=key(e.t,e.g,e.i);let data,cp=e.cp,ms=e.ms,fs;
    if(repl.has(k)){const raw=repl.get(k);ms=raw.length;data=await deflate(raw);cp=0x5a42}else data=P.u.subarray(e.off,e.off+e.fs);fs=data.length;
    parts.push(data);idx.push({t:e.t,g:e.g,i:e.i,off,fs,ms,cp});off+=fs}
  for(const a of add){const z=await deflate(a.data);parts.push(z);idx.push({t:a.t,g:a.g,i:a.i,off,fs:z.length,ms:a.data.length,cp:0x5a42});off+=z.length}
  const ib=new Uint8Array(4+idx.length*32),iv=new DataView(ib.buffer);let p=4;
  for(const x of idx){iv.setUint32(p,x.t,true);iv.setUint32(p+4,x.g,true);iv.setUint32(p+8,Number(x.i>>32n),true);iv.setUint32(p+12,Number(x.i&0xffffffffn),true);
    iv.setUint32(p+16,x.off,true);iv.setUint32(p+20,(x.fs|0x80000000)>>>0,true);iv.setUint32(p+24,x.ms,true);iv.setUint16(p+28,x.cp,true);iv.setUint16(p+30,1,true);p+=32}
  const hd=new Uint8Array(P.header),hv=new DataView(hd.buffer);hv.setUint32(36,idx.length,true);hv.setUint32(44,ib.length,true);
  if(P.use64){hv.setUint32(40,0,true);hv.setUint32(64,off,true);hv.setUint32(68,0,true)}else hv.setUint32(40,off,true);
  const out=new Uint8Array(off+ib.length);out.set(hd,0);let q=96;for(const d of parts){out.set(d,q);q+=d.length}out.set(ib,q);
  return{bytes:out,log,count:{before:A.sw.length,after:keep.length+(plan.fill||[]).length+(plan.recolor||[]).length}}}
const name=s=>s.ea?s.ea.ko+(s.dup?'(중복)':''):s.col!=null?hex(s.col):'?';
/* 빈 EA 색마다 다시 칠할 원본 스와치 고르기: 텍스처가 파일 안에 있는 스와치 중 Lab 거리로 가장 가까운 것 (밝기를 더 중요하게) */
async function pickSource(A,ea){const T0=ea.tex;let best=null,bd=1e9;
  for(let i=0;i<A.sw.length;i++){const s=A.sw[i];if(!s.c||!s.diffE||s.diffE.t!==T.RLE2)continue;const L=await texLab(A,i);if(!L)continue;
    /* 밝기 차이를 더 무겁게, 같은 EA 색 스와치를 조금 우선 */const dd=Math.abs(L[0]-T0[0])*1.6+Math.hypot(L[1]-T0[1],L[2]-T0[2])*(s.ea&&!s.dup?.9:1.1);if(dd<bd){bd=dd;best=i}}
  return best}
/* 미리보기용: 원본 텍스처를 다시 칠한 RGBA */
async function fillPreview(A,src,ea,maxW=96){const s=A.sw[src];const S0=await texLab(A,src);if(!S0)return null;const tex=await getData(A.P,s.diffE);const nt=recolorRLE2(tex,mapper(S0,ea.tex));return rle2Preview(nt,maxW)}
const TXC=new WeakMap();async function texRaw(A,i){let m=TXC.get(A);if(!m){m=new Map();TXC.set(A,m)}if(!m.has(i))m.set(i,await getData(A.P,A.sw[i].diffE));return m.get(i)}
async function recolorPreview(A,i,o,maxW=160){const s=A.sw[i];if(!s||!s.diffE||s.diffE.t!==T.RLE2)return null;const nt=recolorRLE2(await texRaw(A,i),adjust(o));return nt?rle2Preview(nt,maxW):null}
async function texPreview(A,i,maxW=96){const s=A.sw[i];if(!s||!s.diffE||s.diffE.t!==T.RLE2)return null;return rle2Preview(await getData(A.P,s.diffE),maxW)}

/* 실제 텍스처 색(평균 Lab)으로 어느 EA 색인지 추정: 가까운 순 [{ea,d}] */
function guess(L,wL=1.3){if(!L)return[];return EA.map(e=>{const t=e.tex;return{ea:e,d:Math.hypot((L[0]-t[0])*wL,L[1]-t[1],L[2]-t[2])}}).sort((a,b)=>a.d-b.d)}
/* 파일 전체로 맞춰 보기: 한 EA 색은 한 스와치에만 (헝가리안 최소 비용 배정, 안 맞는 건 '없음' 칸) → Map(스와치 번호 → {ea,d}) */
function hungarian(C){const n=C.length,m=C[0].length,INF=1e18,u=new Array(n+1).fill(0),v=new Array(m+1).fill(0),p=new Array(m+1).fill(0),way=new Array(m+1).fill(0);
  for(let i=1;i<=n;i++){p[0]=i;let j0=0;const minv=new Array(m+1).fill(INF),used=new Array(m+1).fill(false);
    do{used[j0]=true;const i0=p[j0];let d=INF,j1=0;for(let j=1;j<=m;j++)if(!used[j]){const cur=C[i0-1][j-1]-u[i0]-v[j];if(cur<minv[j]){minv[j]=cur;way[j]=j0}if(minv[j]<d){d=minv[j];j1=j}}
      for(let j=0;j<=m;j++){if(used[j]){u[p[j]]+=d;v[j]-=d}else minv[j]-=d}j0=j1}while(p[j0]!==0);
    do{const j1=way[j0];p[j0]=p[j1];j0=j1}while(j0)}
  const r=new Array(n).fill(-1);for(let j=1;j<=m;j++)if(p[j])r[p[j]-1]=j-1;return r}
/* 파일마다 텍스처 밝기·색 쏠림이 달라서: 한 번 맞춘 뒤 맞춘 짝들의 평균 차이만큼 보정해 다시 맞춤 */
function assignFit(labs,wL=1,none=22,it=2){let cur=labs,m=assignAll(cur,wL,none);
  for(let k=0;k<it;k++){const pr=[...m].filter(([i,g])=>g.d<none);if(pr.length<4)break;const off=[0,1,2].map(j=>pr.reduce((s,[i,g])=>s+(labs[i][j]-g.ea.tex[j]),0)/pr.length);
    cur=labs.map(L=>L&&[L[0]-off[0],L[1]-off[1],L[2]-off[2]]);m=assignAll(cur,wL,none)}return m}
function assignAll(labs,wL=1,none=22){const idx=labs.map((L,i)=>L?i:-1).filter(i=>i>=0);if(!idx.length)return new Map();
  const C=idx.map(i=>{const g=EA.map(e=>{const t=e.tex,L=labs[i];return Math.hypot((L[0]-t[0])*wL,L[1]-t[1],L[2]-t[2])});return[...g,...idx.map(()=>none)]});
  const r=hungarian(C),out=new Map();idx.forEach((i,k)=>{const j=r[k];if(j>=0&&j<EA.length)out.set(i,{ea:EA[j],d:C[k][j]})});return out}
/* ---- 2판 추정: 평균색만이 아니라 어두운 쪽(10%)·밝은 쪽(90%) 밝기, 밝은 쪽 노란기까지 봄 (블론드끼리 덜 헷갈리게)
   EA 텍스처 399개(사용자 헤어 24개)에서 잰 가운데값, 특징마다 흩어짐(SD)으로 나눠서 비교 */
const FEAT_SD=[4.56,2.25,2.66,5.73,4.63,2.46],FEAT_W=[1,1.5,1,.6,.6,.7];
const EA_FEAT={NeutralBlack:[8.4,0.0,-0.0,4.7,12.3,0.5],Black:[6.2,0.6,-3.9,3.2,12.5,-1.8],DarkBrown:[10.6,6.1,6.2,5.9,16.1,10.2],WarmBrown:[19.5,8.9,7.3,14.1,25.5,10.2],Brown:[19.6,12.4,23.3,12.5,27.0,26.6],LightBrown:[24.9,6.6,12.7,17.7,32.9,14.2],Red:[20.8,38.0,23.9,13.1,30.2,30.0],Auburn:[22.1,30.7,25.4,15.3,27.9,31.3],Orange:[29.3,33.4,34.8,20.8,40.1,39.3],NeutralBlonde:[43.3,7.2,25.3,31.4,52.8,26.9],LightBlonde:[58.5,4.8,19.8,51.6,70.2,22.1],Blonde:[49.2,11.9,47.4,37.7,63.8,52.5],DirtyBlonde:[55.2,11.7,25.2,43.8,68.7,27.4],Platinum:[66.8,-0.6,23.5,53.9,77.3,26.2],WhiteBlonde:[63.3,2.2,8.3,55.4,75.9,9.9],White:[59.2,2.0,-7.5,48.4,73.8,-3.5],Gray:[44.3,-0.3,-0.3,32.3,58.4,1.9],BlackSaltAndPepper:[17.9,0.0,-3.1,10.5,24.4,-0.5],BrownSaltAndPepper:[22.8,6.1,15.1,16.1,31.0,18.1],PurplePastel:[49.2,30.8,-9.3,41.9,58.8,-3.8],HotPink:[48.9,59.0,8.3,42.6,56.8,11.6],DarkBlue:[24.9,16.2,-44.4,15.8,36.0,-35.3],Turquoise:[45.3,-23.1,-11.6,35.8,54.9,-9.4],Green:[36.0,-25.4,13.4,25.4,51.4,20.0]};
EA.forEach(e=>e.feat=EA_FEAT[e.en]);
function rgbaFeat(p){const L=[],a=[],b=[];for(let k=0;k<p.rgba.length;k+=4)if(p.rgba[k+3]>200){const q=lab([p.rgba[k],p.rgba[k+1],p.rgba[k+2]]);L.push(q[0]);a.push(q[1]);b.push(q[2])}
  if(L.length<20)return null;const m=x=>x.reduce((s,v)=>s+v,0)/x.length,pc=(x,q)=>{const y=Float64Array.from(x).sort();return y[Math.floor(q*(y.length-1))]};return[m(L),m(a),m(b),pc(L,.1),pc(L,.9),pc(b,.9)]}
const fdist=(f,e,off)=>{let s=0;for(let j=0;j<6;j++){const d=(f[j]-off[j]-e.feat[j])*FEAT_W[j]/FEAT_SD[j];s+=d*d}return Math.sqrt(s)};
/* 파일 전체로 한 EA 색 = 한 스와치 배정, 파일별 쏠림(off) 2번 보정 → {map: Map(i→{ea,d,alt}), off} ; alt = 거의 비슷하게 가까운 두 번째 후보 */
function assignFeat(feats,none=8){const idx=feats.map((f,i)=>f?i:-1).filter(i=>i>=0);let off=[0,0,0,0,0,0],r=null,C=null;if(!idx.length)return{map:new Map(),off};
  for(let it=0;it<3;it++){C=idx.map(i=>[...EA.map(e=>fdist(feats[i],e,off)),...idx.map(()=>none)]);r=hungarian(C);
    const pr=idx.map((i,k)=>[i,r[k]]).filter(([i,j])=>j>=0&&j<EA.length);if(pr.length<4||it==2)break;
    off=[0,1,2,3,4,5].map(j=>pr.reduce((s,[i,jj])=>s+(feats[i][j]-EA[jj].feat[j]),0)/pr.length)}
  const map=new Map();idx.forEach((i,k)=>{const j=r[k];if(j<0||j>=EA.length)return;const d=C[k][j];
    const o=EA.map((e,jj)=>({e,d:C[k][jj]})).filter(x=>x.e!==EA[j]).sort((a,b)=>a.d-b.d)[0];map.set(i,{ea:EA[j],d,alt:o&&o.d<d*1.25+.4?o.e:null})});
  return{map,off}}
const rankFeat=(f,off)=>f?EA.map(e=>({ea:e,d:fdist(f,e,off||[0,0,0,0,0,0])})).sort((a,b)=>a.d-b.d):EA.map(e=>({ea:e,d:0}));
/* 새 package 만들기: list=[{t,g,i:BigInt,data:Uint8Array(압축 전)}] */
/* ---------- 세트 파일 나누기: 한 .package 안의 여러 아이템을 아이템마다 파일 하나로 (스와치는 같이) ----------
   같은 아이템 = 같은 부위 + 같은 모양(LOD0 메시). 모양 없는 것(메이크업 등)은 부위 + 내부 이름(마지막 '_' 앞). */
function itemKey(c){const g=(c.lods&&c.lods[0]?c.lods[0].ks:[]).map(k=>c.tgi[k]).filter(t=>t&&t.t===T.GEOM).map(t=>t.i.toString(16)).sort().join(',');
  return c.body+'|'+(g||'n:'+String(c.name||'').replace(/_\d{8,}$/,'').replace(/_[^_]*$/,''))}
function groupItems(cs){const m=new Map(),out=[];cs.forEach((c,i)=>{if(!c){return}const k=itemKey(c);if(!m.has(k)){m.set(k,out.length);out.push({k,idx:[],body:c.body,ag:c.ag,name:c.name})}out[m.get(k)].idx.push(i)});
  cs.forEach((c,i)=>{if(!c&&out.length)out[0].idx.push(i)});return out}   /* 못 읽은 CASP는 첫 아이템에 */
async function countItems(P){const cs=[];for(const e of P.es)if(e.t===T.CASP){try{cs.push(parseCASP(await getData(P,e)))}catch(er){cs.push(null)}}return groupItems(cs).length}
/* A = analyze() 결과, groups = groupItems 결과(인덱스는 A.sw 순서). 아이템마다 새 파일 바이트를 만들어 돌려줌 —
   그 아이템 CASP·썸네일 + 그 CASP들이 가리키는 자료 + 어느 CASP도 안 가리키는 자료(공용으로 보고 모든 파일에), 다른 아이템만 쓰는 자료는 뺌. 자료는 압축된 그대로 복사 */
function splitItems(A,groups){const P=A.P,refBy=new Map();
  groups.forEach((g,gi)=>g.idx.forEach(i=>{const s=A.sw[i];if(!s||!s.c)return;for(const t of s.c.tgi){for(const ty of [t.t,T.RLE2,T.LRLE,T.DST]){const k=key(ty,t.g,t.i);if(!refBy.has(k))refBy.set(k,new Set());refBy.get(k).add(gi)}}}));
  const caspOf=new Map();groups.forEach((g,gi)=>g.idx.forEach(i=>caspOf.set(A.sw[i].e.i,gi)));
  return groups.map((g,gi)=>{const es=P.es.filter(e=>{if(e.t===T.CASP)return caspOf.get(e.i)===gi;
      if((e.t===T.THUMB||e.t===T.THUMB2||e.t===T.THUMB3)&&caspOf.has(e.i))return caspOf.get(e.i)===gi;
      const r=refBy.get(key(e.t,e.g,e.i));return!r||r.has(gi)});
    return{bytes:rawPkg(P,es),n:es.length}})}
function rawPkg(P,es){const parts=[],idx=[];let off=96;
  for(const e of es){const data=P.u.subarray(e.off,e.off+e.fs);parts.push(data);idx.push({t:e.t,g:e.g,i:e.i,off,fs:data.length,ms:e.ms,cp:e.cp});off+=data.length}
  const ib=new Uint8Array(4+idx.length*32),iv=new DataView(ib.buffer);let p=4;
  for(const x of idx){iv.setUint32(p,x.t,true);iv.setUint32(p+4,x.g,true);iv.setUint32(p+8,Number(x.i>>32n),true);iv.setUint32(p+12,Number(x.i&0xffffffffn),true);
    iv.setUint32(p+16,x.off,true);iv.setUint32(p+20,(x.fs|0x80000000)>>>0,true);iv.setUint32(p+24,x.ms,true);iv.setUint16(p+28,x.cp,true);iv.setUint16(p+30,1,true);p+=32}
  const hd=new Uint8Array(P.header),hv=new DataView(hd.buffer);hv.setUint32(36,idx.length,true);hv.setUint32(44,ib.length,true);
  if(P.use64){hv.setUint32(40,0,true);hv.setUint32(64,off,true);hv.setUint32(68,0,true)}else hv.setUint32(40,off,true);
  const out=new Uint8Array(off+ib.length);out.set(hd,0);let q=96;for(const d of parts){out.set(d,q);q+=d.length}out.set(ib,q);return out}
async function writePkg(list){const parts=[],idx=[];let off=96;
  for(const x of list){const z=await deflate(x.data);parts.push(z);idx.push({t:x.t,g:x.g,i:x.i,off,fs:z.length,ms:x.data.length,cp:0x5a42});off+=z.length}
  const ib=new Uint8Array(4+idx.length*32),iv=new DataView(ib.buffer);let p=4;
  for(const x of idx){iv.setUint32(p,x.t,true);iv.setUint32(p+4,x.g,true);iv.setUint32(p+8,Number(x.i>>32n),true);iv.setUint32(p+12,Number(x.i&0xffffffffn),true);
    iv.setUint32(p+16,x.off,true);iv.setUint32(p+20,(x.fs|0x80000000)>>>0,true);iv.setUint32(p+24,x.ms,true);iv.setUint16(p+28,x.cp,true);iv.setUint16(p+30,1,true);p+=32}
  const hd=new Uint8Array(96),hv=new DataView(hd.buffer);hv.setUint32(0,0x46504244,true);hv.setUint32(4,2,true);hv.setUint32(8,1,true);
  hv.setUint32(36,idx.length,true);hv.setUint32(44,ib.length,true);hv.setUint32(60,3,true);hv.setUint32(64,off,true);
  const out=new Uint8Array(off+ib.length);out.set(hd,0);let q=96;for(const d of parts){out.set(d,q);q+=d.length}out.set(ib,q);return out}
G.SW={groupItems,countItems,splitItems,itemKey,adjust,recolorPreview,writePkg,lockOf,rgbaFeat,assignFeat,rankFeat,texLabCached:(A,i)=>A.sw[i].tlab||null,assignFit,assignAll,rgbaLab,guess,texLab,quick,T,EA,EA_BY_TAG,hex,rgbOf,eaByColor,readPkg,getData,parseCASP,analyze,summary,rebuild,pickSource,fillPreview,texPreview,rle2Preview,recolorRLE2,mapper,lab};
})(typeof window!=='undefined'?window:globalThis);
