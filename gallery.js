/* sscc — 심즈4 갤러리(Tray 폴더) 가족 보기·격리(1단계)
   가족 하나 = 같은 번호로 묶인 파일들
     0x00000001!<가족>.trayitem      가족 정보(이름·설명·심 이름) — 8바이트 머리 + protobuf
     0x00000000!<가족>.householdbinary 게임이 불러오는 데이터
     0x????xx02/03!<가족>.hhi         가족 사진(작은·큰)
     0x000000i3!<..가족+i>.sgi        i번째 심 사진(아래 48비트 = 가족 번호 + i)
   격리 = The Sims 4/sscc_격리/Tray/ 로 옮김(게임이 안 읽음) → 복원·완전 삭제
   index.html의 S·$·E·say·dirAt·needWrite·QDIR 를 씀 */
(function(G){
'use strict';
const GL={list:null,busy:false,q:'',sort:'new',showQ:false,sel:null,url:new Map(),err:''};
const RX=/^0x([0-9a-f]{8})!0x([0-9a-f]{16})\.(trayitem|householdbinary|hhi|sgi)$/i;
const lo48=h=>BigInt('0x'+h)&0xffffffffffffn;
/* ---------- protobuf ---------- */
function pb(b,s,e){const o=[];let p=s;const vi=()=>{let r=0n,sh=0n;for(;;){const x=b[p++];r|=BigInt(x&127)<<sh;sh+=7n;if(x<128)return r}};
  while(p<e){const k=Number(vi()),f=k>>3,w=k&7;if(!f)throw 0;if(w==0)o.push({f,v:vi()});else if(w==1){o.push({f,s:p,e:p+8});p+=8}else if(w==5){o.push({f,s:p,e:p+4});p+=4}else if(w==2){const n=Number(vi());o.push({f,s:p,e:p+n});p+=n}else throw 0}
  if(p!==e)throw 0;return o}
const td=new TextDecoder();
function parseTray(b){const top=pb(b,8,b.length),str=(L,f)=>{const x=L.find(z=>z.f==f&&z.e!=null);return x?td.decode(b.subarray(x.s,x.e)):''},num=(L,f)=>{const x=L.find(z=>z.f==f&&z.v!=null);return x?x.v:null};
  const o={name:str(top,4),desc:str(top,5),creator:str(top,7),sims:[]};const t=num(top,11);if(t)o.at=Number(t-62135596800n)*1000;
  const h=top.find(z=>z.f==10&&z.e!=null);if(h){const c=pb(b,h.s,h.e).find(z=>z.f==2&&z.e!=null);
    if(c)for(const s of pb(b,c.s,c.e).filter(z=>z.f==2&&z.e!=null)){const m=pb(b,s.s,s.e);o.sims.push({first:str(m,3),last:str(m,4),id:num(m,5),age:num(m,6)})}}
  return o}
/* ---------- .householdbinary 속 심 옵션(성별·연애 특성 쌍) — smsm s4save.js와 같은 특성 번호 ----------
   파일 = u32 2 · u32 L1(4번 바이트부터 첫 덩어리 끝까지) · u32 0 · u32 N(protobuf 길이) · protobuf · 나머지(그림 등, 그대로)
   protobuf: 1 가구 → 6 심(반복) → 1 심 번호(fixed64)·5 이름·6 성·7 성별(4096 남·8192 여)·30→10→1 특성 목록(packed varint) */
const OPT={lact:[274985,275052],stand:[136876,137718],attrM:[276493,276495],attrF:[276492,276494],explore:[276496,276497],wooM:[291674,292093],wooF:[291675,292092],jEmo:[361821,361822],jPhy:[361819,361820],jWoo:[373825,373826],bound:[361823,361824],frame:[136877,136878],cloth:[136879,136880]};
const STK={1:'baby',128:'infant',2:'toddler',4:'child',8:'teen',16:'young_adult',32:'adult',64:'elder'},STO=[1,128,2,4,8,16,32,64];
/* 지금 게임 플레이의 수명(smsm이 MCCC·게임 수명에서 맞춰 둔 smsm_lifetime) — smsm_공용/지금플레이.txt로 플레이를 알아냄 */
async function lifeLoad(){try{const fh=await S.mr.getFileHandle('지금플레이.txt'),cur=JSON.parse(await(await fh.getFile()).text());if(!cur||!cur.id)return null;
  const [lt]=await Core.rest(`smsm_lifetime?play=eq.${cur.id}&select=*`),[pl]=await Core.rest(`smsm_play?id=eq.${cur.id}&select=goal,folder`);
  return lt?{name:(pl&&(pl.goal||pl.folder))||cur.name||cur.folder||'',d:lt}:null}catch(e){return null}}
const SELK={frame:1,cloth:1},AGN={1:'아기',128:'영아',2:'유아',4:'어린이',8:'청소년',16:'청년',32:'중년',64:'노년'};
const EDC=[['lact','모유 수유'],['stand','서서 소변'],['attrM','끌림 남'],['attrF','끌림 여'],['explore','지향 알아가는 중'],['wooM','우후 남'],['wooF','우후 여'],['jEmo','정서 질투'],['jPhy','신체 질투'],['jWoo','우후 질투'],['bound','경계선 알아가는 중'],['frame','신체 골격'],['cloth','선호 패션']];
const RL={preg:'임신 가능',impreg:'임신시킴',none:'임신 불가',both:'임신 가능·시킴'};
function sc(b,s,e){const o=[];let p=s;const vi=()=>{let r=0n,sh=0n;for(;;){const x=b[p++];r|=BigInt(x&127)<<sh;sh+=7n;if(x<128)return r}};
  while(p<e){const h=p,k=Number(vi()),f=k>>3,w=k&7;if(!f)throw new Error('pb');if(w==0){const v=vi();o.push({f,w,h,a:h,c:p,v})}else if(w==1){o.push({f,w,h,a:p,c:p+8});p+=8}else if(w==5){o.push({f,w,h,a:p,c:p+4});p+=4}else if(w==2){const n=Number(vi());o.push({f,w,h,a:p,c:p+n});p+=n}else throw new Error('pb')}
  if(p!==e)throw new Error('pb');return o}
const vlist=(b,a,c)=>{const o=[];let p=a;while(p<c){let r=0n,sh=0n;for(;;){const q=b[p++];r|=BigInt(q&127)<<sh;sh+=7n;if(q<128)break}o.push(r.toString())}return o};
const venc=n=>{n=BigInt(n);const o=[];do{let x=Number(n&127n);n>>=7n;if(n)x|=128;o.push(x)}while(n);return o};
function hbRead(b){const dv=new DataView(b.buffer,b.byteOffset,b.byteLength);if(dv.getUint32(0,true)!==2)throw new Error('모르는 가족 파일 형식이에요');
  const N=dv.getUint32(12,true),pa=16,pe=16+N;if(pe>b.length)throw new Error('가족 파일 길이가 맞지 않아요');
  const hh=sc(b,pa,pe).find(z=>z.f==1&&z.w==2);if(!hh)throw new Error('가족 정보를 못 찾았어요');const sims=[];
  const hn=sc(b,hh.a,hh.c).find(z=>z.f==3&&z.w==2),name=hn?td.decode(b.subarray(hn.a,hn.c)):'';
  for(const x of sc(b,hh.a,hh.c)){if(x.f!=6||x.w!=2)continue;const L=sc(b,x.a,x.c),g=f=>L.find(z=>z.f==f),idF=L.find(z=>z.f==1&&z.w==1);
    const str=f=>{const z=L.find(q=>q.f==f&&q.w==2);return z?td.decode(b.subarray(z.a,z.c)):''},gd=L.find(z=>z.f==7&&z.w==0);
    const at=L.find(z=>z.f==30&&z.w==2),t10=at&&sc(b,at.a,at.c).find(z=>z.f==10&&z.w==2),t1=t10&&sc(b,t10.a,t10.c).find(z=>z.f==1&&z.w==2);
    const tr=new Set();if(t1){let p=t1.a;while(p<t1.c){let r=0,m=1;for(;;){const q=b[p++];r+=(q&127)*m;m*=128;if(q<128)break}tr.add(r)}}
    const o={};for(const k in OPT){const[y,n]=OPT[k];o[k]=tr.has(y)?true:tr.has(n)?false:null}
    const P=tr.has(136875),I=tr.has(136874),sg=L.find(z=>z.f==8&&z.w==0),pg=L.find(z=>z.f==13&&z.w==5);
    const ap=L.find(z=>z.f==34&&z.w==0),f13=at&&sc(b,at.a,at.c).find(z=>z.f==13&&z.w==2),sk={};
    if(f13)for(const e of sc(b,f13.a,f13.c)){if(e.f!=1||e.w!=2)continue;const E2=sc(b,e.a,e.c),i=E2.find(q=>q.f==1&&q.w==0),v=E2.find(q=>q.f==2&&q.w==5);if(i)sk[String(i.v)]=v?dv.getFloat32(v.a,true):0}
    sims.push({sk,id:idF?dv.getBigUint64(idF.a,true).toString():'',first:str(5),last:str(6),trs:t1?vlist(b,t1.a,t1.c):[],asp:ap?String(ap.v):null,male:gd?Number(gd.v)==4096:null,stage:sg?Number(sg.v):null,prog:pg?dv.getFloat32(pg.a,true):null,tl:!!t1,opt:o,repro:P&&I?'both':P?'preg':I?'impreg':(tr.has(137716)||tr.has(137717))?'none':null})}
  return{name,sims}}
/* 고친 곳(ed: {lo,hi,b})을 넣고 감싼 칸 길이를 다시 셈 */
/* ed.app = 그 칸 안 맨 끝에 새 칸 덧붙이기(없던 이름 칸 등) */
const cat=a=>{const n=a.reduce((t,c)=>t+c.length,0),r=new Uint8Array(n);let q=0;for(const c of a){r.set(c,q);q+=c.length}return r};
const te=new TextEncoder(),strF=(f,t)=>{const v=te.encode(t);return cat([Uint8Array.from(venc((f<<3)|2)),Uint8Array.from(venc(v.length)),v])};
function setStr(L,f,t,x,ed){const z=L.find(q=>q.f==f&&q.w==2);if(z)ed.push({lo:z.a,hi:z.c,b:te.encode(t)});else if(t)ed.push({lo:x.a,hi:x.c,app:true,b:strF(f,t)})}
function rebuild(b,s,e,ed){const out=[];let p=s;
  for(const x of sc(b,s,e)){if(ed.some(z=>z.del&&z.lo==x.h&&z.hi==x.c)){out.push(b.subarray(p,x.h));p=x.c;continue}
    {const rw=ed.find(z=>z.raw&&z.lo==x.h&&z.hi==x.c);if(rw){out.push(b.subarray(p,x.h),rw.b);p=x.c;continue}}
    if(x.w!=2){const ex=ed.find(z=>z.lo==x.a&&z.hi==x.c&&!z.app);if(ex){out.push(b.subarray(p,x.a),ex.b);p=x.c}continue}const mine=ed.filter(z=>z.lo>=x.a&&z.hi<=x.c);
    if(!mine.length){continue}
    out.push(b.subarray(p,x.h));const hd=venc((x.f<<3)|2);let body;
    const own=z=>z.lo==x.a&&z.hi==x.c&&!z.del,ex=mine.find(z=>own(z)&&!z.app);
    if(ex)body=ex.b;else{const inner=mine.filter(z=>!own(z));body=inner.length?rebuild(b,x.a,x.c,inner):b.subarray(x.a,x.c);const ap=mine.filter(z=>own(z)&&z.app);if(ap.length)body=cat([body,...ap.map(z=>z.b)])}
    out.push(Uint8Array.from([...hd,...venc(body.length)]),body);p=x.c}
  out.push(b.subarray(p,e));const n=out.reduce((a,c)=>a+c.length,0),r=new Uint8Array(n);let q=0;for(const c of out){r.set(c,q);q+=c.length}return r}
function hbWrite(b,changes,hname){const dv=new DataView(b.buffer,b.byteOffset,b.byteLength),N=dv.getUint32(12,true),pa=16,pe=16+N;
  const hh=sc(b,pa,pe).find(z=>z.f==1&&z.w==2),C=new Map(changes.map(c=>[String(c.id),c])),ed=[],done=new Set(),HL=sc(b,hh.a,hh.c);
  if(hname!==undefined)setStr(HL,3,hname,hh,ed);
  for(const x of HL){if(x.f!=6||x.w!=2)continue;const L=sc(b,x.a,x.c),idF=L.find(z=>z.f==1&&z.w==1);if(!idF)continue;
    const id=dv.getBigUint64(idF.a,true).toString(),c=C.get(id);if(!c)continue;done.add(id);
    if(c.first!==undefined)setStr(L,5,c.first,x,ed);if(c.last!==undefined)setStr(L,6,c.last,x,ed);
    if(c.prog!==undefined){const f=new Uint8Array(4);new DataView(f.buffer).setFloat32(0,c.prog,true);const z=L.find(q=>q.f==13&&q.w==5);
      if(z)ed.push({lo:z.a,hi:z.c,b:f});else ed.push({lo:x.a,hi:x.c,app:true,b:cat([Uint8Array.from(venc((13<<3)|5)),f])})}
    if(c.sk){/* 기술 = 심 30→13: 줄마다 {1 기술 번호, 2 점수(float)}. 바꾼 기술만 고치고 나머지 줄은 그대로 */
      const at=L.find(z=>z.f==30&&z.w==2);if(!at)throw new Error('기술 칸을 못 찾은 심이 있어요');const A=sc(b,at.a,at.c),f13=A.find(z=>z.f==13&&z.w==2);
      const ent=f13?sc(b,f13.a,f13.c).filter(z=>z.f==1&&z.w==2).map(z=>{const i=sc(b,z.a,z.c).find(q=>q.f==1&&q.w==0);return{id:i?String(i.v):'',raw:b.slice(z.h,z.c)}}):[];
      const one=(id,pts)=>{const f=new Uint8Array(5);f[0]=0x15;new DataView(f.buffer).setFloat32(1,pts,true);return lenF(1,cat([kv(1,BigInt(id)),f]))};
      for(const id in c.sk){const i=ent.findIndex(q=>q.id===String(id));if(c.sk[id]==null){if(i>=0)ent.splice(i,1)}else if(i>=0)ent[i].raw=one(id,c.sk[id]);else ent.push({id,raw:one(id,c.sk[id])})}
      const body=cat(ent.map(q=>q.raw));
      if(f13)ed.push({lo:f13.a,hi:f13.c,b:body});else{const nx=A.find(z=>z.f>13);if(nx)ed.push({lo:nx.h,hi:nx.c,raw:true,b:cat([lenF(13,body),b.slice(nx.h,nx.c)])});else ed.push({lo:at.a,hi:at.c,app:true,b:lenF(13,body)})}}
    if(c.asp!==undefined){const z=L.find(q=>q.f==34&&q.w==0);if(z)ed.push({lo:z.h,hi:z.c,raw:true,b:kv(34,BigInt(c.asp))});else ed.push({lo:x.a,hi:x.c,app:true,b:kv(34,BigInt(c.asp))})}
    if(c.repro===undefined&&!c.opt&&!c.rm&&!c.add)continue;
    const at=L.find(z=>z.f==30&&z.w==2),t10=at&&sc(b,at.a,at.c).find(z=>z.f==10&&z.w==2),t1=t10&&sc(b,t10.a,t10.c).find(z=>z.f==1&&z.w==2);
    if(!t1)throw new Error('특성 목록이 없는 심이 있어요');
    let tr=vlist(b,t1.a,t1.c);
    /* 쌍의 다른 쪽이 있던 자리에 그대로 바꿔 끼움(순서 유지), 없으면 끝에 */
    const put=(P0,v)=>{const P=P0.map(String);v=String(v);const i=tr.findIndex(x=>P.includes(x));if(i<0)tr.push(v);else{tr[i]=v;tr=tr.filter((x,j)=>j<=i||!P.includes(x))}};
    if(c.repro!==undefined){const r=c.repro;put([136875,137716],(r=='preg'||r=='both')?136875:137716);put([136874,137717],(r=='impreg'||r=='both')?136874:137717)}
    if(c.opt)for(const k in c.opt){const P=OPT[k];if(!P||typeof c.opt[k]!=='boolean')continue;put(P,c.opt[k]?P[0]:P[1])}
    /* 성격 특성·야망 보너스: 빠지는 것 자리에 새것을 끼우고 남으면 끝에 */
    if(c.rm||c.add){const rm=(c.rm||[]).map(String),add=(c.add||[]).map(String).filter(v=>!tr.includes(v)||rm.includes(v));const q=[...add];
      tr=tr.flatMap(v=>rm.includes(v)?(q.length?[q.shift()]:[]):[v]);tr.push(...q)}
    ed.push({lo:t1.a,hi:t1.c,b:Uint8Array.from(tr.flatMap(v=>venc(BigInt(v))))})}
  if(done.size!==C.size)throw new Error('파일에서 못 찾은 심이 있어요(파일이 바뀌었을 수 있어요)');
  const np=rebuild(b,pa,pe,ed),d=np.length-N,out=new Uint8Array(b.length+d);
  out.set(b.subarray(0,16));out.set(np,16);out.set(b.subarray(pe),16+np.length);
  const ov=new DataView(out.buffer);ov.setUint32(4,dv.getUint32(4,true)+d,true);ov.setUint32(12,np.length,true);
  /* 다시 읽어서 확인 */
  const r=hbRead(out),o=hbRead(b);if(r.sims.length!==o.sims.length)throw new Error('확인 실패: 심 수가 달라졌어요 — 저장하지 않았어요');
  if(hname!==undefined&&r.name!==hname)throw new Error('확인 실패: 가족 이름이 안 바뀌었어요 — 저장하지 않았어요');
  for(const c of changes){const s=r.sims.find(z=>z.id==String(c.id));if(!s||c.repro!==undefined&&s.repro!==c.repro||c.opt&&Object.keys(c.opt).some(k=>s.opt[k]!==c.opt[k])||c.first!==undefined&&s.first!==c.first||c.last!==undefined&&s.last!==c.last||c.prog!==undefined&&Math.abs(s.prog-c.prog)>1e-3||c.asp!==undefined&&s.asp!==String(c.asp)||c.sk&&Object.keys(c.sk).some(k=>c.sk[k]==null?k in s.sk:Math.abs((s.sk[k]??-1)-c.sk[k])>.01)||(c.add||[]).some(v=>!s.trs.includes(String(v)))||(c.rm||[]).some(v=>!(c.add||[]).map(String).includes(String(v))&&s.trs.includes(String(v))))throw new Error('확인 실패: 값이 안 바뀌었어요 — 저장하지 않았어요')}
  for(const s of o.sims){if(C.has(s.id))continue;const t=r.sims.find(z=>z.id==s.id);if(JSON.stringify(s)!==JSON.stringify(t))throw new Error('확인 실패: 다른 심이 바뀌었어요 — 저장하지 않았어요')}
  return out}

/* ---------- 심 떼어내기: 가족에서 심 하나만 남긴 새 가족 파일을 만듦(원래 가족은 그대로) ----------
   householdbinary: 가구 2 = 가구 번호(varint), 심 6(반복)·심 4 = 가구 번호(fixed64)·15 배우자(fixed64)·30→14→1 가계도 {1 관계, 2 심}·30→14→3 {1 심,…},
   가구 21 = 가구 기록(심 번호가 든 줄 있음), 맨 위 3 = 가장 심. 같이 살던 심을 가리키는 가계도·배우자·가구 기록은 지움(사용자 결정) */
const kv=(f,v)=>Uint8Array.from([...venc((f<<3)|0),...venc(v)]),u64=v=>{const a=new Uint8Array(8);new DataView(a.buffer).setBigUint64(0,BigInt(v),true);return a};
function varsIn(b,x){try{const o=[];for(const z of sc(b,x.a,x.c)){if(z.w==0)o.push(String(z.v));else if(z.w==2)o.push(...varsIn(b,z))}return o}catch(e){return[]}}
function hbSplit(b,keepId,newHH){const dv=new DataView(b.buffer,b.byteOffset,b.byteLength),N=dv.getUint32(12,true),pa=16,pe=16+N,top=sc(b,pa,pe);
  const hh=top.find(z=>z.f==1&&z.w==2),HL=sc(b,hh.a,hh.c),ed=[],ids=[];
  for(const x of HL)if(x.f==6&&x.w==2){const L=sc(b,x.a,x.c),i=L.find(z=>z.f==1&&z.w==1);ids.push({id:i?dv.getBigUint64(i.a,true).toString():'',x,L})}
  const me=ids.find(z=>z.id==keepId);if(!me)throw new Error('가족 파일에서 그 심을 못 찾았어요');const gone=new Set(ids.filter(z=>z!==me).map(z=>z.id));
  for(const z of ids)if(z!==me)ed.push({del:true,lo:z.x.h,hi:z.x.c});
  const h2=HL.find(z=>z.f==2&&z.w==0);if(h2)ed.push({lo:h2.a,hi:h2.c,b:kv(2,newHH)});
  const h21=HL.find(z=>z.f==21&&z.w==2);if(h21)for(const e of sc(b,h21.a,h21.c))if(varsIn(b,e).some(v=>gone.has(v)))ed.push({del:true,lo:e.h,hi:e.c});
  const t3=top.find(z=>z.f==3&&z.w==0);if(t3)ed.push({lo:t3.a,hi:t3.c,b:kv(3,BigInt(keepId))});
  const f4=me.L.find(z=>z.f==4&&z.w==1);if(f4)ed.push({lo:f4.a,hi:f4.c,b:u64(newHH)});
  const f15=me.L.find(z=>z.f==15&&z.w==1);if(f15&&gone.has(dv.getBigUint64(f15.a,true).toString()))ed.push({lo:f15.a,hi:f15.c,b:u64(0)});
  const at=me.L.find(z=>z.f==30&&z.w==2);let cut=0;
  if(at)for(const g of sc(b,at.a,at.c))if(g.f==14&&g.w==2)for(const y of sc(b,g.a,g.c))if(y.w==2&&varsIn(b,y).some(v=>gone.has(v))){ed.push({del:true,lo:y.h,hi:y.c});cut++}
  const np=rebuild(b,pa,pe,ed),d=np.length-N,out=new Uint8Array(b.length+d);out.set(b.subarray(0,16));out.set(np,16);out.set(b.subarray(pe),16+np.length);
  const ov=new DataView(out.buffer);ov.setUint32(4,dv.getUint32(4,true)+d,true);ov.setUint32(12,np.length,true);
  const r=hbRead(out),o=hbRead(b),a=o.sims.find(z=>z.id==keepId);if(r.sims.length!==1||r.sims[0].id!==keepId||JSON.stringify(r.sims[0].opt)!==JSON.stringify(a.opt))throw new Error('확인 실패 — 만들지 않았어요');
  return{out,cut,spouse:!!(f15&&gone.has(dv.getBigUint64(f15.a,true).toString()))}}
function tiSplit(b,keepId,newHH,name){const ed=[],top=sc(b,8,b.length);
  const t1=top.find(z=>z.f==1&&z.w==0);if(t1)ed.push({lo:t1.a,hi:t1.c,b:kv(1,newHH)});
  setStr(top,4,name,{a:8,c:b.length},ed);
  const t11=top.find(z=>z.f==11&&z.w==0);if(t11)ed.push({lo:t11.a,hi:t11.c,b:kv(11,BigInt(Math.floor(Date.now()/1000))+62135596800n)});
  const h=top.find(z=>z.f==10&&z.w==2),c2=h&&sc(b,h.a,h.c).find(z=>z.f==2&&z.w==2);
  if(c2)for(const x of sc(b,c2.a,c2.c)){if(x.f==1&&x.w==0)ed.push({lo:x.a,hi:x.c,b:kv(1,1)});else if(x.f==2&&x.w==2){const L=sc(b,x.a,x.c),i=L.find(z=>z.f==5&&z.w==0);if(!i||String(i.v)!==keepId)ed.push({del:true,lo:x.h,hi:x.c})}}
  const top2=ed.filter(z=>z.app&&z.lo==8);let np=rebuild(b,8,b.length,ed.filter(z=>!(z.app&&z.lo==8)));if(top2.length)np=cat([np,...top2.map(z=>z.b)]);
  const out=new Uint8Array(8+np.length);out.set(b.subarray(0,8));out.set(np,8);new DataView(out.buffer).setUint32(4,np.length,true);
  const r=parseTray(out);if(r.sims.length!==1||String(r.sims[0].id)!==keepId||r.name!==name)throw new Error('확인 실패(목록 파일) — 만들지 않았어요');return out}
/* 심 번호 바꾸기 — 게임은 심 사진(.sgi)을 '심 번호'와 같은 이름으로 찾아요. 떼어낸 가족은 새 번호를 줘야 사진이 이어져요.
   파일 속 같은 번호(fixed64 8바이트·varint)를 모두 새 번호로. 위 16비트가 같아서 varint 길이도 같아요. */
function swapId(b,oldId,newId){const o=BigInt(oldId),n=BigInt(newId),venc=x=>{const a=[];do{let y=Number(x&127n);x>>=7n;if(x)y|=128;a.push(y)}while(x);return a},
    f8=x=>{const a=[];for(let i=0n;i<8n;i++)a.push(Number((x>>(8n*i))&255n));return a},pairs=[[f8(o),f8(n)],[venc(o),venc(n)]],out=b.slice();let cnt=0;
  for(const[A,B]of pairs){if(A.length!==B.length)throw new Error('번호 길이가 달라요');
    for(let i=0;i+A.length<=out.length;i++){let k=0;while(k<A.length&&out[i+k]===A[k])k++;if(k===A.length){out.set(B,i);cnt++;i+=A.length-1}}}
  return{out,cnt}}
/* 예전 「따로 떼어내기」로 만든 가족: 심 번호가 원래 가족 것 그대로라 게임이 심 사진을 못 찾고(사진 파일을 지워 버림) 목록도 안 눌려요.
   심 번호를 이 가족 번호에 맞게 바꾸고, 사진은 가족 사진(.hhi — 떼어낼 때 그 심 사진을 넣어 둠)에서 다시 만들어요. */
async function fixIds(h){const bad=h.sims.filter(s=>s.badId);if(!bad.length)return;if(!(await needWrite()))return;
  if(!confirm(`「${h.name}」 가족의 심 번호를 고쳐서 게임에서 심 사진이 보이고 눌리게 할게요.\n원본은 ${ODIR}/Tray에 보관해요. 게임은 꺼져 있나요?`))return;
  const fe=hbFile(h),ti=h.files.find(f=>f.x==='trayitem'),hx=x=>x.toString(16).padStart(16,'0');
  try{let hb=new Uint8Array(await(await fe.h.getFile()).arrayBuffer()),tb=new Uint8Array(await(await ti.h.getFile()).arrayBuffer());const hb0=hb,tb0=tb;
    for(const s of bad){hb=swapId(hb,s.id,s.badId).out;tb=swapId(tb,s.id,s.badId).out}
    const r=hbRead(hb);for(const s of bad)if(!r.sims.some(z=>z.id===s.badId.toString()))throw new Error('확인 실패 — 고치지 않았어요');
    const dir=await trayDir(false,false),od=await origDir(true);
    for(const[f,org]of[[fe,hb0],[ti,tb0]]){let has=true;try{await od.getFileHandle(f.n)}catch(e){has=false}
      if(!has){const w=await(await od.getFileHandle(f.n,{create:true})).createWritable();await w.write(org);await w.close()}}
    for(const[f,d]of[[fe,hb],[ti,tb]]){const w=await f.h.createWritable();await w.write(d);await w.close()}
    let ph=0;const src=h.sims.length===1&&(h.hhiL||h.hhiS);
    if(src){const g=new Uint8Array(await(await src.h.getFile()).arrayBuffer()),s=bad[0];
      const w=await(await dir.getFileHandle(`0x00000013!0x${hx(s.badId)}.sgi`,{create:true})).createWritable();await w.write(g);await w.close();ph=1}
    say(`「${h.name}」 심 번호를 고쳤어요${ph?' · 심 사진도 다시 넣었어요':' · 심 사진은 게임에서 한 번 저장하면 생겨요'}`)}
  catch(e){return alert('고치지 못했어요: '+e.message)}
  const id=h.id;GL.list=null;await load(true);GL.sel=id;rerender()}
async function splitSim(h,j){const s=h.sims[j],fe=hbFile(h),ti=h.files.find(f=>f.x==='trayitem');if(!(await needWrite()))return;
  const nm=prompt(`「${simName(s)}」만 있는 새 가족을 갤러리에 만들어요. 원래 가족은 그대로예요.\n같이 살던 가족과의 가계도·배우자 연결은 빼요.\n\n새 가족 이름:`,simName(s));if(nm===null)return;
  const dir=await trayDir(false,false);const names=new Set();let mx=0n;for await(const n of dir.keys()){names.add(n);const m=n.match(RX);if(m){const l=lo48(m[2]);if(l>mx)mx=l}}
  const top16=BigInt('0x'+h.id)>>48n,newLo=mx+0x100n,newHH=(top16<<48n)|newLo,hx=x=>x.toString(16).padStart(16,'0');
  try{const hb=new Uint8Array(await(await fe.h.getFile()).arrayBuffer()),tb=new Uint8Array(await(await ti.h.getFile()).arrayBuffer());
    const fn=nm.trim()||simName(s),sp=hbSplit(hb,String(s.id),newHH),to=tiSplit(tb,String(s.id),newHH,fn);
    const nid=((BigInt(s.id)>>48n)<<48n)|(newLo+1n),hbN=swapId(sp.out,s.id,nid).out,toN=swapId(to,s.id,nid).out;
    {const r=hbRead(hbN);if(r.sims.length!==1||r.sims[0].id!==nid.toString())throw new Error('심 번호 바꾸기 확인 실패')}
    const W=[[`0x00000000!0x${hx(newHH)}.householdbinary`,hbN],[`0x00000001!0x${hx(newHH)}.trayitem`,toN]];
    if(s.sgi){const g=new Uint8Array(await(await s.sgi.h.getFile()).arrayBuffer());W.push([`0x00000013!0x${hx(nid)}.sgi`,g]);
      const hp=(h.hhiS&&h.hhiS.t.slice(0,6))||'5c5c5c';W.push([`0x${hp}02!0x${hx(newHH)}.hhi`,g],[`0x${hp}03!0x${hx(newHH)}.hhi`,g])}
    for(const[n]of W)if(names.has(n))throw new Error('같은 이름의 파일이 이미 있어요: '+n);
    for(const[n,data]of W){const w=await(await dir.getFileHandle(n,{create:true})).createWritable();await w.write(data);await w.close()}
    say(`「${fn}」 가족을 만들었어요${sp.cut||sp.spouse?' · 가족 연결 '+(sp.cut+(sp.spouse?1:0))+'개 뺌':''}`);GL.list=null;await load(true);GL.sel=hx(newHH);rerender()}
  catch(e){alert('만들지 못했어요: '+e.message)}}

/* .trayitem(갤러리 목록에 보이는 이름): u32 0 · u32 길이 · protobuf(4 가족 이름 · 10→2→2 심: 3 이름·4 성·5 심 번호) */
/* .trayitem 심 하나(10→2→2): 1 {1 성격 특성 번호 packed} · 7 야망 · 10 특성 표시(반복: 1 이름 글번호·2 이름·3 설명 글번호·4 설명·5 아이콘{1 종류,2 그룹,3 번호}·6·9) ·
   11 야망 표시(1·2·3·4·5 + 6 '   ' + 7 보너스 특성 표시) · 19 좋아함 · 21 싫어함 (표시는 게임이 저장할 때 쓴 글 그대로) */
function tiSims(b){const M=new Map(),top=sc(b,8,b.length),h=top.find(z=>z.f==10&&z.w==2),c2=h&&sc(b,h.a,h.c).find(z=>z.f==2&&z.w==2);if(!c2)return M;
  const txt=(L,f)=>{const z=L.find(q=>q.f==f&&q.w==2);return z?td.decode(b.subarray(z.a,z.c)).replace(/<[^>]+>/g,''):''};
  for(const x of sc(b,c2.a,c2.c)){if(x.f!=2||x.w!=2)continue;const L=sc(b,x.a,x.c),i=L.find(z=>z.f==5&&z.w==0);if(!i)continue;
    const f1=L.find(z=>z.f==1&&z.w==2),p1=f1&&sc(b,f1.a,f1.c).find(z=>z.f==1&&z.w==2),ids=p1?vlist(b,p1.a,p1.c):[];
    const bl=L.filter(z=>z.f==10&&z.w==2).map(z=>{const B=sc(b,z.a,z.c),d=B.find(q=>q.f==1&&q.w==0);return{dn:d?Number(d.v):0,name:txt(B,2),dsc:txt(B,4),bytes:b.slice(z.h,z.c)}});
    const a11=L.find(z=>z.f==11&&z.w==2),A=a11&&sc(b,a11.a,a11.c),a7=L.find(z=>z.f==7&&z.w==0);
    const pt=A&&A.find(q=>q.f==7&&q.w==2),PT=pt&&sc(b,pt.a,pt.c);
    const pref=f=>L.filter(z=>z.f==f&&z.w==2).map(z=>txt(sc(b,z.a,z.c),2));
    M.set(String(i.v),{ids,bl,asp:a7?String(a7.v):null,aspName:A?txt(A,2):'',aspDsc:A?txt(A,4):'',ptName:PT?txt(PT,2):'',likes:pref(19),dis:pref(21)})}
  return M}
const iconMsg=k=>{const p=String(k||'').split(':');if(p.length!==3)return null;return cat([kv(1,BigInt('0x'+p[0])),kv(2,BigInt('0x'+p[1])),kv(3,BigInt('0x'+p[2]))])};
/* 새 특성 표시 칸(게임 기본 특성과 같은 모양) */
/* 게임 글의 성별 표시 {M0.제왕}{F0.여왕} → '여왕/제왕'(성별을 알면 그 하나), {0.SimFirstName} → 심 이름 */
const HAN=/[가-힣]/;
function gtxt(s,male,first){s=String(s||'');
  s=s.replace(/\{M(\d)\.([^}]*)\}\{F\1\.([^}]*)\}|\{F(\d)\.([^}]*)\}\{M\4\.([^}]*)\}/g,(m,a,m1,f1,b,f2,m2)=>{const M=a!==undefined?m1:m2,F=a!==undefined?f1:f2;return male===true?M:male===false?F:M===F?M:F+'/'+M});
  return s.replace(/\{[MF]\d+\.([^}]*)\}/g,'$1').replace(/\{\d+\.SimFirstName\}/g,first||'심').replace(/\{[^}]*\}/g,'').replace(/\s{2,}/g,' ').trim()}
/* 영어 이름 자동 번역: 크롬에 들어 있는 번역 기능(Translator, 이 PC 안에서 번역)으로, 한 번 번역한 것은 이 PC(IndexedDB 'tr:ko')에 기억 */
const TRK={m:null,busy:false,av:null,q:new Set()};
const trOf=x=>(TRK.m&&TRK.m[x])||null;
async function trRun(list){if(!('Translator' in self)){TRK.av='none';return}
  if(!TRK.m)TRK.m=(await idb.get('tr:ko'))||{};for(const x of list)if(x&&!HAN.test(x)&&!(x in TRK.m))TRK.q.add(x);if(!TRK.q.size||TRK.busy)return;
  TRK.busy=true;let n=0;try{const av=await Translator.availability({sourceLanguage:'en',targetLanguage:'ko'});TRK.av=av;if(av==='unavailable')return;
    const t=await Translator.create({sourceLanguage:'en',targetLanguage:'ko'});
    for(const x of [...TRK.q]){TRK.q.delete(x);try{TRK.m[x]=(await t.translate(x)).trim();n++}catch(e){}}
    await idb.set('tr:ko',TRK.m)}catch(e){TRK.av='err'}finally{TRK.busy=false}
  if(n){if(GL.ed){GL.ed.cands=null;renderEd()}else renderDet()}}
function trBlock(t,six,g){g=g||{};const raw=gtxt(t.ko,g.male,g.first)||pretty(t.n),nm=HAN.test(raw)?raw:(trOf(raw)||raw);const parts=[kv(1,t.dn||0),strF(2,nm),kv(3,t.dh||0),strF(4,gtxt(t.dsc,g.male,g.first))],ic=iconMsg(t.icon);if(ic)parts.push(lenF(5,ic));parts.push(kv(6,six||0),lenF(9,Uint8Array.from([8,0,16,0,24,0])));return cat(parts)}
function aspBlock(a,g){g=g||{};const t=Tune.tr(a.pt),parts=[kv(1,a.dn||0),strF(2,gtxt(a.ko,g.male,g.first)||a.n),kv(3,a.dh||0),strF(4,gtxt(a.dsc,g.male,g.first))],ic=iconMsg(a.icon);if(ic)parts.push(lenF(5,ic));parts.push(strF(6,'   '));if(t)parts.push(lenF(7,trBlock(t,6,g)));return cat(parts)}
function tiWrite(b,hname,changes){const ed=[],top=sc(b,8,b.length),C=new Map(changes.map(c=>[String(c.id),c]));
  if(hname!==undefined)setStr(top,4,hname,{a:8,c:b.length},ed);
  const h=top.find(z=>z.f==10&&z.w==2),c2=h&&sc(b,h.a,h.c).find(z=>z.f==2&&z.w==2);
  if(c2)for(const x of sc(b,c2.a,c2.c)){if(x.f!=2||x.w!=2)continue;const L=sc(b,x.a,x.c),i=L.find(z=>z.f==5&&z.w==0),c=i&&C.get(String(i.v));if(!c)continue;
    if(c.prefClr){/* 깨끗하게: 좋아함(18 번호·19 표시)·싫어함(20·21)을 비움 */
      const out=[];for(const z of L){if(z.w==2&&(z.f==19||z.f==21))continue;if(z.w==2&&(z.f==18||z.f==20)){out.push(lenF(z.f,new Uint8Array(0)));continue}out.push(b.subarray(z.h,z.c))}
      ed.push({lo:x.a,hi:x.c,b:cat(out)});continue}
    if(c.pers||c.asp!==undefined){/* 심 칸을 통째로 다시 씀: 이름·성격 특성 목록·특성 표시·야망 */
      const out=[];let did10=false,did7=false;const oldBl=L.filter(z=>z.f==10&&z.w==2),oldIds=(()=>{const f1=L.find(z=>z.f==1&&z.w==2),p1=f1&&sc(b,f1.a,f1.c).find(z=>z.f==1&&z.w==2);return p1?vlist(b,p1.a,p1.c):[]})();
      const blkOf=id=>{const i=oldIds.indexOf(String(id));if(i>=0&&oldBl.length===oldIds.length)return b.slice(oldBl[i].h,oldBl[i].c);const t=Tune.tr(id);if(t){const o=oldBl.find(z=>{const d=sc(b,z.a,z.c).find(q=>q.f==1&&q.w==0);return d&&Number(d.v)===t.dn});if(o)return b.slice(o.h,o.c);return lenF(10,trBlock(t,0,{male:c.gm,first:c.gf}))}return null};
      const newBl=()=>{did10=true;return c.pers?cat(c.pers.map(blkOf).filter(Boolean)):cat(oldBl.map(z=>b.slice(z.h,z.c)))};
      for(const z of L){const raw=b.subarray(z.h,z.c);
        if(z.f==1&&z.w==2&&c.pers){out.push(lenF(1,lenF(1,Uint8Array.from(c.pers.flatMap(v=>venc(BigInt(v)))))));continue}
        if(z.f==3&&z.w==2&&c.first!==undefined){out.push(strF(3,c.first));continue}
        if(z.f==4&&z.w==2&&c.last!==undefined){out.push(strF(4,c.last));continue}
        if(z.f==7&&z.w==0&&c.asp!==undefined){did7=true;out.push(kv(7,BigInt(c.asp)));continue}
        if(z.f==8&&c.asp!==undefined&&!did7){did7=true;out.push(kv(7,BigInt(c.asp)))}
        if(z.f==10&&z.w==2){if(!did10)out.push(newBl());continue}
        if(z.f==11&&z.w==2&&c.asp!==undefined){if(!did10)out.push(newBl());const a=Tune.asp(c.asp);out.push(a?lenF(11,aspBlock(a,{male:c.gm,first:c.gf})):raw);continue}
        if((z.f==11||z.f>11)&&!did10)out.push(newBl());out.push(raw)}
      if(!did10)out.push(newBl());ed.push({lo:x.a,hi:x.c,b:cat(out)});continue}
    if(c.first!==undefined)setStr(L,3,c.first,x,ed);if(c.last!==undefined)setStr(L,4,c.last,x,ed)}
  const top2=ed.filter(z=>z.app&&z.lo==8);/* 맨 위에 덧붙일 칸 */
  let np=rebuild(b,8,b.length,ed.filter(z=>!(z.app&&z.lo==8)));if(top2.length)np=cat([np,...top2.map(z=>z.b)]);
  const out=new Uint8Array(8+np.length);out.set(b.subarray(0,8));out.set(np,8);new DataView(out.buffer).setUint32(4,np.length,true);
  const r=parseTray(out);if(hname!==undefined&&r.name!==hname)throw new Error('확인 실패(목록 파일) — 저장하지 않았어요');
  for(const c of changes){const s=r.sims.find(z=>String(z.id)==String(c.id));if(s&&(c.first!==undefined&&s.first!==c.first||c.last!==undefined&&s.last!==c.last))throw new Error('확인 실패(목록 파일) — 저장하지 않았어요')}
  {const M=tiSims(out);for(const c of changes){const m=M.get(String(c.id));if((c.pers||c.asp!==undefined||c.prefClr)&&!m)throw new Error('확인 실패(목록 파일): 심을 못 찾음');if(c.pers&&m.ids.join()!==c.pers.map(String).join())throw new Error('확인 실패(목록 파일): 특성');if(c.asp!==undefined&&m.asp!==String(c.asp))throw new Error('확인 실패(목록 파일): 야망');if(c.prefClr&&(m.likes.length||m.dis.length))throw new Error('확인 실패(목록 파일): 취향')}}
  return out}

/* ---------- .hhi·.sgi 그림 (24바이트 머리 + 8바이트 반복 XOR JPEG, 안의 ALFA 조각은 배경 마스크) ---------- */
async function img(f,max,mode){const b=new Uint8Array(await f.arrayBuffer()),n=(b[0]|b[1]<<8|b[2]<<16)+b[3]*16777216,d=b.subarray(24,Math.min(b.length,24+(n||b.length)));
  const H=[255,216,255,224,0,16,74,70],K=H.map((h,i)=>d[i]^h),j=new Uint8Array(d.length);for(let i=0;i<d.length;i++)j[i]=d[i]^K[i&7];
  let png=null;for(let i=4;i<Math.min(j.length-8,400);i++)if(j[i]==65&&j[i+1]==76&&j[i+2]==70&&j[i+3]==65){const m=((j[i+4]<<24)>>>0)+(j[i+5]<<16)+(j[i+6]<<8)+j[i+7];png=j.subarray(i+8,i+8+m);break}
  const im=await createImageBitmap(new Blob([j],{type:'image/jpeg'}));const W=im.width,Hh=im.height,sc=Math.min(1,(max||W)/W);
  const c=document.createElement('canvas');c.width=Math.round(W*sc);c.height=Math.round(Hh*sc);const x=c.getContext('2d');x.drawImage(im,0,0,c.width,c.height);
  let out=c;
  if(mode&&png&&png.length)try{const am=await createImageBitmap(new Blob([png],{type:'image/png'}));const w=c.width,h=c.height,c2=document.createElement('canvas');c2.width=w;c2.height=h;const x2=c2.getContext('2d');x2.drawImage(am,0,0,w,h);
    const A=x2.getImageData(0,0,w,h).data,P=x.getImageData(0,0,w,h);let x0=w,y0=h,x1=0,y1=0;
    for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){const q=(yy*w+xx)*4,a=A[q]*A[q+3]/255|0;P.data[q+3]=a;if(a>24){if(xx<x0)x0=xx;if(xx>x1)x1=xx;if(yy<y0)y0=yy;if(yy>y1)y1=yy}}
    x.putImageData(P,0,0);
    if(x1>x0&&mode!='mask'){/* face: 머리 쪽 정사각형, body: 몸 전체 3:4 */
      let cw,ch,left,top;const bh=y1-y0,cx=(x0+x1)/2;
      if(mode=='face'){cw=ch=Math.max(8,bh*.2);top=Math.max(0,y0-ch*.08);left=cx-cw/2}
      else{cw=Math.min(w,Math.max((x1-x0)*1.1,w*.34));ch=cw*4/3;if(ch>h){ch=h;cw=ch*3/4}top=Math.max(0,y0-ch*.05);if(top+ch>h)top=h-ch;left=cx-cw/2}
      left=Math.min(Math.max(0,left),w-cw);const o=document.createElement('canvas');o.width=mode=='face'?96:300;o.height=mode=='face'?96:400;o.getContext('2d').drawImage(c,left,top,cw,ch,0,0,o.width,o.height);out=o}}catch(e){}
  const bl=await new Promise(r=>out.toBlob(r,'image/webp',.9));return bl?URL.createObjectURL(bl):null}
function imgUrl(key,fh,max,mode){if(GL.url.has(key))return GL.url.get(key);const p=(async()=>{try{return await img(await fh.getFile(),max,mode)}catch(e){return null}})();GL.url.set(key,p);return p}

/* ---------- 읽기 ---------- */
async function trayDir(q,create){try{return q?await dirAt(S.mr,[QDIR,'Tray'],!!create):await S.mr.getDirectoryHandle('Tray')}catch(e){return null}}
async function scanDir(dir,q){const F=[];if(!dir)return[];for await(const[n,h]of dir.entries()){if(h.kind!=='file')continue;const m=n.match(RX);if(m)F.push({n,h,t:m[1].toLowerCase(),i:m[2].toLowerCase(),x:m[3].toLowerCase(),q})}
  const byLo=new Map();for(const f of F){const k=lo48(f.i);(byLo.get(k)||byLo.set(k,[]).get(k)).push(f)}
  const out=[];for(const f of F){if(f.x!=='trayitem')continue;const hb=F.find(g=>g.x==='householdbinary'&&g.i===f.i);if(!hb)continue;
    let info;try{const file=await f.h.getFile();info=parseTray(new Uint8Array(await file.arrayBuffer()));info.mt=file.lastModified}catch(e){info={name:'(못 읽음)',sims:[],mt:0}}
    const base=lo48(f.i),files=[f,hb,...F.filter(g=>g.x==='hhi'&&g.i===f.i)];
    info.sims.forEach((s,j)=>{const i=j+1,tp=(i*16+3).toString(16).padStart(8,'0');const sg=(byLo.get(base+BigInt(i))||[]).find(g=>g.x==='sgi'&&g.t===tp);if(sg){s.sgi=sg;files.push(sg)}else if(s.id!=null&&(BigInt(s.id)&0xffffffffffffn)!==base+BigInt(i))s.badId=((BigInt(s.id)>>48n)<<48n)|(base+BigInt(i))});
    const hhi=files.filter(g=>g.x==='hhi');info.hhiS=hhi.find(g=>g.t.endsWith('02'))||hhi[0];info.hhiL=hhi.find(g=>g.t.endsWith('03'))||hhi[0];
    out.push({id:f.i,q,files,...info})}
  return out}
async function load(force){if(GL.busy||(GL.list&&!force))return;GL.busy=true;GL.err='';
  try{const a=await scanDir(await trayDir(false),false),b=await scanDir(await trayDir(true),true);GL.list=[...a,...b]}
  catch(e){GL.err='갤러리 폴더를 못 읽었어요: '+e.message;GL.list=[]}finally{GL.busy=false}}
/* 정리됨 표시: 심마다 플레이 기록(관계·진행·기술 말고 다른 기록)이 없으면 '정리됨'. 파일 크기·시각이 같으면 다시 안 읽음 */
async function clStat(){GL.cst=GL.cst||new Map();if(G.Tune)try{await Tune.load()}catch(e){}for(const h of GL.list||[]){if(h.q)continue;const f=hbFile(h);if(!f)continue;
    try{const F=await f.h.getFile(),key=f.n+':'+F.size+':'+F.lastModified;let m=GL.cst.get(key);
      if(!m){m={};for(const o of clInfo(new Uint8Array(await F.arrayBuffer())))m[o.id]=o.clean;GL.cst.set(key,m)}
      h.sims.forEach((x,j)=>{x.clean=!!m[String(x.id)];document.querySelectorAll(`[data-cs="${h.id}:${j}"]`).forEach(el=>el.classList.toggle('cln',x.clean))})}catch(e){}}}

/* ---------- 화면 ---------- */
const fmtD=t=>t?new Date(t).toLocaleDateString('ko-KR',{year:'numeric',month:'2-digit',day:'2-digit'}):'';
const simName=s=>[s.first,s.last].filter(Boolean).join(' ')||'(이름 없음)';
function visible(){const q=GL.q.trim().toLowerCase();let L=(GL.list||[]).filter(h=>!!h.q===GL.showQ);
  if(q)L=L.filter(h=>(h.name+' '+h.desc+' '+h.sims.map(simName).join(' ')).toLowerCase().includes(q));
  L.sort(GL.sort=='name'?(a,b)=>a.name.localeCompare(b.name,'ko'):(a,b)=>(b.at||b.mt)-(a.at||a.mt));return L}
/* ---------- 옵션 편집(가족 하나, 가운데 칸에 표) ---------- */
const hbFile=h=>h.files.find(f=>f.x==='householdbinary');
async function origDir(create){try{return await dirAt(S.mr,[ODIR,'Tray'],!!create)}catch(e){return null}}
async function hasOrig(h){const d=await origDir(false);if(!d)return false;try{await d.getFileHandle(hbFile(h).n);return true}catch(e){return false}}
async function edOpen(h,sid){const f=await hbFile(h).h.getFile(),b=new Uint8Array(await f.arrayBuffer()),ti=h.files.find(x=>x.x==='trayitem');
  let tm=new Map();try{tm=tiSims(new Uint8Array(await(await ti.h.getFile()).arrayBuffer()))}catch(e){}
  if(G.Tune)await Tune.load();const r=hbRead(b),life=await lifeLoad(),nm=new Map();
  r.sims.forEach(s=>{const m=tm.get(s.id);s.tm=m||null;s.tp=m?m.ids:null;if(m&&m.bl.length===m.ids.length)m.ids.forEach((id,i)=>{if(m.bl[i].name)nm.set(id,m.bl[i].name)})});
  const d=$('#det');GL.dsc=d?d.scrollTop:0;
  GL.ed={id:h.id,r,b,life,nm,mt:f.lastModified,sz:f.size,ch:new Map(),cur:r.sims.some(s=>s.id==sid)?sid:(r.sims[0]||{}).id,pk:false,pq:''};renderEd();if(d)d.scrollTop=0;
  /* CC 특성 목록: 창을 열 때마다 뒤에서 다시 찾기(바뀐 파일만 읽음) */
  if(G.Tune&&Tune.tab){GL.ed.ccBusy=true;Tune.scanCC().catch(()=>{}).then(()=>{if(GL.ed){GL.ed.ccBusy=false;GL.ed.cands=null;renderEd()}})}}
const eVal=(s,k)=>{const e=GL.ed.ch.get(s.id);if(k=='repro')return e&&e.repro!==undefined?e.repro:s.repro;if(k=='pers')return e&&e.pers?e.pers:(s.tp||[]);if(k=='asp')return e&&e.asp!==undefined?e.asp:s.asp;if(k=='sk')return e&&e.sk?e.sk:s.sk;return e&&e.opt&&k in e.opt?e.opt[k]:s.opt[k]};
const eCh=(s,k)=>{const e=GL.ed.ch.get(s.id);return !!e&&(k=='repro'||k=='pers'||k=='asp'||k=='sk'?e[k]!==undefined:!!(e.opt&&k in e.opt))};
const dOf=s=>s.prog==null?null:Math.floor(s.prog);
const LNo=s=>{const L=GL.ed&&GL.ed.life&&s.stage!=null&&GL.ed.life.d[STK[s.stage]];return L>0?+L:null};
function eSet(s,k,v){const M=GL.ed.ch;let e=M.get(s.id)||{};if(k=='days'){if(v===dOf(s)||v==null)delete e.prog;else e.prog=v+(s.prog!=null?s.prog-Math.floor(s.prog):0)}else if(k=='first'||k=='last'){if(v===s[k])delete e[k];else e[k]=v}else if(k=='repro'){if(v===s.repro)delete e.repro;else e.repro=v}
  else if(k=='pers'){if(v.join()===(s.tp||[]).join())delete e.pers;else e.pers=v}else if(k=='asp'){if(v===s.asp)delete e.asp;else e.asp=v}else if(k=='sk'){if(JSON.stringify(v)===JSON.stringify(s.sk))delete e.sk;else e.sk=v}
  else{e.opt=e.opt||{};if(v===s.opt[k])delete e.opt[k];else e.opt[k]=v;if(!Object.keys(e.opt).length)delete e.opt}
  if(e.repro===undefined&&!e.opt&&e.first===undefined&&e.last===undefined&&e.prog===undefined&&!e.pers&&e.asp===undefined&&!e.sk)M.delete(s.id);else M.set(s.id,e)}
const nmV=(s,k)=>{const e=GL.ed.ch.get(s.id);return e&&e[k]!==undefined?e[k]:s[k]};
const edN=()=>GL.ed.ch.size+(GL.ed.hn!==undefined?1:0);
/* ---------- 특성·야망 고르기 ---------- */
const LIM=st=>[16,32,64].includes(st)?3:st==8?2:st==4?1:0;
const TGR={Emotional:'감정',Hobbies:'취미',Lifestyle:'생활 방식',Social:'사교','':'기타'};
const pretty=n=>String(n||'').replace(/^.*?_/,'').replace(/_?Trait.*$/i,'').replace(/([a-z])([A-Z])/g,'$1 $2')||String(n||'');
function tRaw(id){const t=G.Tune&&Tune.tr(id);return gtxt(t&&t.ko)||(GL.ed&&GL.ed.nm.get(String(id)))||(t?pretty(t.n):'#'+id)}
function tLabel(id){const r=tRaw(id);return HAN.test(r)||/^#/.test(r)?r:(trOf(r)||r)}
function trCands(){if(!G.Tune||!Tune.tab)return[];if(GL.ed.cands)return GL.ed.cands;const o=[],add=id=>{const t=Tune.tr(id);if(!t||t.ty!=='PERSONALITY'||t.fl&7)return;if(!t.cc&&!t.ko)return;o.push(t)};
  for(const id in Tune.tab.traits)add(id);if(Tune.cc2)for(const id in Tune.cc2.tr)add(id);o.forEach(t=>{t.raw=tRaw(t.id);t.lb=tLabel(t.id)});o.sort((a,b)=>a.lb.localeCompare(b.lb,'ko'));return GL.ed.cands=o}
const conflicts=(a,b)=>{const A=G.Tune&&Tune.tr(a),B=G.Tune&&Tune.tr(b);return!!(A&&A.conf.includes(String(b))||B&&B.conf.includes(String(a)))};
function aspCands(st){if(!G.Tune||!Tune.tab||!Tune.tab.asp)return[];const child=st==4,o=[];
  for(const id in Tune.tab.asp.trk){const a=Tune.asp(id);if(!a||a.hid||a.sip||/ftue|challenge/i.test(a.catN)||!a.ko)continue;if(/ch(i)?ld/i.test(a.catN)!==child)continue;o.push(a)}
  return o.sort((a,b)=>a.ord-b.ord||a.catKo.localeCompare(b.catKo,'ko')||a.ko.localeCompare(b.ko,'ko'))}
/* 기술: 게임(DLC 포함) 기술만 — 숨김·그 연령이 못 하는 기술은 빼고, 고르면 레벨 4 점수 */
function skCands(st){if(!G.Tune||!Tune.tab||!Tune.tab.asp||!Tune.tab.asp.sk)return[];const o=[];
  for(const id in Tune.tab.asp.sk){const k=Tune.skill(id);if(!k||k.hid||!k.ko)continue;if(k.ages&&!(k.ages&st))continue;o.push(k)}return o.sort((a,b)=>a.ko.localeCompare(b.ko,'ko'))}
const skName=id=>{const k=G.Tune&&Tune.skill(id);return k?(k.ko||k.n):null};
function renderEd(){const d=$('#det'),E2=GL.ed;if(!d||!E2)return;const h=GL.list.find(x=>x.id==E2.id),r=E2.r,s=r.sims.find(z=>z.id==E2.cur)||r.sims[0],sc0=d.scrollTop;if(!h||!s)return;
  const face=(x,md)=>{const j=h.sims.findIndex(t=>String(t.id)==x.id||(t.first==x.first&&t.last==x.last));return j>=0&&h.sims[j].sgi?`<img data-gls="${h.id}:${j}"${md?' data-md=body':''} alt="">`:''};
  const nn=E2.ch.size;
  d.innerHTML=`<div class=sedh><button data-a=gledx>‹ 가족 정보</button><span class=sedt>심 옵션 편집</span></div>
   <div class=sedR>${simPanel(s,h,face)}</div>
   <div class=savebar><span class=mut style="font-size:11.5px">${nn?'바꾼 칸은 노랗게 보여요':'처음 저장할 때 원본을 '+ODIR+'/Tray에 보관해요'}</span><span style="flex:1"></span><button data-a=gleclr ${nn?'':'disabled'}>되돌리기</button><button class=pri data-a=glego ${nn?'':'disabled'}>저장</button></div>`;
  {const en=[];for(const id of(eVal(s,'pers')||[]))en.push(tRaw(id));if(E2.pk)for(const t of trCands())en.push(t.raw);const L=en.filter(x=>x&&!HAN.test(x)&&!/^#/.test(x));if(L.length)trRun(L)}
  fillImgs(d);d.scrollTop=sc0;if(E2.pk){const q=$('#gtpq');if(q&&E2.pqf){q.focus();q.setSelectionRange(q.value.length,q.value.length)}}}
function simPanel(s,h,face){const E2=GL.ed,dis=!s.tl,st=s.stage;
  const seg=(k,opts)=>{const v=eVal(s,k);return`<div class="seg${eCh(s,k)?' chg':''}">${opts.map(([x,l])=>`<button data-a=glsv data-k="${s.id}|${k}|${x}" class="${String(v)===String(x)?'on':''}" ${dis?'disabled':''}>${l}</button>`).join('')}</div>${v==null&&!eCh(s,k)?'<span class=mut>(값 없음)</span>':''}`};
  const yn=k=>seg(k,[[true,'예'],[false,'아니오']]),mf=k=>seg(k,[[true,'남성적'],[false,'여성적']]);
  const tog=(k,l)=>{const v=eVal(s,k);return`<button data-a=glsv data-k="${s.id}|${k}|${!v}" class="${v?'on':''}${eCh(s,k)?' chg':''}" ${dis?'disabled':''}>${l}</button>`};
  const row=(l,c)=>`<div class=srow><span class=sl>${l}</span><div class=sc>${c}</div></div>`;
  /* 나이 */
  const L=LNo(s),e=E2.ch.get(s.id),dch=e&&e.prog!==undefined,d=dch?Math.floor(e.prog):dOf(s);
  const ageC=d==null?'<span class=mut>(파일에 날짜 없음)</span>':`<input type=number min=0 step=1 class="gday${dch?' chg':''}" data-gd=${s.id} value=${d}><span>일 지남</span>${L!=null?`<span class=mut>/ ${L}</span>${d>=L?`<em class=over>${d-L}일 넘음</em>`:''}`:''}`;
  /* 특성·야망 */
  const lim=LIM(st),P=eVal(s,'pers'),hasT=!!s.tp&&G.Tune&&Tune.tab;
  let trH;
  if(!s.tp)trH='<span class=mut>목록 파일(.trayitem)에서 이 심을 못 찾아서 특성을 고칠 수 없어요.</span>';
  else if(!lim)trH=`<div class=tchips>${P.map(id=>`<span class=tch>${E(tLabel(id))}</span>`).join('')||'<span class=mut>없음</span>'}</div><span class=mut>${AGN[st]||''} 특성은 그대로 둬요.</span>`;
  else{const ch=eCh(s,'pers');
    trH=`<div class="tchips${ch?' chg':''}">${P.map(id=>`<span class="tch${P.length>lim?' over':''}">${E(tLabel(id))}<button data-a=gltr data-k="${s.id}|${id}" title="빼기" ${hasT?'':'disabled'}>×</button></span>`).join('')}
      ${Array.from({length:Math.max(0,lim-P.length)},()=>`<button class="tch add" data-a=gltpo ${hasT?'':'disabled'}>＋ 특성</button>`).join('')}</div>
      ${P.length>lim?`<span class=warnt>! ${AGN[st]}은 ${lim}개까지예요 — 지금 ${P.length}개</span>`:''}`;
    if(E2.pk&&hasT){const q=E2.pq.trim().toLowerCase(),all=trCands(),G2={};
      for(const t of all){if(q&&!(t.lb.toLowerCase().includes(q)||t.raw.toLowerCase().includes(q)||t.n.toLowerCase().includes(q)))continue;let why='';
        if(t.ages&&!(t.ages&st))continue;/* 연령이 안 맞는 특성은 아예 안 보임 */
        if(P.includes(t.id))why='이미 있어요';else{const c=P.find(x=>conflicts(x,t.id));if(c)why=`「${tLabel(c)}」와 함께 못 가져요`;else if(P.length>=lim)why='먼저 하나를 빼 주세요'}
        (G2[t.grp]||(G2[t.grp]=[])).push(`<button class="tpc${why?' off':''}" ${why?`disabled title="${E(why)}"`:''} data-a=gltp data-k="${s.id}|${t.id}" title="${E((t.lb!==t.raw?t.raw+'\n':'')+gtxt(t.dsc,s.male,s.first))}">${E(t.lb)}${t.cc?'<i>CC</i>':''}</button>`)}
      trH+=`<div class=tpk><div class=tpkh><input type=search id=gtpq placeholder="특성 찾기" value="${E(E2.pq)}"><button data-a=gltpx>닫기</button></div>
        <div class=tpkm>${AGN[st]}이 가질 수 있는 특성만 보여요${E2.ccBusy?' · CC 특성 찾는 중…':''}${TRK.busy?' · 영어 이름 번역 중…':TRK.av=='none'||TRK.av=='unavailable'?' · 이 크롬은 자동 번역을 못 해서 영어 이름은 그대로예요':''}</div>
        ${['Emotional','Hobbies','Lifestyle','Social',''].filter(k=>G2[k]).map(k=>`<div class=tpg><b>${TGR[k]}</b><div>${G2[k].join('')}</div></div>`).join('')||'<p class=mut>맞는 특성이 없어요</p>'}</div>`}}
  const A=eVal(s,'asp'),ac=aspCands(st),aI=A&&G.Tune&&Tune.asp(A),pt=aI&&aI.pt?tLabel(aI.pt):(s.tm&&!eCh(s,'asp')?s.tm.ptName:'');
  let aspH;if(!lim)aspH='<span class=mut>없음</span>';
  else if(!ac.length)aspH=`<span>${E((aI&&gtxt(aI.ko))||(s.tm&&s.tm.aspName)||'#'+A)}</span><span class=mut>(게임 폴더를 읽으면 바꿀 수 있어요)</span>`;
  else{const cats=[];for(const a of ac){let c=cats.find(x=>x.k==a.cat);if(!c)cats.push(c={k:a.cat,n:a.catKo||a.catN,L:[]});c.L.push(a)}
    aspH=`<select data-gasp=${s.id} class="${eCh(s,'asp')?'chg':''}" ${s.tl?'':'disabled'}>${ac.some(a=>a.id==A)?'':`<option value="${E(A||'')}" selected>${E((s.tm&&s.tm.aspName)||'(모르는 야망)')}</option>`}${cats.map(c=>`<optgroup label="${E(gtxt(c.n))}">${c.L.map(a=>`<option value=${a.id} ${a.id==A?'selected':''}>${E(gtxt(a.ko))}</option>`).join('')}</optgroup>`).join('')}</select>`}
  const needTune=!G.Tune||!Tune.tab||!Tune.tab.v?`<div class=gltip>특성·야망을 고르려면 게임 특성 목록이 필요해요. <label class="btn pri">게임 폴더 읽기<input type=file id=gltune webkitdirectory hidden></label></div>`:'';
  const ch=E2.ch.get(s.id)||{};
  return`<div class=sph><span class="bigf${s.clean?' cln':''}">${face(s,1)}</span><div class=spn>
     <label>성<input class="gnm${ch.last!==undefined?' chg':''}" data-gn=last data-gs=${s.id} value="${E(nmV(s,'last'))}" placeholder="성"></label>
     <label>이름<input class="gnm${ch.first!==undefined?' chg':''}" data-gn=first data-gs=${s.id} value="${E(nmV(s,'first'))}" placeholder="이름"></label>
     ${dis?'<div class=warnt>특성 목록이 없는 심이라 옵션은 못 고쳐요</div>':''}</div></div>
   ${needTune}
   <section class=ssec><h4>성별</h4>${row('기본 성별',`<b>${s.male==null?'?':s.male?'남성':'여성'}</b>`)}
     <h5>성별 설정</h5>${row('신체 골격',mf('frame'))}${row('선호 패션',mf('cloth'))}${row('임신 조건',seg('repro',[['preg','임신함'],['impreg','임신시킴'],['none','불임']].concat(eVal(s,'repro')=='both'?[['both','둘 다']]:[])))}${row('모유 수유',yn('lact'))}${row('서서 소변',yn('stand'))}
     <h5>성적 지향</h5>${row('로맨틱 상대',`<div class=seg>${tog('attrM','남성')}${tog('attrF','여성')}</div>`)}${row('지향 탐색',yn('explore'))}${row('섹슈얼 상대',`<div class=seg>${tog('wooM','남성')}${tog('wooF','여성')}</div>`)}
     <h5>연애 경계선</h5>${row('정서적 질투',yn('jEmo'))}${row('스킨십 질투',yn('jPhy'))}${row('성관계 질투',yn('jWoo'))}${row('경계선 탐색',yn('bound'))}</section>
   <section class=ssec><h4>나이</h4>${row('연령대',`<b>${AGN[st]||'?'}</b>`)}${row('진행 일수',ageC)}${L!=null?row('',`<span class=mut style="font-size:11.5px">/ ${L}은 지금 게임에 들어 있는 플레이 「${E(E2.life.name)}」의 ${AGN[st]||''} 수명(참고용)</span>`):''}</section>
   <section class=ssec><h4>야망 · 특성</h4>${row('야망',aspH)}${row('야망 특성',pt?`<span class=tch>${E(pt)}</span>`:'<span class=mut>없음</span>')}${row(`특성${lim?` <small class=mut>${P.length}/${lim}</small>`:''}`,trH)}</section>`}
async function edSave(){const E2=GL.ed,h=GL.list.find(x=>x.id==E2.id),fe=hbFile(h);if(!(await needWrite()))return;
  const fh=fe.h,cur=await fh.getFile();if(cur.lastModified!==E2.mt||cur.size!==E2.sz)return alert('파일이 그사이 바뀌었어요(게임에서 다시 저장했나요?). ‹ 갤러리로 나갔다가 다시 열어 주세요.');
  const ch=[],tch=[];for(const[id,e]of E2.ch){const s=E2.r.sims.find(z=>z.id==id),c={id};
    for(const k of['prog','repro','opt','first','last'])if(e[k]!==undefined)c[k]=e[k];
    const t={id};if(e.first!==undefined)t.first=e.first;if(e.last!==undefined)t.last=e.last;
    if(e.pers||e.asp!==undefined){const cp=s.tp||[],np=e.pers||cp,rm=cp.filter(x=>!np.includes(x)),add=np.filter(x=>!cp.includes(x));
      if(e.asp!==undefined){let o=s.asp&&Tune.asp(s.asp);const n=Tune.asp(e.asp);if(!o&&s.tm&&s.tm.ptName){const t=s.trs.map(x=>Tune.tr(x)).find(t=>t&&t.ty=='ASPIRATION'&&t.ko==s.tm.ptName);if(t)o={pt:t.id}}
      if(o&&o.pt&&(!n||n.pt!==o.pt))rm.push(o.pt);if(n&&n.pt&&(!o||n.pt!==o.pt))add.push(n.pt);if(!o&&s.asp)return alert(`「${simName(s)}」의 지금 야망을 게임 목록에서 못 찾았어요(CC 야망?). 야망은 그대로 두고 저장해 주세요.`);c.asp=e.asp;t.asp=e.asp}
      if(rm.length)c.rm=rm;if(add.length)c.add=add;if(e.pers)t.pers=e.pers;t.gm=s.male==null?undefined:s.male;t.gf=e.first!==undefined?e.first:s.first}
    ch.push(c);if(Object.keys(t).length>1)tch.push(t)}
  const hn=undefined,ti=h.files.find(f=>f.x==='trayitem');const s0=E2.r.sims.find(z=>z.id==E2.cur);
  if(!confirm(`「${s0?simName(s0):h.name}」 정보를 파일에 써요.\n게임은 꺼져 있나요?`))return;
  let out,tout=null,tcur=null;try{out=hbWrite(E2.b,ch,hn);if(hn!==undefined||tch.length){tcur=await ti.h.getFile();tout=tiWrite(new Uint8Array(await tcur.arrayBuffer()),hn,tch)}}catch(e){return alert(e.message)}
  try{const od=await origDir(true),keep=async(n,f)=>{let has=true;try{await od.getFileHandle(n)}catch(e){has=false}if(!has){const w=await(await od.getFileHandle(n,{create:true})).createWritable();await w.write(f);await w.close()}};
    await keep(fe.n,cur);if(tout)await keep(ti.n,tcur);
    let w=await fh.createWritable();await w.write(out);await w.close();
    if(tout){w=await ti.h.createWritable();await w.write(tout);await w.close()}}catch(e){return alert('저장하지 못했어요: '+e.message)}
  say('저장했어요');GL.ed=null;await reloadSel(h.id)}
async function famOrig(h){const fe=hbFile(h);
  if(!confirm(`「${h.name}」 가족 파일을 처음 보관한 원본으로 되돌릴까요?\n그 뒤에 고친 것(옵션 편집·깨끗하게 만들기)은 모두 없어져요. 게임은 꺼 두세요.`))return;if(!(await needWrite()))return;
  try{const od=await origDir(false);for(const f of [fe,h.files.find(x=>x.x==='trayitem')]){let src;try{src=await(await od.getFileHandle(f.n)).getFile()}catch(e){continue}
      const w=await f.h.createWritable();await w.write(src);await w.close();await od.removeEntry(f.n)}}catch(e){return alert('되돌리지 못했어요: '+e.message)}
  say('원본으로 되돌렸어요');GL.ed=null;await reloadSel(h.id)}
async function reloadSel(id){GL.list=null;GL.dd=null;await load(true);GL.sel=GL.list.some(x=>x.id==id)?id:null;rerender()}
/* 가족 이름 바꾸기(householdbinary 3 + trayitem 4) */
async function famRename(h){const v=prompt('가족 이름',h.name);if(v==null)return;const nv=v.trim();if(!nv||nv===h.name)return;if(!(await needWrite()))return;
  const fe=hbFile(h),ti=h.files.find(f=>f.x==='trayitem');let cur,tcur,out,tout;
  try{cur=await fe.h.getFile();tcur=await ti.h.getFile();out=hbWrite(new Uint8Array(await cur.arrayBuffer()),[],nv);tout=tiWrite(new Uint8Array(await tcur.arrayBuffer()),nv,[])}catch(e){return alert(e.message)}
  try{await keepOrig(fe.n,cur);await keepOrig(ti.n,tcur);let w=await fe.h.createWritable();await w.write(out);await w.close();w=await ti.h.createWritable();await w.write(tout);await w.close()}catch(e){return alert('저장하지 못했어요: '+e.message)}
  say('가족 이름을 바꿨어요');await reloadSel(h.id)}
async function keepOrig(n,f){const od=await origDir(true);let has=true;try{await od.getFileHandle(n)}catch(e){has=false}if(!has){const w=await(await od.getFileHandle(n,{create:true})).createWritable();await w.write(f);await w.close()}}

/* ---------- 깨끗하게 만들기: 플레이 기록을 지우고 CAS에서 막 만든 심처럼 ----------
   심(6): 20 = 관계(가구 밖 심들) → 비움, 47 = 커리어·야망 진행 등 → 비움,
   30 = 플레이 기록 묶음 → 10(특성 목록: 고른 것만)·14(가계도·관계: 같은 가구 심끼리만)·17·27만 남김(CAS에서 막 만든 심과 같은 모양).
   외모·착장·유전·성별·나이·야망(심 34)·이름 등 나머지 칸은 그대로. 특성 종류는 게임 튜닝(tune.js)에서 */
const KEEPT=new Set(['PERSONALITY','ASPIRATION','WALKSTYLE','TAILSTYLE','GENDER_OPTIONS','GHOST','SIM_PHONE']);/* 좋아함·싫어함·관심 없음(취향)도 지움 — 12-09 사용자 결정 */
const TYK={PERSONALITY:'성격',ASPIRATION:'야망 보너스',WALKSTYLE:'걸음걸이',TAILSTYLE:'꼬리',GENDER_OPTIONS:'성별·연애',LIKE:'좋아함',DISLIKE:'싫어함',GHOST:'유령',SIM_PHONE:'휴대폰 케이스',
  GAMEPLAY:'보상 특성',HIDDEN:'숨은 특성',FEAR:'두려움',AGENT:'일 관련',LIFESTYLE:'라이프스타일',FOOD:'아기 음식 취향',PREF:'취향(관심 없음)',OCC:'오컬트·체형'};
/* 오컬트 판정은 '오컬트 표시 특성'만(trait_Occult_뱀파이어 등). 이름에 Vampire·Fairy가 들어간 취향·숨은 특성은 사람 심에도 붙어서 빼요 */
const OCCX=/^(trait_)?(Occult_?(Alien|Vampire|Werewolf|Mermaid|Witch|WitchOccult|Spellcaster|Fairy|Lycan)|PlantSim|Servo|Robot)$/i;
function clsTrait(id){const i=G.Tune&&Tune.info(id);if(!i)return{id,k:true,u:true,n:'#'+id,ty:'모름'};
  const nm=i.n||String(id),n=nm.replace(/^trait_/i,'');let ty=i.ty==='DEFAULT'?'PERSONALITY':i.ty;
  if(/^foodPreferences/i.test(nm))return{id,k:false,n,ty:TYK.FOOD};
  if(ty==='HIDDEN'&&/SimPreference_NoOpinion/i.test(nm))return{id,k:false,n,ty:TYK.PREF};
  if(ty==='HIDDEN'&&/Breasts_|Occult_/i.test(nm))return{id,k:true,n,ty:TYK.OCC,occ:OCCX.test(nm)};
  return{id,k:KEEPT.has(ty),n,ty:TYK[ty]||ty,cc:!!i.cc,occ:OCCX.test(nm)}}
const bigIds=(b,y)=>varsIn(b,y).filter(v=>v.length>=13);
function lenF(f,body){return cat([Uint8Array.from([...venc((f<<3)|2),...venc(body.length)]),body])}
function clInfo(b){const dv=new DataView(b.buffer,b.byteOffset,b.byteLength),N=dv.getUint32(12,true),pa=16,pe=16+N;
  const hh=sc(b,pa,pe).find(z=>z.f==1&&z.w==2),HL=sc(b,hh.a,hh.c),sims=[];
  for(const x of HL)if(x.f==6&&x.w==2){const L=sc(b,x.a,x.c),i=L.find(z=>z.f==1&&z.w==1);sims.push({id:i?dv.getBigUint64(i.a,true).toString():'',x,L})}
  const ids=new Set(sims.map(z=>z.id)),out=[];
  for(const z of sims){const L=z.L,str=f=>{const q=L.find(y=>y.f==f&&y.w==2);return q?td.decode(b.subarray(q.a,q.c)):''},f20=L.find(y=>y.f==20&&y.w==2),f47=L.find(y=>y.f==47&&y.w==2),at=L.find(y=>y.f==30&&y.w==2);
    const o={id:z.id,first:str(5),last:str(6),rel:f20?sc(b,f20.a,f20.c).length:0,c47:f47?f47.c-f47.a:0,drop30:0,b30:0,fam:0,famOut:0,tr:[],tl:false};
    if(at)for(const g of sc(b,at.a,at.c)){if(g.f==10&&g.w==2){const t1=sc(b,g.a,g.c).find(q=>q.f==1&&q.w==2);if(t1){o.tl=true;let p=t1.a;while(p<t1.c){let r=0n,sh=0n;for(;;){const q=b[p++];r|=BigInt(q&127)<<sh;sh+=7n;if(q<128)break}o.tr.push(r.toString())}}}
      else if(g.f==14&&g.w==2){for(const y of sc(b,g.a,g.c)){if(bigIds(b,y).every(v=>ids.has(v)))o.fam++;else o.famOut++}}
      else if(g.f!=17&&g.f!=27){o.drop30++;o.b30+=g.c-g.h;if(g.f==13)o.s13=1}}
    o.pref=G.Tune&&Tune.tab?o.tr.filter(t=>{const c=clsTrait(t);return c.ty===TYK.LIKE||c.ty===TYK.DISLIKE||c.ty===TYK.PREF}).length:0;
    o.clean=!o.rel&&!o.c47&&o.drop30===0&&!o.pref&&!!at;
    out.push(o)}
  return out}
function hbClean(b,keep){const dv=new DataView(b.buffer,b.byteOffset,b.byteLength),N=dv.getUint32(12,true),pa=16,pe=16+N;
  const hh=sc(b,pa,pe).find(z=>z.f==1&&z.w==2),HL=sc(b,hh.a,hh.c),ed=[],sims=[];
  for(const x of HL)if(x.f==6&&x.w==2){const L=sc(b,x.a,x.c),i=L.find(z=>z.f==1&&z.w==1);sims.push({id:i?dv.getBigUint64(i.a,true).toString():'',L})}
  const ids=new Set(sims.map(z=>z.id));let n=0;
  for(const z of sims){const K=keep.get(z.id);if(!K)continue;n++;
    for(const y of z.L)if(y.w==2&&(y.f==20||y.f==47)&&y.c>y.a)ed.push({lo:y.a,hi:y.c,b:new Uint8Array(0)});
    const at=z.L.find(y=>y.f==30&&y.w==2);if(!at)continue;const parts=[];
    for(const g of sc(b,at.a,at.c)){
      if(g.f==10&&g.w==2){const inner=[];for(const t of sc(b,g.a,g.c)){if(t.f==1&&t.w==2){const L2=[];let p=t.a;while(p<t.c){let r=0n,sh=0n;for(;;){const q=b[p++];r|=BigInt(q&127)<<sh;sh+=7n;if(q<128)break}if(K.has(r.toString()))L2.push(...venc(r))}inner.push(lenF(1,Uint8Array.from(L2)))}else inner.push(b.subarray(t.h,t.c))}parts.push(lenF(10,cat(inner)))}
      else if(g.f==14&&g.w==2)parts.push(lenF(14,cat(sc(b,g.a,g.c).filter(y=>bigIds(b,y).every(v=>ids.has(v))).map(y=>b.subarray(y.h,y.c)))));
      else if(g.f==17||g.f==27)parts.push(b.subarray(g.h,g.c))}
    ed.push({lo:at.a,hi:at.c,b:cat(parts)})}
  if(!n)throw new Error('고칠 심이 없어요');
  const np=rebuild(b,pa,pe,ed),d=np.length-N,out=new Uint8Array(b.length+d);out.set(b.subarray(0,16));out.set(np,16);out.set(b.subarray(pe),16+np.length);
  const ov=new DataView(out.buffer);ov.setUint32(4,dv.getUint32(4,true)+d,true);ov.setUint32(12,np.length,true);
  /* 다시 읽어 확인: 심 수·이름·성별·나이·옵션 그대로, 특성은 고른 것만, 관계·기록은 비었는지 */
  const r=hbRead(out),o=hbRead(b),ci=clInfo(out);if(r.sims.length!==o.sims.length)throw new Error('확인 실패: 심 수가 달라졌어요 — 저장하지 않았어요');
  const nt=x=>JSON.stringify({...x,trs:undefined,sk:undefined});for(const s of o.sims){const t=r.sims.find(q=>q.id==s.id);if(!t||nt(s)!==nt(t))throw new Error('확인 실패: 「'+s.first+'」의 이름·성별·나이·옵션이 달라졌어요 — 저장하지 않았어요')}
  for(const c of ci){const K=keep.get(c.id);if(!K)continue;if(c.rel||c.c47||c.drop30||c.famOut||c.tr.some(t=>!K.has(t)))throw new Error('확인 실패: 「'+c.first+'」이(가) 덜 지워졌어요 — 저장하지 않았어요')}
  return out}
/* 심 하나 깨끗하게: 관계·플레이 기록(기술 포함)·커리어 진행·취향·보상/숨은 특성을 지우고, 목록 파일의 좋아함·싫어함도 비움 */
async function clSim(h,sid){if(!G.Tune)return alert('tune.js를 못 불러왔어요. 새로고침해 주세요.');await Tune.load();
  if(!Tune.tab)return alert('먼저 위 노란 칸의 「게임 폴더 읽기」로 게임 특성 목록을 읽어 주세요.');if(!(await needWrite()))return;
  const fe=hbFile(h),ti=h.files.find(f=>f.x==='trayitem'),cur=await fe.h.getFile(),b=new Uint8Array(await cur.arrayBuffer());let info;
  try{info=clInfo(b)}catch(e){return alert('가족 파일을 못 읽었어요: '+e.message)}const c=info.find(z=>z.id==sid);if(!c)return;
  const unk=c.tr.filter(t=>!Tune.info(t));if(unk.length){say('CC 특성 종류를 찾는 중…');try{await Tune.findCC(new Set(unk))}catch(e){}say('')}
  const T=c.tr.map(clsTrait);if(T.some(t=>t.occ))return alert(`「${c.first}」은(는) 오컬트 심이라 아직 깨끗하게 못 해요.`);
  const keep=new Set(T.filter(t=>t.k).map(t=>t.id)),drop=T.filter(t=>!t.k),np=drop.filter(t=>t.ty===TYK.LIKE||t.ty===TYK.DISLIKE||t.ty===TYK.PREF).length;
  const sk=Object.keys((hbRead(b).sims.find(z=>z.id==sid)||{}).sk||{}).length;
  const L=[c.rel?`관계 ${c.rel}명`:'',sk?`기술 ${sk}개`:'',np?`취향 ${np}개`:'',drop.length-np?`보상·숨은 특성 등 ${drop.length-np}개`:'',c.c47?'커리어·야망 진행':'',c.drop30-(c.s13||0)>0?'그 밖의 플레이 기록':''].filter(Boolean);
  if(!confirm(`「${[c.last,c.first].filter(Boolean).join(' ')}」을(를) 깨끗하게 만들어요.\n\n지움: ${L.join(' · ')||'(지울 것 없음)'}\n남김: 외모·옷·나이·야망·성격 특성·성별 설정\n\n처음 한 번 원본을 ${ODIR}/Tray에 보관해요. 게임은 꺼져 있나요?`))return;
  let out,tcur=null,tout=null;try{out=hbClean(b,new Map([[sid,keep]]));if(ti){tcur=await ti.h.getFile();const tb=new Uint8Array(await tcur.arrayBuffer()),m=tiSims(tb).get(sid);if(m&&(m.likes.length||m.dis.length))tout=tiWrite(tb,undefined,[{id:sid,prefClr:true}])}}catch(e){return alert(e.message)}
  try{await keepOrig(fe.n,cur);if(tout)await keepOrig(ti.n,tcur);let w=await fe.h.createWritable();await w.write(out);await w.close();if(tout){w=await ti.h.createWritable();await w.write(tout);await w.close()}}catch(e){return alert('저장하지 못했어요: '+e.message)}
  say(`「${c.first}」 깨끗하게 저장했어요`);await reloadSel(h.id)}
function renderTool(){$('#tool').innerHTML=`<input type=search id=glq placeholder="가족·심 이름 찾기" value="${E(GL.q)}">
<span class=mut id=cnt></span><span class=sp></span><button data-a=glreload>다시 읽기</button>`}
async function renderCards(){const g=$('#grid');g.classList.remove('swm','mcm');g.classList.add('glm');const C=$('#cards');
  if(!GL.list){C.innerHTML='<div class=empty>갤러리를 읽는 중…</div>';await load();if(S.view!='gal')return;renderSideN()}
  if(!GL.cs0){GL.cs0=1;setTimeout(()=>{clStat().finally(()=>{GL.cs0=0})},0)}
  if(GL.ed&&!GL.list.find(x=>x.id==GL.ed.id))GL.ed=null;
  if(GL.err){C.innerHTML=`<div class=eaempty><b>갤러리</b><p>${E(GL.err)}</p><button data-a=glreload>다시 읽기</button></div>`;return}
  const L=visible(),st=g.scrollTop;$('#cnt').textContent=L.length+'가족';
  C.innerHTML=L.length?L.map(h=>`<div class="cd gl${GL.sel==h.id?' sel':''}" data-a=glpick data-k="${h.id}">
     <div class=th><img data-gl="${h.id}" alt=""></div>
     <div class=nm>${E(h.name||'(이름 없음)')}</div>
     <div class=kd>${h.sims.length}명 · ${fmtD(h.at||h.mt)}</div>
     <div class=glf>${h.sims.slice(0,8).map((s,j)=>`<span data-cs="${h.id}:${j}" class="${s.clean?'cln':''}" title="${E(simName(s))}${s.clean?' · 정리됨':''}">${s.sgi?`<img data-gls="${h.id}:${j}" alt="">`:''}</span>`).join('')}</div></div>`).join('')
    :`<div class=empty style="grid-column:1/-1">${GL.showQ?'격리한 가족이 없어요':'갤러리에 저장된 가족이 없어요'}</div>`;
  g.scrollTop=st;fillImgs(C)}
function fillImgs(root){const io=new IntersectionObserver(es=>{for(const en of es){if(!en.isIntersecting)continue;io.unobserve(en.target);const im=en.target;
    if(im.dataset.gl){const h=GL.list.find(x=>x.id==im.dataset.gl);if(h&&h.hhiS)imgUrl('s:'+h.id,h.hhiS.h,360,'mask').then(u=>{if(u)im.src=u})}
    else if(im.dataset.gls){const[id,j]=im.dataset.gls.split(':');const h=GL.list.find(x=>x.id==id),s=h&&h.sims[+j],md=im.dataset.md||'face';if(s&&s.sgi)imgUrl(md+':'+s.sgi.n,s.sgi.h,null,md).then(u=>{if(u)im.src=u})}}},{rootMargin:'300px'});
  root.querySelectorAll('img[data-gl],img[data-gls]').forEach(im=>io.observe(im))}
/* 가족 정보 칸: 심마다 블록(사진 · 이름 · 주요 옵션 · 편집/깨끗하게) */
async function ddLoad(h){const f=hbFile(h),ti=h.files.find(x=>x.x==='trayitem');if(!f)return;
  try{const F=await f.h.getFile(),key=h.id+':'+F.size+':'+F.lastModified;if(GL.dd&&GL.dd.key===key)return;
    const b=new Uint8Array(await F.arrayBuffer()),r=hbRead(b);let tm=new Map();try{tm=tiSims(new Uint8Array(await(await ti.h.getFile()).arrayBuffer()))}catch(e){}
    if(G.Tune)try{await Tune.load()}catch(e){}
    let cl={};try{for(const o of clInfo(b))cl[o.id]=o.clean}catch(e){}
    GL.dd={id:h.id,key,r,tm,cl,orig:h.q?false:await hasOrig(h)}}catch(e){GL.dd={id:h.id,key:'',err:e.message}}
  if(GL.sel==h.id&&!GL.ed)renderDet()}
const IC={undo:'<svg viewBox="0 0 16 16" width=14 height=14 fill=none stroke=currentColor stroke-width=1.6 stroke-linecap=round stroke-linejoin=round><path d="M3.5 6.5h6.2a3.3 3.3 0 0 1 0 6.6H6"/><path d="M6 3.8 3.3 6.5 6 9.2"/></svg>',box:'<svg viewBox="0 0 16 16" width=14 height=14 fill=none stroke=currentColor stroke-width=1.5 stroke-linejoin=round><rect x="2" y="3" width="12" height="3.2"/><path d="M3.2 6.2V13h9.6V6.2"/><path d="M6.3 8.8h3.4" stroke-linecap=round/></svg>',pen:'<svg viewBox="0 0 16 16" width=14 height=14 fill=none stroke=currentColor stroke-width=1.5 stroke-linejoin=round><path d="M10.6 2.8l2.6 2.6-7.5 7.5H3.1v-2.6z"/><path d="M9.2 4.2l2.6 2.6"/></svg>'};
const RPN={preg:'임신함',impreg:'임신시킴',none:'불임',both:'임신함 · 임신시킴'};
function simBlock(h,s,dd){const j=h.sims.findIndex(t=>String(t.id)==s.id||(t.first==s.first&&t.last==s.last)),tm=dd.tm.get(s.id),cln=!!dd.cl[s.id],st=s.stage,lim=LIM(st);
  const tn=(id,i)=>{const raw=tm&&tm.bl.length===tm.ids.length&&tm.bl[i].name?gtxt(tm.bl[i].name,s.male,s.first):tRaw(id);return HAN.test(raw)||/^#/.test(raw)?raw:(trOf(raw)||raw)};
  const ids=tm?tm.ids:[],over=lim&&ids.length>lim;
  const asp=tm&&tm.aspName?gtxt(tm.aspName,s.male,s.first):(G.Tune&&Tune.asp(s.asp)?gtxt(Tune.asp(s.asp).ko,s.male,s.first):'');
  const tags=[s.male==null?'':s.male?'남성':'여성',AGN[st]||'',RPN[s.repro]||''].filter(Boolean);
  const row=(l,c)=>`<div class=sbr><span class=sbl>${l}</span><div class=sbv>${c}</div></div>`,none='<span class=mut>—</span>';
  return`<div class=sbk>
   <div class="sbp${cln?' cln':''}" data-cs="${h.id}:${j}" title="${cln?'정리됨':''}">${j>=0&&h.sims[j].sgi?`<img data-gls="${h.id}:${j}" data-md=body alt="">`:''}</div>
   <div class=sbm>
    <div class=sbh><b>${E([s.last,s.first].filter(Boolean).join(' ')||'(이름 없음)')}</b>${h.q?'':`<span class=sbb><button data-a=gled data-k="${s.id}">편집</button><button data-a=glcs data-k="${s.id}" ${cln?'disabled title="정리됨"':'title="관계·기술·취향·플레이 기록을 지워 CAS에서 막 만든 심처럼"'}>정리</button>${h.sims.length>1?`<button data-a=glsplit data-k="${j}" title="이 심만 있는 새 가족을 만들어요(원래 가족은 그대로)">분리</button>`:''}</span>`}</div>
    <div class=sbt>${tags.map(t=>`<span>${E(t)}</span>`).join('')}</div>
    ${row('야망',asp?E(asp):none)}
    ${row('특성',ids.length?`<span class=sbc>${ids.map((id,i)=>`<span>${E(tn(id,i))}</span>`).join('')}</span>${over?`<em class=sbw title="${AGN[st]}은 특성 ${lim}개까지예요 — 지금 ${ids.length}개">!</em>`:''}`:none)}
   </div></div>`}
function renderDet(){const d=$('#det');if(GL.ed&&GL.list&&GL.list.some(x=>x.id==GL.ed.id))return renderEd();const h=(GL.list||[]).find(x=>x.id==GL.sel);
  if(!h){d.innerHTML=`<div class=dt>갤러리</div><p class=mut style="line-height:1.7">게임 안 「갤러리 › 내 라이브러리」에 저장된 가족이에요. 가족을 누르면 여기에 자세히 보여요.</p>
    <p class=mut style="font-size:12px;line-height:1.7">· 격리하면 <b>${QDIR}/Tray</b>로 옮겨져서 게임 라이브러리에서 사라져요. 「격리한 가족」에서 복원할 수 있어요.<br>· 게임이 켜져 있을 땐 라이브러리가 바로 안 바뀔 수 있어요.</p>`;return}
  const dd=GL.dd&&GL.dd.id==h.id?GL.dd:null;if(!dd||!GL.ddp){GL.ddp=1;ddLoad(h).finally(()=>{GL.ddp=0})}
  const needTune=!h.q&&G.Tune&&!(Tune.tab&&Tune.tab.v)?`<div class=gltip>야망·특성·기술 이름을 보고 깨끗하게 만들려면 게임 특성 목록이 필요해요. <label class="btn pri">게임 폴더 읽기<input type=file id=gltune webkitdirectory hidden></label></div>`:'';
  d.innerHTML=`<div class=gdh><div class=dt>${E(h.name||'(이름 없음)')}</div>${h.q?'':`${dd&&dd.orig?`<button class=ib data-a=glorig title="원본으로 되돌리기">${IC.undo}</button>`:''}<button class=ib data-a=glquar title="격리 (라이브러리에서 빼기)">${IC.box}</button><button class=ib data-a=glren title="가족 이름 바꾸기">${IC.pen}</button>`}</div>
   <div class=glbig><img id=glbig alt=""></div>
   ${h.desc?`<p style="white-space:pre-wrap;line-height:1.6;margin:8px 0">${E(h.desc)}</p>`:''}
   <div class=kv><b>심</b><span>${h.sims.length}명</span><b>저장한 날</b><span>${fmtD(h.at||h.mt)}</span>${h.creator?`<b>만든 사람</b><span>${E(h.creator)}</span>`:''}<b>파일</b><span>${h.files.length}개${h.q?' · 격리됨':''}</span></div>
   ${!h.q&&h.sims.some(s=>s.badId)?`<div class=glwarn>게임에서 이 가족의 심 사진이 안 보이고 눌리지 않을 수 있어요(예전 「따로 떼어내기」로 만든 가족 — 심 번호가 원래 가족 것 그대로예요). <button class=sb data-a=glfixid>심 번호 고치기</button></div>`:''}
   ${needTune}
   <div class=dl>가족 구성원</div>
   <div class=sbs>${dd?dd.err?`<p class=mut>가족 파일을 못 읽었어요: ${E(dd.err)}</p>`:dd.r.sims.map(s=>simBlock(h,s,dd)).join(''):'<p class=mut>읽는 중…</p>'}</div>
   ${h.q?`<div class=bar style="margin-top:14px"><button class=pri data-a=glrestore>복원</button><button class=danger data-a=gldel>완전 삭제</button></div>`:''}`;
  if(h.hhiL)imgUrl('l:'+h.id,h.hhiL.h,900,'mask').then(u=>{const im=$('#glbig');if(u&&im)im.src=u});fillImgs(d);
  if(dd&&!dd.err){const en=[];for(const s of dd.r.sims){const tm=dd.tm.get(s.id);if(tm)tm.bl.forEach(x=>en.push(gtxt(x.name)))}const L=en.filter(x=>x&&!HAN.test(x));if(L.length)trRun(L)}}
function renderSideN(){if(document.querySelector('#side [data-a=glv]'))G.renderSide()}

/* ---------- 옮기기 ---------- */
async function move(h,toQ){if(!(await needWrite()))return false;const src=await trayDir(!toQ,false),dst=await trayDir(toQ,true);if(!src||!dst)throw new Error('폴더를 못 열었어요');
  for(const f of h.files){const fh=await src.getFileHandle(f.n);let done=false;if(typeof fh.move==='function'){try{await fh.move(dst);done=true}catch(e){}}
    if(!done){const file=await fh.getFile(),nh=await dst.getFileHandle(f.n,{create:true}),w=await nh.createWritable();await w.write(file);await w.close();await src.removeEntry(f.n)}}
  return true}
async function onClick(a,b){const k=b.dataset.k;
  switch(a){
  case'glfixid':{const h=GL.list.find(x=>x.id==GL.sel);if(h)await fixIds(h);return}
  case'glsplit':{const h=GL.list.find(x=>x.id==GL.sel);if(h)await splitSim(h,+k);return}
  case'glcs':{const h=GL.list.find(x=>x.id==GL.sel);if(h)await clSim(h,k);return}
  case'gled':{const h=GL.list.find(x=>x.id==GL.sel);if(!h)return;try{await edOpen(h,k)}catch(e){alert('가족 파일을 못 읽었어요: '+e.message)}return}
  case'glren':{const h=GL.list.find(x=>x.id==GL.sel);if(h)await famRename(h);return}
  case'gledx':{if(GL.ed&&edN()&&!confirm('저장하지 않은 바꾼 칸이 있어요. 버리고 나갈까요?'))return;GL.ed=null;renderDet();const d=$('#det');if(d)d.scrollTop=GL.dsc||0;return}
  case'gleclr':GL.ed.ch.clear();return renderEd();
  case'glego':return edSave();
  case'glorig':{const h=GL.list.find(x=>x.id==GL.sel);if(h)await famOrig(h);return}
  case'glsv':{const[sid,kk,v]=k.split('|'),x=GL.ed.r.sims.find(z=>z.id==sid);if(!x)return;eSet(x,kk,kk=='repro'?v:v==='true');return renderEd()}
  case'gltr':{const[sid,tid]=k.split('|'),x=GL.ed.r.sims.find(z=>z.id==sid);eSet(x,'pers',eVal(x,'pers').filter(t=>t!==tid));return renderEd()}
  case'gltpo':GL.ed.pk=true;GL.ed.pqf=true;return renderEd();
  case'gltpx':GL.ed.pk=false;GL.ed.pq='';return renderEd();
  case'gltp':{const[sid,tid]=k.split('|'),x=GL.ed.r.sims.find(z=>z.id==sid),P=eVal(x,'pers');if(P.includes(tid))return;eSet(x,'pers',[...P,tid]);if(P.length+1>=LIM(x.stage)){GL.ed.pk=false;GL.ed.pq=''}GL.ed.pqf=false;return renderEd()}
  case'glpick':if(GL.ed){if(edN()&&!confirm('저장하지 않은 바꾼 칸이 있어요. 버리고 다른 가족을 볼까요?'))return;GL.ed=null;GL.sel=k;document.querySelectorAll('.cd.gl').forEach(c=>c.classList.toggle('sel',c.dataset.k==GL.sel));return renderDet()}GL.sel=GL.sel==k?null:k;document.querySelectorAll('.cd.gl').forEach(c=>c.classList.toggle('sel',c.dataset.k==GL.sel));renderDet();return;
  case'glreload':GL.list=null;GL.dd=null;GL.url.forEach(p=>p.then(u=>u&&URL.revokeObjectURL(u)));GL.url.clear();return rerender();
  case'glquar':case'glrestore':{GL.dd=null;const h=GL.list.find(x=>x.id==GL.sel);if(!h)return;
    if(a=='glquar'&&!confirm(`「${h.name}」 가족(${h.sims.length}명)을 라이브러리에서 빼서 ${QDIR}/Tray로 옮길까요?\n(나중에 「격리한 가족」에서 복원할 수 있어요)`))return;
    try{if(!(await move(h,a=='glquar')))return;say(a=='glquar'?'격리했어요':'복원했어요');GL.sel=null;GL.list=null;rerender()}catch(e){alert('옮기지 못했어요: '+e.message)}return}
  case'gldel':{const h=GL.list.find(x=>x.id==GL.sel);if(!h||!h.q)return;
    if(!confirm(`「${h.name}」 가족 파일 ${h.files.length}개를 완전히 지울까요?\n되돌릴 수 없어요.`))return;if(!(await needWrite()))return;
    try{const dir=await trayDir(true,false);for(const f of h.files)await dir.removeEntry(f.n);say('완전히 지웠어요');GL.sel=null;GL.list=null;rerender()}catch(e){alert('지우지 못했어요: '+e.message)}return}}}
function rerender(){renderTool();renderCards();renderDet();renderSideN()}
document.addEventListener('input',e=>{if(e.target.id=='glq'){GL.q=e.target.value;clearTimeout(GL.t);GL.t=setTimeout(renderCards,160)}if(e.target.id=='gtpq'&&GL.ed){GL.ed.pq=e.target.value;GL.ed.pqf=true;clearTimeout(GL.t);GL.t=setTimeout(renderEd,120)}});
document.addEventListener('change',async e=>{const t=e.target;if(t.id=='gltune'&&t.files.length){const fl=[...t.files];t.value='';try{const r=await Tune.scan(fl);if(!r)return alert('게임 파일을 못 찾았어요. 「The Sims 4」 설치 폴더(안에 Data·EP01 같은 폴더가 있는 곳)를 골라 주세요.');GL.dd=null;GL.cst=new Map();renderDet();clStat();if(GL.ed){GL.ed.cands=null;Tune.scanCC().catch(()=>{}).then(()=>{if(GL.ed){GL.ed.cands=null;renderEd()}});renderEd()}}catch(err){alert(err.message);say('')}return}if(GL.ed&&t.closest&&t.closest('#det')){const r=GL.ed.r,S2=id=>r.sims.find(z=>z.id==id);
    if(t.dataset.gasp){eSet(S2(t.dataset.gasp),'asp',t.value);return renderEd()}
    if(t.dataset.gn){eSet(S2(t.dataset.gs),t.dataset.gn,t.value.trim());return renderEd()}
    if(t.dataset.gr){const s=S2(t.dataset.gr),L=LNo(s);if(t.value===''||L==null)return renderEd();eSet(s,'days',Math.max(0,L-Math.floor(+t.value)));return renderEd()}
    if(t.dataset.gd){const v=t.value===''?null:Math.max(0,Math.floor(+t.value));eSet(S2(t.dataset.gd),'days',v);return renderEd()}
    if(t.dataset.gk){const k=t.dataset.gk;eSet(S2(t.dataset.gs),k,k=='repro'?t.value:SELK[k]?t.value==='1':t.checked);return renderEd()}}if(e.target.id=='gls'){GL.sort=e.target.value;renderCards()}if(e.target.id=='glqv'){GL.showQ=e.target.checked;GL.sel=null;renderCards();renderDet()}});
G.GLUI={renderTool,renderCards,renderDet,onClick,count:()=>GL.list?GL.list.filter(h=>!h.q).length:'',_:GL,parseTray,_t:{clInfo,hbClean,clsTrait,hbRead,swapId}};
})(window);
