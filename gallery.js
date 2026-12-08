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
    sims.push({id:idF?dv.getBigUint64(idF.a,true).toString():'',first:str(5),last:str(6),male:gd?Number(gd.v)==4096:null,stage:sg?Number(sg.v):null,prog:pg?dv.getFloat32(pg.a,true):null,tl:!!t1,opt:o,repro:P&&I?'both':P?'preg':I?'impreg':(tr.has(137716)||tr.has(137717))?'none':null})}
  return{name,sims}}
/* 고친 곳(ed: {lo,hi,b})을 넣고 감싼 칸 길이를 다시 셈 */
/* ed.app = 그 칸 안 맨 끝에 새 칸 덧붙이기(없던 이름 칸 등) */
const cat=a=>{const n=a.reduce((t,c)=>t+c.length,0),r=new Uint8Array(n);let q=0;for(const c of a){r.set(c,q);q+=c.length}return r};
const te=new TextEncoder(),strF=(f,t)=>{const v=te.encode(t);return cat([Uint8Array.from(venc((f<<3)|2)),Uint8Array.from(venc(v.length)),v])};
function setStr(L,f,t,x,ed){const z=L.find(q=>q.f==f&&q.w==2);if(z)ed.push({lo:z.a,hi:z.c,b:te.encode(t)});else if(t)ed.push({lo:x.a,hi:x.c,app:true,b:strF(f,t)})}
function rebuild(b,s,e,ed){const out=[];let p=s;
  for(const x of sc(b,s,e)){if(ed.some(z=>z.del&&z.lo==x.h&&z.hi==x.c)){out.push(b.subarray(p,x.h));p=x.c;continue}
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
    if(c.repro===undefined&&!c.opt)continue;
    const at=L.find(z=>z.f==30&&z.w==2),t10=at&&sc(b,at.a,at.c).find(z=>z.f==10&&z.w==2),t1=t10&&sc(b,t10.a,t10.c).find(z=>z.f==1&&z.w==2);
    if(!t1)throw new Error('특성 목록이 없는 심이 있어요');
    let tr=[];let p=t1.a;while(p<t1.c){let r=0,m=1;for(;;){const q=b[p++];r+=(q&127)*m;m*=128;if(q<128)break}tr.push(r)}
    /* 쌍의 다른 쪽이 있던 자리에 그대로 바꿔 끼움(순서 유지), 없으면 끝에 */
    const put=(P,v)=>{const i=tr.findIndex(x=>P.includes(x));if(i<0)tr.push(v);else{tr[i]=v;tr=tr.filter((x,j)=>j<=i||!P.includes(x))}};
    if(c.repro!==undefined){const r=c.repro;put([136875,137716],(r=='preg'||r=='both')?136875:137716);put([136874,137717],(r=='impreg'||r=='both')?136874:137717)}
    if(c.opt)for(const k in c.opt){const P=OPT[k];if(!P||typeof c.opt[k]!=='boolean')continue;put(P,c.opt[k]?P[0]:P[1])}
    ed.push({lo:t1.a,hi:t1.c,b:Uint8Array.from(tr.flatMap(venc))})}
  if(done.size!==C.size)throw new Error('파일에서 못 찾은 심이 있어요(파일이 바뀌었을 수 있어요)');
  const np=rebuild(b,pa,pe,ed),d=np.length-N,out=new Uint8Array(b.length+d);
  out.set(b.subarray(0,16));out.set(np,16);out.set(b.subarray(pe),16+np.length);
  const ov=new DataView(out.buffer);ov.setUint32(4,dv.getUint32(4,true)+d,true);ov.setUint32(12,np.length,true);
  /* 다시 읽어서 확인 */
  const r=hbRead(out),o=hbRead(b);if(r.sims.length!==o.sims.length)throw new Error('확인 실패: 심 수가 달라졌어요 — 저장하지 않았어요');
  if(hname!==undefined&&r.name!==hname)throw new Error('확인 실패: 가족 이름이 안 바뀌었어요 — 저장하지 않았어요');
  for(const c of changes){const s=r.sims.find(z=>z.id==String(c.id));if(!s||c.repro!==undefined&&s.repro!==c.repro||c.opt&&Object.keys(c.opt).some(k=>s.opt[k]!==c.opt[k])||c.first!==undefined&&s.first!==c.first||c.last!==undefined&&s.last!==c.last||c.prog!==undefined&&Math.abs(s.prog-c.prog)>1e-3)throw new Error('확인 실패: 값이 안 바뀌었어요 — 저장하지 않았어요')}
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
function tiWrite(b,hname,changes){const ed=[],top=sc(b,8,b.length),C=new Map(changes.map(c=>[String(c.id),c]));
  if(hname!==undefined)setStr(top,4,hname,{a:8,c:b.length},ed);
  const h=top.find(z=>z.f==10&&z.w==2),c2=h&&sc(b,h.a,h.c).find(z=>z.f==2&&z.w==2);
  if(c2)for(const x of sc(b,c2.a,c2.c)){if(x.f!=2||x.w!=2)continue;const L=sc(b,x.a,x.c),i=L.find(z=>z.f==5&&z.w==0),c=i&&C.get(String(i.v));if(!c)continue;
    if(c.first!==undefined)setStr(L,3,c.first,x,ed);if(c.last!==undefined)setStr(L,4,c.last,x,ed)}
  const top2=ed.filter(z=>z.app&&z.lo==8);/* 맨 위에 덧붙일 칸 */
  let np=rebuild(b,8,b.length,ed.filter(z=>!(z.app&&z.lo==8)));if(top2.length)np=cat([np,...top2.map(z=>z.b)]);
  const out=new Uint8Array(8+np.length);out.set(b.subarray(0,8));out.set(np,8);new DataView(out.buffer).setUint32(4,np.length,true);
  const r=parseTray(out);if(hname!==undefined&&r.name!==hname)throw new Error('확인 실패(목록 파일) — 저장하지 않았어요');
  for(const c of changes){const s=r.sims.find(z=>String(z.id)==String(c.id));if(s&&(c.first!==undefined&&s.first!==c.first||c.last!==undefined&&s.last!==c.last))throw new Error('확인 실패(목록 파일) — 저장하지 않았어요')}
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
async function edOpen(h){const f=await hbFile(h).h.getFile(),b=new Uint8Array(await f.arrayBuffer());
  const r=hbRead(b),life=await lifeLoad();GL.ed={id:h.id,r,b,life,mt:f.lastModified,sz:f.size,ch:new Map(),sel:new Set(),orig:await hasOrig(h)};renderCards();renderDet()}
const eVal=(s,k)=>{const e=GL.ed.ch.get(s.id);if(k=='repro')return e&&e.repro!==undefined?e.repro:s.repro;return e&&e.opt&&k in e.opt?e.opt[k]:s.opt[k]};
const eCh=(s,k)=>{const e=GL.ed.ch.get(s.id);return !!e&&(k=='repro'?e.repro!==undefined:!!(e.opt&&k in e.opt))};
const dOf=s=>s.prog==null?null:Math.floor(s.prog);
const LNo=s=>{const L=GL.ed&&GL.ed.life&&s.stage!=null&&GL.ed.life.d[STK[s.stage]];return L>0?+L:null};
function eSet(s,k,v){const M=GL.ed.ch;let e=M.get(s.id)||{};if(k=='days'){if(v===dOf(s)||v==null)delete e.prog;else e.prog=v+(s.prog!=null?s.prog-Math.floor(s.prog):0)}else if(k=='first'||k=='last'){if(v===s[k])delete e[k];else e[k]=v}else if(k=='repro'){if(v===s.repro)delete e.repro;else e.repro=v}else{e.opt=e.opt||{};if(v===s.opt[k])delete e.opt[k];else e.opt[k]=v;if(!Object.keys(e.opt).length)delete e.opt}
  if(e.repro===undefined&&!e.opt&&e.first===undefined&&e.last===undefined&&e.prog===undefined)M.delete(s.id);else M.set(s.id,e)}
const nmV=(s,k)=>{const e=GL.ed.ch.get(s.id);return e&&e[k]!==undefined?e[k]:s[k]};
const edN=()=>GL.ed.ch.size+(GL.ed.hn!==undefined?1:0);
function renderEd(){const C=$('#cards'),E2=GL.ed,h=GL.list.find(x=>x.id==E2.id),r=E2.r,ns=E2.sel.size,n=E2.ch.size,nn=edN();
  const nmc=(s,k)=>{const e=E2.ch.get(s.id),c=e&&e[k]!==undefined;return`<input class="gnm${c?' chg':''}" data-gn=${k} data-gs=${s.id} value="${E(nmV(s,k))}" placeholder="${k=='first'?'이름':'성'}">`};
  const face=s=>{const j=h.sims.findIndex(t=>String(t.id)==s.id||(t.first==s.first&&t.last==s.last));return j>=0&&h.sims[j].sgi?`<img data-gls="${h.id}:${j}" alt="">`:''};
  const cell=(s,k)=>{const v=eVal(s,k),c=eCh(s,k)?' chg':'',dis=s.tl?'':'disabled';
    if(k=='repro')return`<td class="${c.trim()}"><select data-gk=repro data-gs=${s.id} ${dis}>${s.repro==null&&!eCh(s,k)?'<option value="">—</option>':''}${['preg','impreg','none'].map(x=>`<option value=${x} ${v==x?'selected':''}>${RL[x]}</option>`).join('')}${v=='both'?'<option value=both selected>'+RL.both+'</option>':''}</select></td>`;
    if(SELK[k])return`<td class="${c.trim()}"><select data-gk=${k} data-gs=${s.id} ${dis}>${v==null?'<option value="">?</option>':''}<option value=1 ${v===true?'selected':''}>남</option><option value=0 ${v===false?'selected':''}>여</option></select></td>`;
    return`<td class="${c.trim()}"><input type=checkbox data-gk=${k} data-gs=${s.id} ${v?'checked':''} ${dis}>${v==null&&!eCh(s,k)?'<span class=mut>?</span>':''}</td>`};
  const LN=s=>{const L=E2.life&&s.stage!=null&&E2.life.d[STK[s.stage]];return L>0?+L:null};
  const age=s=>{const e=E2.ch.get(s.id),ch=e&&e.prog!==undefined,d=ch?Math.floor(e.prog):dOf(s),L=LN(s),nm=s.stage!=null?AGN[s.stage]||'':'';
    if(d==null)return`<td class=agc>${nm}</td>`;
    if(L==null)return`<td class="agc${ch?' chg':''}">${nm} <input type=number min=0 step=1 class=gday data-gd=${s.id} value=${d}>일 지남</td>`;
    const over=d>=L;return`<td class="agc${ch?' chg':''}${over?' over':''}" title="${nm} 수명 ${L}일 · ${d}일 지남">${nm} <input type=number min=0 max=${L} step=1 class=gday data-gr=${s.id} value=${Math.max(0,L-d)}>일 남음 <span class=mut>/ ${L}일</span>${over?`<em>${d-L}일 넘음 — 불러오면 바로 다음 연령</em>`:''}</td>`};
  const lifeBar=E2.life?`<div class=glife><b>지금 수명</b><span class=mut>(플레이 「${E(E2.life.name)}」)</span>${STO.map(k=>`<span>${AGN[k]} <b>${E2.life.d[STK[k]]??'—'}</b>일</span>`).join('')}</div>`:`<div class=glife><span class=mut>지금 게임 플레이의 수명을 못 찾았어요 — 그 연령에서 '지난 날'로 고쳐요. (smsm 플레이 탭에서 지금 플레이가 정해져 있으면 수명이 보여요)</span></div>`;
  const all=r.sims.filter(s=>s.tl);
  C.innerHTML=`<div class=gled><div class=gledh><button data-a=gledx>‹ 갤러리</button><label class=ghn>가족 이름<input class="gnm${E2.hn!==undefined?' chg':''}" id=ghn value="${E(E2.hn!==undefined?E2.hn:r.name)}"></label><span class=mut>심 편집 · 체크 = 켬, ? = 파일에 값 없음</span></div>
   <div class=edbulk><b>고른 ${ns}명에게</b><label><span>임신</span><select id=gb_repro><option value="">그대로</option>${['preg','impreg','none'].map(x=>`<option value=${x}>${RL[x]}</option>`).join('')}</select></label>
    ${EDC.map(([k,l])=>`<label><span>${l}</span><select id=gb_${k}><option value="">그대로</option><option value=1>${SELK[k]?'남':'켬'}</option><option value=0>${SELK[k]?'여':'끔'}</option></select></label>`).join('')}
    ${E2.life?`<label><span>남은 날</span><input type=number min=0 id=gb_rem class=gday style="margin:0;width:5.5em;height:28px;box-sizing:border-box" placeholder="그대로"></label>`:''}<button data-a=glea ${ns?'':'disabled'}>고른 심에 적용</button></div>
   ${lifeBar}<div class=edtw><table class=edt><thead><tr><th><input type=checkbox data-gall ${all.length&&all.every(s=>E2.sel.has(s.id))?'checked':''}></th><th></th><th>이름</th><th>성</th><th></th><th>${E2.life?'연령 · 남은 날':'연령 · 지난 날'}</th><th>임신</th>${EDC.map(([,l])=>`<th>${l}</th>`).join('')}</tr></thead><tbody>
   ${r.sims.map(s=>`<tr class="${s.tl?'':'off'}${E2.sel.has(s.id)?' on':''}"><td><input type=checkbox data-gsel=${s.id} ${s.tl?'':'disabled'} ${E2.sel.has(s.id)?'checked':''}></td><td class=fc>${face(s)}</td><td class=nmc>${nmc(s,'first')}</td><td class=nmc>${nmc(s,'last')}</td><td class=mut>${s.male==null?'':s.male?'남':'여'}</td>${age(s)}${cell(s,'repro')}${EDC.map(([k])=>cell(s,k)).join('')}</tr>`).join('')}
   </tbody></table></div>
   <p class=mut style="font-size:12px;line-height:1.6">바꾼 칸은 노랗게 보여요. 처음 저장할 때 원래 파일을 <b>${ODIR}/Tray</b>에 한 번 보관해요. 게임을 끈 상태에서 하세요.${r.sims.some(s=>!s.tl)?' 회색 줄은 특성 목록이 없는 심이라 고칠 수 없어요.':''}</p>
   <div class=bar>${E2.orig?`<button data-a=glorig>원본으로 되돌리기</button>`:''}<span class=sp></span><button data-a=gleclr ${nn?'':'disabled'}>바꾼 것 모두 취소</button><button class=pri data-a=glego ${nn?'':'disabled'}>${n?n+'명 ':''}${E2.hn!==undefined?(n?'· 가족 이름 ':'가족 이름 '):''}저장</button></div></div>`;
  fillImgs(C)}
async function edSave(){const E2=GL.ed,h=GL.list.find(x=>x.id==E2.id),fe=hbFile(h);if(!(await needWrite()))return;
  const fh=fe.h,cur=await fh.getFile();if(cur.lastModified!==E2.mt||cur.size!==E2.sz)return alert('파일이 그사이 바뀌었어요(게임에서 다시 저장했나요?). ‹ 갤러리로 나갔다가 다시 열어 주세요.');
  const ch=[...E2.ch].map(([id,e])=>({id,...(e.prog!==undefined?{prog:e.prog}:{}),...(e.repro!==undefined?{repro:e.repro}:{}),...(e.opt?{opt:e.opt}:{}),...(e.first!==undefined?{first:e.first}:{}),...(e.last!==undefined?{last:e.last}:{})}));
  const hn=E2.hn,nmCh=ch.filter(c=>c.first!==undefined||c.last!==undefined),ti=h.files.find(f=>f.x==='trayitem');
  if(!confirm(`「${h.name}」 가족${ch.length?' '+ch.length+'명 정보':''}${hn!==undefined?(ch.length?'와 ':'의 ')+'가족 이름':''}을 파일에 써요.\n게임은 꺼져 있나요?`))return;
  let out,tout=null,tcur=null;try{out=hbWrite(E2.b,ch,hn);if(hn!==undefined||nmCh.length){tcur=await ti.h.getFile();tout=tiWrite(new Uint8Array(await tcur.arrayBuffer()),hn,nmCh)}}catch(e){return alert(e.message)}
  try{const od=await origDir(true),keep=async(n,f)=>{let has=true;try{await od.getFileHandle(n)}catch(e){has=false}if(!has){const w=await(await od.getFileHandle(n,{create:true})).createWritable();await w.write(f);await w.close()}};
    await keep(fe.n,cur);if(tout)await keep(ti.n,tcur);
    let w=await fh.createWritable();await w.write(out);await w.close();
    if(tout){w=await ti.h.createWritable();await w.write(tout);await w.close()}}catch(e){return alert('저장하지 못했어요: '+e.message)}
  say(`「${hn!==undefined?hn:h.name}」 저장했어요`);const id=h.id;GL.list=null;await load(true);const h2=GL.list.find(x=>x.id==id);if(h2){GL.sel=id;await edOpen(h2)}else{GL.ed=null;rerender()}}
async function edOrig(){const E2=GL.ed,h=GL.list.find(x=>x.id==E2.id),fe=hbFile(h);
  if(!confirm(`「${h.name}」 가족 파일을 처음 보관한 원본으로 되돌릴까요?\n그 뒤에 고친 옵션은 모두 없어져요. 게임은 꺼 두세요.`))return;if(!(await needWrite()))return;
  try{const od=await origDir(false);for(const f of [fe,h.files.find(x=>x.x==='trayitem')]){let src;try{src=await(await od.getFileHandle(f.n)).getFile()}catch(e){continue}
      const w=await f.h.createWritable();await w.write(src);await w.close();await od.removeEntry(f.n)}}catch(e){return alert('되돌리지 못했어요: '+e.message)}
  say('원본으로 되돌렸어요');const id=h.id;GL.list=null;await load(true);const h2=GL.list.find(x=>x.id==id);if(h2){GL.sel=id;await edOpen(h2)}else{GL.ed=null;rerender()}}

/* ---------- 깨끗하게 만들기: 플레이 기록을 지우고 CAS에서 막 만든 심처럼 ----------
   심(6): 20 = 관계(가구 밖 심들) → 비움, 47 = 커리어·야망 진행 등 → 비움,
   30 = 플레이 기록 묶음 → 10(특성 목록: 고른 것만)·14(가계도·관계: 같은 가구 심끼리만)·17·27만 남김(CAS에서 막 만든 심과 같은 모양).
   외모·착장·유전·성별·나이·야망(심 10)·이름 등 나머지 칸은 그대로. 특성 종류는 게임 튜닝(tune.js)에서 */
const KEEPT=new Set(['PERSONALITY','ASPIRATION','WALKSTYLE','TAILSTYLE','GENDER_OPTIONS','LIKE','DISLIKE','GHOST','SIM_PHONE']);
const TYK={PERSONALITY:'성격',ASPIRATION:'야망 보너스',WALKSTYLE:'걸음걸이',TAILSTYLE:'꼬리',GENDER_OPTIONS:'성별·연애',LIKE:'좋아함',DISLIKE:'싫어함',GHOST:'유령',SIM_PHONE:'휴대폰 케이스',
  GAMEPLAY:'보상 특성',HIDDEN:'숨은 특성',FEAR:'두려움',AGENT:'일 관련',LIFESTYLE:'라이프스타일',FOOD:'아기 음식 취향',PREF:'취향(관심 없음)',OCC:'오컬트·체형'};
const OCCX=/Occult_(?!NoOccult)|Vampire|Werewolf|Spellcaster|Mermaid|Fairy|PlantSim|Servo|Robot_|Alien(?!Abduct)/i;
function clsTrait(id){const i=G.Tune&&Tune.info(id);if(!i)return{id,k:true,u:true,n:'#'+id,ty:'모름'};
  const nm=i.n||String(id),n=nm.replace(/^trait_/i,'');let ty=i.ty==='DEFAULT'?'PERSONALITY':i.ty;
  if(/^foodPreferences/i.test(nm))return{id,k:false,n,ty:TYK.FOOD};
  if(ty==='HIDDEN'&&/SimPreference_NoOpinion/i.test(nm))return{id,k:true,n,ty:TYK.PREF};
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
      else if(g.f!=17&&g.f!=27){o.drop30++;o.b30+=g.c-g.h}}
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
  for(const s of o.sims){const t=r.sims.find(q=>q.id==s.id);if(!t||JSON.stringify(s)!==JSON.stringify(t))throw new Error('확인 실패: 「'+s.first+'」의 이름·성별·나이·옵션이 달라졌어요 — 저장하지 않았어요')}
  for(const c of ci){const K=keep.get(c.id);if(!K)continue;if(c.rel||c.c47||c.drop30||c.famOut||c.tr.some(t=>!K.has(t)))throw new Error('확인 실패: 「'+c.first+'」이(가) 덜 지워졌어요 — 저장하지 않았어요')}
  return out}
function clKeep(c){const C=GL.cl,o=C.ov;return t=>{const k=c.id+':'+t.id;return o.has(k)?o.get(k):t.k}}
async function clOpen(h){if(!G.Tune)return alert('tune.js를 못 불러왔어요. 새로고침해 주세요.');await Tune.load();
  const f=await hbFile(h).h.getFile(),b=new Uint8Array(await f.arrayBuffer());let info;try{info=clInfo(b)}catch(e){return alert('가족 파일을 못 읽었어요: '+e.message)}
  GL.cl={id:h.id,b,info,mt:f.lastModified,sz:f.size,ov:new Map(),orig:await hasOrig(h),busy:false};GL.ed=null;
  if(Tune.tab){const all=new Set();info.forEach(c=>c.tr.forEach(t=>{if(!Tune.info(t))all.add(t)}));
    if(all.size){GL.cl.busy=true;renderCards();try{await Tune.findCC(all)}catch(e){}GL.cl&&(GL.cl.busy=false)}}
  renderCards();renderDet()}
function renderCl(){const C=$('#cards'),c0=GL.cl,h=GL.list.find(x=>x.id==c0.id);
  const face=s=>{const j=h.sims.findIndex(t=>String(t.id)==s.id||(t.first==s.first&&t.last==s.last));return j>=0&&h.sims[j].sgi?`<img data-gls="${h.id}:${j}" alt="">`:''};
  if(!Tune.tab){C.innerHTML=`<div class=gled><div class=gledh><button data-a=glcx>‹ 갤러리</button><b>깨끗하게 만들기 · 「${E(h.name)}」 가족</b></div>
    <div class=eaempty style="text-align:left"><b>게임 특성 목록이 필요해요</b><p>어떤 특성이 성격·취향이고 어떤 게 보상·숨은 특성인지 게임 파일을 보고 가려요. <b>The Sims 4 설치 폴더</b>(보통 C:\\Program Files\\EA Games\\The Sims 4)를 골라 주세요. 브라우저가 '업로드할까요?'라고 물어도 이 PC 안에서만 읽어요.<br>BASIC 탭에서 「게임 폴더 읽기」를 한 적이 있어도, 이 목록은 처음 한 번 더 읽어야 해요.</p>
    <label class="btn pri">게임 폴더 읽기<input type=file id=gltune webkitdirectory hidden></label></div></div>`;return}
  if(c0.busy){C.innerHTML=`<div class=gled><div class=gledh><button data-a=glcx>‹ 갤러리</button><b>깨끗하게 만들기 · 「${E(h.name)}」 가족</b></div><div class=empty>CC 특성 종류를 Mods에서 찾는 중…</div></div>`;return}
  const rows=c0.info.map(c=>{const ok=clKeep(c),T=c.tr.map(clsTrait),occ=T.some(t=>t.occ&&ok(t));
    const grp=k=>{const m=new Map();for(const t of T){if(ok(t)!==k)continue;const g=t.u?'모름':t.ty;if(!m.has(g))m.set(g,[]);m.get(g).push(t)}return m};
    const chip=t=>`<span class="glct${ok(t)?'':' off'}${t.u?' un':''}${c0.ov.has(c.id+':'+t.id)?' chg':''}" data-a=glctog data-k="${c.id}:${t.id}" title="${E(t.ty)} · 눌러서 ${ok(t)?'지우기':'남기기'}">${E(t.n)}${t.cc?' <i>CC</i>':''}</span>`;
    const ORD=['성격','야망 보너스','좋아함','싫어함','취향(관심 없음)','성별·연애','걸음걸이','꼬리','오컬트·체형','휴대폰 케이스','유령','보상 특성','숨은 특성','두려움','아기 음식 취향','일 관련','라이프스타일'],oi=g=>{const i=ORD.indexOf(g);return g=='모름'?999:i<0?500:i};
    const sec=(m,cls)=>[...m].sort((a,b)=>oi(a[0])-oi(b[0])).map(([g,L])=>`<div class="glcg ${cls}"><b>${E(g)} ${L.length}</b>${L.length>8&&(g=='성별·연애'||g=='좋아함'||g=='싫어함'||g=='취향(관심 없음)')?`<span class=mut>(${L.slice(0,3).map(t=>E(t.n)).join(', ')} 등)</span>`:L.map(chip).join('')}</div>`).join('');
    const keepM=grp(true),dropM=grp(false);
    return`<div class="glcr${occ?' bad':''}"><div class=glch><span class=fc>${face(c)}</span><b>${E(c.first)} ${E(c.last)}</b>${c.tl?'':'<span class=mut>특성 목록 없음(게임에 한 번도 안 불러온 심)</span>'}${occ?'<em>오컬트 심이라 아직 깨끗하게 못 해요 — 이 심은 건너뛰어요</em>':''}</div>
      <div class=glcc><div class=glck><div class=glcl>지움</div>
        <div class=glcg><b>관계</b><span>${c.rel?`가구 밖 심 ${c.rel}명`:'없음'}</span></div>
        <div class=glcg><b>플레이 기록</b><span>${c.drop30?`${c.drop30}묶음 · ${(c.b30/1024).toFixed(0)}KB (기술·욕구·무드렛·통계 등)`:'없음'}</span></div>
        <div class=glcg><b>커리어·야망 진행</b><span>${c.c47?`${(c.c47/1024).toFixed(1)}KB`:'없음'}</span></div>
        ${c.famOut?`<div class=glcg><b>가구 밖 가계도·관계</b><span>${c.famOut}줄</span></div>`:''}
        ${sec(dropM,'dr')}</div>
       <div class=glck><div class=glcl>남김</div><div class=glcg><b>외모·착장·유전·나이·야망</b><span>그대로</span></div>${c.fam?`<div class=glcg><b>같은 가구 가족 관계</b><span>${c.fam}줄</span></div>`:''}${sec(keepM,'kp')}</div></div></div>`}).join('');
  const un=c0.info.some(c=>c.tr.some(t=>!Tune.info(t)));
  C.innerHTML=`<div class=gled><div class=gledh><button data-a=glcx>‹ 갤러리</button><b>깨끗하게 만들기 · 「${E(h.name)}」 가족</b><span class=mut>CAS에서 막 만든 심처럼 · 특성은 눌러서 지움/남김을 바꿀 수 있어요</span></div>
    ${un?`<div class=eyno>회색 점선 특성은 종류를 모르는 특성이에요(게임 목록·Mods 어디에도 없음). 기본은 남겨요 — 지우려면 눌러 주세요.</div>`:''}
    ${rows}
    <p class=mut style="font-size:12px;line-height:1.6">처음 저장할 때 원래 파일을 <b>${ODIR}/Tray</b>에 한 번 보관해요(「원본으로 되돌리기」 가능). 게임을 끈 상태에서 하세요. 게임 특성 목록: ${E(Tune.tab.ver||'')} ${Tune.tab.n}개 · <label class=lk>다시 읽기<input type=file id=gltune webkitdirectory hidden></label></p>
    <div class=bar>${c0.orig?`<button data-a=glcorig>원본으로 되돌리기</button>`:''}<span class=sp></span><button class=pri data-a=glcgo>깨끗하게 저장</button></div></div>`;
  fillImgs(C)}
async function clSave(){const c0=GL.cl,h=GL.list.find(x=>x.id==c0.id),fe=hbFile(h);if(!(await needWrite()))return;
  const fh=fe.h,cur=await fh.getFile();if(cur.lastModified!==c0.mt||cur.size!==c0.sz)return alert('파일이 그사이 바뀌었어요(게임에서 다시 저장했나요?). ‹ 갤러리로 나갔다가 다시 열어 주세요.');
  const keep=new Map();let skip=[];
  for(const c of c0.info){const ok=clKeep(c),T=c.tr.map(clsTrait);if(T.some(t=>t.occ&&ok(t))){skip.push(c.first);continue}keep.set(c.id,new Set(T.filter(ok).map(t=>t.id)))}
  if(!keep.size)return alert('깨끗하게 만들 수 있는 심이 없어요');
  if(!confirm(`「${h.name}」 가족 ${keep.size}명의 플레이 기록·관계·지울 특성을 지워요.${skip.length?'\n(오컬트 심 '+skip.join(', ')+'은 건너뛰어요)':''}\n원본은 ${ODIR}/Tray에 보관해요. 게임은 꺼져 있나요?`))return;
  let out;try{out=hbClean(c0.b,keep)}catch(e){return alert(e.message)}
  try{const od=await origDir(true);let has=true;try{await od.getFileHandle(fe.n)}catch(e){has=false}
    if(!has){const w=await(await od.getFileHandle(fe.n,{create:true})).createWritable();await w.write(cur);await w.close()}
    const w=await fh.createWritable();await w.write(out);await w.close()}catch(e){return alert('저장하지 못했어요: '+e.message)}
  say(`「${h.name}」 깨끗하게 저장했어요 (${(c0.b.length/1024).toFixed(0)}KB → ${(out.length/1024).toFixed(0)}KB)`);const id=h.id;GL.cl=null;GL.list=null;await load(true);const h2=GL.list.find(x=>x.id==id);if(h2){GL.sel=id;await clOpen(h2)}else rerender()}
async function clOrig(){const c0=GL.cl,h=GL.list.find(x=>x.id==c0.id),fe=hbFile(h);
  if(!confirm(`「${h.name}」 가족 파일을 처음 보관한 원본으로 되돌릴까요?\n그 뒤에 고친 것(옵션 편집 포함)은 모두 없어져요. 게임은 꺼 두세요.`))return;if(!(await needWrite()))return;
  try{const od=await origDir(false);for(const f of [fe,h.files.find(x=>x.x==='trayitem')]){let src;try{src=await(await od.getFileHandle(f.n)).getFile()}catch(e){continue}
      const w=await f.h.createWritable();await w.write(src);await w.close();await od.removeEntry(f.n)}}catch(e){return alert('되돌리지 못했어요: '+e.message)}
  say('원본으로 되돌렸어요');const id=h.id;GL.cl=null;GL.list=null;await load(true);const h2=GL.list.find(x=>x.id==id);if(h2){GL.sel=id;await clOpen(h2)}else rerender()}
function renderTool(){$('#tool').innerHTML=`<input type=search id=glq placeholder="가족·심 이름 찾기" value="${E(GL.q)}">
<span class=mut id=cnt></span><span class=sp></span><button data-a=glreload>다시 읽기</button>`}
async function renderCards(){const g=$('#grid');g.classList.remove('swm','mcm');g.classList.add('glm');const C=$('#cards');
  if(!GL.list){C.innerHTML='<div class=empty>갤러리를 읽는 중…</div>';await load();if(S.view!='gal')return;renderSideN()}
  const mn=$('#main');if(GL.ed&&GL.list.find(x=>x.id==GL.ed.id)){mn&&mn.classList.add('gledon');return renderEd()}GL.ed=null;
  if(GL.cl&&GL.list.find(x=>x.id==GL.cl.id)){mn&&mn.classList.add('gledon');return renderCl()}GL.cl=null;mn&&mn.classList.remove('gledon');
  if(GL.err){C.innerHTML=`<div class=eaempty><b>갤러리</b><p>${E(GL.err)}</p><button data-a=glreload>다시 읽기</button></div>`;return}
  const L=visible(),st=g.scrollTop;$('#cnt').textContent=L.length+'가족';
  C.innerHTML=L.length?L.map(h=>`<div class="cd gl${GL.sel==h.id?' sel':''}" data-a=glpick data-k="${h.id}">
     <div class=th><img data-gl="${h.id}" alt=""></div>
     <div class=nm>${E(h.name||'(이름 없음)')}</div>
     <div class=kd>${h.sims.length}명 · ${fmtD(h.at||h.mt)}</div>
     <div class=glf>${h.sims.slice(0,8).map((s,j)=>`<span title="${E(simName(s))}">${s.sgi?`<img data-gls="${h.id}:${j}" alt="">`:''}</span>`).join('')}</div></div>`).join('')
    :`<div class=empty style="grid-column:1/-1">${GL.showQ?'격리한 가족이 없어요':'갤러리에 저장된 가족이 없어요'}</div>`;
  g.scrollTop=st;fillImgs(C)}
function fillImgs(root){const io=new IntersectionObserver(es=>{for(const en of es){if(!en.isIntersecting)continue;io.unobserve(en.target);const im=en.target;
    if(im.dataset.gl){const h=GL.list.find(x=>x.id==im.dataset.gl);if(h&&h.hhiS)imgUrl('s:'+h.id,h.hhiS.h,360,'mask').then(u=>{if(u)im.src=u})}
    else if(im.dataset.gls){const[id,j]=im.dataset.gls.split(':');const h=GL.list.find(x=>x.id==id),s=h&&h.sims[+j],md=im.dataset.md||'face';if(s&&s.sgi)imgUrl(md+':'+s.sgi.n,s.sgi.h,null,md).then(u=>{if(u)im.src=u})}}},{rootMargin:'300px'});
  root.querySelectorAll('img[data-gl],img[data-gls]').forEach(im=>io.observe(im))}
function renderDet(){const d=$('#det');const h=(GL.list||[]).find(x=>x.id==GL.sel);
  if(!h){d.innerHTML=`<div class=dt>갤러리</div><p class=mut style="line-height:1.7">게임 안 「갤러리 › 내 라이브러리」에 저장된 가족이에요. 가족을 누르면 여기에 자세히 보여요.</p>
    <p class=mut style="font-size:12px;line-height:1.7">· 격리하면 <b>${QDIR}/Tray</b>로 옮겨져서 게임 라이브러리에서 사라져요. 「격리한 가족」에서 복원할 수 있어요.<br>· 게임이 켜져 있을 땐 라이브러리가 바로 안 바뀔 수 있어요.</p>`;return}
  d.innerHTML=`<div class=dt>${E(h.name||'(이름 없음)')}</div>
   <div class=glbig><img id=glbig alt=""></div>
   ${h.desc?`<p style="white-space:pre-wrap;line-height:1.6;margin:8px 0">${E(h.desc)}</p>`:''}
   <div class=kv><b>심</b><span>${h.sims.length}명</span><b>저장한 날</b><span>${fmtD(h.at||h.mt)}</span>${h.creator?`<b>만든 사람</b><span>${E(h.creator)}</span>`:''}<b>파일</b><span>${h.files.length}개${h.q?' · 격리됨':''}</span></div>
   <div class=dl>가족 구성원</div>
   ${!h.q&&h.sims.some(s=>s.badId)?`<div class=glwarn>게임에서 이 가족의 심 사진이 안 보이고 눌리지 않을 수 있어요(예전 「따로 떼어내기」로 만든 가족 — 심 번호가 원래 가족 것 그대로예요). <button class=sb data-a=glfixid>심 번호 고치기</button></div>`:''}
   <div class=glsims>${h.sims.map((s,j)=>`<div class=gls><div class=ph>${s.sgi?`<img data-gls="${h.id}:${j}" data-md=body alt="">`:''}</div><div>${E(simName(s))}</div>${!h.q&&h.sims.length>1?`<button class=glsp data-a=glsplit data-k="${j}" title="이 심만 있는 새 가족을 만들어요(원래 가족은 그대로)">따로 떼어내기</button>`:''}</div>`).join('')}</div>
   <div class=bar style="margin-top:14px">${h.q?`<button class=pri data-a=glrestore>복원</button><button class=danger data-a=gldel>완전 삭제</button>`:`<button data-a=glopt>심 옵션 편집</button><button data-a=glclean title="기술·무드렛·관계·보상 특성 같은 플레이 기록을 지워 CAS에서 막 만든 심처럼">깨끗하게 만들기</button><button data-a=glquar>격리 (라이브러리에서 빼기)</button>`}</div>`;
  if(h.hhiL)imgUrl('l:'+h.id,h.hhiL.h,900,'mask').then(u=>{const im=$('#glbig');if(u&&im)im.src=u});fillImgs(d)}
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
  case'glclean':{const h=GL.list.find(x=>x.id==GL.sel);if(h)await clOpen(h);return}
  case'glcx':GL.cl=null;return renderCards();
  case'glctog':{const c0=GL.cl;if(!c0)return;const[sid,tid]=k.split(':'),c=c0.info.find(z=>z.id==sid),t=clsTrait(tid),cur=c0.ov.has(k)?c0.ov.get(k):t.k;if(!cur===t.k)c0.ov.delete(k);else c0.ov.set(k,!cur);return renderCl()}
  case'glcgo':return clSave();
  case'glcorig':return clOrig();
  case'glopt':{const h=GL.list.find(x=>x.id==GL.sel);if(!h)return;try{await edOpen(h)}catch(e){alert('가족 파일을 못 읽었어요: '+e.message)}return}
  case'gledx':if(GL.ed&&edN()&&!confirm('저장하지 않은 바꾼 칸이 있어요. 버리고 나갈까요?'))return;GL.ed=null;return renderCards();
  case'gleclr':GL.ed.ch.clear();delete GL.ed.hn;return renderEd();
  case'glego':return edSave();
  case'glorig':return edOrig();
  case'glea':{const v={},rp=$('#gb_repro').value;EDC.forEach(([k])=>{const x=$('#gb_'+k).value;if(x!=='')v[k]=x=='1'});
    const rb=$('#gb_rem'),rem=rb&&rb.value!==''?Math.max(0,Math.floor(+rb.value)):null;
    if(!rp&&!Object.keys(v).length&&rem==null)return alert('바꿀 값을 하나 이상 고르세요');
    for(const id of GL.ed.sel){const s=GL.ed.r.sims.find(z=>z.id==id);if(!s)continue;
      if(rem!=null&&s.prog!=null){const L=LNo(s);if(L!=null)eSet(s,'days',Math.max(0,L-rem))}
      if(!s.tl)continue;if(rp)eSet(s,'repro',rp);for(const kk in v)eSet(s,kk,v[kk])}return renderEd()}
  case'glpick':if(GL.cl){GL.cl=null;GL.sel=k;renderCards();return renderDet()}if(GL.ed){if(edN()&&!confirm('저장하지 않은 바꾼 칸이 있어요. 버리고 다른 가족을 볼까요?'))return;GL.ed=null;GL.sel=k;renderCards();return renderDet()}GL.sel=GL.sel==k?null:k;document.querySelectorAll('.cd.gl').forEach(c=>c.classList.toggle('sel',c.dataset.k==GL.sel));renderDet();return;
  case'glreload':GL.list=null;GL.url.forEach(p=>p.then(u=>u&&URL.revokeObjectURL(u)));GL.url.clear();return rerender();
  case'glquar':case'glrestore':{const h=GL.list.find(x=>x.id==GL.sel);if(!h)return;
    if(a=='glquar'&&!confirm(`「${h.name}」 가족(${h.sims.length}명)을 라이브러리에서 빼서 ${QDIR}/Tray로 옮길까요?\n(나중에 「격리한 가족」에서 복원할 수 있어요)`))return;
    try{if(!(await move(h,a=='glquar')))return;say(a=='glquar'?'격리했어요':'복원했어요');GL.sel=null;GL.list=null;rerender()}catch(e){alert('옮기지 못했어요: '+e.message)}return}
  case'gldel':{const h=GL.list.find(x=>x.id==GL.sel);if(!h||!h.q)return;
    if(!confirm(`「${h.name}」 가족 파일 ${h.files.length}개를 완전히 지울까요?\n되돌릴 수 없어요.`))return;if(!(await needWrite()))return;
    try{const dir=await trayDir(true,false);for(const f of h.files)await dir.removeEntry(f.n);say('완전히 지웠어요');GL.sel=null;GL.list=null;rerender()}catch(e){alert('지우지 못했어요: '+e.message)}return}}}
function rerender(){renderTool();renderCards();renderDet();renderSideN()}
document.addEventListener('input',e=>{if(e.target.id=='glq'){GL.q=e.target.value;clearTimeout(GL.t);GL.t=setTimeout(renderCards,160)}});
document.addEventListener('change',async e=>{const t=e.target;if(t.id=='gltune'&&t.files.length){const fl=[...t.files];t.value='';try{const r=await Tune.scan(fl);if(!r)return alert('게임 파일을 못 찾았어요. 「The Sims 4」 설치 폴더(안에 Data·EP01 같은 폴더가 있는 곳)를 골라 주세요.');const h=GL.cl&&GL.list.find(x=>x.id==GL.cl.id);if(h)await clOpen(h)}catch(err){alert(err.message);say('')}return}if(GL.ed&&t.closest&&t.closest('.gled')){const r=GL.ed.r,S2=id=>r.sims.find(z=>z.id==id);
    if(t.dataset.gsel){t.checked?GL.ed.sel.add(t.dataset.gsel):GL.ed.sel.delete(t.dataset.gsel);return renderEd()}
    if(t.hasAttribute('data-gall')){r.sims.filter(s=>s.tl).forEach(s=>t.checked?GL.ed.sel.add(s.id):GL.ed.sel.delete(s.id));return renderEd()}
    if(t.dataset.gn){eSet(S2(t.dataset.gs),t.dataset.gn,t.value.trim());return renderEd()}
    if(t.id=='ghn'){const v=t.value.trim();if(v===r.name)delete GL.ed.hn;else GL.ed.hn=v;return renderEd()}
    if(t.dataset.gr){const s=S2(t.dataset.gr),L=LNo(s);if(t.value===''||L==null)return renderEd();eSet(s,'days',Math.max(0,L-Math.floor(+t.value)));return renderEd()}
    if(t.dataset.gd){const v=t.value===''?null:Math.max(0,Math.floor(+t.value));eSet(S2(t.dataset.gd),'days',v);return renderEd()}
    if(t.dataset.gk){const k=t.dataset.gk;eSet(S2(t.dataset.gs),k,k=='repro'?t.value:SELK[k]?t.value==='1':t.checked);return renderEd()}}if(e.target.id=='gls'){GL.sort=e.target.value;renderCards()}if(e.target.id=='glqv'){GL.showQ=e.target.checked;GL.sel=null;renderCards();renderDet()}});
G.GLUI={renderTool,renderCards,renderDet,onClick,count:()=>GL.list?GL.list.filter(h=>!h.q).length:'',_:GL,parseTray,_t:{clInfo,hbClean,clsTrait,hbRead,swapId}};
})(window);
