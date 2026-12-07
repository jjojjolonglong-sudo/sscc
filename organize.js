/* sscc — Mods 폴더 정리(12-07): 종류별로 Mods 바로 아래 한 단계 폴더에 모음
   default · mod · object · hair · clothes · accessory · makeup · skin · nsfw · etc
   - MCCC(mc_로 시작)·CC가 아닌 파일(cfg·txt 등)은 그대로
   - 옮긴 기록은 sscc_원본/정리기록_날짜.txt(JSON) — 「되돌리기」로 원래 자리로
   index.html의 S·IDX·TOF·TAGS·K·Core·dirAt·needWrite·say·prog·scan·load·idb·thKey·ODIR·EA_HIDER·EYE_FILE·render 를 씀 */
(function(G){
'use strict';
const O={plan:null,busy:false,logs:null,open:new Set()};
const DIRS=[['default','디폴트 (눈·피부 등)'],['nsfw','19금 (WW·NISA 등)'],['mod','모드·스크립트·애니메이션'],['object','오브젝트'],['hair','헤어'],['clothes','옷 (상의·하의·전신·신발·양말·내의)'],['accessory','액세서리 (모자·장신구)'],['makeup','메이크업'],['skin','피부 (타투·흉터·눈·피부 특징)'],['etc','기타 (기타 CAS·못 읽은 파일)']];
const DN=Object.fromEntries(DIRS);
const NSFW=/wickedwhims|turbodriver|(^|[^a-z])nisa|(^|[^a-z0-9])ww([^a-z0-9]|$)|(^|[^a-z])(kvo|svo|pvo)([^a-z]|$)/i;
const DEF=n=>/default/i.test(n)&&!/non[\s_-]?default/i.test(n);
const KIND2={hair:'hair',top:'clothes',bottom:'clothes',full:'clothes',shoes:'clothes',socks:'clothes',hat:'accessory',acc:'accessory',makeup:'makeup',skin:'skin',object:'object',script:'mod',mod:'mod'};
const fn=p=>p.split('/').pop();
/* '19금' 마스터 태그(이름에 19가 든 마스터 태그와 그 아래) */
function nsfwTags(){const s=new Set();for(const t of S.tags)if(t.kind=='master'&&!t.parent_id&&/19/.test(t.name))s.add(t.id);
  let more=true;while(more){more=false;for(const t of S.tags)if(t.parent_id&&s.has(t.parent_id)&&!s.has(t.id)){s.add(t.id);more=true}}return s}
function destOf(x,ns){const n=fn(x.path);
  if(/^mc_/i.test(n))return null;
  if((TOF[x.id]||[]).some(t=>ns.has(t))||NSFW.test(n)||NSFW.test(x.name||''))return'nsfw';
  if(DEF(n))return'default';
  if(x.clips)return'mod';
  return KIND2[K(x)]||'etc'}
/* Mods 안 파일 목록(실제 이름·들어 있는 폴더 핸들까지) */
async function walk(dir,pre,out,dep){for await(const[n,h]of dir.entries()){if(h.kind==='directory'){if(dep<8)await walk(h,pre+n+'/',out,dep+1)}else out.push({rel:pre+n,name:n,dir,h})}}
async function mods(){return S.mr.getDirectoryHandle('Mods')}
async function qdir(create){try{return await S.mr.getDirectoryHandle(QDIR,create?{create:true}:undefined)}catch(e){return null}}
async function makePlan(){const md=await mods(),all=[];await walk(md,'',all,0);
  /* 격리 폴더(sscc_격리)도 같은 모양으로 정리 → 복원하면 Mods의 새 폴더 자리로 돌아감 */
  const qd=await qdir(false),qall=[];if(qd)await walk(qd,'',qall,0);
  const byPath=Object.fromEntries(S.items.filter(x=>x.status!='missing'&&x.status!='quarantine').map(x=>[x.path,x])),ns=nsfwTags();
  const byQ=Object.fromEntries(S.items.filter(x=>x.status=='quarantine').map(x=>[x.path,x]));
  const taken=new Set(all.map(f=>f.rel.toLowerCase())),qtaken=new Set(qall.map(f=>f.rel.toLowerCase())),moves=[],stay=[],unknown=[],qmoves=[];
  /* 윈도우는 폴더 이름 대소문자를 구분하지 않아요: 이미 'Hair'가 있으면 'hair'는 같은 폴더 → 그 이름 그대로 씀 */
  const realOf=async dir=>{const r={};if(dir)for await(const[n,h]of dir.entries())if(h.kind==='directory')r[n.toLowerCase()]=n;return r};
  const RM=await realOf(md),RQ=await realOf(qd),dn=(R,d)=>R[d]||d;
  for(const f of qall){if(!/\.(package|ts4script)$/i.test(f.name))continue;const x=byQ[f.rel];if(!x)continue;const d=destOf(x,ns);if(!d)continue;
    const cur=f.rel.split('/');if(cur.length==2&&cur[0].toLowerCase()==d)continue;const D=dn(RQ,d);
    let nm=f.name,k=2;const dot=nm.search(/\.(package|ts4script)$/i);
    while(qtaken.has((d+'/'+nm).toLowerCase())||taken.has((d+'/'+nm).toLowerCase()))nm=f.name.slice(0,dot)+` (${k++})`+f.name.slice(dot);
    qtaken.add((d+'/'+nm).toLowerCase());qmoves.push({f,off:false,from:f.rel,to:D+'/'+nm,dir:D,id:x.id,renamed:nm!==f.name,q:true})}
  for(const f of all){const off=/\.smsm-off$/i.test(f.name),base=off?f.name.slice(0,-9):f.name,path=f.rel.slice(0,f.rel.length-f.name.length)+base;
    let d=null,x=null;
    if(base===EA_HIDER||base===EYE_FILE)d='default';
    else if(!/\.(package|ts4script)$/i.test(base)){stay.push({rel:f.rel,why:'CC 파일이 아님'});continue}
    else{x=byPath[path];if(!x){unknown.push(f.rel);continue}d=destOf(x,ns);if(!d){stay.push({rel:f.rel,why:'MCCC — Mods 맨 위에 그대로'});continue}}
    const cur=f.rel.split('/');if(cur.length==2&&cur[0].toLowerCase()==d)continue;   /* 이미 제자리 (대소문자 상관없이) */
    const D=dn(RM,d);let nm=base,k=2;const dot=base.search(/\.(package|ts4script)$/i);
    while(taken.has((d+'/'+nm+(off?'.smsm-off':'')).toLowerCase())||qtaken.has((d+'/'+nm).toLowerCase()))nm=base.slice(0,dot)+` (${k++})`+base.slice(dot);
    taken.add((d+'/'+nm+(off?'.smsm-off':'')).toLowerCase());
    moves.push({f,off,from:path,to:D+'/'+nm,dir:D,id:x&&x.id,renamed:nm!==base})}
  const fix=await fixPlan(all,qall);
  return{moves:moves.concat(qmoves),stay,unknown,total:all.length,nq:qmoves.length,fix}}
/* 예전 정리가 대소문자 때문에 같은 폴더로 다시 옮기며 이름 끝에 ' (2)'를 붙인 파일 → 기록을 거슬러 원래 이름 찾기 */
async function fixPlan(all,qall){const L=(await logs()).slice().reverse(),orig={};
  for(const e of L){let log;try{log=JSON.parse(await(await e.h.getFile()).text())}catch(er){continue}
    for(const m of log.moves||[]){const pre=m.q?'q:':'',f=pre+m.from.toLowerCase(),t=pre+m.to.toLowerCase();orig[t]=orig[f]||fn(m.from);delete orig[f]}}
  const out=[],taken=new Set([...all.map(f=>f.rel.toLowerCase()),...qall.map(f=>'q:'+f.rel.toLowerCase())]);
  for(const[list,q]of[[all,false],[qall,true]])for(const f of list){const off=/\.smsm-off$/i.test(f.name),base=off?f.name.slice(0,-9):f.name,dir=f.rel.slice(0,f.rel.length-f.name.length),path=dir+base;
    const o=orig[(q?'q:':'')+path.toLowerCase()];if(!o||o===base)continue;
    const tk=(q?'q:':'')+(dir+o+(off?'.smsm-off':'')).toLowerCase();if(taken.has(tk))continue;taken.add(tk);
    const x=S.items.find(i=>i.path===path);out.push({f,off,from:path,to:dir+o,id:x&&x.id,q})}
  return out}
async function runFix(){const P=O.plan;if(!P||!P.fix.length)return;if(!(await needWrite()))return;
  if(!confirm(`이름 끝에 ' (2)'가 붙은 파일 ${P.fix.length}개를 원래 이름으로 되돌릴게요.\n게임은 꺼져 있나요?\n(기록을 남겨서 「되돌리기」도 돼요)`))return;
  O.busy=true;render();const done=[],fail=[];
  for(let i=0;i<P.fix.length;i++){const m=P.fix[i];if(i%20==0){say(`이름 고치는 중… ${i}/${P.fix.length}`);prog(i,P.fix.length)}
    try{const nm=fn(m.to)+(m.off?'.smsm-off':'');await moveFile(m.f.h,m.f.dir,m.f.name,m.f.dir,nm);let mt;try{mt=(await(await m.f.dir.getFileHandle(nm)).getFile()).lastModified}catch(e){}
      done.push({from:m.from,to:m.to,id:m.id,off:m.off,mt,q:m.q})}catch(e){fail.push(m.from+' — '+e.message)}}
  prog(0,0);
  try{const od=await S.mr.getDirectoryHandle(ODIR,{create:true}),w=await(await od.getFileHandle(`정리기록_${stamp()}.txt`,{create:true})).createWritable();
    await w.write(JSON.stringify({at:new Date().toISOString(),kind:'이름 되돌리기',moves:done.map(({from,to,id,off,q})=>({from,to,id,off,...(q?{q:1}:{})}))},null,1));await w.close()}catch(e){fail.push('기록 파일을 못 썼어요: '+e.message)}
  await moveBackups(done);await patchPaths(done);O.plan=null;O.logs=null;await load();
  say(`이름 되돌림 · ${done.length}개${fail.length?' · 실패 '+fail.length:''}`);if(fail.length)alert('못 고친 파일:\n'+fail.slice(0,30).join('\n'));
  O.result={n:done.length,fail:fail.length,fixed:1};O.busy=false;render()}
async function moveFile(h,srcDir,srcName,dstDir,dstName){if(typeof h.move==='function'){try{await h.move(dstDir,dstName);return}catch(e){}}
  const file=await h.getFile(),nh=await dstDir.getFileHandle(dstName,{create:true}),w=await nh.createWritable();await w.write(file);await w.close();await srcDir.removeEntry(srcName)}
const parts=p=>{const a=p.split('/');const n=a.pop();return[a,n]};
async function getDir(root,a,create){let d=root;for(const p of a)d=await d.getDirectoryHandle(p,{create});return d}
/* 비게 된 폴더 지우기(안에 남은 게 있으면 그대로) */
async function prune(dir,keepTop){let left=0;for await(const[n,h]of dir.entries()){if(h.kind==='directory'){if(keepTop&&DN[n])continue;const l=await prune(h,false);if(l===0){try{await dir.removeEntry(n)}catch(e){left++}}else left++}else left++}return left}
async function moveBackups(list){/* sscc_원본에 같은 경로로 보관된 원본도 따라 옮김 */let od;try{od=await S.mr.getDirectoryHandle(ODIR)}catch(e){return 0}let n=0;
  for(const m of list){const[a,nm]=parts(m.from);let sd;try{sd=await getDir(od,a,false)}catch(e){continue}let h;try{h=await sd.getFileHandle(nm)}catch(e){continue}
    const[b,nn]=parts(m.to);try{const dd=await getDir(od,b,true);let ex=true;try{await dd.getFileHandle(nn)}catch(e){ex=false}if(ex)continue;await moveFile(h,sd,nm,dd,nn);n++}catch(e){}}
  return n}
async function patchPaths(list){let i=0;const q=list.slice();const one=async()=>{while(q.length){const m=q.shift();i++;if(i%20==0)say(`목록 고치는 중… ${i}/${list.length}`);
  const x=m.id&&IDX[m.id];if(!x)continue;const o={path:m.to};if(m.mt)o.mtime=m.mt;
  try{const t=await idb.get(thKey(x));if(t!==undefined&&t!==null){await idb.set(thKey({...x,...o}),t)}}catch(e){}
  await Core.rest(`sscc_item?id=eq.${m.id}`,{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({...o,updated_at:new Date().toISOString()})});Object.assign(x,o)}};
  await Promise.all([one(),one(),one(),one(),one(),one()])}
const stamp=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return `${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`};
async function run(){const P=O.plan;if(!P||!P.moves.length)return;if(!(await needWrite()))return;
  if(!confirm(`파일 ${P.moves.length}개를 폴더별로 옮길게요.\n게임은 꺼져 있나요?\n(옮긴 기록을 남겨서 「되돌리기」로 원래 자리로 돌릴 수 있어요)`))return;
  O.busy=true;render();const md=await mods(),qd=await qdir(true),done=[],fail=[];const dirs={};
  try{for(let i=0;i<P.moves.length;i++){const m=P.moves[i];if(i%10==0){say(`옮기는 중… ${i}/${P.moves.length}`);prog(i,P.moves.length)}
      try{const dk=(m.q?'q:':'')+m.dir,dd=dirs[dk]||(dirs[dk]=await(m.q?qd:md).getDirectoryHandle(m.dir,{create:true}));const nm=fn(m.to)+(m.off?'.smsm-off':'');
        await moveFile(m.f.h,m.f.dir,m.f.name,dd,nm);let mt;try{mt=(await(await dd.getFileHandle(nm)).getFile()).lastModified}catch(e){}
        done.push({from:m.from,to:m.to,id:m.id,off:m.off,mt,q:!!m.q})}catch(e){fail.push(m.from+' — '+e.message)}}
    prog(0,0);say('기록 남기는 중…');
    const log={at:new Date().toISOString(),moves:done.map(({from,to,id,off,q})=>({from,to,id,off,...(q?{q:1}:{})}))};
    try{const od=await S.mr.getDirectoryHandle(ODIR,{create:true}),w=await(await od.getFileHandle(`정리기록_${stamp()}.txt`,{create:true})).createWritable();await w.write(JSON.stringify(log,null,1));await w.close()}catch(e){fail.push('기록 파일을 못 썼어요: '+e.message)}
    say('원본 보관본 옮기는 중…');const nb=await moveBackups(done);
    await patchPaths(done);say('빈 폴더 지우는 중…');const left=await prune(md,false);if(qd)await prune(qd,false);
    O.plan=null;O.logs=null;await load();
    say(`정리 끝 · ${done.length}개 옮김${nb?' · 원본 보관본 '+nb+'개':''}${fail.length?' · 실패 '+fail.length:''}`);
    if(fail.length)alert('옮기지 못한 파일:\n'+fail.slice(0,30).join('\n')+(fail.length>30?`\n…외 ${fail.length-30}개`:''));
    O.result={n:done.length,fail:fail.length,left}}
  catch(e){prog(0,0);alert('정리 중 멈췄어요: '+e.message+`\n(${done.length}개는 이미 옮겼어요 — 기록이 남았으면 「되돌리기」로 돌릴 수 있어요)`)}
  O.busy=false;render()}
async function logs(){const L=[];try{const od=await S.mr.getDirectoryHandle(ODIR);for await(const[n,h]of od.entries())if(h.kind==='file'&&/^정리기록_\d{8}_\d{6}\.txt$/.test(n))L.push({n,h})}catch(e){}
  return L.sort((a,b)=>b.n.localeCompare(a.n))}
async function undo(n){const L=O.logs||await logs(),e=L.find(z=>z.n==n);if(!e)return;if(!(await needWrite()))return;
  const log=JSON.parse(await(await e.h.getFile()).text());
  if(!confirm(`${n.slice(5,13)} ${n.slice(14,16)}:${n.slice(16,18)}에 옮긴 파일 ${log.moves.length}개를 원래 자리로 되돌릴까요?\n게임은 꺼 두세요.`))return;
  O.busy=true;render();const md=await mods(),qd=await qdir(true),back=[],fail=[];
  for(let i=0;i<log.moves.length;i++){const m=log.moves[i];if(i%10==0){say(`되돌리는 중… ${i}/${log.moves.length}`);prog(i,log.moves.length)}
    try{const R=m.q?qd:md,[a,nm]=parts(m.to),[b,on]=parts(m.from),sd=await getDir(R,a,false),suf=m.off?'.smsm-off':'';let h,real=nm+suf;
      try{h=await sd.getFileHandle(real)}catch(_){real=m.off?nm:nm+'.smsm-off';h=await sd.getFileHandle(real)}   /* 그사이 smsm이 켜고 꺼서 이름 끝이 바뀌었을 수도 */
      const dd=await getDir(R,b,true),tn=on+(/\.smsm-off$/i.test(real)?'.smsm-off':'');let ex=true;try{await dd.getFileHandle(tn)}catch(_){ex=false}
      if(ex){fail.push(m.from+' — 원래 자리에 같은 이름 파일이 있어요');continue}
      await moveFile(h,sd,real,dd,tn);let mt;try{mt=(await(await dd.getFileHandle(tn)).getFile()).lastModified}catch(_){}back.push({from:m.to,to:m.from,id:m.id,mt})}
    catch(err){fail.push(m.to+' — '+err.message)}}
  prog(0,0);await moveBackups(back);await patchPaths(back);await prune(md,false);if(qd)await prune(qd,false);
  try{const od=await S.mr.getDirectoryHandle(ODIR);if(!fail.length)await od.removeEntry(n)}catch(_){}
  O.logs=null;O.plan=null;await load();say(`되돌림 · ${back.length}개${fail.length?' · 실패 '+fail.length:''}`);
  if(fail.length)alert('되돌리지 못한 파일:\n'+fail.slice(0,30).join('\n'));O.busy=false;render()}
/* ---------- 화면 ---------- */
function renderTool(){$('#tool').innerHTML=`<b style="font-size:14px">Mods 폴더 정리</b><span class=mut style="margin-left:8px">종류별로 Mods 바로 아래 폴더에 모아요</span><span class=sp></span><button data-a=orgplan ${O.busy?'disabled':''}>미리 보기 다시 만들기</button>`}
async function renderCards(){const C=$('#cards');$('#grid').classList.remove('glm','swm','mcm');
  if(O.busy){C.innerHTML='<div class=empty style="grid-column:1/-1">작업 중이에요… 창을 닫지 마세요</div>';return}
  if(O.err){const m=O.err;O.err=null;C.innerHTML=`<div class=empty style="grid-column:1/-1">읽지 못했어요: ${E(m)}</div>`;return}
  if(!O.plan){C.innerHTML='<div class=empty style="grid-column:1/-1">파일 목록을 읽는 중…</div>';
    if(!O.loading){O.loading=true;(async()=>{try{if(!S.items.length||Date.now()-(+localStorage.getItem('sscc:scan')||0)>60000)await scan();O.plan=await makePlan()}catch(e){O.err=e.message}O.loading=false;if(S.view=='org'){renderCards();renderDet()}})()}
    return}
  const P=O.plan,by={};P.moves.filter(m=>!m.q).forEach(m=>(by[m.dir]=by[m.dir]||[]).push(m));const qm=P.moves.filter(m=>m.q);
  const grp=(k,l,list)=>{const op=O.open.has(k);return`<div class=orgg><div class=orgh data-a=orgfold data-k="${k}"><span class=fa>${op?'▾':'▸'}</span><b>${E(k)}</b><span class=mut>${E(l)}</span><span class=sp></span><span><b>${list.length}</b>개</span></div>
    ${op?`<div class=orgl>${list.map(m=>`<div><span class=mut>${E(m.from)}</span> → <b>${E(m.to)}</b>${m.renamed?' <em>이름 겹쳐 번호 붙임</em>':''}${m.off?' <em class=mut>꺼짐</em>':''}</div>`).join('')}</div>`:''}</div>`};
  C.innerHTML=`<div class=orgw>
    ${P.fix&&P.fix.length?`<div class=orgfix><b>이름 끝에 ' (2)'가 붙은 파일 ${P.fix.length}개</b><span>예전 정리가 'Hair'·'Makeup' 폴더를 'hair'·'makeup'과 다른 폴더로 착각해서 붙였어요. 정리 기록을 보고 원래 이름으로 되돌려요.</span><button class=pri data-a=orgfix ${O.busy?'disabled':''}>원래 이름으로 되돌리기</button></div>`:''}
    ${O.result&&O.result.fixed?`<div class=orgres>이름을 되돌렸어요 · ${O.result.n}개${O.result.fail?` · 실패 ${O.result.fail}개`:''}</div>`:''}
    ${O.result&&!O.result.fixed?`<div class=orgres>정리했어요 · ${O.result.n}개 옮김${O.result.fail?` · 실패 ${O.result.fail}개`:''}${O.result.left?` · 안에 남은 게 있어 지우지 않은 폴더가 있어요`:''}</div>`:''}
    <p class=mut style="margin:0 0 8px;line-height:1.6">옮길 파일 <b>${P.moves.length}</b>개 · 전체 ${P.total}개. 폴더 이름을 누르면 목록이 펼쳐져요. 19금으로 가야 하는데 빠진 게 있으면 MOD에서 '19금' 마스터 태그를 붙이고 「미리 보기 다시 만들기」를 눌러요.</p>
    ${DIRS.filter(([k])=>by[k]).map(([k,l])=>grp(k,l,by[k])).join('')||(qm.length?'':'<div class=empty>옮길 파일이 없어요 — 이미 정리돼 있어요</div>')}
    ${qm.length?grp(QDIR,'격리한 파일도 같은 폴더 모양으로 — 복원하면 Mods의 그 폴더로 돌아가요',qm):''}
    ${P.stay.length?grp('그대로 두는 파일','MCCC·설정 파일',P.stay.map(s=>({from:s.rel,to:s.why}))).replace('<b>그대로 두는 파일</b>','<b>그대로</b>'):''}
    ${P.unknown.length?grp('목록에 없는 파일','스캔 뒤에 생긴 파일 — 다시 스캔하면 들어가요',P.unknown.map(r=>({from:r,to:'그대로'}))):''}
  </div>`}
async function renderDet(){const d=$('#det');if(!O.logs&&S.mr)O.logs=await logs();const P=O.plan,L=O.logs||[];
  d.innerHTML=`<div class=dt>폴더 정리</div>
   <p class=mut style="line-height:1.7;font-size:12.5px">· 모두 <b>Mods 바로 아래 한 단계</b> 폴더로 옮겨요(스크립트도 게임이 읽는 깊이).<br>· 원래 하위 폴더는 풀고, 비게 된 폴더는 지워요.<br>· 태그·제작자·메모·다운로드 주소, 꺼 둔 CC(.smsm-off), ${ODIR} 보관본도 같이 따라가요.<br>· <b>${QDIR}</b>(격리한 파일)도 같은 폴더 모양으로 정리해요 — 복원하면 Mods의 새 폴더로 돌아가요.<br>· MCCC(mc_…)와 설정 파일은 Mods 맨 위에 그대로 둬요.<br>· <b>게임을 끈 상태</b>에서 하세요.</p>
   <div class=bar style="margin:10px 0 16px"><button class=pri data-a=orgrun ${!P||!P.moves.length||O.busy?'disabled':''}>${P?P.moves.length+'개 옮기기':'미리 보기 만드는 중…'}</button></div>
   <div class=dl>지난 정리 기록</div>${L.length?L.map(e=>`<div class=orgrow><span>${e.n.slice(5,9)}-${e.n.slice(9,11)}-${e.n.slice(11,13)} ${e.n.slice(14,16)}:${e.n.slice(16,18)}</span><button data-a=orgundo data-k="${E(e.n)}" ${O.busy?'disabled':''}>되돌리기</button></div>`).join(''):'<p class=mut style="font-size:12px">아직 없어요</p>'}`}
async function onClick(a,b){const k=b.dataset.k;
  if(a=='orgfold'){O.open.has(k)?O.open.delete(k):O.open.add(k);return renderCards()}
  if(a=='orgplan'){O.plan=null;O.result=null;return render()}
  if(a=='orgrun')return run();
  if(a=='orgfix')return runFix();
  if(a=='orgundo')return undo(k)}
G.ORG={renderTool,renderCards,renderDet,onClick,_:O,makePlan,destOf,nsfwTags};
})(window);
