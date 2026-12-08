/* sscc — 게임 튜닝에서 특성(trait) 종류표 만들기
   게임 폴더(Program Files/…/The Sims 4)의 Simulation(Full|Delta)Build 안 '묶음 튜닝'(type 0x62E94D38, 압축된 PackedXml)을 읽어
   특성 번호 → [이름, 종류(PERSONALITY·GAMEPLAY·HIDDEN·LIKE…)] 표를 만들어 이 PC(IndexedDB 'ea:tune')에 둠.
   CC 특성은 Mods 안 특성 튜닝 XML(type 0xCB5FDDC7)에서 읽어 'cc:traits'에 둠.
   index.html의 readIndex·decomp·idb·S·say 를 씀 */
(function(G){
'use strict';
const T_COMB=0x62E94D38,T_TRAIT=0xCB5FDDC7,NUL=-0x80000000;
const Tune={tab:null,cc:null};
/* PackedXml(SimData 'DATA' 형식) 읽기 */
function packed(u){const dv=new DataView(u.buffer,u.byteOffset,u.byteLength);
  if(u[0]!==68||u[1]!==65||u[2]!==84||u[3]!==65)throw new Error('묶음 튜닝 형식이 아니에요');
  const tio=dv.getInt32(8,true),nt=dv.getUint32(12,true),tbase=8+tio;
  const tabs=[];for(let i=0;i<nt;i++){const p=tbase+i*28,ro=dv.getInt32(p+20,true);tabs.push({ro:p+20+ro,rc:dv.getUint32(p+24,true)})}
  const doc=tabs[0].ro,so=dv.getInt32(doc+12,true),st=doc+12+so,SC=new Map(),td=new TextDecoder();
  const S=i=>{let s=SC.get(i);if(s!==undefined)return s;const p=st+i*4,q=p+dv.getInt32(p,true);let e=q;while(u[e])e++;s=td.decode(u.subarray(q,e));SC.set(i,s);return s};
  const lst=p=>{const o=[];for(;;){const v=dv.getInt32(p,true);if(v===NUL)return o;o.push(p+v);p+=4}};
  const node=p=>{const t=dv.getUint32(p,true),a=dv.getInt32(p+4,true),c=dv.getInt32(p+8,true),at={};
    if(a!==NUL)for(const ap of lst(p+4+a))at[S(dv.getUint32(ap,true))]=S(dv.getUint32(ap+4,true));
    return{t:S(t),a:at,k:c!==NUL?lst(p+8+c):[]}};
  const top=doc+4+dv.getInt32(doc+4,true);return{node,top}}
function traitsOf(u,out){const{node,top}=packed(u),root=node(top);let X=null,R=null;
  for(const p of root.k){const n=node(p);if(n.t==='g'){X=n.k}else if(n.t==='R'&&n.a.n==='trait')R=n.k}
  if(!R)return 0;let mx=null;const mref=x=>{if(!mx){mx=new Map();for(const p of X||[]){const n=node(p);if(n.a.x!=null)mx.set(n.a.x,n)}}return mx.get(x)};
  let c=0;for(const ip of R){const I=node(ip);if(!I.a.s)continue;let ty='DEFAULT';
    for(const cp of I.k){const C=node(cp);if(C.a.n!=='trait_type')continue;
      if(C.t==='r'&&C.a.x!=null){const m=mref(C.a.x);if(m)ty=m.k.length?node(m.k[0]).t:m.t}else if(C.k.length)ty=node(C.k[0]).t;break}
    out[I.a.s]=[I.a.n||'',ty];c++}
  return c}
/* 게임 폴더 파일 목록에서 Simulation 패키지 고르기: 원본 먼저, 델타가 나중(덮어씀) */
function simFiles(fl){const cut=p=>{const s=p.split('/'),i=s.findIndex(x=>/^(Data|Delta)$/i.test(x)||/^(EP|GP|SP|FP)\d+$/i.test(x));return i<0?null:s.slice(i)};
  const L=[];for(const f of fl){if(!/^Simulation(Full|Delta)Build\d*\.package$/i.test(f.name))continue;const r=cut(f.webkitRelativePath||f.name);if(!r)continue;
    const ok=(r[0].toLowerCase()=='data'&&r.length==3&&r[1].toLowerCase()=='simulation')||(r.length==2&&/^(EP|GP|SP|FP)\d+$/i.test(r[0]))||(r[0].toLowerCase()=='delta'&&r.length==3);
    if(ok)L.push({f,delta:/delta/i.test(f.name)?1:0,base:r[0].toLowerCase()=='data'||(r[0].toLowerCase()=='delta'&&/^bg$/i.test(r[1]))?0:1})}
  return L.sort((a,b)=>a.delta-b.delta||a.base-b.base)}
Tune.scan=async function(fl,ver){const L=simFiles(fl);if(!L.length)return null;const out={};let n=0;
  for(const w of L){say(`게임 특성 목록 읽는 중… ${++n}/${L.length}`);let es;try{es=await readIndex(w.f)}catch(e){continue}
    for(const e of es){if(e.t!==T_COMB)continue;try{const raw=new Uint8Array(await w.f.slice(e.off,e.off+e.fs).arrayBuffer());traitsOf(await decomp(raw,e.cp),out)}catch(er){console.warn('tune',w.f.name,er)}}}
  const tab={ver:ver||'',at:new Date().toISOString(),n:Object.keys(out).length,traits:out};await idb.set('ea:tune',tab);Tune.tab=tab;say('');return tab};
Tune.load=async function(){if(!Tune.tab)Tune.tab=await idb.get('ea:tune')||null;if(!Tune.cc)Tune.cc=await idb.get('cc:traits')||{};return Tune.tab};
/* CC 특성: Mods 패키지에서 모르는 번호의 특성 튜닝 XML을 찾아 종류를 읽음(없는 trait_type = PERSONALITY) */
async function walk(dir,pre,out,depth){for await(const[n,h]of dir.entries()){if(h.kind==='directory'){if(depth<6&&!/^(sscc_|smsm_)/.test(n))await walk(h,pre+n+'/',out,depth+1)}else if(/\.package$/i.test(n))out.push({h,p:pre+n})}}
Tune.findCC=async function(ids){await Tune.load();const want=new Set([...ids].map(String).filter(i=>!(i in Tune.cc)&&!(Tune.tab&&i in Tune.tab.traits)));if(!want.size)return 0;
  const root=S.mr||S.root&&await S.root.getDirectoryHandle('Mods').catch(()=>null);if(!root)return 0;const L=[];await walk(root,'',L,0);let n=0,found=0;const td=new TextDecoder();
  for(const w of L){if(++n%50==0)say(`CC 특성 찾는 중… ${n}/${L.length}`);let f,es;try{f=await w.h.getFile();es=await readIndex(f)}catch(e){continue}
    for(const e of es){if(e.t!==T_TRAIT)continue;const id=((BigInt(e.ih)<<32n)|BigInt(e.il)).toString();if(!want.has(id))continue;
      try{const x=td.decode(await decomp(new Uint8Array(await f.slice(e.off,e.off+e.fs).arrayBuffer()),e.cp));const nm=(x.match(/<I [^>]*\bn="([^"]+)"/)||[])[1]||'',ty=(x.match(/<E n="trait_type">\s*([A-Z_]+)\s*<\/E>/)||[])[1]||'DEFAULT';
        Tune.cc[id]=[nm,ty,w.p];want.delete(id);found++}catch(er){}}
    if(!want.size)break}
  for(const id of want)Tune.cc[id]=null;await idb.set('cc:traits',Tune.cc);say('');return found};
Tune.info=id=>{id=String(id);const t=Tune.tab&&Tune.tab.traits[id];if(t)return{n:t[0],ty:t[1]};const c=Tune.cc&&Tune.cc[id];if(c)return{n:c[0],ty:c[1],cc:c[2]};return null};
Tune._traitsOf=traitsOf;G.Tune=Tune;
})(window);
