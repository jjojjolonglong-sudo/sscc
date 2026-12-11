/* 게임 아이콘 뽑기 (추억 모드·smsm 추억 칸에 쓸 그림)
   게임 설치 폴더(webkitdirectory)를 이 PC에서만 읽어:
   ① Simulation 튜닝에서 인생·성장 이정표 / 관계 표시 / 무드렛 / 특성 / 야망 트랙 / 기술 / 직업의 icon(PNG 2f7d0004) 번호·이름 글번호
   ② Strings_KOR_KR에서 한국어 이름
   ③ Client*Build*·UI 패키지에서 그 PNG를 꺼내
   smsm_공용/아이콘/<번호>.png + 아이콘.json 으로 저장 (서버에 안 올림) */
(function(){
const GR={developmental_milestone:'이정표',relbit:'관계',buff:'무드렛',trait:'특성',aspiration_track:'야망',statistic:'기술',career_track:'직업'};
const T_TUNE=0x62E94D38,T_STBL=0x220557DA,T_PNG=0x2f7d0004,T_DDS=0x00b2d882;   /* 튜닝은 PNG 번호를 적지만 게임 파일 속 실제 그림은 같은 번호의 DDS(대개 무압축 32비트 50×50) */
const ICO=window.ICO={list:null,busy:false,sel:null,dir:null,url:new Map()};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function readEntry(f,e){const raw=new Uint8Array(await f.slice(e.off,e.off+e.fs).arrayBuffer());return decomp(raw,e.cp)}
const ik=e=>e.ih.toString(16).padStart(8,'0')+e.il.toString(16).padStart(8,'0');
const isDelta=f=>/delta/i.test(f.name)||/(^|\/)Delta\//i.test(f.webkitRelativePath||'');
/* DDS → RGBA (무압축 32비트는 직접, DXT는 3D 미리보기 해독기) */
function ddsRGBA(b){const v=new DataView(b.buffer,b.byteOffset,b.byteLength);if(v.getUint32(0,true)!==0x20534444)return null;
 const H=v.getUint32(12,true),W=v.getUint32(16,true),fc=v.getUint32(84,true),bc=v.getUint32(88,true);
 if(!fc&&bc===32){const m=[92,96,100,104].map(o=>v.getUint32(o,true)),sh=m.map(x=>{let s=0;if(!x)return 0;while(!((x>>>s)&1))s++;return s}),out=new Uint8ClampedArray(W*H*4);
  for(let i=0;i<W*H;i++){const px=v.getUint32(128+i*4,true);for(let c=0;c<4;c++)out[i*4+c]=m[c]?((px&m[c])>>>sh[c])&255:255}return{w:W,h:H,data:out}}
 if(window.V3&&V3.decodeImg){const r=V3.decodeImg(null,b,256);if(r)return{w:r.w||r.W,h:r.h||r.H,data:new Uint8ClampedArray(r.data||r.px||r.rgba)}}
 return null}
async function toPng(b){if(b[0]===0x89&&b[1]===0x50)return b;const r=ddsRGBA(b);if(!r)return null;
 const c=document.createElement('canvas');c.width=r.w;c.height=r.h;c.getContext('2d').putImageData(new ImageData(r.data,r.w,r.h),0,0);
 const bl=await new Promise(res=>c.toBlob(res,'image/png'));return bl?new Uint8Array(await bl.arrayBuffer()):null}
async function folder(create){if(!S.mr)throw new Error('먼저 sscc에서 게임 폴더(Mods가 있는 The Sims 4 / smsm_공용)를 연결해 주세요.');return dirAt(S.mr,['아이콘'],create)}
ICO.scan=async function(fl){if(ICO.busy)return;ICO.busy=true;
 try{
  const sim=fl.filter(f=>/^Simulation(Full|Delta)Build\d*\.package$/i.test(f.name)).sort((a,b)=>(isDelta(a)?1:0)-(isDelta(b)?1:0));
  if(!sim.length)throw new Error('게임 파일을 못 찾았어요. 「The Sims 4」 설치 폴더(안에 Data·EP01 같은 폴더가 있는 곳)를 골라 주세요.');
  const out={};let n=0;
  for(const f of sim){say(`아이콘 목록 읽는 중… 파일 ${++n}/${sim.length}`);let es;try{es=await readIndex(f)}catch(e){continue}
   for(const e of es){if(e.t!==T_TUNE)continue;let u,P;try{u=await readEntry(f,e);P=Tune._packed(u)}catch(er){continue}
    const{node,top}=P;for(const q of node(top).k){const R=node(q);if(R.t!=='R'||!GR[R.a.n])continue;const g=R.a.n;
     for(const ip of R.k){const I=node(ip);if(!I.a||!I.a.n)continue;if(g==='statistic'&&!/Skill/.test(I.a.c||''))continue;
      const key=g+'|'+I.a.n,r=out[key]||{g,n:I.a.n};r.id=I.a.s;
      for(const cp of I.k){const C=node(cp),nn=C.a.n;if(C.t==='T'&&/^(icon|name|display_name|display_text|buff_name)$/.test(nn||'')){r[nn]=C.k.length?node(C.k[0]).t:'';if(nn==='icon'&&C.a.p)r.ip=C.a.p}}
      out[key]=r}}}}
  const L=Object.values(out).filter(r=>/^2f7d0004:/i.test(r.icon||''));
  L.forEach(r=>{r.i=r.icon.split(':')[2].toLowerCase()});
  /* 한국어 이름 */
  const want=new Set();L.forEach(r=>['name','display_name','display_text','buff_name'].forEach(k=>{if(r[k]&&/^0x/i.test(r[k]))want.add(parseInt(r[k],16)>>>0)}));
  const STR={},kf=fl.filter(f=>/^Strings_KOR_KR\.package$/i.test(f.name));n=0;
  for(const f of kf){say(`한국어 이름 읽는 중… ${++n}/${kf.length}`);let es;try{es=await readIndex(f)}catch(e){continue}
   for(const e of es){if(e.t!==T_STBL)continue;try{const u=await readEntry(f,e);if(u[0]!==83||u[1]!==84||u[2]!==66||u[3]!==76)continue;
    const dv=new DataView(u.buffer,u.byteOffset,u.byteLength),cnt=Number(dv.getBigUint64(7,true)),td=new TextDecoder();let p=21;
    for(let i=0;i<cnt&&p+7<=u.length;i++){const k=dv.getUint32(p,true),ln=dv.getUint16(p+5,true);p+=7;if(want.has(k))STR[k]=td.decode(u.subarray(p,p+ln));p+=ln}}catch(er){}}}
  const ko=h=>h&&/^0x/i.test(h)?STR[parseInt(h,16)>>>0]||'':'';
  L.forEach(r=>{r.ko=ko(r.name)||ko(r.display_name)||ko(r.display_text)||ko(r.buff_name)});
  /* 그림 찾기: 델타가 이김 */
  const need=new Set(L.map(r=>r.i)),hit=new Map();
  const cf=fl.filter(f=>/^(Client(Full|Delta)Build\d*|UI)\.package$/i.test(f.name));n=0;
  for(const f of cf){say(`그림 찾는 중… 파일 ${++n}/${cf.length}`);let es;try{es=await readIndex(f)}catch(e){continue}
   const d=isDelta(f)?1:0;for(const e of es){if(e.t!==T_PNG&&e.t!==T_DDS)continue;const k=ik(e);if(!need.has(k))continue;const sc=d*2+(e.t===T_PNG?1:0),o=hit.get(k);if(!o||sc>=o.sc)hit.set(k,{f,e,sc})}}
  const dir=await folder(true);let got=0;n=0;
  for(const[k,h]of hit){if(++n%20==0)say(`그림 꺼내는 중… ${n}/${hit.size}`);try{const b=await toPng(await readEntry(h.f,h.e));if(!b)continue;const w=await(await dir.getFileHandle(k+'.png',{create:true})).createWritable();await w.write(b);await w.close();got++}catch(er){}}
  const list=L.filter(r=>hit.has(r.i)).map(r=>({g:r.g,n:r.n,id:r.id,ko:r.ko,i:r.i,p:r.ip||''})).sort((a,b)=>a.g.localeCompare(b.g)||a.n.localeCompare(b.n));
  const w=await(await dir.getFileHandle('아이콘.json',{create:true})).createWritable();await w.write(JSON.stringify({at:new Date().toISOString(),list},null,0));await w.close();
  ICO.list=list;ICO.url.clear();say(`아이콘 ${got}개를 smsm_공용/아이콘 에 저장했어요 (못 찾은 그림 ${L.length-hit.size}개)`)
 }finally{ICO.busy=false}};
ICO.load=async function(){if(ICO.list)return ICO.list;try{const dir=await folder(false);const j=JSON.parse(await(await(await dir.getFileHandle('아이콘.json')).getFile()).text());ICO.list=j.list||[];ICO.dir=dir}catch(e){ICO.list=null}return ICO.list};
async function src(i){if(ICO.url.has(i))return ICO.url.get(i);try{const dir=ICO.dir||(ICO.dir=await folder(false));const f=await(await dir.getFileHandle(i+'.png')).getFile();const u=URL.createObjectURL(f);ICO.url.set(i,u);return u}catch(e){return''}}
ICO.q=ICO.q||'';
ICO.render=async function(){const L=await ICO.load();$('#cnt').textContent=L?new Set(L.map(r=>r.i)).size+'개':'';
 if(!L){$('#cards').innerHTML=`<div class=eaempty><b>게임 아이콘 뽑기 (추억용)</b><p>인생·성장 이정표, 관계 표시, 무드렛, 특성, 야망, 기술, 직업 아이콘을 게임 파일에서 꺼내 <b>smsm_공용/아이콘</b> 폴더에 저장해요. smsm 추억 칸과 추억 모드가 이 그림을 써요.</p>
  <p class=mut>「게임 폴더 읽기」를 누르고 <b>C:\\Program Files\\EA Games\\The Sims 4</b> 폴더를 골라 주세요. 브라우저가 "업로드할까요?"라고 묻지만 이 PC 안에서만 읽어요.</p>
  <label class="btn pri">게임 폴더 읽기<input type=file id=icodir webkitdirectory hidden></label></div>`;return}
 const q=ICO.q.trim().toLowerCase(),by={},seen=new Set();
 L.forEach(r=>{if(q&&!((r.ko||'')+' '+r.n).toLowerCase().includes(q))return;const k=r.g+'|'+r.i;if(seen.has(k))return;seen.add(k);(by[r.g]=by[r.g]||[]).push(r)});
 if(!L.some(r=>r.g==='buff'))setTimeout(()=>say('무드렛·관계·특성 아이콘도 보려면 「다시 뽑기」를 한 번 더 해 주세요'),50);
 $('#cards').innerHTML=`<div class=icotop><input id=icoq placeholder="찾기 (한국어·영어 이름)" value="${esc(ICO.q)}" style="width:240px"> <label class=btn>다시 뽑기<input type=file id=icodir webkitdirectory hidden></label></div>`+Object.keys(GR).filter(g=>by[g]).map(g=>`<div class=icosh>${GR[g]} <span class=mut>${by[g].length}</span></div><div class=icog>${by[g].map(r=>`<div class="icoc${ICO.sel==r.i?' on':''}" data-a=icosel data-k="${r.i}" title="${esc(r.n)}"><img data-ico="${r.i}" alt=""><span>${esc(r.ko||r.n)}</span></div>`).join('')}</div>`).join('');
 for(const im of document.querySelectorAll('img[data-ico]'))src(im.dataset.ico).then(u=>{if(u)im.src=u})};
ICO.det=function(d){const r=ICO.list&&ICO.list.find(x=>x.i==ICO.sel);if(!r){d.innerHTML='<p class=mut style="padding:14px">아이콘을 누르면 자세히 보여요.</p>';return}
 d.innerHTML=`<div style="padding:14px"><img id=icobig style="width:128px;height:128px;image-rendering:auto;background:#eee"><h3 style="margin:10px 0 4px">${esc(r.ko||r.n)}</h3><p class=mut style="font-size:12px;word-break:break-all">${esc(GR[r.g])} · ${esc(r.n)}<br>그림 번호 ${r.i}<br>${esc(r.p)}</p></div>`;
 src(r.i).then(u=>{const e=$('#icobig');if(e&&u)e.src=u})};
document.addEventListener('input',e=>{if(e.target.id!=='icoq')return;ICO.q=e.target.value;clearTimeout(ICO._t);ICO._t=setTimeout(async()=>{const st=e.target.selectionStart;await ICO.render();const i=document.getElementById('icoq');if(i){i.focus();i.setSelectionRange(st,st)}},250)});
})();
