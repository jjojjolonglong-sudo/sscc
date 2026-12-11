/* 게임 아이콘 뽑기 (추억 모드·smsm 추억 칸에 쓸 그림)
   게임 설치 폴더(webkitdirectory)를 이 PC에서만 읽어:
   ① Simulation 튜닝에서 인생·성장 이정표 / 관계 표시 / 무드렛 / 특성 / 야망 트랙 / 기술 / 직업의 icon(PNG 2f7d0004) 번호·이름 글번호
   ② Strings_KOR_KR에서 한국어 이름
   ③ Client*Build*·UI 패키지에서 그 PNG를 꺼내
   smsm_공용/아이콘/<번호>.png + 아이콘.json 으로 저장 (서버에 안 올림) */
(function(){
const GR={developmental_milestone:'이정표',relbit:'관계',buff:'무드렛',trait:'특성',aspiration_track:'야망',statistic:'기술',career_track:'직업'};
const T_TUNE=0x62E94D38,T_STBL=0x220557DA,T_PNG=0x2f7d0004,T_DDS=0x00b2d882;   /* 튜닝은 PNG 번호를 적지만 게임 파일 속 실제 그림은 같은 번호의 DDS(대개 무압축 32비트 50×50) */
const ICO=window.ICO={list:null,busy:false,sel:null,dir:null,url:new Map(),tab:'map',pick:null,map:null,hideMono:true};
/* 추억 종류 → 아이콘 후보 (첫째가 기본). 이정표·기술·야망·직업 추억은 그 항목 자기 아이콘을 자동으로 씀 */
const KINDS=[["born_home", "집에서 태어남", ["99ebd3c4d1ac0a61", "b65ecd894d1658cc", "1572ce132c261c66"]], ["born_hospital", "병원에서 태어남", ["1572ce132c261c66"]], ["age_infant", "영아가 됨", ["037d3ac5fd4264a8", "30f0846c783606f9"]], ["age_toddler", "유아가 됨", ["a1847ddf19ea3be8", "ca10865f1fddbf3e", "d7b3b0c4d9448a91", "6599b0618fd1d184", "987a73d4b80317e3"]], ["age_child", "어린이가 됨", ["ca10865f1fddbf3e", "d7b3b0c4d9448a91", "6599b0618fd1d184", "987a73d4b80317e3"]], ["age_teen", "청소년이 됨", ["d435cebaf36bc698", "d7b3b0c4d9448a91", "6599b0618fd1d184", "987a73d4b80317e3"]], ["age_ya", "청년이 됨", ["be62795c4c1d04ac", "d7b3b0c4d9448a91", "6599b0618fd1d184", "987a73d4b80317e3"]], ["age_adult", "중년이 됨", ["810e3a4d4bf15fbc", "d7b3b0c4d9448a91", "6599b0618fd1d184", "987a73d4b80317e3"]], ["age_elder", "노년이 됨", ["566c5f2e67902290", "d7b3b0c4d9448a91", "6599b0618fd1d184", "987a73d4b80317e3"]], ["adopted", "입양됨", ["ec4e093cb1550b35", "3124501390220aeb", "c09b0954d2ef3d7f"]], ["adopt", "아이를 입양함", ["b28c1e1696e2b57b", "3124501390220aeb", "3c48ab46d5efc0df"]], ["pregnant", "임신함", ["4b5e23d510bc76f9", "ebd2500dbc669325", "3da968bb826b9623"]], ["pregnant_science", "과학의 힘으로 아기", ["b28c1e1696e2b57b", "ebd2500dbc669325", "3da968bb826b9623"]], ["child_born", "아이가 태어남", ["b28c1e1696e2b57b", "3da968bb826b9623", "cd71e1286d5b4aaf"]], ["sibling_born", "동생이 태어남", ["b28c1e1696e2b57b", "3da968bb826b9623"]], ["family_died", "가족이 ○○으로 죽음 (원인별 자동)", ["32ff5633a557d8ed", "1a2c0c037722bf17", "7a0f5b9c8556a821"]], ["died", "○○으로 죽음 (원인별 유령 특성 아이콘 자동)", ["22e281de88774eea"]], ["p_marry", "부모님이 결혼함", ["a8040c17812c7c52", "dd47b9119ab4f24e"]], ["p_divorce", "부모님이 이혼함", ["b97a363277bb5a96"]], ["mate_in", "동거인이 생김", ["7d35e9c0d2b2e8b2", "a31def300b453ab6"]], ["move", "이사·분가·합가", ["66a318b404dac312", "a31def300b453ab6", "7d35e9c0d2b2e8b2"]], ["friend", "친구가 됨", ["1938d6109bf1d45d", "705757f03a20e6c1", "74bdd7ff248bac12", "829953b9dadf48b5"]], ["bff", "단짝이 됨", ["5ea9ca81f19f4512", "99fd25a0e602f017"]], ["love", "사랑에 빠짐", ["a87ed788d64cc2e2", "b62cb447128331b1"]], ["lover", "○○와 연인이 됨", ["eb2eab5f7ac07a3f", "9d2fa40e9f2983e4"]], ["kiss", "첫 키스", ["27b68971f89133b4", "3c19f00e8d11ecd4", "87c4c72caf58526e"]], ["woohoo", "첫 관계", ["ef4e01230212303b", "da1c4cd69943ce1c", "5d422668c233d95c"]], ["engage", "약혼", ["f9de31eb7b5b5355", "950eeff64b69ef39"]], ["marry", "결혼", ["a8040c17812c7c52", "dd47b9119ab4f24e"]], ["divorce", "이혼", ["b97a363277bb5a96"]], ["dumped", "차임", ["8d3755a6d8c7a214", "c76354abf0c77856"]], ["dump", "차버림", ["4bca5cfc8266136b"]], ["fight", "싸움", ["e8f814877d6a4718", "b4e70087b9960f92", "72b350a0d2f68f24"]], ["cheated_on", "상대가 바람핌을 알게 됨", ["b884b5dca15256c0", "4c2cbd619ded1e6c"]], ["affair", "바람핌", ["2f2bd79266c50add", "ab06e393f54c17f2"]], ["widow", "배우자를 잃음", ["9c5c85632381a8d5", "32ff5633a557d8ed"]], ["jilted", "결혼식장에서 버림받음", ["855edd78700cfbbd"]], ["ask_no", "연인 되기 거절당함", ["1ca2fbb4c391c212", "7cb736ac623315a7"]], ["propose_no", "청혼 거절당함", ["91450a56c205a13c"]], ["ask_refuse", "거절함", ["91450a56c205a13c", "6b8e16f4842a4e9e", "16e99ae713780ad2"]], ["money", "큰돈", ["f40c409f759555db", "62e9abfa7033c299", "1f8badea25f8d94e"]], ["masterwork", "첫 걸작", ["ba6940722d1ed2f6", "ce5b7f339647b684", "67dc451574695a2e"]], ["dynasty", "가문", ["3c61541ddeb06b65", "8ca4b540b287bcdb"]], ["sibling_adopted", "입양으로 형제자매가 생김", ["910cf1185f2afbe0", "3124501390220aeb", "c09b0954d2ef3d7f"]], ["grandchild_born", "손주가 태어남", ["b28c1e1696e2b57b", "3da968bb826b9623", "cd71e1286d5b4aaf"]], ["nephew_born", "조카가 태어남", ["b28c1e1696e2b57b", "3da968bb826b9623"]], ["mate_out", "동거인이 떠남", ["7d35e9c0d2b2e8b2", "a31def300b453ab6"]], ["propose_refuse", "청혼을 거절함", ["91450a56c205a13c", "6b8e16f4842a4e9e", "16e99ae713780ad2"]], ["bff_no", "단짝 되기 거절당함", ["1ca2fbb4c391c212", "7cb736ac623315a7"]], ["caught", "바람피우다 들킴", ["2f2bd79266c50add", "ab06e393f54c17f2"]], ["p_remarry", "부모님이 재혼함", ["a8040c17812c7c52", "dd47b9119ab4f24e"]], ["crush", "짝사랑 시작", ["b505f69d87361710"]], ["hurt_deep", "깊이 상처받음", ["8c6272e56e16b359"]], ["grudge", "견딜 수 없는 원한", ["eec6b0c554e68823"]], ["romance_inlaw", "사돈과의 로맨스", ["1b724241319d8279"]], ["romance_step", "의붓 친척과의 로맨스", ["0cb6add8e65c1786"]], ["mentee", "제자가 됨", ["13cf7437c9954722", "f97409a4620954e2"]], ["mentor", "스승이 됨", ["13cf7437c9954722", "f97409a4620954e2"]], ["job", "직업 (직업군 아이콘 + 취직·해고 배지 자동)", ["bfe893508b16b25c"]], ["school", "학교 (성적·졸업)", ["52901024c1b28b59"]], ["univ", "대학 입학", ["bc25135ef974f4c1"]], ["asp_set", "평생 야망을 정함 (야망 아이콘 자동)", ["f97409a4620954e2"]], ["asp_change", "평생 야망을 바꿈 (야망 아이콘 자동)", ["f97409a4620954e2"]], ["grow_trait", "어린 시절 보상 특성 (특성 아이콘 자동)", ["7fdf41d5e03bf989"]]];
const IDEAS=[["i02", "깊은 유대감이 생김", "중", "감정 표시(오래감) CloseTo_LT", "a35228e7134e6956"], ["i05", "깊은 사랑에 빠짐", "강", "감정 표시(오래감) EnamoredBy_LT", "b62cb447128331b1"], ["i06", "바람 피운 것에 배신당함", "강", "감정 표시 BitterAt_LT_cheating", "4c2cbd619ded1e6c"], ["i07", "두 번째 기회", "중", "감정 표시 Loyal_SecondChance", "e54c7c9db08b4956"], ["i08", "운명의 짝을 만남", "강", "관계 표시 romantic-FatedMates", "cc3c62ace0391489"], ["i11", "취소된 결혼에 격분함", "강", "감정 표시 FuriousAt_ST_wedding", "6ced9704c0382cf1"], ["i12", "결혼식 첫 춤", "약", "감정 표시 PairedDancing_FirstDance", "798fbc45551d9546"], ["i13", "결혼식 축사를 멋지게 함", "약", "감정 표시 GaveGoodSpeech", "c02005128e315110"], ["i14", "프롬 동행자가 됨", "중", "관계 표시 PromDate", "8a1da7368bf62846"], ["i15", "프롬 신청을 못 받음", "약", "감정 표시 NoPromInvite", "f804bca500823422"], ["i16", "우정 문신", "중", "감정 표시 FriendTattoo", "0a6d4785e2011f9d"], ["i17", "가족 문신", "중", "감정 표시 FamilyTattoo", "339be3748af49f51"], ["i18", "로맨틱한 문신", "중", "감정 표시 LoverTattoo", "38a708d5b7b08e71"], ["i20", "제자가 스승을 넘어섬", "중", "감정 표시 SurpassedByMentee", "b029d7a06397e85e"], ["i21", "뱀파이어 마스터·자녀", "강", "관계 표시 Vampire_Master", "02a7eeef4eb50bd0"], ["i22", "물려서 생긴 유대감(늑대인간)", "중", "감정 표시 LycanBond", "3a448c096b543a1b"], ["i23", "사업 파트너에게 배신당함", "강", "감정 표시 BetrayedBusinessPartner", "7013762d1afbd977"], ["i24", "유산 때문에 서운함·분노", "중", "감정 표시 Wills", "a1e867429fe6e3af"], ["i25", "장례식 소원을 이뤄 줌/무시당함", "중", "감정 표시 FuneralWishes", "1b7cd04ee5f3f2a7"], ["i26", "죽을 뻔한 위기를 함께 넘김", "중", "감정 표시 nearDeath", "a1c040c32978a988"], ["i27", "베이비 샤워", "약", "무드렛 AttendShower", "ebd2500dbc669325"], ["i29", "휴양지에서의 불장난", "중", "무드렛 GetawayCrush", "609afe3e1f82b9ea"], ["i30", "가족 재회", "중", "무드렛 MovingOn_FamilyReunited", "a31def300b453ab6"], ["i31", "다시 만난 영혼의 동반자", "강", "무드렛 SoulmateReunited", "7e83e7db4ce6c377"], ["i32", "데자뷰(전생의 인연)", "중", "감정 표시 DejaVu", "eaab9edba311355a"], ["i33", "형제자매 사이가 정해짐 (어린 시절 절친·적·라이벌)", "중", "관계 표시 familyRelationshipBitsAcquired_Sibling_*", "1e22d866d360739c"], ["i34", "가족 분위기가 정해짐 (친밀함·삐걱거림·소원함·장난스러움)", "중", "관계 표시 familyTrope_*", "02ade0532f1ffbc0"]];

/* 거의 단색톤 아이콘(회색·옅은 파란 선 그림) 판별 — 이 PC에 기억 */
const MONO=(()=>{try{return JSON.parse(localStorage.getItem('sscc:icomono')||'{}')}catch(e){return{}}})();let monoT=0;
function monoOf(img,i){if(i in MONO)return MONO[i];const c=document.createElement('canvas');c.width=c.height=24;const g=c.getContext('2d');g.drawImage(img,0,0,24,24);
 const d=g.getImageData(0,0,24,24).data,ss=[],hs=[];for(let p=0;p<d.length;p+=4){if(d[p+3]<128)continue;const r=d[p]/255,G=d[p+1]/255,b=d[p+2]/255,mx=Math.max(r,G,b),mn=Math.min(r,G,b),sv=mx?(mx-mn)/mx:0;ss.push(sv);
  if(sv>.25&&mx>.2){let h=mx==mn?0:mx==r?((G-b)/(mx-mn))%6:mx==G?(b-r)/(mx-mn)+2:(r-G)/(mx-mn)+4;h=(h*60+360)%360;hs.push(h)}}
 ss.sort((a,b)=>a-b);const s75=ss.length?ss[Math.floor(ss.length*.75)]:0;let m=false;
 if(s75<.15||hs.length<8)m=true;else{const bins=new Array(36).fill(0);hs.forEach(h=>bins[Math.floor(h/10)%36]++);let t=0;for(let k=1;k<36;k++)if(bins[k]>bins[t])t=k;let near=0;for(let k=-3;k<=3;k++)near+=bins[(t+k+36)%36];
  const div=1-near/hs.length,hue=t*10+5;m=div<.08&&hue>=170&&hue<=240&&s75<.62}
 MONO[i]=m;clearTimeout(monoT);monoT=setTimeout(()=>{try{localStorage.setItem('sscc:icomono',JSON.stringify(MONO))}catch(e){}},800);return m}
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
    const{node,top}=P,tk=node(top).k;let X=[],mx=null;for(const q of tk){const g=node(q);if(g.t==='g')X=g.k}
    /* 'r' = 같은 값을 묶음 맨 앞(g)에 한 번만 두고 가리키는 칸 — 따라가서 읽음 (예전엔 이걸 몰라서 아이콘을 많이 놓쳤어요) */
    const RS=n=>{if(n.t!=='r'||n.a.x==null)return n;if(!mx){mx=new Map();for(const p of X){const m=node(p);if(m.a.x!=null)mx.set(m.a.x,m)}}return mx.get(n.a.x)||n};
    for(const q of tk){const R=node(q);if(R.t!=='R'||!GR[R.a.n])continue;const g=R.a.n;
     for(const ip of R.k){const I=node(ip);if(!I.a||!I.a.n)continue;if(g==='statistic'&&!/Skill/.test(I.a.c||''))continue;
      const key=g+'|'+I.a.n,r=out[key]||{g,n:I.a.n};r.id=I.a.s;
      for(const cp of I.k){const C0=node(cp),nn=C0.a.n,C=RS(C0);if(C.t==='T'&&/^(icon|name|display_name|display_text|buff_name)$/.test(nn||'')){r[nn]=C.k.length?node(C.k[0]).t:'';if(nn==='icon'&&(C.a.p||C0.a.p))r.ip=C.a.p||C0.a.p}}
      out[key]=r}}}}
  [['age_baby','신생아','7d892fbac24fe6b0'],['age_infant','영아','037d3ac5fd4264a8'],['age_toddler','유아','a1847ddf19ea3be8']].forEach(([n,ko,i])=>{out['trait|'+n]={g:'trait',n,id:'',icon:'2f7d0004:00000000:'+i,ko,ip:'SimSocialStatus_'+n}});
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
  L.forEach(r=>{r.ko=ko(r.name)||ko(r.display_name)||ko(r.display_text)||ko(r.buff_name)||r.ko||''});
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
async function mapLoad(){if(ICO.map)return ICO.map;try{const dir=ICO.dir||(ICO.dir=await folder(false));ICO.map=JSON.parse(await(await(await dir.getFileHandle('연결.json')).getFile()).text())}catch(e){ICO.map={v:1,map:{},ideas:{}}}ICO.map.map=ICO.map.map||{};ICO.map.ideas=ICO.map.ideas||{};return ICO.map}
async function mapSave(){const dir=await folder(true);const w=await(await dir.getFileHandle('연결.json',{create:true})).createWritable();ICO.map.at=new Date().toISOString();await w.write(JSON.stringify(ICO.map,null,1));await w.close()}
const iconOf=k=>{const K=KINDS.find(x=>x[0]==k),I=IDEAS.find(x=>x[0]==k);return(ICO.map&&ICO.map.map[k])||(K&&K[2][0])||(I&&I[4])||''};
ICO.load=async function(){if(ICO.list)return ICO.list;try{const dir=await folder(false);const j=JSON.parse(await(await(await dir.getFileHandle('아이콘.json')).getFile()).text());ICO.list=j.list||[];ICO.dir=dir}catch(e){ICO.list=null}return ICO.list};
async function src(i){if(ICO.url.has(i))return ICO.url.get(i);try{const dir=ICO.dir||(ICO.dir=await folder(false));const f=await(await dir.getFileHandle(i+'.png')).getFile();const u=URL.createObjectURL(f);ICO.url.set(i,u);return u}catch(e){return''}}
ICO.q=ICO.q||'';
ICO.render=async function(){const L=await ICO.load();if(L&&ICO.tab=='map')return mapRender();$('#cnt').textContent=L?new Set(L.map(r=>r.i)).size+'개':'';
 if(!L){$('#cards').innerHTML=`<div class=eaempty><b>게임 아이콘 뽑기 (추억용)</b><p>인생·성장 이정표, 관계 표시, 무드렛, 특성, 야망, 기술, 직업 아이콘을 게임 파일에서 꺼내 <b>smsm_공용/아이콘</b> 폴더에 저장해요. smsm 추억 칸과 추억 모드가 이 그림을 써요.</p>
  <p class=mut>「게임 폴더 읽기」를 누르고 <b>C:\\Program Files\\EA Games\\The Sims 4</b> 폴더를 골라 주세요. 브라우저가 "업로드할까요?"라고 묻지만 이 PC 안에서만 읽어요.</p>
  <label class="btn pri">게임 폴더 읽기<input type=file id=icodir webkitdirectory hidden></label></div>`;return}
 const q=ICO.q.trim().toLowerCase(),by={},seen=new Set();
 L.forEach(r=>{if(q&&!((r.ko||'')+' '+r.n).toLowerCase().includes(q))return;const k=r.g+'|'+r.i;if(seen.has(k))return;seen.add(k);(by[r.g]=by[r.g]||[]).push(r)});
 if(!L.some(r=>r.g==='buff'))setTimeout(()=>say('무드렛·관계·특성 아이콘도 보려면 「다시 뽑기」를 한 번 더 해 주세요'),50);
 $('#cards').innerHTML=`<div class=icotop>${tabs()} <input id=icoq placeholder="찾기 (한국어·영어 이름)" value="${esc(ICO.q)}" style="width:240px"> <label class=btn>다시 뽑기<input type=file id=icodir webkitdirectory hidden></label></div>`+Object.keys(GR).filter(g=>by[g]).map(g=>`<div class=icosh>${GR[g]} <span class=mut>${by[g].length}</span></div><div class=icog>${by[g].slice(0,500).map(r=>`<div class="icoc${ICO.sel==r.i?' on':''}" data-a=icosel data-k="${r.i}" title="${esc(r.n)}"><img data-ico="${r.i}" alt=""><span>${esc(r.ko||r.n)}</span></div>`).join('')}</div>${by[g].length>500?`<p class=mut>${by[g].length-500}개 더 있어요 — 찾기로 좁혀 주세요</p>`:''}`).join('');
 for(const im of document.querySelectorAll('img[data-ico]'))src(im.dataset.ico).then(u=>{if(u)im.src=u})};
function tabs(){return`<span class=icotab><button class="${ICO.tab=='map'?'on':''}" data-a=icotab data-k=map>추억 연결</button><button class="${ICO.tab=='all'?'on':''}" data-a=icotab data-k=all>전체 아이콘</button></span>`}
function nameOf(i){const r=ICO.list&&ICO.list.find(x=>x.i==i);return r?(r.ko||r.n):''}
async function mapRender(){await mapLoad();const row=(k,ko,extra)=>{const i=iconOf(k);return`<div class="icorow${ICO.pick==k?' on':''}" data-a=icopick data-k="${k}"><img data-ico="${i}" alt=""><div><b>${esc(ko)}</b>${extra||''}<span class=mut>${esc(nameOf(i))}${ICO.map.map[k]?' · 직접 고름':''}</span></div></div>`};
 $('#cards').innerHTML=`<div class=icotop>${tabs()} <span class=mut>줄을 누르면 오른쪽에서 아이콘을 골라요. 고르면 바로 저장(smsm_공용/아이콘/연결.json)</span></div>
 <div class=icosh>지금 있는 추억 <span class=mut>${KINDS.length}</span></div><p class="mut icon1">이정표·기술·야망·직업·나이·죽음 원인 추억은 게임이 정한 아이콘을 자동으로 써요(아래 표보다 먼저).</p><div class=icorows>${KINDS.map(([k,ko])=>row(k,ko)).join('')}</div>
 <div class=icosh>새로 넣을 수 있는 추억 <span class=mut>체크하면 다음 모드에 넣어요</span></div><div class=icorows>${IDEAS.map(([id,ko,pw,sig,i])=>row(id,ko,` <label class=icochk onclick="event.stopPropagation()"><input type=checkbox data-idea="${id}"${ICO.map.ideas[id]?' checked':''}> 넣기</label><span class=mut style="font-size:11px">세기 ${pw} · ${esc(sig)}</span>`)).join('')}</div>`;
 for(const im of document.querySelectorAll('img[data-ico]'))src(im.dataset.ico).then(u=>{if(u)im.src=u})}
ICO.ideaToggle=async(id,on)=>{await mapLoad();if(on)ICO.map.ideas[id]=true;else delete ICO.map.ideas[id];await mapSave();say(on?'넣을 추억에 더했어요':'뺐어요')};
ICO.choose=async i=>{const k=ICO.pick;if(!k)return;await mapLoad();const K=KINDS.find(x=>x[0]==k),I=IDEAS.find(x=>x[0]==k),def=K?K[2][0]:I?I[4]:'';if(i==def)delete ICO.map.map[k];else ICO.map.map[k]=i;await mapSave();
 const r=document.querySelector(`.icorow[data-k="${k}"]`);if(r){const im=r.querySelector('img');src(i).then(u=>{if(u)im.src=u});im.dataset.ico=i;r.querySelector('.mut').textContent=nameOf(i)+(ICO.map.map[k]?' · 직접 고름':'')}renderDet()};
function pickDet(d){const k=ICO.pick,K=KINDS.find(x=>x[0]==k),I=IDEAS.find(x=>x[0]==k),cand=K?K[2]:I?[I[4]]:[],cur=iconOf(k);
 const q=(ICO.pq||'').trim().toLowerCase(),seen=new Set(),all=[];(ICO.list||[]).forEach(r=>{if(seen.has(r.i))return;seen.add(r.i);if(q&&!((r.ko||'')+' '+r.n).toLowerCase().includes(q))return;all.push(r)});
 const card=(i,t)=>`<div class="icoc${cur==i?' on':''}" data-a=icochoose data-k="${i}" title="${esc(t)}"><img data-ico="${i}" data-m=1 alt=""><span>${esc(t)}</span></div>`;
 d.innerHTML=`<div style="padding:12px"><b style="font-size:14px">${esc((K||I)[1])}</b> <span class=mut>아이콘 고르기</span>
  <div class=icosh style="margin-top:10px">추천</div><div class=icog>${cand.map(i=>card(i,nameOf(i))).join('')}</div>
  <div class=icosh>전체에서 찾기</div><div style="display:flex;gap:8px;align-items:center;margin:6px 0"><input id=icopq placeholder="이름으로 찾기 (예: 키스, 친구, 아기)" value="${esc(ICO.pq||'')}" style="flex:1"><label class=icochk><input type=checkbox id=icomono${ICO.hideMono?' checked':''}> 단색톤 빼기</label></div>
  <div class="icog icoall${ICO.hideMono?' hm':''}">${all.slice(0,600).map(r=>card(r.i,r.ko||r.n)).join('')}</div>${all.length>600?`<p class=mut>${all.length-600}개 더 있어요 — 찾기로 좁혀 주세요</p>`:''}</div>`;
 for(const im of d.querySelectorAll('img[data-ico]'))src(im.dataset.ico).then(u=>{if(!u)return;im.onload=()=>{if(im.dataset.m&&monoOf(im,im.dataset.ico))im.closest('.icoc').classList.add('mono')};im.src=u})}
ICO.det=function(d){if(ICO.tab=='map')return ICO.pick?pickDet(d):(d.innerHTML='<p class=mut style="padding:14px">왼쪽 줄을 누르면 여기서 아이콘을 골라요.</p>');const r=ICO.list&&ICO.list.find(x=>x.i==ICO.sel);if(!r){d.innerHTML='<p class=mut style="padding:14px">아이콘을 누르면 자세히 보여요.</p>';return}
 d.innerHTML=`<div style="padding:14px"><img id=icobig style="width:128px;height:128px;image-rendering:auto;background:#eee"><h3 style="margin:10px 0 4px">${esc(r.ko||r.n)}</h3><p class=mut style="font-size:12px;word-break:break-all">${esc(GR[r.g])} · ${esc(r.n)}<br>그림 번호 ${r.i}<br>${esc(r.p)}</p></div>`;
 src(r.i).then(u=>{const e=$('#icobig');if(e&&u)e.src=u})};
document.addEventListener('input',e=>{if(e.target.id==='icopq'){ICO.pq=e.target.value;clearTimeout(ICO._p);ICO._p=setTimeout(()=>{const st=e.target.selectionStart;renderDet();const i=document.getElementById('icopq');if(i){i.focus();i.setSelectionRange(st,st)}},250);return}
 if(e.target.id!=='icoq')return;ICO.q=e.target.value;clearTimeout(ICO._t);ICO._t=setTimeout(async()=>{const st=e.target.selectionStart;await ICO.render();const i=document.getElementById('icoq');if(i){i.focus();i.setSelectionRange(st,st)}},250)});
document.addEventListener('change',e=>{if(e.target.id==='icomono'){ICO.hideMono=e.target.checked;const g=document.querySelector('.icoall');if(g)g.classList.toggle('hm',ICO.hideMono);return}
 if(e.target.dataset&&e.target.dataset.idea)ICO.ideaToggle(e.target.dataset.idea,e.target.checked)});
})();
