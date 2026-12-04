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
async function trayDir(q,create){try{return q?await dirAt(S.root,[QDIR,'Tray'],!!create):await S.root.getDirectoryHandle('Tray')}catch(e){return null}}
async function scanDir(dir,q){const F=[];if(!dir)return[];for await(const[n,h]of dir.entries()){if(h.kind!=='file')continue;const m=n.match(RX);if(m)F.push({n,h,t:m[1].toLowerCase(),i:m[2].toLowerCase(),x:m[3].toLowerCase(),q})}
  const byLo=new Map();for(const f of F){const k=lo48(f.i);(byLo.get(k)||byLo.set(k,[]).get(k)).push(f)}
  const out=[];for(const f of F){if(f.x!=='trayitem')continue;const hb=F.find(g=>g.x==='householdbinary'&&g.i===f.i);if(!hb)continue;
    let info;try{const file=await f.h.getFile();info=parseTray(new Uint8Array(await file.arrayBuffer()));info.mt=file.lastModified}catch(e){info={name:'(못 읽음)',sims:[],mt:0}}
    const base=lo48(f.i),files=[f,hb,...F.filter(g=>g.x==='hhi'&&g.i===f.i)];
    info.sims.forEach((s,j)=>{const i=j+1,tp=(i*16+3).toString(16).padStart(8,'0');const sg=(byLo.get(base+BigInt(i))||[]).find(g=>g.x==='sgi'&&g.t===tp);if(sg){s.sgi=sg;files.push(sg)}});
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
function renderTool(){$('#tool').innerHTML=`<input type=search id=glq placeholder="가족·심 이름 찾기" value="${E(GL.q)}">
  <select id=gls><option value=new ${GL.sort=='new'?'selected':''}>최근 저장순</option><option value=name ${GL.sort=='name'?'selected':''}>이름순</option></select>
  <label class=mcchk><input type=checkbox id=glqv ${GL.showQ?'checked':''}> 격리한 가족</label><span class=mut id=cnt></span><span class=sp></span><button data-a=glreload>다시 읽기</button>`}
async function renderCards(){const g=$('#grid');g.classList.remove('swm','mcm');g.classList.add('glm');const C=$('#cards');
  if(!GL.list){C.innerHTML='<div class=empty>갤러리를 읽는 중…</div>';await load();if(S.view!='gal')return;renderSideN()}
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
   <div class=glsims>${h.sims.map((s,j)=>`<div class=gls><div class=ph>${s.sgi?`<img data-gls="${h.id}:${j}" data-md=body alt="">`:''}</div><div>${E(simName(s))}</div></div>`).join('')}</div>
   <div class=bar style="margin-top:14px">${h.q?`<button class=pri data-a=glrestore>복원</button><button class=danger data-a=gldel>완전 삭제</button>`:`<button data-a=glquar>격리 (라이브러리에서 빼기)</button>`}</div>`;
  if(h.hhiL)imgUrl('l:'+h.id,h.hhiL.h,900,'mask').then(u=>{const im=$('#glbig');if(u&&im)im.src=u});fillImgs(d)}
function renderSideN(){const n=document.querySelector('#side [data-a=view][data-k=gal] .n');if(n)n.textContent=GL.list?GL.list.filter(h=>!h.q).length:''}

/* ---------- 옮기기 ---------- */
async function move(h,toQ){if(!(await needWrite()))return false;const src=await trayDir(!toQ,false),dst=await trayDir(toQ,true);if(!src||!dst)throw new Error('폴더를 못 열었어요');
  for(const f of h.files){const fh=await src.getFileHandle(f.n);let done=false;if(typeof fh.move==='function'){try{await fh.move(dst);done=true}catch(e){}}
    if(!done){const file=await fh.getFile(),nh=await dst.getFileHandle(f.n,{create:true}),w=await nh.createWritable();await w.write(file);await w.close();await src.removeEntry(f.n)}}
  return true}
async function onClick(a,b){const k=b.dataset.k;
  switch(a){
  case'glpick':GL.sel=GL.sel==k?null:k;document.querySelectorAll('.cd.gl').forEach(c=>c.classList.toggle('sel',c.dataset.k==GL.sel));renderDet();return;
  case'glreload':GL.list=null;GL.url.forEach(p=>p.then(u=>u&&URL.revokeObjectURL(u)));GL.url.clear();return rerender();
  case'glquar':case'glrestore':{const h=GL.list.find(x=>x.id==GL.sel);if(!h)return;
    if(a=='glquar'&&!confirm(`「${h.name}」 가족(${h.sims.length}명)을 라이브러리에서 빼서 ${QDIR}/Tray로 옮길까요?\n(나중에 「격리한 가족」에서 복원할 수 있어요)`))return;
    try{if(!(await move(h,a=='glquar')))return;say(a=='glquar'?'격리했어요':'복원했어요');GL.sel=null;GL.list=null;rerender()}catch(e){alert('옮기지 못했어요: '+e.message)}return}
  case'gldel':{const h=GL.list.find(x=>x.id==GL.sel);if(!h||!h.q)return;
    if(!confirm(`「${h.name}」 가족 파일 ${h.files.length}개를 완전히 지울까요?\n되돌릴 수 없어요.`))return;if(!(await needWrite()))return;
    try{const dir=await trayDir(true,false);for(const f of h.files)await dir.removeEntry(f.n);say('완전히 지웠어요');GL.sel=null;GL.list=null;rerender()}catch(e){alert('지우지 못했어요: '+e.message)}return}}}
function rerender(){renderTool();renderCards();renderDet();renderSideN()}
document.addEventListener('input',e=>{if(e.target.id=='glq'){GL.q=e.target.value;clearTimeout(GL.t);GL.t=setTimeout(renderCards,160)}});
document.addEventListener('change',e=>{if(e.target.id=='gls'){GL.sort=e.target.value;renderCards()}if(e.target.id=='glqv'){GL.showQ=e.target.checked;GL.sel=null;renderCards();renderDet()}});
G.GLUI={renderTool,renderCards,renderDet,onClick,count:()=>GL.list?GL.list.filter(h=>!h.q).length:'',_:GL,parseTray};
})(window);
