/* sscc — CC 3D 미리보기
   ① CC 파일 안의 모양(GEOM)에 텍스처(RLE2)를 입혀 돌려 보기, 스와치 바꾸기
   ② EA 기본 몸(게임 폴더에서 한 번 읽어 이 PC IndexedDB 'ea:body'에 보관) 위에 얹어 보기
      — 모양 없이 텍스처만 있는 CC는 기본 몸 위에 그림을 덧칠
   바깥 라이브러리 없이 WebGL2로 직접 그림(3D 창을 열 때만 일함 — 앱 시작 속도엔 영향 없음). */
(function(G){
'use strict';

/* ---------- GEOM(모양) 읽기: RCOL 껍데기 안의 GEOM, 첫 번째 UV만 ---------- */
function parseGEOM(d){const v=new DataView(d.buffer,d.byteOffset,d.byteLength);let p=0;const u32=()=>{const x=v.getUint32(p,true);p+=4;return x};
  const magic=q=>String.fromCharCode(d[q],d[q+1],d[q+2],d[q+3]);
  if(magic(0)!=='GEOM'){u32();u32();u32();const ext=u32(),int=u32();p+=16*int+16*ext;p=u32()}
  if(magic(p)!=='GEOM')throw new Error('GEOM 아님');p+=4;const ver=u32();u32();u32();
  if(u32()){const cs=u32();p+=cs}
  u32();u32();const nv=u32(),nf=u32();const F=[];for(let i=0;i<nf;i++){const us=u32(),dt=u32(),sz=d[p++];F.push({us,dt,sz})}
  const stride=F.reduce((a,f)=>a+f.sz,0);const pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),uv=new Float32Array(nv*2);
  const hasN=F.some(f=>f.us===2),hasU=F.some(f=>f.us===3);
  for(let i=0;i<nv;i++){let q=p+i*stride,u0=0;for(const f of F){
      if(f.us===1){pos[i*3]=v.getFloat32(q,true);pos[i*3+1]=v.getFloat32(q+4,true);pos[i*3+2]=v.getFloat32(q+8,true)}
      else if(f.us===2){nor[i*3]=v.getFloat32(q,true);nor[i*3+1]=v.getFloat32(q+4,true);nor[i*3+2]=v.getFloat32(q+8,true)}
      else if(f.us===3&&!u0){u0=1;uv[i*2]=v.getFloat32(q,true);uv[i*2+1]=v.getFloat32(q+4,true)}q+=f.sz}}
  p+=nv*stride;const ns=u32();let idx=[];
  for(let s=0;s<ns;s++){const bpf=d[p++],n=u32();for(let k=0;k<n;k++){idx.push(bpf===2?v.getUint16(p,true):v.getUint32(p,true));p+=bpf}}
  return{ver,nv,pos,nor:hasN?nor:null,uv:hasU?uv:null,idx:Uint32Array.from(idx)}}

const T_GEOM=0x015A1849,T_RLE2=0x3453CF95;
const findE=(P,t)=>P.es.find(e=>e.t===t.t&&e.i===t.i&&e.g===t.g)||P.es.find(e=>e.t===t.t&&e.i===t.i)||null;
/* CASP의 LOD0 모양들(TGI) */
const lod0=c=>{const L=c.lods&&c.lods[0];return L?L.ks.map(k=>c.tgi[k]).filter(t=>t&&t.t===T_GEOM):[]};

/* ---------- 기본 몸 (게임 폴더에서 뽑기) ---------- */
/* eaScan이 CASP를 훑을 때 넘겨줌: 이름이 yfTop_Nude·yfHead 같은 것만 후보로 */
const BODY_RX=/^(y[fm])(Body|Top|Bottom|Shoes|Feet|Head)(?:_?Nude)?(?:_|$)/i;
function bodyCand(c){const m=(c.name||'').match(BODY_RX);if(!m)return null;const part=m[2].toLowerCase()=='feet'?'shoes':m[2].toLowerCase();
  if(part!='head'&&!/nude/i.test(c.name))return null;const gs=lod0(c);if(!gs.length)return null;return{fm:m[1].toLowerCase(),part,name:c.name,gs}}
/* 후보 중 고르기 → 각 모양 읽어 IndexedDB에 */
const BV=3;   /* 기본 몸 뽑는 방식이 바뀌면 올림 → 다음 「게임 폴더 읽기」 때 다시 뽑음 */
async function buildBody(cands,meta,readIndex,readBatch,idb,say,ver){
  const pick={};for(const c of cands){const k=c.fm+':'+c.part,o=pick[k];if(!o||c.name.length<o.name.length)pick[k]=c}
  const need=new Map();for(const c of Object.values(pick))for(const g of c.gs)need.set(g.i.toString(16)+':'+g.g.toString(16),null);
  if(!need.size)return null;
  for(const m of meta){if(m.th||(m.pack&&m.pack!=='BG'))continue;let es;try{es=await readIndex(m.f)}catch(e){continue}
    for(const e of es){if(e.t!==T_GEOM)continue;const k=(e.i!=null?e.i:(BigInt(e.ih)<<32n)|BigInt(e.il)).toString(16)+':'+(e.g>>>0).toString(16);if(!need.has(k))continue;const o=need.get(k);if(!o||m.delta>o.delta)need.set(k,{f:m.f,e,delta:m.delta,key:k})}}
  const L=[...need.values()].filter(Boolean);const data=await readBatch(L,()=>{});
  const out={at:new Date().toISOString(),ver:ver||'',bv:BV,names:{}};
  for(const c of Object.values(pick)){let geos=[];for(const g of c.gs){const raw=data.get(g.i.toString(16)+':'+g.g.toString(16));if(!raw)continue;try{const G=parseGEOM(raw);geos.push({i:g.i,pos:G.pos,nor:G.nor,uv:G.uv,idx:G.idx})}catch(e){}}
    /* 같은 번호의 변형(모자용 등)이 있으면 가장 큰 것만 */
    const top=G=>{let t=-1e9;for(let k=1;k<G.pos.length;k+=3)if(G.pos[k]>t)t=G.pos[k];return t};
    const by=new Map();for(const G of geos){const k=G.i.toString(16),o=by.get(k);if(!o||top(G)>top(o)+.002||(Math.abs(top(G)-top(o))<=.002&&G.pos.length>o.pos.length))by.set(k,G)}geos=[...by.values()].map(({i,...G})=>G);
    /* 너무 작거나 납작한 모양(잘못 고른 변형)은 버림 */
    geos=geos.filter(G=>{if(G.idx.length<60)return false;let lo=1e9,hi=-1e9;for(let k=1;k<G.pos.length;k+=3){if(G.pos[k]<lo)lo=G.pos[k];if(G.pos[k]>hi)hi=G.pos[k]}return hi-lo>.03});
    if(!geos.length)continue;(out[c.fm]=out[c.fm]||{})[c.part]=geos;out.names[c.fm+':'+c.part]=c.name}
  if(!out.yf&&!out.ym)return null;await idb.set('ea:body',out);say&&say('3D 미리보기용 기본 몸을 읽어 두었어요');return out}

/* ---------- 텍스처 ---------- */
async function texRGBA(SW,P,e,max){if(!e||e.t!==T_RLE2)return null;try{return SW.rle2Preview(await SW.getData(P,e),max||1024)}catch(er){return null}}

/* ---------- 아주 작은 WebGL2 그리기 ---------- */
const M4={persp(f,a,n,fa){const t=1/Math.tan(f/2),nf=1/(n-fa);return[t/a,0,0,0,0,t,0,0,0,0,(fa+n)*nf,-1,0,0,2*fa*n*nf,0]},
  look(e,c,u){let z=[e[0]-c[0],e[1]-c[1],e[2]-c[2]];let l=Math.hypot(...z);z=z.map(v=>v/l);let x=[u[1]*z[2]-u[2]*z[1],u[2]*z[0]-u[0]*z[2],u[0]*z[1]-u[1]*z[0]];l=Math.hypot(...x)||1;x=x.map(v=>v/l);
    const y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]];return[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-(x[0]*e[0]+x[1]*e[1]+x[2]*e[2]),-(y[0]*e[0]+y[1]*e[1]+y[2]*e[2]),-(z[0]*e[0]+z[1]*e[1]+z[2]*e[2]),1]},
  mul(a,b){const o=new Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s}return o}};
const VS=`#version 300 es
in vec3 aP;in vec3 aN;in vec2 aU;uniform mat4 uVP;out vec3 vN;out vec2 vU;void main(){vN=aN;vU=aU;gl_Position=uVP*vec4(aP,1.0);}`;
const FS=`#version 300 es
precision highp float;in vec3 vN;in vec2 vU;uniform sampler2D uT;uniform int uHT;uniform vec3 uC;uniform float uAT;uniform int uOV;uniform int uSK;uniform vec3 uS;out vec4 o;
void main(){vec4 c=uHT==1?texture(uT,vU):vec4(uC,1.0);if(uSK==1){c=vec4(mix(uS,c.rgb,c.a),1.0);}if(uOV==0&&c.a<uAT)discard;if(uOV==1&&c.a<0.02)discard;
 vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;
 float d=0.34+0.14*n.y+0.62*max(dot(n,normalize(vec3(0.45,0.75,0.9))),0.0)+0.22*max(dot(n,normalize(vec3(-0.6,0.3,-0.8))),0.0);
 o=vec4(c.rgb*d,uOV==1?c.a:1.0);}`;
function glInit(cv){const gl=cv.getContext('webgl2',{antialias:true,premultipliedAlpha:false});if(!gl)throw new Error('이 브라우저는 WebGL2를 못 써요');
  const sh=(t,src)=>{const x=gl.createShader(t);gl.shaderSource(x,src);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x};
  const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pr));
  const U={};for(const n of['uVP','uT','uHT','uC','uAT','uOV','uSK','uS'])U[n]=gl.getUniformLocation(pr,n);const A={P:gl.getAttribLocation(pr,'aP'),N:gl.getAttribLocation(pr,'aN'),U:gl.getAttribLocation(pr,'aU')};
  return{gl,pr,U,A}}
function glMesh(R,G){const{gl,A}=R;const vao=gl.createVertexArray();gl.bindVertexArray(vao);const bufs=[];
  const att=(loc,data,n)=>{if(loc<0)return;if(!data){gl.disableVertexAttribArray(loc);gl.vertexAttrib4f(loc,0,1,0,0);return}const b=gl.createBuffer();bufs.push(b);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,0,0)};
  att(A.P,G.pos,3);att(A.N,G.nor,3);att(A.U,G.uv,2);
  const ib=gl.createBuffer();bufs.push(ib);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,G.idx,gl.STATIC_DRAW);gl.bindVertexArray(null);
  return{vao,bufs,n:G.idx.length,G}}
function glTex(R,r){const{gl}=R;const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,r.w,r.h,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(r.rgba.buffer,r.rgba.byteOffset,r.rgba.byteLength));gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);return t}
function glFree(R,m){const{gl}=R;gl.deleteVertexArray(m.vao);m.bufs.forEach(b=>gl.deleteBuffer(b))}

/* ---------- 뷰어 ---------- */
const V={};let cur=null;
const SKIN=[0.86,0.71,0.61],GREY=[0.74,0.74,0.74];
function css(){if(document.getElementById('v3css'))return;const s=document.createElement('style');s.id='v3css';s.textContent=`
#v3{position:fixed;inset:0;z-index:300;background:rgba(30,30,30,.45);display:flex;align-items:center;justify-content:center}
#v3 .bx{background:var(--bg,#f7f7f5);border:1px solid var(--ln,#ccc);width:min(1280px,94vw);height:min(820px,90vh);display:flex;flex-direction:column}
#v3 .hd{display:flex;align-items:center;gap:10px;padding:8px 12px;border-bottom:1px solid var(--ln,#ccc)}
#v3 .hd b{font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
#v3 .hd .sp{flex:1}#v3 .hd label{font-size:12px;display:inline-flex;align-items:center;gap:4px;white-space:nowrap}
#v3 .sws{display:flex;gap:4px;flex-wrap:wrap;padding:7px 12px;border-bottom:1px solid var(--ln,#ccc);max-height:78px;overflow:auto}
#v3 .sws button{width:22px;height:22px;padding:0;border:1px solid rgba(0,0,0,.25);cursor:pointer}#v3 .sws button.on{outline:2px solid var(--ac,#2f7d5e);outline-offset:1px}
#v3 .mn{flex:1;display:flex;min-height:0}#v3 .lf{flex:1;display:flex;flex-direction:column;min-width:0}
#v3 .pn{width:330px;flex:none;border-left:1px solid var(--ln,#ccc);display:flex;flex-direction:column;min-height:0;font-size:12px;background:var(--card,#fff)}
#v3 .pn .ph{display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid var(--ln,#ccc);font-weight:700}#v3 .pn .ph .sp{flex:1}
#v3 .pn .ph button,#v3 .pn .pb button,#v3 .rcbx button{font-size:11.5px;padding:2px 8px}
#v3 .pl{flex:1;overflow:auto;padding:6px 8px}
#v3 .pr{display:grid;grid-template-columns:16px 44px 16px minmax(0,1fr) auto;align-items:center;gap:7px;padding:3px 4px;border:1px solid transparent;cursor:pointer}
#v3 .pr:hover{background:#f3f4f1}#v3 .pr.on{border-color:var(--ac,#2f7d5e);background:#eef5f1}#v3 .pr.off{opacity:.42}#v3 .pr input{margin:0;width:14px;height:14px}
#v3 .pr canvas{width:44px;height:44px;background:#f0f1ee}#v3 .pr .sq{width:16px;height:16px;border:1px solid rgba(0,0,0,.18)}#v3 .pr .nm{color:#666;font-size:11.5px;line-height:1.3}
#v3 .pr .rb{justify-self:end;font-size:11px;padding:1px 7px;border:1px solid var(--ac,#2f7d5e);color:var(--ac,#2f7d5e);background:#fff;cursor:pointer}#v3 .pr .rb:hover,#v3 .pr .rb.on{background:var(--ac,#2f7d5e);color:#fff}
#v3 .pr.nw{border:1px dashed var(--ac,#2f7d5e);margin-top:3px}#v3 .pr.nw .nm b{color:var(--ac,#2f7d5e)}#v3 .pr .xb{border:0;background:none;font-size:15px;line-height:1;padding:0;color:#888;cursor:pointer}
#v3 .rcbx{margin:2px 0 8px 23px;padding:8px 9px;border:1px solid var(--ac,#2f7d5e);background:#fbfcfa;display:flex;flex-direction:column;gap:6px}
#v3 .rcs{display:grid;grid-template-columns:62px minmax(0,1fr) 38px;align-items:center;gap:6px}#v3 .rcs b{text-align:right;font-weight:600;font-variant-numeric:tabular-nums}#v3 .rcs input{width:100%;margin:0;accent-color:var(--ac,#2f7d5e)}
#v3 .rcs input.hue{-webkit-appearance:none;appearance:none;height:8px;background:linear-gradient(90deg,#e0407a,#e07030 17%,#d0b020 25%,#60b030 37%,#20a090 50%,#2090c0 62%,#4060e0 75%,#a040d0 87%,#e0407a)}
#v3 .rcs input.hue::-webkit-slider-thumb{-webkit-appearance:none;width:12px;height:16px;background:#fff;border:1px solid #444}
#v3 .rcz{display:flex;align-items:center;gap:5px}#v3 .rcz input{margin:0}#v3 .rcz span{color:#888;font-size:11px}#v3 .rcbx .bt{display:flex;gap:6px}#v3 .rcbx .bt .sp{flex:1}
#v3 .pb{display:flex;align-items:center;gap:8px;padding:8px 10px;border-top:1px solid var(--ln,#ccc)}#v3 .pb .sp{flex:1}#v3 .pb .cnt{color:#666}
#v3 .pri{background:var(--ac,#2f7d5e);color:#fff;border:1px solid var(--ac,#2f7d5e);cursor:pointer}#v3 .pri:disabled{opacity:.4;cursor:default}
#v3 .cv{flex:1;position:relative;min-height:0;background:linear-gradient(#efede9,#d8d4cd)}#v3 .cv canvas{position:absolute;inset:0;width:100%;height:100%;cursor:grab;touch-action:none}#v3 .cv canvas:active{cursor:grabbing}
#v3 .msg{position:absolute;left:12px;bottom:10px;font-size:12px;color:#444;background:rgba(255,255,255,.8);padding:3px 8px;max-width:75%}
#v3 .ft{font-size:11.5px;color:#777;padding:6px 12px;border-top:1px solid var(--ln,#ccc);display:flex;gap:14px;flex-wrap:wrap}
#v3 .bi{font-size:11px;color:#8a8f88;margin-right:8px;white-space:nowrap}#v3 .x{font-size:18px;line-height:1;padding:2px 8px}`;document.head.appendChild(s)}
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c])}
function note(t){const st=cur;if(!st)return;const m=st.root.querySelector('.msg');m.textContent=t||'';m.style.display=t?'':'none'}

V.open=async function(x,opt){/* opt: {SW,file,idb,label} */
  close();css();const{SW,idb}=opt;
  const root=document.createElement('div');root.id='v3';root.innerHTML=`<div class=bx><div class=hd><b title="${esc(opt.label||'')}">${esc(opt.label||'')}</b><span class=sp></span>
    <span class=bi></span><label><input type=checkbox id=v3body checked> 기본 몸</label><button data-v3=reset>처음 시점</button><button class=x data-v3=close title="닫기 (Esc)">×</button></div>
    <div class=mn><div class=lf><div class=sws></div><div class=cv><canvas></canvas><div class=msg>불러오는 중…</div></div></div>${opt.edit?'<div class=pn></div>':''}</div>
    <div class=ft><span>왼쪽 드래그: 돌리기</span><span>휠: 확대·축소</span><span>오른쪽 드래그(또는 Shift+드래그): 위아래 옮기기</span><span>두 번 클릭: 처음 시점</span></div></div>`;
  document.body.appendChild(root);
  const st=cur={root,raf:0,meshes:[],tex:new Map(),alive:true,o:{tx:0,ty:1,tz:0,r:3,th:0,ph:.06}};
  root.addEventListener('mousedown',e=>{if(e.target===root)close()});
  try{
    const buf=await opt.file.arrayBuffer();if(!st.alive)return;
    const A=await SW.analyze(buf);const sws=A.sw.filter(s=>s.c);if(!sws.length)throw new Error('CAS 아이템이 아니에요');
    st.A=A;st.SW=SW;st.sws=sws;
    st.R=glInit(root.querySelector('canvas'));
    let body=null;try{body=await idb.get('ea:body')}catch(e){}
    /* 스와치마다 연령이 다를 수 있어(아이용 CASP가 섞인 파일) → 어른용 스와치를 앞으로 */
    sws.sort((x,y)=>isAd(y.c)-isAd(x.c));
    const c0=sws[0].c,ge=(c0.ag>>12)&3,fm=ge==1?'ym':'yf',om=fm=='ym'?'yf':'ym',adult=isAd(c0);
    /* 부위마다: 이 성별 몸 → 없으면 다른 성별 몸 (한 성별에 머리만 없거나 몸만 없을 때도 비지 않게) */
    let B=null,borrow=[],miss=[];
    if(body&&(body[fm]||body[om])){B={};const mine=body[fm]||{},oth=body[om]||{},split=!!((mine.top||oth.top)&&(mine.bottom||oth.bottom));
      for(const p of(split?['top','bottom','shoes','head']:['body','shoes','head'])){if(mine[p])B[p]=mine[p];else if(oth[p]){B[p]=oth[p];borrow.push(p)}else miss.push(p)}
      if(split&&!B.top&&!B.bottom&&(mine.body||oth.body))B.body=mine.body||oth.body}
    st.body=B&&adult?B:null;
    {const PK={top:'윗몸',bottom:'아랫몸',body:'몸',shoes:'발',head:'머리'},nv=a=>a.reduce((t,G)=>t+G.pos.length/3,0);
     st.root.querySelector('.bi').textContent=!body?'기본 몸 없음':B?`기본 몸 ${fm=='ym'?'남':'여'} · ${Object.keys(B).map(p=>PK[p]+' '+Math.round(nv(B[p]))).join(' · ')}${body.bv!==BV?' · 옛 방식':''}`:'기본 몸 없음'}
    const PN={top:'윗몸',bottom:'아랫몸',body:'몸',shoes:'발',head:'머리'};
    st.bodyNote=!body?'기본 몸이 아직 없어요 — 「EA 기본 아이템 숨기기」에서 「게임 폴더 읽기」를 한 번 하면 생겨요.':!adult?'기본 몸은 청소년~노년용만 있어요 (아이용은 CC만 보여요).':!B?'기본 몸을 못 찾았어요.'
      :[body.bv!==BV?'기본 몸이 옛 방식으로 저장돼 있어요 — 「EA 기본 아이템 숨기기」에서 「게임 폴더 읽기」를 한 번 더 하면 새로 뽑아요.':'',borrow.length?`${fm=='ym'?'남자':'여자'} 기본 몸에 없는 부분(${borrow.map(p=>PN[p]).join('·')})은 ${fm=='ym'?'여자':'남자'} 몸으로 보여요.`:'',miss.length?`기본 몸에서 못 찾은 부분: ${miss.map(p=>PN[p]).join('·')} — 「게임 폴더 읽기」를 다시 해 보세요.`:''].filter(Boolean).join(' ');
    const bar=root.querySelector('.sws');
    bar.innerHTML=sws.map((s,i)=>`<button data-v3sw=${i} title="스와치 ${i+1}" style="background:${s.col!=null?'#'+(s.col&0xffffff).toString(16).padStart(6,'0'):'#ddd'}"></button>`).join('');
    if(sws.length<2||opt.edit)bar.style.display='none';
    if(opt.edit){st.ed={keep:new Set(A.sw.map((s,i)=>i)),rc:[],e:null,buf,opt,sel:0};sws.forEach(s=>s.ai=A.sw.indexOf(s));pnRender();pnThumbs()}
    setup(root.querySelector('canvas'));new ResizeObserver(resize).observe(root.querySelector('.cv'));
    await showSwatch(0,true);
  }catch(e){note('3D로 못 열었어요: '+e.message)}
};
async function texture(i){const st=cur;if(st.ov&&st.ov.k===i&&st.ov.t)return st.ov.t;if(st.tex.has(i))return st.tex.get(i);const s=st.sws[i];
  const r=await texRGBA(st.SW,st.A.P,s.diffE,1024);const t=r&&st.alive?glTex(st.R,r):null;st.tex.set(i,t);return t}
/* ---------- 스와치 정리·리컬러 칸 (헤어 아닌 CAS) ---------- */
const hx=n=>'#'+((n>>>0)&0xffffff).toString(16).padStart(6,'0');
const rcCol=(SW,s,r)=>{const o=s.c&&s.c.colors[0];if(o==null)return null;const n=SW.adjust(r)([(o>>16)&255,(o>>8)&255,o&255]);return'#'+n.map(v=>v.toString(16).padStart(2,'0')).join('')};
const rcDesc=r=>[r.cz?'색 입히기 '+r.h+'°':r.h?'색조 '+(r.h>0?'+':'')+r.h+'°':'',r.s?'채도 '+(r.s>0?'+':'')+r.s:'',r.l?'밝기 '+(r.l>0?'+':'')+r.l:''].filter(Boolean).join(' · ');
function pnRender(){const st=cur;if(!st||!st.ed)return;const E=st.ed,A=st.A,pn=st.root.querySelector('.pn'),sc=pn.querySelector('.pl')?.scrollTop||0;
  const n0=A.sw.length,kept=A.sw.filter((s,i)=>E.keep.has(i)).length,n1=kept+E.rc.length,dropN=n0-kept;
  const ed=E.e,sl=(k,l,mn,mx,u)=>`<label class=rcs><span>${l}</span><input type=range data-rc=${k}${k=='h'&&ed.cz?' class=hue':''} min=${mn} max=${mx} value=${ed[k]}><b id=rcv_${k}>${ed[k]>0&&k!='h'?'+':''}${ed[k]}${u}</b></label>`;
  const box=()=>`<div class=rcbx>${sl('h',ed.cz?'색조':'색조 돌리기',ed.cz?0:-180,ed.cz?359:180,'°')}${sl('s','채도',-100,100,'')}${sl('l','밝기',-100,100,'')}
    <label class=rcz><input type=checkbox id=rccz ${ed.cz?'checked':''}> 색 입히기 <span>흰색·회색·검정에도 색</span></label>
    <div class=bt><button data-pn=rcreset>처음 값</button><button data-pn=rcclose>취소</button><span class=sp></span><button class=pri data-pn=rcadd>${ed.j!=null?'고친 대로 바꾸기':'새 스와치로 추가'}</button></div></div>`;
  let h=`<div class=ph>스와치 ${n0}개<span class=sp></span><button data-pn=all>모두 남기기</button><button data-pn=inv>체크 뒤집기</button></div><div class=pl>`;
  st.sws.forEach((s,k)=>{const i=s.ai,on=st.sw===k&&!(st.ov&&st.ov.nw),rc=s.c&&s.diffE&&s.diffE.t===T_RLE2;
    h+=`<div class="pr${on?' on':''}${E.keep.has(i)?'':' off'}" data-pk=${k}><input type=checkbox data-pn=keep data-i=${i} ${E.keep.has(i)?'checked':''} title="체크 = 남김"><canvas id=pt_${k} width=88 height=88></canvas>
      <span class=sq style="background:${s.col!=null?hx(s.col):'#ddd'}"></span><span class=nm>${k+1}번${isAd(s.c)?'':' · 아이용'}</span>${rc?`<button class="rb${ed&&ed.k===k&&ed.j==null?' on':''}" data-pn=rc data-k=${k}>리컬러</button>`:'<span></span>'}</div>`;
    if(ed&&ed.k===k&&ed.j==null)h+=box()});
  E.rc.forEach((r,j)=>{const k=st.sws.findIndex(s=>s.ai===r.src);
    h+=`<div class="pr nw${st.ov&&st.ov.nw===j+1?' on':''}" data-pj=${j}><button class=xb data-pn=rcdel data-j=${j} title="빼기">×</button><canvas id=pr_${j} width=88 height=88></canvas>
      <span class=sq style="background:${r.col||'#ddd'}"></span><span class=nm title="${rcDesc(r)}"><b>새 스와치</b><br>${k+1}번에서</span><button class="rb${ed&&ed.j===j?' on':''}" data-pn=rcedit data-j=${j}>고치기</button></div>`;
    if(ed&&ed.j===j)h+=box()});
  h+=`</div><div class=pb><span class=cnt>${n0} → ${n1}개${dropN?' · 뺌 '+dropN:''}${E.rc.length?' · 새로 '+E.rc.length:''}</span><span class=sp></span><button class=pri data-pn=save ${(dropN||E.rc.length)&&n1?'':'disabled'}>저장</button></div>`;
  pn.innerHTML=h;pn.querySelector('.pl').scrollTop=sc;pnThumbs(true)}
const PT=new Map();
async function pnThumbs(fast){const st=cur;if(!st||!st.ed)return;const A=st.A,opt=st.ed.opt;
  const draw=(cv,p)=>{if(!cv||!p)return;const x=cv.getContext('2d');x.clearRect(0,0,cv.width,cv.height);if(p.img){const k=Math.min(cv.width/p.img.width,cv.height/p.img.height);x.drawImage(p.img,(cv.width-p.img.width*k)/2,(cv.height-p.img.height*k)/2,p.img.width*k,p.img.height*k);return}
    const{w,h,rgba}=p;let x0=w,y0=h,x1=0,y1=0;for(let y=0;y<h;y++)for(let q=0;q<w;q++)if(rgba[(y*w+q)*4+3]>40){if(q<x0)x0=q;if(q>x1)x1=q;if(y<y0)y0=y;if(y>y1)y1=y}if(x1<x0)return;
    const t=document.createElement('canvas');t.width=w;t.height=h;t.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(rgba),w,h),0,0);const bw=x1-x0+1,bh=y1-y0+1,k=Math.min(cv.width/bw,cv.height/bh);x.drawImage(t,x0,y0,bw,bh,(cv.width-bw*k)/2,(cv.height-bh*k)/2,bw*k,bh*k)};
  for(let k=0;k<st.sws.length;k++){if(cur!==st)return;const s=st.sws[k],key=A.P.u.length+':t'+s.ai;let p=PT.get(key);
    if(p===undefined){if(fast)continue;p=null;try{p=await opt.thumb(A,s.ai);p=p?{img:p}:null}catch(e){}if(!p)try{p=await st.SW.texPreview(A,s.ai,96)}catch(e){}PT.set(key,p);await new Promise(r=>setTimeout(r,0))}
    draw(st.root.querySelector('#pt_'+k),p)}
  for(let j=0;j<st.ed.rc.length;j++){const r=st.ed.rc[j],key=A.P.u.length+':r'+JSON.stringify(r);let p=PT.get(key);
    if(p===undefined){try{p=await st.SW.recolorPreview(A,r.src,r,96)}catch(e){p=null}PT.set(key,p)}draw(st.root.querySelector('#pr_'+j),p)}
  if(fast)pnThumbs(false)}
/* 리컬러 미리보기를 3D에 바로: 그 스와치 텍스처만 바꿔 끼움 */
function ovClear(){const st=cur;if(st&&st.ov){if(st.ov.t)st.R.gl.deleteTexture(st.ov.t);st.ov=null}}
let OVT=0;function ovApply(k,r,nw){const st=cur;clearTimeout(OVT);OVT=setTimeout(async()=>{if(!cur||cur!==st)return;const s=st.sws[k],key=JSON.stringify(r);
  const p=await st.SW.recolorPreview(st.A,s.ai,r,1024);if(!cur||cur!==st||(st.ed.e&&JSON.stringify({h:st.ed.e.h,s:st.ed.e.s,l:st.ed.e.l,cz:st.ed.e.cz})!==key&&!nw))return;
  const t=p?glTex(st.R,p):null;ovClear();st.ov={k,t,nw:nw||0};
  if(st.sw!==k)await showSwatch(k);else{for(const m of st.meshes)if(m.kind!=='body')m.t=t;render()}
  st.root.querySelectorAll('.pr').forEach(el=>el.classList.toggle('on',nw?el.dataset.pj==nw-1:el.dataset.pk==k))},nw?0:110)}
const curRC=()=>{const e=cur.ed.e;return{h:e.h,s:e.s,l:e.l,cz:e.cz}};
async function pnClick(b){const st=cur,E=st.ed,a=b.dataset.pn;
  if(a=='keep'){const i=+b.dataset.i;b.checked?E.keep.add(i):E.keep.delete(i);return pnRender()}
  if(a=='all'){E.keep=new Set(st.A.sw.map((s,i)=>i));return pnRender()}
  if(a=='inv'){E.keep=new Set(st.A.sw.map((s,i)=>i).filter(i=>!E.keep.has(i)));return pnRender()}
  if(a=='rc'){const k=+b.dataset.k;if(E.e&&E.e.k===k&&E.e.j==null){E.e=null;ovClear();pnRender();return showSwatch(k)}E.e={k,h:0,s:0,l:0,cz:false};if(st.sw!==k)await showSwatch(k);return pnRender()}
  if(a=='rcedit'){const j=+b.dataset.j,r=E.rc[j],k=st.sws.findIndex(s=>s.ai===r.src);E.e={k,j,h:r.h,s:r.s,l:r.l,cz:r.cz};pnRender();return ovApply(k,curRC())}
  if(a=='rcclose'){const k=E.e.k;E.e=null;ovClear();pnRender();return showSwatch(k)}
  if(a=='rcreset'){Object.assign(E.e,{h:0,s:0,l:0});pnRender();return ovApply(E.e.k,curRC())}
  if(a=='rcadd'){const e=E.e,r={src:st.sws[e.k].ai,...curRC()};if(!r.cz&&!r.h&&!r.s&&!r.l)return note('값을 바꾼 뒤 추가해 주세요');r.col=rcCol(st.SW,st.sws[e.k],r);
    if(e.j!=null)E.rc[e.j]=r;else E.rc.push(r);const nw=(e.j!=null?e.j:E.rc.length-1)+1;E.e=null;pnRender();return ovApply(e.k,{h:r.h,s:r.s,l:r.l,cz:r.cz},nw)}
  if(a=='rcdel'){E.rc.splice(+b.dataset.j,1);if(E.e&&E.e.j!=null)E.e=null;ovClear();pnRender();return showSwatch(st.sw)}
  if(a=='save'){const drop=new Set(st.A.sw.map((s,i)=>i).filter(i=>!E.keep.has(i))),n1=st.A.sw.length-drop.size+E.rc.length;if(!n1)return alert('하나는 남겨야 해요.');
    if(!confirm(`스와치 ${st.A.sw.length} → ${n1}개로 저장할까요?${E.rc.length?`\n(새 스와치 ${E.rc.length}개 포함)`:''}\n원본은 The Sims 4/sscc_원본에 보관해요. (게임은 꺼 둔 상태에서 해 주세요)`))return;
    b.disabled=true;b.textContent='저장하는 중…';try{await E.opt.onSave(st.A,E.buf,{drop,rc:E.rc.map(({col,...r})=>r)});close()}catch(e){b.disabled=false;b.textContent='저장';alert('저장 못 했어요: '+e.message)}}}
function covers(b){if(b==6)return['top'];if(b==7)return['bottom'];if(b==5)return['top','bottom'];if(b==8)return['shoes'];if(b==36)return['bottom','shoes'];
  if(b==3||b==4||(b>=29&&b<=35)||b==37)return['head'];if(b==2||b==1)return[];return null}
const geoCache=new WeakMap();
const isAd=c=>(c.ag&0x78)!==0||!(c.ag&0xff);   /* 청소년~노년(또는 연령 표시 없음) */
async function showSwatch(i,first){const st=cur;if(!st||!st.alive)return;st.sw=i;if(st.ov&&st.ov.k!==i)ovClear();
  st.root.querySelectorAll('[data-v3sw]').forEach(b=>b.classList.toggle('on',+b.dataset.v3sw===i));
  for(const m of st.meshes)glFree(st.R,m);st.meshes=[];
  const s=st.sws[i],c=s.c,tx=await texture(i);if(!st.alive)return;
  /* LOD0 모양이 여럿이면(헤어: 전체 모양 + 모자용 잘린 모양들, 같은 번호·다른 그룹) 가장 큰 것 = 전체 모양 */
  let own=[];for(const t of lod0(c)){const e=findE(st.A.P,t);if(e&&!own.includes(e))own.push(e)}
  /* 고르는 기준: 가장 위까지 올라온 모양(모자용은 정수리가 잘려 있음), 같으면 점이 많은 것 */
  if(own.length>1){const same=own.every(e=>e.i===own[0].i);if(same||c.body==2||c.body==1){let best=null,bt=-1e9,bn=0;
    for(const e of own){let G=geoCache.get(e);if(!G){try{G=parseGEOM(await st.SW.getData(st.A.P,e))}catch(er){continue}geoCache.set(e,G)}
      let top=-1e9;for(let k=1;k<G.pos.length;k+=3)if(G.pos[k]>top)top=G.pos[k];
      if(top>bt+.002||(Math.abs(top-bt)<=.002&&G.nv>bn)){best=e;bt=top;bn=G.nv}}
    if(best)own=[best]}}
  const showBody=st.root.querySelector('#v3body').checked&&st.body&&isAd(c);const cov=covers(c.body);
  let bparts=[],split=false;
  if(st.body){const B=st.body;split=!!(B.top&&B.bottom);for(const p of(split?['top','bottom','shoes','head']:['body','shoes','head']))if(B[p])bparts.push(p)}
  const toB=a=>[...new Set(a.map(p=>!split&&(p=='top'||p=='bottom')?'body':p))];
  const hide=new Set(own.length&&cov&&[5,6,7,8].includes(c.body)?(split?cov:(c.body==5?['body']:cov.filter(p=>p!='top'&&p!='bottom'))):[]);
  const add=(G,kind,t)=>{const m=glMesh(st.R,G);m.kind=kind;m.t=t;st.meshes.push(m);return m};
  if(showBody)for(const p of bparts){if(hide.has(p))continue;for(const G of st.body[p])add(G,'body',null)}
  st.note='';
  if(own.length){for(const e of own){let G=geoCache.get(e);if(!G){try{G=parseGEOM(await st.SW.getData(st.A.P,e))}catch(er){continue}geoCache.set(e,G)}const m=add(G,'cc',tx);m.sk=[5,6,7,8,36].includes(c.body)}}
  else if(tx){const tgt=toB(cov||['top','bottom','shoes','body']).filter(p=>bparts.includes(p));
    if(st.body&&tgt.length){for(const p of tgt)for(const G of st.body[p])add(G,'ov',tx)}
    else st.note='이 CC는 모양 없이 그림만 있어서 기본 몸이 있어야 보여요.'}
  if(own.length&&!tx)st.note=s.diffE?'텍스처를 못 읽어서 회색으로 보여요 (지원하지 않는 형식).':'이 CC의 텍스처는 게임 파일에 있어서 회색으로 보여요.';
  if(!own.length&&!tx&&!st.note)st.note='이 CC는 그림 형식을 아직 못 읽어요 (모양 없이 그림만 있는 CC).';
  if(!st.meshes.some(m=>m.kind!='body')&&!st.note)st.note='보여 줄 모양을 못 찾았어요.';
  if(first)frame();resize();note(st.note||st.bodyNote||'')}
/* ---------- 시점 ---------- */
function frame(){const st=cur;let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9],any=false;
  const L=st.meshes.filter(m=>m.kind!='body');for(const m of(L.length?L:st.meshes)){const p=m.G.pos;for(let i=0;i<p.length;i+=3)for(let k=0;k<3;k++){if(p[i+k]<mn[k])mn[k]=p[i+k];if(p[i+k]>mx[k])mx[k]=p[i+k]}any=true}
  if(!any){st.o0={tx:0,ty:1,tz:0,r:3,th:0,ph:.06};st.o={...st.o0};return}
  const c=mn.map((v,k)=>(v+mx[k])/2),sz=Math.max(mx[0]-mn[0],mx[2]-mn[2]),hy=mx[1]-mn[1];
  st.o0={tx:c[0],ty:c[1],tz:c[2],r:Math.max(.45,hy*2.45+.1,sz*1.6+.15),th:0,ph:.06};st.o={...st.o0}}
function draw(){const st=cur;if(!st||!st.R)return;const{gl,pr,U}=st.R,cv=gl.canvas,o=st.o;
  gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(pr);
  const e=[o.tx+o.r*Math.sin(o.th)*Math.cos(o.ph),o.ty+o.r*Math.sin(o.ph),o.tz+o.r*Math.cos(o.th)*Math.cos(o.ph)];
  const VP=M4.mul(M4.persp(30*Math.PI/180,cv.width/cv.height,.01,60),M4.look(e,[o.tx,o.ty,o.tz],[0,1,0]));
  gl.uniformMatrix4fv(U.uVP,false,new Float32Array(VP));gl.uniform1i(U.uT,0);gl.activeTexture(gl.TEXTURE0);
  gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
  for(const pass of['body','cc','ov']){
    if(pass=='ov'){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(-1,-4)}
    for(const m of st.meshes){if(m.kind!==pass)continue;
      gl.uniform1i(U.uHT,m.t?1:0);gl.uniform3fv(U.uC,m.kind=='body'?SKIN:GREY);gl.uniform1f(U.uAT,.35);gl.uniform1i(U.uOV,pass=='ov'?1:0);gl.uniform1i(U.uSK,m.sk?1:0);gl.uniform3fv(U.uS,SKIN);
      gl.bindTexture(gl.TEXTURE_2D,m.t||null);gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_INT,0)}
    if(pass=='ov'){gl.disable(gl.BLEND);gl.depthMask(true);gl.disable(gl.POLYGON_OFFSET_FILL)}}
  gl.bindVertexArray(null)}
function render(){const st=cur;if(!st)return;cancelAnimationFrame(st.raf);st.raf=requestAnimationFrame(draw)}
function resize(){const st=cur;if(!st||!st.R)return;const el=st.root.querySelector('.cv'),dpr=Math.min(2,devicePixelRatio||1),w=Math.round(el.clientWidth*dpr),h=Math.round(el.clientHeight*dpr);
  const cv=st.R.gl.canvas;if(w&&h&&(cv.width!==w||cv.height!==h)){cv.width=w;cv.height=h}render()}
function setup(cv){const st=cur;let drag=null;
  cv.addEventListener('contextmenu',e=>e.preventDefault());
  cv.addEventListener('pointerdown',e=>{drag={b:e.button,x:e.clientX,y:e.clientY};cv.setPointerCapture(e.pointerId)});
  cv.addEventListener('pointermove',e=>{if(!drag||!cur)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;const o=st.o;
    if(drag.b===2||e.shiftKey)o.ty+=dy*o.r*.0022;else{o.th-=dx*.01;o.ph=Math.max(-1.35,Math.min(1.35,o.ph+dy*.008))}render()});
  cv.addEventListener('pointerup',()=>drag=null);
  cv.addEventListener('wheel',e=>{e.preventDefault();st.o.r=Math.max(.12,Math.min(8,st.o.r*Math.exp(e.deltaY*.0012)));render()},{passive:false});
  cv.addEventListener('dblclick',()=>{st.o={...st.o0};render()})}
function close(){const st=cur;if(!st)return;st.alive=false;cancelAnimationFrame(st.raf);
  try{if(st.R){for(const m of st.meshes)glFree(st.R,m);for(const t of st.tex.values())t&&st.R.gl.deleteTexture(t);const ext=st.R.gl.getExtension('WEBGL_lose_context');ext&&ext.loseContext()}}catch(e){}
  st.root.remove();cur=null}
document.addEventListener('click',e=>{if(!cur)return;const p=e.target.closest('[data-pn],[data-pk],[data-pj]');if(p&&cur.root.contains(p)&&cur.ed){
    if(p.dataset.pn)return pnClick(p);if(p.dataset.pk!=null){if(e.target.closest('.rcbx'))return;const k=+p.dataset.pk;if(cur.ed.e&&cur.ed.e.k===k)return;const had=!!cur.ed.e;cur.ed.e=null;ovClear();if(had)pnRender();return showSwatch(k).then(()=>pnMark())}
    if(p.dataset.pj!=null){const r=cur.ed.rc[+p.dataset.pj],k=cur.sws.findIndex(s=>s.ai===r.src);return ovApply(k,{h:r.h,s:r.s,l:r.l,cz:r.cz},+p.dataset.pj+1)}}
  const b=e.target.closest('[data-v3],[data-v3sw]');if(!b||!cur.root.contains(b))return;
  if(b.dataset.v3=='close')return close();if(b.dataset.v3=='reset'){cur.o={...cur.o0};return render()}
  if(b.dataset.v3sw!=null)showSwatch(+b.dataset.v3sw)});
document.addEventListener('change',e=>{if(!cur)return;if(e.target.id=='v3body')showSwatch(cur.sw);
  if(e.target.id=='rccz'&&cur.ed&&cur.ed.e){const E=cur.ed.e;E.cz=e.target.checked;E.h=E.cz?Math.max(0,E.h):0;pnRender();ovApply(E.k,curRC())}});
document.addEventListener('input',e=>{if(!cur||!cur.ed||!cur.ed.e)return;const k=e.target.dataset&&e.target.dataset.rc;if(!k)return;const v=+e.target.value;cur.ed.e[k]=v;
  const o=cur.root.querySelector('#rcv_'+k);if(o)o.textContent=(v>0&&k!='h'?'+':'')+v+(k=='h'?'°':'');ovApply(cur.ed.e.k,curRC())});
function pnMark(){const st=cur;if(!st||!st.ed)return;st.root.querySelectorAll('.pr').forEach(el=>el.classList.toggle('on',el.dataset.pk!=null&&+el.dataset.pk===st.sw&&!(st.ov&&st.ov.nw)))}
document.addEventListener('keydown',e=>{if(cur&&e.key=='Escape'){e.stopPropagation();close()}},true);
V.close=close;V.parseGEOM=parseGEOM;V.bodyCand=bodyCand;V.buildBody=buildBody;
V.BV=BV;G.V3=V;
})(window);
