{
// ---------- constants ----------
const SYSTEMS=[
 {k:'待辦事項',n:'待辦看板',d:'待辦、到期提醒、重複工作',u:'https://claude.ai/artifact/4Y2XLz1wDKBREGNXAQW8sg'},
 {k:'現場回報',n:'亞灣施工進度板',d:'自主查驗、工序勾選、基座進度',u:'https://claude.ai/artifact/4Vz7YWmRAhZQnZVCGdiAkw'},
 {k:'工作排程',n:'工作期限總表與行事曆',d:'期限總表、行事曆排程',u:'https://claude.ai/artifact/ANXW7idgeEs4vznC5FLmMW'}
];
const KINDS={
 stats:{t:'統計項目',f:[['name','項目名稱','text',1],['done','已完成','number'],['total','總數','number'],['unit','單位','text'],['memo','說明 / 資料來源','text']]},
 sched:{t:'排程事項',f:[['title','事項','text',1],['date','日期','date'],['who','負責 / 地點','text'],['memo','備註','textarea'],['done','已完成','check']]},
 notes:{t:'備註',f:[['title','標題','text',1],['body','內容','textarea'],['url','參考連結（https://）','url'],['pin','置頂','check']]},
 links:{t:'入口連結',f:[['name','名稱','text',1],['url','網址（https://）','url',1],['desc','說明','text']]},
 pcats:{t:'照片分類',f:[['name','分類名稱','text',1],['order','排序（數字小的排前面）','number']]},
 photos:{t:'照片',f:[['taken','拍攝時間','datetime',1],['cat','分類','select'],['memo','說明','textarea']]}
};
const LIST=['stats','sched','notes','links','pcats','photos'];
// Sheet layout: one tab per kind, header row = Chinese labels, one item per row.
const TAB={stats:'現況統計',sched:'事項排程',notes:'參考備註',links:'入口連結',pcats:'照片分類',photos:'現場照片',cfg:'設定'};
const COLS={
 stats:[['id','ID'],['name','項目名稱'],['done','已完成'],['total','總數'],['unit','單位'],['memo','說明'],['created','建立時間'],['updated','更新時間']],
 sched:[['id','ID'],['title','事項'],['date','日期'],['who','負責/地點'],['memo','備註'],['done','已完成'],['created','建立時間'],['updated','更新時間']],
 notes:[['id','ID'],['title','標題'],['body','內容'],['url','連結'],['pin','置頂'],['created','建立時間'],['updated','更新時間']],
 links:[['id','ID'],['name','名稱'],['url','網址'],['desc','說明'],['created','建立時間'],['updated','更新時間']],
 pcats:[['id','ID'],['name','分類名稱'],['order','排序'],['folder','資料夾ID'],['created','建立時間'],['updated','更新時間']],
 photos:[['id','ID'],['catName','分類'],['taken','拍攝時間'],['memo','說明'],['name','檔名'],['cat','分類ID'],['file','檔案ID'],['thumb','縮圖ID'],['created','建立時間'],['updated','更新時間']]
};
const BOOL={sched:['done'],notes:['pin']},NUM={stats:['done','total'],pcats:['order']};
const DEF_CATS=['景觀北側','景觀東側','景觀西側','景觀外廊','景觀中庭','5G桌交缺失'];
const SCOPE='https://www.googleapis.com/auth/drive.file';
const SHEETS='https://sheets.googleapis.com/v4/spreadsheets/';
const DRIVE='https://www.googleapis.com/drive/v3/files';
const UPLOAD='https://www.googleapis.com/upload/drive/v3/files';
const LS='workstation.web.v1';
const CLIENT_ID=((window.WS_CONFIG||{}).clientId||'').trim();

// ---------- helpers ----------
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const okUrl=u=>/^https:\/\/[^\s"'<>]+$/i.test(String(u||''));
const pad=n=>String(n).padStart(2,'0');
const fmt=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const stamp=d=>fmt(d)+' '+pad(d.getHours())+':'+pad(d.getMinutes());
const parse=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const isDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(String(s||''));
const today=()=>fmt(new Date());
const diff=(a,b)=>Math.round((parse(a)-parse(b))/864e5);
const WD='日一二三四五六';
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const num=v=>{const n=Number(v);return isFinite(n)&&n>=0?Math.round(n*100)/100:0};
const truthy=v=>v===true||/^(true|1|是|v|y|yes|✓)$/i.test(String(v??'').trim());
const serial=v=>new Date(Date.UTC(1899,11,30)+v*864e5);
// "2026/12/18 9:05" or a Sheets date serial → "2026-12-18 09:05"
function normTaken(v){
 if(typeof v==='number'&&isFinite(v)){const d=serial(v);return d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate())+' '+pad(d.getUTCHours())+':'+pad(d.getUTCMinutes())}
 const m=/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?/.exec(String(v||'').trim());
 return m?`${m[1]}-${pad(m[2])}-${pad(m[3])} ${pad(m[4]||0)}:${m[5]||'00'}`:'';
}

// ---------- state ----------
const defCats=()=>DEF_CATS.map((name,i)=>({id:'pc'+(i+1),name,order:i+1,folder:'',created:i+1,updated:i+1}));
let S={stats:[],sched:[],notes:[],links:[],pcats:defCats(),photos:[],cfg:{title:'亞灣工作站'}};
let view='open',editing=null,lastDel=null;
let token=null,tokenExp=0,tokenClient=null,sid=null,online=false;
const dirty=new Set();
let gone={}; // ids deleted here and not yet written, so a merge does not bring them back
let flushing=false,flushTimer=null,loading=false;

const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
try{const v=JSON.parse(lsGet(LS)||'null');if(v&&typeof v==='object'){for(const k of Object.keys(S))if(v[k])S[k]=v[k];(v.dirty||[]).forEach(k=>dirty.add(k));if(v.gone&&typeof v.gone==='object')gone=v.gone}}catch(e){}
view=lsGet(LS+'.view')||view;
sid=lsGet(LS+'.sid');
const saveLocal=()=>lsSet(LS,JSON.stringify({...S,dirty:[...dirty],gone}));
const markGone=(k,id)=>{(gone[k]=gone[k]||[]).push(id)};
const unGone=(k,id)=>{if(gone[k])gone[k]=gone[k].filter(x=>x!==id)};

// ---------- Google API ----------
function authed(){return token&&Date.now()<tokenExp-60000}
async function g(url,opt={}){
 if(!authed()){needAuth();throw {auth:true}}
 const r=await fetch(url,{...opt,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',...(opt.headers||{})}});
 if(r.status===401){token=null;needAuth();throw {auth:true}}
 if(!r.ok){let m='';try{m=(await r.json()).error.message}catch(e){}throw {status:r.status,message:m}}
 if(opt.as==='blob')return r.blob();
 return r.status===204?null:r.json();
}
const range=t=>`'${t}'!A1:Z5000`;
const catById=id=>S.pcats.find(c=>c.id===id);

function toRows(kind){
 const cols=COLS[kind];
 return [cols.map(c=>c[1]),...S[kind].map(it=>cols.map(([k])=>{
  if(kind==='photos'&&k==='catName')return (catById(it.cat)||{}).name||'';
  const v=it[k];return v===undefined||v===null?'':v}))];
}
function fromRows(kind,rows){
 if(!rows||!rows.length)return [];
 const head=rows[0].map(h=>String(h).trim());
 const map=head.map(h=>{const c=COLS[kind].find(([k,l])=>l===h||k===h);return c?c[0]:null});
 const keepNum=[...(NUM[kind]||[]),'created','updated'];
 const out=[];
 for(const r of rows.slice(1)){
  const o={};map.forEach((k,i)=>{if(k)o[k]=r[i]??''});
  if(!Object.values(o).some(v=>v!==''))continue;
  if(!o.id)o.id=uid();
  delete o.catName;
  for(const k of BOOL[kind]||[])o[k]=truthy(o[k]);
  for(const k of NUM[kind]||[])o[k]=num(o[k]);
  for(const k of ['created','updated'])o[k]=Number(o[k])||0;
  if(kind==='sched'&&typeof o.date==='number'){const d=serial(o.date);o.date=d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate())}
  if(kind==='sched'&&o.date&&!isDate(o.date))o.date=String(o.date).replace(/\//g,'-').replace(/-(\d)(?=-|$)/g,'-0$1');
  if(kind==='sched'&&!isDate(o.date))o.date='';
  if(kind==='photos')o.taken=normTaken(o.taken);
  for(const k of Object.keys(o))if(typeof o[k]==='number'&&!keepNum.includes(k))o[k]=String(o[k]);
  out.push(o);
 }
 return out;
}
function cfgFrom(rows){
 const c={title:'亞灣工作站'};
 for(const row of (rows||[]).slice(1))if(row[0]!==undefined&&row[0]!=='')c[String(row[0])]=String(row[1]??'');
 if(!c.title)c.title='亞灣工作站';
 return c;
}

// Add any tab this version needs that an older sheet lacks.
async function ensureTabs(){
 const meta=await g(SHEETS+sid+'?fields=sheets.properties');
 const have=new Set((meta.sheets||[]).map(s=>s.properties.title));
 const miss=[...LIST,'cfg'].filter(k=>!have.has(TAB[k]));
 if(!miss.length)return;
 await g(SHEETS+sid+':batchUpdate',{method:'POST',body:JSON.stringify({requests:miss.map(k=>({addSheet:{properties:{title:TAB[k],gridProperties:{frozenRowCount:1}}}}))})});
 miss.forEach(k=>dirty.add(k)); // the new tab gets what this browser holds (e.g. the default photo categories)
}
async function findOrCreate(){
 if(sid){
  try{await ensureTabs();return}catch(e){if(e.auth)throw e;sid=null}
 }
 const q=encodeURIComponent("appProperties has { key='workstation' and value='v1' } and trashed=false");
 const r=await g(`${DRIVE}?q=${q}&fields=files(id)&orderBy=createdTime&pageSize=5`);
 if(r.files&&r.files.length){sid=r.files[0].id;lsSet(LS+'.sid',sid);await ensureTabs();return}
 const f=await g(DRIVE,{method:'POST',body:JSON.stringify({name:'亞灣工作站資料',mimeType:'application/vnd.google-apps.spreadsheet',appProperties:{workstation:'v1'}})});
 sid=f.id;lsSet(LS+'.sid',sid);
 const meta=await g(SHEETS+sid+'?fields=sheets.properties');
 const first=meta.sheets[0].properties.sheetId;
 await g(SHEETS+sid+':batchUpdate',{method:'POST',body:JSON.stringify({requests:[{updateSheetProperties:{properties:{sheetId:first,title:TAB.stats,gridProperties:{frozenRowCount:1}},fields:'title,gridProperties.frozenRowCount'}}]})});
 await ensureTabs();
 // a new sheet gets whatever this browser already holds (local data or imported backup)
 LIST.forEach(k=>dirty.add(k));dirty.add('cfg');
}

const KEYS=[...LIST,'cfg'];
async function load(){
 if(!sid||loading)return;loading=true;
 try{
  const qs=KEYS.map(k=>'ranges='+encodeURIComponent(range(TAB[k]))).join('&');
  const r=await g(`${SHEETS}${sid}/values:batchGet?${qs}&valueRenderOption=UNFORMATTED_VALUE`);
  if(dirty.size||flushing)return; // local edits win until written
  const vr=r.valueRanges||[];
  KEYS.forEach((k,i)=>{const rows=(vr[i]||{}).values;if(k==='cfg')S.cfg=cfgFrom(rows);else S[k]=fromRows(k,rows)});
  saveLocal();if(!$('#dlg').open)render();
  setOnline(true);
 }catch(e){onErr(e)}finally{loading=false}
}

// Rows added in the sheet or on another device since this browser last loaded are kept;
// for a row changed in both places the later edit wins.
function merge(k,rows){
 if(k==='cfg'){S.cfg={...cfgFrom(rows),...S.cfg};return}
 const del=new Set(gone[k]||[]);
 for(const r of fromRows(k,rows)){
  if(del.has(r.id))continue;
  const i=S[k].findIndex(x=>x.id===r.id);
  if(i<0)S[k].push(r);else if((r.updated||0)>(S[k][i].updated||0))S[k][i]=r;
 }
}
async function flush(){
 clearTimeout(flushTimer);
 if(!dirty.size||flushing)return;
 if(!authed()||!sid){needAuth();return}
 flushing=true;
 const kinds=[...dirty];dirty.clear();
 try{
  const ranges=kinds.map(k=>range(TAB[k]));
  const cur=await g(`${SHEETS}${sid}/values:batchGet?${ranges.map(x=>'ranges='+encodeURIComponent(x)).join('&')}&valueRenderOption=UNFORMATTED_VALUE`);
  kinds.forEach((k,i)=>merge(k,((cur.valueRanges||[])[i]||{}).values));
  await g(`${SHEETS}${sid}/values:batchClear`,{method:'POST',body:JSON.stringify({ranges})});
  const data=kinds.map(k=>({range:`'${TAB[k]}'!A1`,values:k==='cfg'?[['key','value'],...Object.entries(S.cfg).map(([a,b])=>[a,String(b??'')])]:toRows(k)}));
  await g(`${SHEETS}${sid}/values:batchUpdate`,{method:'POST',body:JSON.stringify({valueInputOption:'RAW',data})});
  kinds.forEach(k=>{delete gone[k]});
  setOnline(true);
 }catch(e){kinds.forEach(k=>dirty.add(k));onErr(e)}
 finally{flushing=false;saveLocal();if(!dlg.open)render();if(dirty.size&&authed())flushTimer=setTimeout(flush,3000)}
}
function mark(kind){dirty.add(kind);saveLocal();clearTimeout(flushTimer);flushTimer=setTimeout(flush,700);if(!authed())needAuth()}

function onErr(e){
 if(e&&e.auth)return;
 setOnline(false);
 const m=e&&e.status===404?'找不到資料試算表（可能被刪除），重新登入會建立新的。':e&&e.status===403?'Google 拒絕存取：'+(e.message||'權限不足'):'無法連線 Google，變更暫存在此瀏覽器，稍後自動重試。';
 if(e&&e.status===404){sid=null;lsSet(LS+'.sid','')}
 gbar(m,false);
}

// ---------- auth UI ----------
function gbar(msg,ok,btn){
 $('#gmsg').textContent=msg;$('#gbar').classList.toggle('ok',!!ok);
 $('#loginBtn').hidden=!btn;if(btn)$('#loginBtn').textContent=btn;
 const a=$('#sheetLink');a.hidden=!sid;if(sid)a.href='https://docs.google.com/spreadsheets/d/'+encodeURIComponent(sid)+'/edit';
}
function setOnline(v){online=v;if(!dlg.open)render();if(v)gbar('已連線 Google 雲端硬碟 · 資料存在「亞灣工作站資料」試算表'+(dirty.size?'（儲存中…）':''),true)}
function needAuth(){
 if(!CLIENT_ID){gbar('尚未設定 Google 用戶端 ID：目前為本機模式，資料只存在此瀏覽器。',false);return}
 const had=lsGet(LS+'.consented');
 gbar(dirty.size?`有 ${dirty.size} 類變更尚未存到試算表，請${had?'重新連線':'登入'}。`:had?'Google 連線已逾時，按右側重新連線。':'登入 Google 後，資料會存到你雲端硬碟的試算表。',false,had?'重新連線 Google':'用 Google 登入');
}
function initGis(){
 if(!CLIENT_ID){needAuth();return}
 if(!(window.google&&google.accounts&&google.accounts.oauth2)){setTimeout(initGis,300);return}
 tokenClient=google.accounts.oauth2.initTokenClient({client_id:CLIENT_ID,scope:SCOPE,callback:async resp=>{
  if(resp.error){gbar('Google 登入未完成：'+resp.error,false,'用 Google 登入');return}
  token=resp.access_token;tokenExp=Date.now()+(Number(resp.expires_in)||3600)*1000;lsSet(LS+'.consented','1');
  gbar('連線中…',false);
  try{await findOrCreate();if(dirty.size)await flush();await load()}catch(e){onErr(e)}
 },error_callback:err=>{gbar('Google 登入視窗被關閉或封鎖：'+(err&&err.type||''),false,'用 Google 登入')}});
 needAuth();
}
$('#loginBtn').addEventListener('click',()=>{if(!tokenClient){initGis();return}tokenClient.requestAccessToken({prompt:lsGet(LS+'.consented')?'':'consent'})});

// ---------- render ----------
function dueInfo(d,done){
 if(!d)return null;const n=diff(d,today());const md=d.slice(5).replace('-','/')+'（'+WD[parse(d).getDay()]+'）';
 if(done)return{c:'',s:md};
 if(n<0)return{c:'late',s:md+' 逾期 '+(-n)+' 天'};
 if(n===0)return{c:'today',s:md+' 今天'};
 if(n===1)return{c:'',s:md+' 明天'};
 return{c:'',s:md+(n<=14?' · '+n+' 天後':'')};
}
function sortSched(a,b){
 if(!!a.done!==!!b.done)return a.done?1:-1;
 const x=a.date||'9999',y=b.date||'9999';
 if(x!==y)return x<y?-1:1;
 return (a.created||0)-(b.created||0);
}
function render(){
 const td=today(),d=new Date();
 $('#today').textContent=td.replace(/-/g,'/')+'（'+WD[d.getDay()]+'）';
 const title=(S.cfg&&S.cfg.title)||'亞灣工作站';
 $('#stName').textContent=title;document.title=title;
 $('#sync').textContent=online?(dirty.size?'儲存中…':'已同步 Google 試算表'):(dirty.size?'有變更未上傳':'尚未登入 Google');

 $('#launch').innerHTML=SYSTEMS.map(s=>`<a class="tile" href="${s.u}" target="_blank" rel="noopener"><span class="k">${s.k}</span><span class="n">${s.n}</span><span class="d">${s.d}</span><span class="go">開啟 →</span></a>`).join('')
  +S.links.slice().sort((a,b)=>(a.created||0)-(b.created||0)).map(l=>`<div class="tile own">${okUrl(l.url)?`<a href="${esc(l.url)}" target="_blank" rel="noopener" style="text-decoration:none;display:flex;flex-direction:column;gap:4px;flex:1"><span class="k">自訂入口</span><span class="n">${esc(l.name)}</span><span class="d">${esc(l.desc||'')}</span><span class="go">開啟 →</span></a>`:`<span class="n">${esc(l.name)}</span><span class="d">網址無效</span>`}<button class="x" data-ed="links" data-id="${esc(l.id)}" type="button" aria-label="編輯 ${esc(l.name)}">編輯</button></div>`).join('')
  +`<button class="tile add" data-add="links" type="button">＋ 加入其他網頁入口</button>`;

 const st=S.stats.slice().sort((a,b)=>(a.created||0)-(b.created||0));
 $('#stats').innerHTML=st.length?st.map(x=>{
  const t=num(x.total),dn=num(x.done),p=t?Math.min(100,Math.round(dn/t*100)):0;
  return `<div class="st ${t&&dn>=t?'full':''}">
   <div class="r1"><button class="nm" data-ed="stats" data-id="${esc(x.id)}" type="button">${esc(x.name)}</button><span class="v">${dn}<small> / ${t||'—'} ${esc(x.unit||'')}</small></span></div>
   <div class="bar"><i style="width:${p}%"></i></div>
   <div class="r2"><span>${t?p+'%':'未設總數'}${x.memo?' · '+esc(x.memo):''}</span><span class="pm"><button data-pm="-1" data-id="${esc(x.id)}" type="button" aria-label="${esc(x.name)} 減一">−</button><button data-pm="1" data-id="${esc(x.id)}" type="button" aria-label="${esc(x.name)} 加一">＋</button></span></div>
  </div>`}).join(''):'<p class="empty">尚無統計項目。例如：腳踏車基座 0 / 14 座、透水混凝土工序 2 / 7。</p>';
 const fulls=st.filter(x=>num(x.total)&&num(x.done)>=num(x.total)).length;
 $('#stSum').textContent=st.length?`${fulls} / ${st.length} 項完成`:'';

 for(const b of $('#views').children)b.setAttribute('aria-pressed',b.dataset.v===view);
 const all=S.sched.slice().sort(sortSched);
 const shown=all.filter(x=>view==='all'?true:view==='open'?!x.done:(!x.done&&x.date&&diff(x.date,td)<=7));
 $('#sched').innerHTML=shown.length?shown.map(x=>{const di=dueInfo(x.date,x.done);return `<li class="${x.done?'done':''}">
   <button class="ck" data-ck="${esc(x.id)}" type="button" aria-label="${x.done?'標為未完成':'標為完成'}：${esc(x.title)}"></button>
   <button class="tt" data-ed="sched" data-id="${esc(x.id)}" type="button">${esc(x.title)}</button>
   ${(di||x.who||x.memo)?`<div class="mt">${di?`<span class="due ${di.c}">${esc(di.s)}</span>`:''}${x.who?`<span>${esc(x.who)}</span>`:''}${x.memo?`<span>${esc(x.memo)}</span>`:''}</div>`:''}
  </li>`}).join(''):`<li class="empty">${S.sched.length?'這個範圍沒有事項':'尚無排程。新增第一件事項，日期到了會標示今天或逾期。'}</li>`;
 const open=all.filter(x=>!x.done),late=open.filter(x=>x.date&&x.date<td).length,dueT=open.filter(x=>x.date===td).length;
 $('#scSum').textContent=S.sched.length?`未完成 ${open.length}${late?` · 逾期 ${late}`:''}`:'';

 const nt=S.notes.slice().sort((a,b)=>(!!b.pin-!!a.pin)||((b.updated||0)-(a.updated||0)));
 $('#notes').innerHTML=nt.length?nt.map(x=>`<div class="nt ${x.pin?'pin':''}"><button class="tt" data-ed="notes" data-id="${esc(x.id)}" type="button">${esc(x.title)}</button>${x.body?`<p>${esc(x.body)}</p>`:''}${okUrl(x.url)?`<a href="${esc(x.url)}" target="_blank" rel="noopener">參考連結 →</a>`:''}</div>`).join(''):'<p class="empty">尚無備註。可記規範條文、聯絡窗口、會議結論或圖說版次。</p>';
 $('#ntSum').textContent=nt.length?nt.length+' 則':'';

 const lowest=st.filter(x=>num(x.total)&&num(x.done)<num(x.total)).sort((a,b)=>num(a.done)/num(a.total)-num(b.done)/num(b.total))[0];
 const parts=[];
 if(late)parts.push(`<strong>${late} 件排程已逾期</strong>`);
 if(dueT)parts.push(`今天有 ${dueT} 件事項`);
 if(!late&&!dueT&&open.length)parts.push(`未完成排程 ${open.length} 件，今天無到期`);
 if(lowest)parts.push(`進度最落後：${esc(lowest.name)}（${num(lowest.done)} / ${num(lowest.total)}）`);
 $('#lead').innerHTML=parts.length?parts.join('；')+'。':'從上方入口進入各系統，或在下方記錄現況、排程與備註。';

 renderPhotos();
}

// ---------- photos ----------
// Files go to Drive: <station>照片/<分類>/YYYYMMDD_HHMM_name, small previews to <station>照片/_縮圖.
// The sheet's 現場照片 tab keeps one row per photo with its taken time, note and Drive ids.
let pcat=lsGet(LS+'.pcat')||'',porder=lsGet(LS+'.porder')||'asc',compress=lsGet(LS+'.pcompress')!=='0';
let uploading=false,phNote='';
const thumbs=new Map(),thLoading=new Set(),alive=new Set();
let io=null;
const sortedCats=()=>S.pcats.slice().sort((a,b)=>(num(a.order)-num(b.order))||((a.created||0)-(b.created||0)));
function phMsg(s){phNote=s||'';const el=$('#phMsg');el.textContent=phNote;el.hidden=!phNote}
function renderPhotos(){
 const cats=sortedCats();
 if(!cats.find(c=>c.id===pcat))pcat=cats[0]?cats[0].id:'';
 const count=id=>S.photos.filter(p=>p.cat===id).length;
 $('#ptabs').innerHTML=cats.map(c=>`<button type="button" data-pc="${esc(c.id)}" aria-pressed="${c.id===pcat}">${esc(c.name)}<small>${count(c.id)}</small></button>`).join('')+`<button type="button" class="padd" data-add="pcats">＋ 分類</button>`;
 $('#phOrder').textContent=porder==='asc'?'時間：舊 → 新':'時間：新 → 舊';
 $('#phCompress').checked=compress;
 $('#phUp').disabled=uploading||!pcat;
 $('#phUp').textContent=uploading?'上傳中…':'＋ 上傳照片';
 $('#phSum').textContent=S.photos.length?`共 ${S.photos.length} 張`:'';
 const cat=catById(pcat);
 if(!cat){$('#pgrid').innerHTML='<p class="empty">尚無分類，先按「＋ 分類」新增。</p>';return}
 const list=S.photos.filter(p=>p.cat===cat.id).sort((a,b)=>((a.taken||'')<(b.taken||'')?-1:(a.taken||'')>(b.taken||'')?1:(a.created||0)-(b.created||0)));
 if(porder==='desc')list.reverse();
 const head=`<div class="pcat"><b>${esc(cat.name)}</b><span>${list.length} 張</span><button data-ed="pcats" data-id="${esc(cat.id)}" type="button">改名 / 刪除分類</button>${cat.folder?`<a href="https://drive.google.com/drive/folders/${encodeURIComponent(cat.folder)}" target="_blank" rel="noopener">在雲端硬碟開啟資料夾 →</a>`:''}</div>`;
 if(!list.length){$('#pgrid').innerHTML=head+`<p class="empty">這個分類還沒有照片。${authed()?'按「＋ 上傳照片」，手機可直接拍照或從相簿選。':'登入 Google 後即可上傳，手機可直接拍照或從相簿選。'}</p>`;return}
 const days=[];for(const p of list){const k=(p.taken||'').slice(0,10)||'未知日期';const last=days[days.length-1];if(last&&last.k===k)last.items.push(p);else days.push({k,items:[p]})}
 $('#pgrid').innerHTML=head+days.map(dy=>`<h3 class="pday">${isDate(dy.k)?dy.k.replace(/-/g,'/')+'（'+WD[parse(dy.k).getDay()]+'）':esc(dy.k)} <small>${dy.items.length} 張</small></h3><div class="pgrid">${dy.items.map(p=>{
  const u=p.thumb&&thumbs.get(p.thumb);
  return `<figure class="ph"><a class="pim" href="https://drive.google.com/file/d/${encodeURIComponent(p.file)}/view" target="_blank" rel="noopener" aria-label="開啟原圖 ${esc(p.taken)} ${esc(p.memo||p.name||'')}">${p.thumb?`<img data-th="${esc(p.thumb)}" ${u?`src="${esc(u)}"`:''} alt="">`:'<span class="noth">無縮圖，點此看原圖</span>'}</a><figcaption><span class="pt">${esc((p.taken||'').slice(11)||'—')}</span><button class="ped" data-ed="photos" data-id="${esc(p.id)}" type="button" aria-label="編輯照片 ${esc(p.taken)}">編輯</button>${p.memo?`<span class="pm2">${esc(p.memo)}</span>`:''}</figcaption></figure>`}).join('')}</div>`).join('');
 observeThumbs();
}
function observeThumbs(){
 if(!authed())return;
 const imgs=[...document.querySelectorAll('img[data-th]:not([src])')];
 if(io)io.disconnect();
 if(!imgs.length)return;
 if('IntersectionObserver' in window){
  io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){io.unobserve(e.target);loadThumb(e.target.dataset.th)}}),{rootMargin:'400px'});
  imgs.forEach(i=>io.observe(i));
 }else imgs.forEach(i=>loadThumb(i.dataset.th));
}
function showThumb(id){const u=thumbs.get(id);document.querySelectorAll(`img[data-th="${CSS.escape(id)}"]`).forEach(i=>{i.src=u})}
async function loadThumb(id){
 if(thumbs.has(id))return showThumb(id);
 if(thLoading.has(id)||!authed())return;thLoading.add(id);
 try{const b=await g(`${DRIVE}/${encodeURIComponent(id)}?alt=media`,{as:'blob'});thumbs.set(id,URL.createObjectURL(b));showThumb(id)}
 catch(e){if(!e.auth)document.querySelectorAll(`img[data-th="${CSS.escape(id)}"]`).forEach(i=>{const s=document.createElement('span');s.className='noth';s.textContent='縮圖讀取失敗，點此看原圖';i.replaceWith(s)})}
 finally{thLoading.delete(id)}
}

// Drive folders (created by this app, so drive.file covers them)
async function isAlive(id){
 if(!id)return false;if(alive.has(id))return true;
 try{const f=await g(`${DRIVE}/${encodeURIComponent(id)}?fields=id,trashed`);if(f.trashed)return false;alive.add(id);return true}
 catch(e){if(e.auth)throw e;return false}
}
async function mkFolder(name,parent){
 const b={name,mimeType:'application/vnd.google-apps.folder'};if(parent)b.parents=[parent];
 const f=await g(DRIVE+'?fields=id',{method:'POST',body:JSON.stringify(b)});alive.add(f.id);return f.id;
}
async function rootFolder(){
 if(await isAlive(S.cfg.photoRoot))return S.cfg.photoRoot;
 // next to the data sheet when the app may write there, else in My Drive
 let parent='';try{const f=await g(`${DRIVE}/${encodeURIComponent(sid)}?fields=parents`);parent=(f.parents||[])[0]||''}catch(e){if(e.auth)throw e}
 const name=((S.cfg.title||'工作站')+'照片');
 let id;try{id=await mkFolder(name,parent)}catch(e){if(e.auth||!parent)throw e;id=await mkFolder(name)}
 S.cfg.photoRoot=id;mark('cfg');return id;
}
async function thumbFolder(){
 if(await isAlive(S.cfg.photoThumbs))return S.cfg.photoThumbs;
 const id=await mkFolder('_縮圖（工作站用，請勿刪除）',await rootFolder());
 S.cfg.photoThumbs=id;mark('cfg');return id;
}
async function catFolder(cat){
 if(await isAlive(cat.folder))return cat.folder;
 const id=await mkFolder(cat.name,await rootFolder());
 S.pcats=S.pcats.map(c=>c.id===cat.id?{...c,folder:id,updated:Date.now()}:c);cat.folder=id;mark('pcats');return id;
}

async function uploadFile(blob,type,name,parent){
 if(!authed()){needAuth();throw {auth:true}}
 const meta=JSON.stringify({name,parents:[parent]});
 const r=await fetch(UPLOAD+'?uploadType=resumable&fields=id',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json; charset=UTF-8','X-Upload-Content-Type':type,'X-Upload-Content-Length':String(blob.size)},body:meta});
 if(r.status===401){token=null;needAuth();throw {auth:true}}
 const loc=r.ok&&r.headers.get('Location');
 if(loc){
  const p=await fetch(loc,{method:'PUT',headers:{'Content-Type':type},body:blob});
  if(!p.ok)throw {status:p.status};
  return p.json();
 }
 if(!r.ok)throw {status:r.status};
 // upload URL not readable here: fall back to a single request (Drive allows up to 5 MB this way)
 if(blob.size>5*1024*1024)throw {status:413,message:'檔案超過 5 MB'};
 const bd='ws'+uid();
 const body=new Blob([`--${bd}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${bd}\r\nContent-Type: ${type}\r\n\r\n`,blob,`\r\n--${bd}--`]);
 return g(UPLOAD+'?uploadType=multipart&fields=id',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+bd},body});
}

// EXIF DateTimeOriginal from a JPEG, as "YYYY-MM-DD HH:MM"
async function exifTime(f){
 try{
  const b=new DataView(await f.slice(0,262144).arrayBuffer());
  if(b.byteLength<4||b.getUint16(0)!==0xFFD8)return null;
  let o=2;
  while(o+10<b.byteLength){
   const m=b.getUint16(o);if((m&0xFF00)!==0xFF00)break;
   const len=b.getUint16(o+2);
   if(m===0xFFE1&&b.getUint32(o+4)===0x45786966){
    const t=o+10,le=b.getUint16(t)===0x4949;
    const u16=p=>b.getUint16(t+p,le),u32=p=>b.getUint32(t+p,le);
    const str=(p,n)=>{let s='';for(let i=0;i<n-1&&t+p+i<b.byteLength;i++)s+=String.fromCharCode(b.getUint8(t+p+i));return s};
    const ifd=(p,want)=>{const out={},n=u16(p);for(let i=0;i<n;i++){const e=p+2+i*12,tag=u16(e);if(want.includes(tag)){const cnt=u32(e+4);out[tag]=u16(e+2)===2?str(cnt>4?u32(e+8):e+8,cnt):u32(e+8)}}return out};
    const i0=ifd(u32(4),[0x0132,0x8769]);
    const dt=(i0[0x8769]?ifd(i0[0x8769],[0x9003])[0x9003]:'')||i0[0x0132]||'';
    const mm=/^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2})/.exec(dt);
    return mm&&mm[1]!=='0000'?`${mm[1]}-${mm[2]}-${mm[3]} ${mm[4]}:${mm[5]}`:null;
   }
   o+=2+len;
  }
 }catch(_){}
 return null;
}
async function decode(f){
 if(window.createImageBitmap){try{return await createImageBitmap(f,{imageOrientation:'from-image'})}catch(_){}}
 return new Promise((res,rej)=>{const u=URL.createObjectURL(f),im=new Image();im.onload=()=>{URL.revokeObjectURL(u);res(im)};im.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('decode'))};im.src=u});
}
function toJpeg(img,max,q){
 const w=img.width||img.naturalWidth,h=img.height||img.naturalHeight;if(!w||!h)return Promise.resolve(null);
 const s=Math.min(1,max/Math.max(w,h)),c=document.createElement('canvas');
 c.width=Math.round(w*s);c.height=Math.round(h*s);
 const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);
 return new Promise(res=>c.toBlob(res,'image/jpeg',q));
}
async function uploadAll(files){
 const cat=catById(pcat);if(!cat||uploading)return;
 if(!authed()||!sid){needAuth();phMsg('請先登入 Google，照片才能存到雲端硬碟。');return}
 uploading=true;let ok=0,fail=0;const errs=[];render();
 try{
  const folder=await catFolder(cat);const tf=await thumbFolder();
  for(const [i,f] of files.entries()){
   phMsg(`上傳中 ${i+1} / ${files.length}：${f.name}`);
   try{
    const taken=await exifTime(f)||stamp(new Date(f.lastModified||Date.now()));
    const img=await decode(f).catch(()=>null);
    let body=f,type=f.type||'application/octet-stream',name=f.name||'photo';
    if(img&&compress){const c=await toJpeg(img,2560,.85);if(c&&c.size<f.size){body=c;type='image/jpeg';name=name.replace(/\.[^.]+$/,'')+'.jpg'}}
    const th=img?await toJpeg(img,480,.72):null;
    if(img&&img.close)img.close();
    const fname=taken.slice(0,10).replace(/-/g,'')+'_'+taken.slice(11,16).replace(':','')+'_'+name;
    const up=await uploadFile(body,type,fname,folder);
    let thId='';
    if(th){try{thId=(await uploadFile(th,'image/jpeg',fname.replace(/\.[^.]+$/,'')+'_縮圖.jpg',tf)).id;thumbs.set(thId,URL.createObjectURL(th))}catch(e){if(e.auth)throw e}}
    const now=Date.now();
    S.photos.push({id:uid(),cat:cat.id,taken,memo:'',name:fname,file:up.id,thumb:thId,created:now,updated:now});
    mark('photos');ok++;render();
   }catch(e){if(e&&e.auth)throw e;fail++;errs.push(f.name+(e&&e.message?`（${e.message}）`:''))}
  }
 }catch(e){onErr(e);if(e&&e.auth)phMsg('Google 連線已逾時，重新連線後再上傳一次。')}
 finally{
  uploading=false;
  if(!(phNote||'').startsWith('Google'))phMsg(fail?`已上傳 ${ok} 張，${fail} 張失敗：${errs.join('、')}`:`已上傳 ${ok} 張到「${cat.name}」。`);
  render();
 }
}
async function trashFiles(p,on){
 for(const id of [p.file,p.thumb].filter(Boolean)){try{await g(`${DRIVE}/${encodeURIComponent(id)}?fields=id`,{method:'PATCH',body:JSON.stringify({trashed:on})})}catch(e){if(e.auth)return}}
}
async function movePhoto(p,from,to){
 try{
  const dest=await catFolder(to);
  const old=from&&from.folder;
  await g(`${DRIVE}/${encodeURIComponent(p.file)}?addParents=${encodeURIComponent(dest)}${old?'&removeParents='+encodeURIComponent(old):''}&fields=id`,{method:'PATCH',body:'{}'});
 }catch(e){if(!e.auth)toast('分類已改，但雲端硬碟裡的檔案沒搬成功',false)}
}
async function renameFolder(cat){
 if(!cat.folder||!authed())return;
 try{await g(`${DRIVE}/${encodeURIComponent(cat.folder)}?fields=id`,{method:'PATCH',body:JSON.stringify({name:cat.name})})}catch(e){}
}
$('#phUp').addEventListener('click',()=>{if(!authed()||!sid){needAuth();phMsg('請先按上方「用 Google 登入」，照片才能存到雲端硬碟。');return}$('#phFile').click()});
$('#phFile').addEventListener('change',e=>{const fs=[...e.target.files];e.target.value='';if(fs.length)uploadAll(fs)});
$('#phOrder').addEventListener('click',()=>{porder=porder==='asc'?'desc':'asc';lsSet(LS+'.porder',porder);render()});
$('#phCompress').addEventListener('change',e=>{compress=e.target.checked;lsSet(LS+'.pcompress',compress?'1':'0')});

// ---------- edit dialog ----------
const dlg=$('#dlg');
const dtIn=s=>(s||'').replace(' ','T');
function openDlg(kind,item){
 editing={kind,item:item||null};
 const K=kind==='cfg'?{t:'工作站名稱',f:[['title','名稱','text',1]]}:KINDS[kind];
 $('#dlgT').textContent=kind==='cfg'?'修改工作站名稱':(item?'編輯':'新增')+K.t;
 const v=item||(kind==='cfg'?S.cfg:{});
 $('#fields').innerHTML=K.f.map(([k,l,t,req])=>{
  const val=v[k]??(kind==='sched'&&k==='date'&&!item?today():'');
  if(t==='check')return `<label class="cb"><input type="checkbox" id="f_${k}" ${val?'checked':''}> ${l}</label>`;
  if(t==='textarea')return `<label>${l}<textarea class="f" id="f_${k}" maxlength="2000">${esc(val)}</textarea></label>`;
  if(t==='select')return `<label>${l}<select class="f" id="f_${k}">${sortedCats().map(c=>`<option value="${esc(c.id)}" ${c.id===val?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label>`;
  if(t==='datetime')return `<label>${l}<input class="f" id="f_${k}" type="datetime-local" ${req?'required':''} value="${esc(dtIn(val))}"></label>`;
  return `<label>${l}<input class="f" id="f_${k}" type="${t==='number'?'number':t==='date'?'date':t==='url'?'url':'text'}" ${t==='number'?'min="0" step="any" inputmode="decimal"':''} ${req?'required':''} maxlength="300" value="${esc(val)}" autocomplete="off"></label>`;
 }).join('')+(kind==='photos'&&item?`<a href="https://drive.google.com/file/d/${encodeURIComponent(item.file)}/view" target="_blank" rel="noopener" style="color:var(--brick);font-weight:600">在雲端硬碟開啟原圖 →</a>`:'');
 $('#delBtn').hidden=!item||kind==='cfg';$('#delBtn').textContent=kind==='photos'?'刪除照片':kind==='pcats'?'刪除分類':'刪除';$('#err').hidden=true;
 dlg.showModal();const first=$('#fields .f');if(first)first.focus();
}
const showErr=s=>{$('#err').textContent=s;$('#err').hidden=false};
$('#frm').addEventListener('submit',e=>{
 e.preventDefault();if(!editing)return;
 const {kind,item}=editing;
 const F=kind==='cfg'?[['title','名稱','text',1]]:KINDS[kind].f;
 const o={};
 for(const[k,,t]of F){const el=$('#f_'+k);o[k]=t==='check'?el.checked:t==='number'?num(el.value):t==='datetime'?normTaken(el.value.replace('T',' ')):el.value.trim()}
 for(const[k,,t]of F)if(t==='url'&&o[k]&&!okUrl(o[k]))return showErr('網址需以 https:// 開頭');
 if(kind==='pcats'&&S.pcats.some(c=>c.name===o.name&&(!item||c.id!==item.id)))return showErr('已有同名分類');
 dlg.close();
 if(kind==='cfg'){S.cfg={...S.cfg,title:o.title||'亞灣工作站'};mark('cfg');render();return}
 const now=Date.now();
 if(kind==='pcats'&&!item&&!o.order)o.order=Math.max(0,...S.pcats.map(c=>num(c.order)))+1;
 const n=item?{...item,...o,updated:now}:{id:uid(),created:now,updated:now,...o};
 const i=S[kind].findIndex(x=>x.id===n.id);
 if(i<0)S[kind].push(n);else S[kind][i]=n;
 mark(kind);
 if(kind==='pcats'){if(!item)pcat=n.id,lsSet(LS+'.pcat',pcat);else if(item.name!==n.name){mark('photos');renameFolder(n)}}
 if(kind==='photos'&&item&&item.cat!==n.cat){const to=catById(n.cat);if(to)movePhoto(n,catById(item.cat),to)}
 render();
});
$('#cancelBtn').addEventListener('click',()=>dlg.close());
$('#delBtn').addEventListener('click',()=>{
 const {kind,item}=editing||{};if(!item)return;
 if(kind==='pcats'){const n=S.photos.filter(p=>p.cat===item.id).length;if(n)return showErr(`這個分類還有 ${n} 張照片，請先把照片改到其他分類或刪除。`)}
 dlg.close();
 S[kind]=S[kind].filter(x=>x.id!==item.id);markGone(kind,item.id);mark(kind);lastDel={kind,item};
 if(kind==='photos')trashFiles(item,true);
 render();toast(kind==='photos'?'已刪除照片（雲端硬碟檔案移到垃圾桶）':'已刪除「'+(item.name||item.title)+'」',true);
});

// ---------- import ----------
const imp=$('#imp');
$('#importBtn').addEventListener('click',()=>{$('#impTxt').value='';$('#impErr').hidden=true;imp.showModal();$('#impTxt').focus()});
$('#impCancel').addEventListener('click',()=>imp.close());
$('#impFrm').addEventListener('submit',e=>{
 e.preventDefault();
 let v;try{v=JSON.parse($('#impTxt').value)}catch(_){$('#impErr').textContent='不是有效的 JSON';$('#impErr').hidden=false;return}
 if(!v||typeof v!=='object'){$('#impErr').textContent='格式不符';$('#impErr').hidden=false;return}
 let n=0;
 for(const k of LIST){
  if(!Array.isArray(v[k]))continue;
  for(const raw of v[k]){
   if(!raw||typeof raw!=='object')continue;
   const now=Date.now();const it={...raw,id:String(raw.id||uid()),created:Number(raw.created)||now,updated:Number(raw.updated)||now};
   for(const b of BOOL[k]||[])it[b]=!!it[b];
   for(const x of NUM[k]||[])it[x]=num(it[x]);
   if(k==='photos')it.taken=normTaken(it.taken);
   const i=S[k].findIndex(x=>x.id===it.id);if(i<0)S[k].push(it);else S[k][i]=it;unGone(k,it.id);n++;
  }
  dirty.add(k);
 }
 if(v.cfg&&v.cfg.title){S.cfg={...S.cfg,title:String(v.cfg.title)};dirty.add('cfg')}
 imp.close();saveLocal();render();flush();toast(`已匯入 ${n} 筆`,false);
});

// ---------- toast ----------
let tt;
function toast(s,undo){$('#toastT').textContent=s;$('#toastU').hidden=!undo;const el=$('#toast');el.style.display='flex';clearTimeout(tt);tt=setTimeout(()=>el.style.display='none',6000)}
$('#toastU').addEventListener('click',()=>{$('#toast').style.display='none';if(!lastDel)return;const{kind,item}=lastDel;lastDel=null;S[kind].push(item);unGone(kind,item.id);mark(kind);if(kind==='photos')trashFiles(item,false);render()});

// ---------- events ----------
document.addEventListener('click',e=>{
 const a=e.target.closest('[data-add]');if(a)return openDlg(a.dataset.add);
 const ed=e.target.closest('[data-ed]');if(ed){const it=S[ed.dataset.ed].find(x=>x.id===ed.dataset.id);if(it)openDlg(ed.dataset.ed,it);return}
 const pc=e.target.closest('[data-pc]');if(pc){pcat=pc.dataset.pc;lsSet(LS+'.pcat',pcat);phMsg('');render();return}
 const pm=e.target.closest('[data-pm]');if(pm){
  const it=S.stats.find(x=>x.id===pm.dataset.id);if(!it)return;
  const t=num(it.total);let v=num(it.done)+Number(pm.dataset.pm);v=Math.max(0,t?Math.min(t,v):v);if(v===num(it.done))return;
  const n={...it,done:v,updated:Date.now()};S.stats=S.stats.map(x=>x.id===n.id?n:x);mark('stats');render();
  document.querySelector(`[data-pm="${pm.dataset.pm}"][data-id="${CSS.escape(n.id)}"]`)?.focus();return}
 const ck=e.target.closest('[data-ck]');if(ck){
  const it=S.sched.find(x=>x.id===ck.dataset.ck);if(!it)return;
  const n={...it,done:!it.done,updated:Date.now()};S.sched=S.sched.map(x=>x.id===n.id?n:x);mark('sched');render();
  if(n.done)toast('已完成「'+n.title+'」',false);return}
});
$('#views').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;view=b.dataset.v;lsSet(LS+'.view',view);render()});
$('#renameBtn').addEventListener('click',()=>openDlg('cfg',S.cfg));
$('#copyBtn').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(JSON.stringify({stats:S.stats,sched:S.sched,notes:S.notes,links:S.links,pcats:S.pcats,photos:S.photos,cfg:{title:S.cfg.title}},null,1));toast('已複製 JSON 備份',false)}catch(_){toast('無法存取剪貼簿',false)}});

// pick up edits made directly in the spreadsheet or on another device
setInterval(()=>{if(document.visibilityState==='visible'&&authed()&&!dlg.open&&!imp.open&&!dirty.size&&!uploading)load();else if(!dlg.open)render()},60000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&authed()&&!dirty.size&&!uploading)load()});
window.addEventListener('online',()=>{if(dirty.size)flush()});

render();
initGis();
}
