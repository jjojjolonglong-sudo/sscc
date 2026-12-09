/* sscc — 게임 튜닝에서 특성(trait) 종류표 만들기
   게임 폴더(Program Files/…/The Sims 4)의 Simulation(Full|Delta)Build 안 '묶음 튜닝'(type 0x62E94D38, 압축된 PackedXml)을 읽어
   특성 번호 → [이름, 종류(PERSONALITY·GAMEPLAY·HIDDEN·LIKE…)] 표를 만들어 이 PC(IndexedDB 'ea:tune')에 둠.
   CC 특성은 Mods 안 특성 튜닝 XML(type 0xCB5FDDC7)에서 읽어 'cc:traits'에 둠.
   index.html의 readIndex·decomp·idb·S·say 를 씀 */
(function(G){
'use strict';
const T_COMB=0x62E94D38,T_TRAIT=0xCB5FDDC7,T_STBL=0x220557DA,NUL=-0x80000000;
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
/* 묶음 튜닝 한 개에서 특성·야망 읽기. 특성 = [이름, 종류, 연령 비트, 충돌 특성[], 이름 글 번호, 설명 글 번호, 아이콘, 묶음(Emotional…), 표시(1 CAS 숨김·2 NPC 전용·4 사람 아님)] */
const AGEB={BABY:1,INFANT:128,TODDLER:2,CHILD:4,TEEN:8,YOUNGADULT:16,ADULT:32,ELDER:64};
const hx=v=>{const n=parseInt(String(v||''),16);return isFinite(n)?n>>>0:0};
function tuneOf(u,out,asp){const{node,top}=packed(u),root=node(top);let X=null;const Rs={};
  for(const p of root.k){const n=node(p);if(n.t==='g'){X=n.k}else if(n.t==='R')Rs[n.a.n]=n.k}
  let mx=null;const R=n=>{if(n.t==='r'&&n.a.x!=null){if(!mx){mx=new Map();for(const p of X||[]){const m=node(p);if(m.a.x!=null)mx.set(m.a.x,m)}}return mx.get(n.a.x)||n}return n};
  const val=n=>{n=R(n);if(n.t==='T'||n.t==='E')return n.k.length?node(n.k[0]).t:'';if(n.t==='L')return n.k.map(c=>val(node(c)));
    if(n.t==='U'){const o={};for(const c of n.k){const x=node(c);o[x.a.n]=val(x)}return o}if(n.t==='V'){const o={_t:n.a.t};for(const c of n.k){const x=node(c);o[x.a.n]=val(x)}return o}return null};
  const fields=I=>{const o={};for(const c of I.k){const x=node(c);if(x.a.n)o[x.a.n]=x}return o};
  let c=0;for(const ip of Rs.trait||[]){const I=node(ip);if(!I.a.s)continue;const f=fields(I),v=k=>f[k]?val(f[k]):null;
    const ty=v('trait_type')||'PERSONALITY',ages=(v('ages')||[]).reduce((m,a)=>m|(AGEB[a]||0),0),conf=(v('conflicting_traits')||[]).filter(Boolean).map(String);
    const tags=v('tags')||[],grp=(tags.find(t=>/^TraitGroup_/.test(t))||'').slice(11),sp=(v('species')||[]).filter(Boolean);
    const fl=(/true/i.test(v('cas_trait_hidden')||'')?1:0)|(/true/i.test(v('is_npc_only')||'')?2:0)|(sp.length&&!sp.includes('HUMAN')?4:0);
    out[I.a.s]=[I.a.n||'',ty,ages,conf,hx(v('display_name')),hx(v('trait_description')),v('icon')||'',grp,fl];c++}
  if(asp){for(const ip of Rs.aspiration_track||[]){const I=node(ip);if(!I.a.s)continue;const f=fields(I),v=k=>f[k]?val(f[k]):null;
      asp.trk[I.a.s]=[I.a.n||'',v('category')||'',v('primary_trait')||'',hx(v('display_text')),hx(v('description_text')),v('icon')||'',/true/i.test(v('is_hidden_unlockable')||'')?1:0,(v('aspirations')||[]).filter(u=>u&&u.value).map(u=>String(u.value))]}   /* [7] = 단계 목표(LEVEL_1~) 번호 — 세이브 30.6.1에 달성한 단계 번호가 쌓임(smsm이 '달성한 야망'에 씀) */
    for(const ip of Rs.aspiration_category||[]){const I=node(ip);if(!I.a.s)continue;const f=fields(I),v=k=>f[k]?val(f[k]):null;
      asp.cat[I.a.s]=[I.a.n||'',hx(v('display_text')),/true/i.test(v('is_sim_info_panel')||'')?1:0,+(v('ui_sort_order')||0)]}
    /* 기술(statistic 중 Skill): [이름, 레벨 종류(MAJOR·MINOR·CHILD·TODDLER…), 연령 비트, 이름 글번호, 숨김] */
    asp.sk=asp.sk||{};for(const ip of Rs.statistic||[]){const I=node(ip);if(!I.a.s||I.a.c!=='Skill')continue;const f=fields(I),v=k=>f[k]?val(f[k]):null;
      asp.sk[I.a.s]=[I.a.n||'',v('skill_level_type')||'MAJOR',(v('ages')||[]).reduce((m,a)=>m|(AGEB[a]||0),0),hx(v('stat_name')),/true/i.test(v('hidden')||'')?1:0]}
    /* 레벨마다 필요한 점수(statistics.skill 모듈의 SKILL_LEVEL_LIST) */
    for(const ip of Rs.tun||[]){const I=node(ip);if(I.a.n!=='statistics.skill')continue;const C0=node(I.k[0]);for(const c of (C0&&C0.k)||[]){const x=node(c);if(x.a.n!=='SKILL_LEVEL_LIST')continue;
      asp.skl=asp.skl||{};for(const u of x.k){const U=R(node(u));let key='',vals=[];for(const q of U.k){const y=R(node(q));if(y.t==='E')key=y.k.length?node(y.k[0]).t:'';else if(y.t==='L')vals=val(y).map(Number)}if(key)asp.skl[key]=vals}}}}
  return c}
function traitsOf(u,out){return tuneOf(u,out,null)}
/* 글 묶음(STBL): 'STBL' · 판 u16 · 압축 u8 · 개수 u64 · 2 · 글 길이 u32, 줄 = 번호 u32 · u8 · 길이 u16 · 글 */
function stbl(u,want,out){if(u[0]!==83||u[1]!==84||u[2]!==66||u[3]!==76)return 0;const dv=new DataView(u.buffer,u.byteOffset,u.byteLength),n=Number(dv.getBigUint64(7,true)),td=new TextDecoder();
  let p=21,c=0;for(let i=0;i<n&&p+7<=u.length;i++){const k=dv.getUint32(p,true),L=dv.getUint16(p+5,true);p+=7;if(!want||want.has(k)){out[k]=td.decode(u.subarray(p,p+L));c++}p+=L}return c}
/* 게임 폴더 파일 목록에서 Simulation 패키지 고르기: 원본 먼저, 델타가 나중(덮어씀) */
function simFiles(fl){const cut=p=>{const s=p.split('/'),i=s.findIndex(x=>/^(Data|Delta)$/i.test(x)||/^(EP|GP|SP|FP)\d+$/i.test(x));return i<0?null:s.slice(i)};
  const L=[];for(const f of fl){if(!/^Simulation(Full|Delta)Build\d*\.package$/i.test(f.name))continue;const r=cut(f.webkitRelativePath||f.name);if(!r)continue;
    const ok=(r[0].toLowerCase()=='data'&&r.length==3&&r[1].toLowerCase()=='simulation')||(r.length==2&&/^(EP|GP|SP|FP)\d+$/i.test(r[0]))||(r[0].toLowerCase()=='delta'&&r.length==3);
    if(ok)L.push({f,delta:/delta/i.test(f.name)?1:0,base:r[0].toLowerCase()=='data'||(r[0].toLowerCase()=='delta'&&/^bg$/i.test(r[1]))?0:1})}
  return L.sort((a,b)=>a.delta-b.delta||a.base-b.base)}
Tune.scan=async function(fl,ver){const L=simFiles(fl);if(!L.length)return null;const out={},asp={trk:{},cat:{}};let n=0;
  for(const w of L){say(`게임 특성·야망 목록 읽는 중… ${++n}/${L.length}`);let es;try{es=await readIndex(w.f)}catch(e){continue}
    for(const e of es){if(e.t!==T_COMB)continue;try{const raw=new Uint8Array(await w.f.slice(e.off,e.off+e.fs).arrayBuffer());tuneOf(await decomp(raw,e.cp),out,asp)}catch(er){console.warn('tune',w.f.name,er)}}}
  /* 이름·설명 글: 설치된 언어의 Strings_…package(한국어가 있으면 한국어만) */
  const want=new Set();for(const k in out){if(out[k][4])want.add(out[k][4]);if(out[k][5])want.add(out[k][5])}for(const k in asp.trk){want.add(asp.trk[k][3]);want.add(asp.trk[k][4])}for(const k in asp.cat)want.add(asp.cat[k][1]);for(const k in asp.sk||{})want.add(asp.sk[k][3]);
  let SF=fl.filter(f=>/^Strings_KOR_KR\.package$/i.test(f.name));if(!SF.length)SF=fl.filter(f=>/^Strings_ENG_US\.package$/i.test(f.name));
  const str={};let loc=null;n=0;for(const f of SF){say(`게임 글 읽는 중… ${++n}/${SF.length}`);let es;try{es=await readIndex(f)}catch(e){continue}
    for(const e of es){if(e.t!==T_STBL)continue;if(loc==null)loc=e.ih>>>24;try{stbl(await decomp(new Uint8Array(await f.slice(e.off,e.off+e.fs).arrayBuffer()),e.cp),want,str)}catch(er){}}}
  const tab={v:4,ver:ver||'',at:new Date().toISOString(),n:Object.keys(out).length,traits:out,asp,str,loc:loc==null?0:loc};await idb.set('ea:tune',tab);Tune.tab=tab;say('');return tab};
Tune.load=async function(){if(!Tune.tab)Tune.tab=await idb.get('ea:tune')||null;if(!Tune.cc)Tune.cc=await idb.get('cc:traits')||{};if(!Tune.cc2)Tune.cc2=await idb.get('cc:tr2')||null;return Tune.tab};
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
/* CC 특성 전부(편집 화면 고르기용): Mods의 특성 튜닝 XML + 같은 파일의 글 묶음. 파일마다 크기·시각으로 기억해서 바뀐 것만 다시 읽음 → 'cc:tr2' */
function ccTrait(x,id){const g=(re)=>(x.match(re)||[])[1]||'',lst=n=>{const m=x.match(new RegExp('<L n="'+n+'">([\\s\\S]*?)</L>'));return m?[...m[1].matchAll(/<[ET][^>]*>\s*([^<\s]+)\s*<\/[ET]>/g)].map(z=>z[1]):[]};
  const ty=g(/<E n="trait_type">\s*([A-Z_]+)\s*<\/E>/)||'PERSONALITY',ages=lst('ages').reduce((m,a)=>m|(AGEB[a]||0),0),sp=lst('species');
  const tg=lst('tags'),grp=(tg.find(t=>/^TraitGroup_/.test(t))||'').slice(11);
  const fl=(/<T n="cas_trait_hidden">\s*True/i.test(x)?1:0)|(/<T n="is_npc_only">\s*True/i.test(x)?2:0)|(sp.length&&!sp.includes('HUMAN')?4:0);
  return[g(/<I [^>]*\bn="([^"]+)"/),ty,ages,lst('conflicting_traits'),hx(g(/<T n="display_name">\s*(0x[0-9A-Fa-f]+)/)),hx(g(/<T n="trait_description">\s*(0x[0-9A-Fa-f]+)/)),g(/<T n="icon">\s*([0-9a-fA-F:]+)/),grp,fl]}
Tune.scanCC=async function(force){await Tune.load();const C=(!force&&Tune.cc2)||{pk:{},tr:{},str:{}},loc=Tune.tab&&Tune.tab.loc||0;
  const root=S.mr||S.root&&await S.root.getDirectoryHandle('Mods').catch(()=>null);if(!root)return C;const L=[];await walk(root,'',L,0);const td=new TextDecoder(),seen=new Set(),H=new Map();let n=0;
  /* 1) 특성 튜닝 (pk = [크기, 시각, 특성 번호들, 글 묶음 있음(옷·머리 같은 CAS 파일 빼고)]) */
  for(const w of L){seen.add(w.p);H.set(w.p,w.h);if(++n%40==0)say(`CC 특성 찾는 중… ${n}/${L.length}`);let f;try{f=await w.h.getFile()}catch(e){continue}
    const old=C.pk[w.p];if(old&&old[0]===f.size&&old[1]===f.lastModified)continue;if(old)for(const id of old[2])delete C.tr[id];
    let es;try{es=await readIndex(f)}catch(e){C.pk[w.p]=[f.size,f.lastModified,[],0];continue}const ids=[];
    for(const e of es){if(e.t!==T_TRAIT)continue;const id=((BigInt(e.ih)<<32n)|BigInt(e.il)).toString();
      try{const r=ccTrait(td.decode(await decomp(new Uint8Array(await f.slice(e.off,e.off+e.fs).arrayBuffer()),e.cp)));r.push(w.p);C.tr[id]=r;ids.push(id)}catch(er){}}
    C.pk[w.p]=[f.size,f.lastModified,ids,es.some(e=>e.t===T_STBL)&&!es.some(e=>e.t===0x034AEECB)?1:0];C.miss=1}
  for(const p in C.pk)if(!seen.has(p)){for(const id of C.pk[p][2])delete C.tr[id];delete C.pk[p]}
  /* 2) 이름·설명 글: 번역 파일이 따로 있는 경우가 많아서 글 묶음이 있는 모든 파일에서 찾음(설치 언어 → 영어 → 아무거나) */
  const want=new Set();for(const id in C.tr){const r=C.tr[id];for(const h of[r[4],r[5]])if(h&&!(h in C.str))want.add(h)}
  if(want.size&&C.miss){n=0;const P=Object.keys(C.pk).filter(p=>C.pk[p][3]);const got={};
    for(const p of P){if(++n%20==0)say(`CC 특성 이름 찾는 중… ${n}/${P.length}`);try{const f=await H.get(p).getFile(),es=await readIndex(f);
      for(const e of es){if(e.t!==T_STBL)continue;const lc=e.ih>>>24,rk=lc===loc?0:lc===0?1:2,tmp={};stbl(await decomp(new Uint8Array(await f.slice(e.off,e.off+e.fs).arrayBuffer()),e.cp),want,tmp);
        for(const k in tmp)if(!got[k]||got[k][0]>rk)got[k]=[rk,tmp[k]]}}catch(er){}}
    for(const k in got)C.str[k]=got[k][1]}
  C.miss=0;C.at=Date.now();Tune.cc2=C;await idb.set('cc:tr2',C);say('');return C};
/* 특성 하나 자세히: {id,n 튜닝 이름,ty,ages,conf,ko 표시 이름,dsc 설명,dn,dh,icon,grp,fl,cc 파일} */
Tune.tr=id=>{id=String(id);const t=Tune.tab&&Tune.tab.traits[id],c=!t&&Tune.cc2&&Tune.cc2.tr[id],r=t||c;if(!r)return null;const S2=t?Tune.tab.str:Tune.cc2.str;
  return{id,n:r[0],ty:r[1],ages:r[2]||0,conf:r[3]||[],dn:r[4]||0,dh:r[5]||0,ko:(r[4]&&S2[r[4]])||'',dsc:(r[5]&&S2[r[5]])||'',icon:r[6]||'',grp:r[7]||'',fl:r[8]||0,cc:c?r[9]:null}};
/* 기술: {id,n,lt,ages,ko,hid} · 레벨 L이 되는 점수(누적) */
Tune.skill=id=>{const a=Tune.tab&&Tune.tab.asp&&Tune.tab.asp.sk&&Tune.tab.asp.sk[String(id)];if(!a)return null;return{id:String(id),n:a[0],lt:a[1],ages:a[2],ko:Tune.tab.str[a[3]]||'',hid:a[4]}};
Tune.skillPts=(lt,L)=>{const T=Tune.tab&&Tune.tab.asp&&Tune.tab.asp.skl;const v=(T&&(T[lt]||T.MAJOR))||[100,1440,2160,3600,5280,7200,10140,13440,17100,21120];let p=0;for(let i=0;i<L-1&&i<v.length;i++)p+=v[i];return p};
Tune.skillLv=(lt,pts)=>{const T=Tune.tab&&Tune.tab.asp&&Tune.tab.asp.skl;const v=(T&&(T[lt]||T.MAJOR))||[100,1440,2160,3600,5280,7200,10140,13440,17100,21120];let p=0,L=1;for(const x of v){if(pts+1e-3>=p+x){p+=x;L++}else break}return Math.min(L,v.length)};
Tune.asp=id=>{const a=Tune.tab&&Tune.tab.asp&&Tune.tab.asp.trk[String(id)];if(!a)return null;const c=Tune.tab.asp.cat[a[1]]||[],S2=Tune.tab.str;
  return{id:String(id),n:a[0],cat:a[1],catN:c[0]||'',catKo:(c[1]&&S2[c[1]])||'',sip:c[2]||0,ord:c[3]||0,pt:a[2],dn:a[3],dh:a[4],ko:S2[a[3]]||'',dsc:S2[a[4]]||'',icon:a[5],hid:a[6]}};
Tune.info=id=>{id=String(id);const t=Tune.tab&&Tune.tab.traits[id];if(t)return{n:t[0],ty:t[1]};const c=Tune.cc&&Tune.cc[id];if(c)return{n:c[0],ty:c[1],cc:c[2]};const d=Tune.cc2&&Tune.cc2.tr[id];if(d)return{n:d[0],ty:d[1],cc:d[9]};return null};
Tune._traitsOf=traitsOf;Tune._packed=packed;Tune._tuneOf=tuneOf;Tune._stbl=stbl;Tune._ccTrait=ccTrait;G.Tune=Tune;
})(window);
