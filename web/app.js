{
// ---------- constants ----------
const SYSTEMS=[
 {k:'現場回報',n:'亞灣施工進度板',d:'自主查驗、工序勾選、基座進度',u:'https://claude.ai/artifact/4Vz7YWmRAhZQnZVCGdiAkw'},
 {k:'工作排程',n:'工作期限總表與行事曆',d:'期限總表、行事曆排程',u:'https://claude.ai/artifact/ANXW7idgeEs4vznC5FLmMW'}
];
const KINDS={
 stats:{t:'統計項目',f:[['name','項目名稱','text',1],['done','已完成','number'],['total','總數','number'],['unit','單位','text'],['memo','說明 / 資料來源','text']]},
 sched:{t:'記錄',f:[['title','事項','text',1],['date','日期','date'],['time','時間（可空白）','time'],['who','負責 / 地點','text'],['memo','備註','textarea'],['done','已完成','check']]},
 notes:{t:'備註',f:[['title','標題','text',1],['cat','分類','select'],['body','內容','textarea'],['url','參考連結（https://）','url'],['pin','置頂','check']]},
 ncats:{t:'備註分類',f:[['name','分類名稱','text',1],['order','排序（數字小的排前面）','number']]},
 links:{t:'入口連結',f:[['name','名稱','text',1],['url','網址（https://）','url',1],['desc','說明','text']]},
 pcats:{t:'照片分類',f:[['name','分類名稱','text',1],['order','排序（數字小的排前面）','number']]},
 photos:{t:'照片',f:[['taken','拍攝時間','datetime',1],['cat','分類','select'],['memo','說明','textarea']]},
 files:{t:'檔案位置',f:[['name','檔案名稱 / 用途','text',1],['type','類別','list'],['path','資料夾路徑（例：D:\\亞灣\\數量計算）','text',1],['fname','檔名（例：景觀數量計算.xlsx，可空白）','text'],['ver','版次 / 更新日期','text'],['url','雲端連結（https://，可空白）','url'],['memo','備註','textarea']]},
 tasks:{t:'專案任務',f:[['title','任務名稱','text',1],['proj','所屬專案','list'],['start','預計執行日期（開始）','date'],['end','預計執行日期（結束，可空白）','date'],['due','截止（交件）日期','date'],['people','負責人','people'],['status','任務狀態','opts'],['prio','優先級','opts'],['memo','備註','textarea']]},
 labor:{t:'點工紀錄',f:[['date','日期','date',1],['trade','工種','list',1],['qty','人數（工，可填 0.5）','number',1],['ot','加班時數（每人）','number'],['task','工作內容 / 地點','textarea'],['party','需求 / 扣款對象','people'],['memo','備註','text']]}
};
const LIST=['stats','sched','notes','ncats','links','pcats','photos','labor','files','tasks','todo'];
// Sheet layout: one tab per kind, header row = Chinese labels, one item per row.
const TAB={stats:'現況統計',sched:'事項排程',notes:'參考備註',ncats:'備註分類',links:'入口連結',pcats:'照片分類',photos:'現場照片',labor:'點工紀錄',files:'檔案位置',tasks:'專案任務',todo:'待辦看板',cfg:'設定',sync:'同步'};
const COLS={
 stats:[['id','ID'],['name','項目名稱'],['done','已完成'],['total','總數'],['unit','單位'],['memo','說明'],['created','建立時間'],['updated','更新時間']],
 sched:[['id','ID'],['title','事項'],['date','日期'],['who','負責/地點'],['memo','備註'],['done','已完成'],['created','建立時間'],['updated','更新時間'],['time','時間']],
 notes:[['id','ID'],['catName','分類'],['title','標題'],['body','內容'],['url','連結'],['pin','置頂'],['cat','分類ID'],['created','建立時間'],['updated','更新時間']],
 ncats:[['id','ID'],['name','分類名稱'],['order','排序'],['created','建立時間'],['updated','更新時間']],
 links:[['id','ID'],['name','名稱'],['url','網址'],['desc','說明'],['created','建立時間'],['updated','更新時間']],
 pcats:[['id','ID'],['name','分類名稱'],['order','排序'],['folder','資料夾ID'],['created','建立時間'],['updated','更新時間']],
 photos:[['id','ID'],['catName','分類'],['taken','拍攝時間'],['memo','說明'],['name','檔名'],['cat','分類ID'],['file','檔案ID'],['thumb','縮圖ID'],['size','大小(bytes)'],['arch','封存位置'],['archAt','封存時間'],['dl','下載備份時間'],['created','建立時間'],['updated','更新時間']],
 files:[['id','ID'],['type','類別'],['name','檔案名稱/用途'],['path','資料夾路徑'],['fname','檔名'],['ver','版次/日期'],['url','雲端連結'],['memo','備註'],['created','建立時間'],['updated','更新時間']],
 tasks:[['id','ID'],['proj','所屬專案'],['title','任務名稱'],['start','預計開始'],['end','預計結束'],['due','截止日期'],['prio','優先級'],['people','負責人'],['status','任務狀態'],['memo','備註'],['created','建立時間'],['updated','更新時間']],
 todo:[['id','ID'],['areaName','區域'],['title','標題'],['status','欄位'],['due','到期日'],['pri','優先度'],['tags','標籤'],['notes','備註'],['recText','重複'],['doneAt','完成日'],['area','區域代碼'],['rec','重複設定'],['spawned','下一次ID'],['edited','已編輯'],['created','建立時間'],['updated','更新時間']],
 labor:[['id','ID'],['date','日期'],['trade','工種'],['qty','人數(工)'],['ot','加班時數(每人)'],['task','工作內容/地點'],['party','需求/扣款對象'],['memo','備註'],['created','建立時間'],['updated','更新時間']]
};
const BOOL={sched:['done'],notes:['pin'],todo:['edited']},NUM={stats:['done','total'],ncats:['order'],pcats:['order'],photos:['size','archAt','dl'],labor:['qty','ot']};
const DEF_TRADES=['點工','粗工','打石工','泥作','洗孔'],DEF_PARTIES=['永青','扣景觀','扣泥作','扣石材','扣水電'];
const DEF_FTYPES=['數量計算表','估驗請款','圖說','規範 / 型錄','會議紀錄'];
const DEF_NCATS=['水電工程','請款備註'];
const TSTAT=['待處理','進行中','完成待審','延遲','已完成'],OPTS={status:TSTAT,prio:['','高','中','低']};
const DATEF={sched:['date'],labor:['date'],tasks:['start','end','due'],todo:['due','doneAt']};
const splitP=v=>[...new Set(String(v||'').split(/[、,，;；/\n]+/).map(s=>s.trim()).filter(Boolean))];
const DEF_CATS=['景觀北側','景觀東側','景觀西側','景觀外廊','景觀中庭','5G桌交缺失'];
const SCOPE='https://www.googleapis.com/auth/drive.file';
const SHEETS='https://sheets.googleapis.com/v4/spreadsheets/';
const DRIVE='https://www.googleapis.com/drive/v3/files';
const UPLOAD='https://www.googleapis.com/upload/drive/v3/files';
const ABOUT='https://www.googleapis.com/drive/v3/about';
const LS='workstation.web.v1';
const CLIENT_ID=((window.WS_CONFIG||{}).clientId||'').trim();
// Pages: the station home (統計 / 記錄 / 備註) and one page per larger tool, each with its own address
// (/todo, /tasks, /labor, /files, /photos). Switching pages keeps this document, so the Google sign-in stays.
const PAGES={todo:'待辦看板',tasks:'專案任務',labor:'點工紀錄',files:'檔案位置',photos:'現場照片'};
let PAGE=PAGES[document.documentElement.dataset.page]?document.documentElement.dataset.page:'home';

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
const defNcats=()=>DEF_NCATS.map((name,i)=>({id:'nc'+(i+1),name,order:i+1,created:i+1,updated:i+1}));
let S={stats:[],sched:[],notes:[],ncats:defNcats(),links:[],pcats:defCats(),photos:[],labor:[],files:[],tasks:[],todo:[],cfg:{title:'亞灣工作站'}};
let view='open',editing=null,lastDel=null,nfilter='all';
let token=null,tokenExp=0,tokenClient=null,sid=null,online=false;
const dirty=new Set();
let gone={}; // ids deleted here and not yet written, so a merge does not bring them back
let seen={},syncAt={}; // per kind: ids the sheet held at the last load or write, and when; a seen id missing later was deleted elsewhere
let flushing=false,flushTimer=null,loading=false;

const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
try{const v=JSON.parse(lsGet(LS)||'null');if(v&&typeof v==='object'){for(const k of Object.keys(S))if(v[k])S[k]=v[k];(v.dirty||[]).forEach(k=>dirty.add(k));if(v.gone&&typeof v.gone==='object')gone=v.gone;if(v.seen&&typeof v.seen==='object')seen=v.seen;if(v.syncAt&&typeof v.syncAt==='object')syncAt=v.syncAt}}catch(e){}
view=lsGet(LS+'.view')||view;
nfilter=lsGet(LS+'.nf')||nfilter;
sid=lsGet(LS+'.sid');
const saveLocal=()=>lsSet(LS,JSON.stringify({...S,dirty:[...dirty],gone,seen,syncAt}));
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
const ncatById=id=>S.ncats.find(c=>c.id===id);
const sortedNcats=()=>S.ncats.slice().sort((a,b)=>(num(a.order)-num(b.order))||((a.created||0)-(b.created||0)));

function toRows(kind){
 const cols=COLS[kind];
 return [cols.map(c=>c[1]),...S[kind].map(it=>cols.map(([k])=>{
  if(kind==='photos'&&k==='catName')return (catById(it.cat)||{}).name||'';
  if(kind==='notes'&&k==='catName')return (ncatById(it.cat)||{}).name||'';
  if(kind==='photos'&&(k==='archAt'||k==='size'||k==='dl')&&!num(it[k]))return '';
  if(kind==='todo'){
   if(k==='areaName')return kAreaName(kArea(it));
   if(k==='status')return (KCOLS.find(c=>c.k===it.status)||KCOLS[0]).n;
   if(k==='pri')return it.pri?'重要':'';
   if(k==='tags')return (it.tags||[]).join('、');
   if(k==='recText')return recText(it.rec);
   if(k==='rec')return it.rec&&it.rec.type&&it.rec.type!=='none'?JSON.stringify(it.rec):'';
   if(k==='spawned'||k==='doneAt')return it[k]||'';
  }
  const v=it[k];return v===undefined||v===null?'':v}))];
}
function hashStr(s){let h1=0x811c9dc5,h2=0x9e3779b9;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);h1=Math.imul(h1^c,16777619);h2=Math.imul(h2^c,2246822519)}return (h1>>>0).toString(36)+(h2>>>0).toString(36)}
function fromRows(kind,rows){
 if(!rows||!rows.length)return [];
 const head=rows[0].map(h=>String(h).trim());
 const map=head.map(h=>{const c=COLS[kind].find(([k,l])=>l===h||k===h);return c?c[0]:null});
 const keepNum=[...(NUM[kind]||[]),'created','updated'];
 const out=[];
 for(const r of rows.slice(1)){
  const o={};map.forEach((k,i)=>{if(k)o[k]=r[i]??''});
  if(!Object.values(o).some(v=>v!==''))continue;
  if(!o.id)o.id='r'+hashStr(kind+'\u0001'+r.map(v=>String(v??'')).join('\u0001')); // same row → same id on every read
  delete o.catName;
  for(const k of BOOL[kind]||[])o[k]=truthy(o[k]);
  for(const k of NUM[kind]||[])o[k]=num(o[k]);
  for(const k of ['created','updated'])o[k]=Number(o[k])||0;
  for(const f of DATEF[kind]||[]){
   let v=o[f];
   if(typeof v==='number'){const d=serial(v);v=d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate())}
   else if(v&&!isDate(v))v=String(v).trim().replace(/[年月/.]/g,'-').replace(/日$/,'').replace(/-(\d)(?=-|$)/g,'-0$1');
   o[f]=isDate(v)?v:'';
  }
  if(kind==='tasks'){o.people=splitP(o.people).join('、');o.status=/^(complete|done|完成)$/i.test(String(o.status||'').trim())?'已完成':TSTAT.includes(o.status)?o.status:o.status?String(o.status):'待處理'}
  if(kind==='sched')o.time=normTime(o.time);
  if(kind==='photos')o.taken=normTaken(o.taken);
  for(const k of Object.keys(o))if(typeof o[k]==='number'&&!keepNum.includes(k))o[k]=String(o[k]);
  if(kind==='todo'){
   const st=String(o.status||'').trim();o.status=(KCOLS.find(c=>c.k===st||c.n===st)||{k:/完成|done/i.test(st)?'done':'todo'}).k;
   if(!KAREAS.some(x=>x.k===o.area)){const z=KAREAS.find(x=>x.n===String(o.areaName||'').trim());o.area=z?z.k:''}
   o.pri=/重要|高|^2$/.test(String(o.pri||''))?2:0;o.tags=kTags(o.tags);
   let r=null;try{r=JSON.parse(o.rec)}catch(_){}o.rec=r&&typeof r==='object'&&r.type?r:{type:'none'};
   o.spawned=o.spawned||false;o.doneAt=o.doneAt||null;o.title=String(o.title||'');
   delete o.areaName;delete o.recText;
  }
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
 const miss=[...LIST,'cfg','sync'].filter(k=>!have.has(TAB[k]));
 if(!miss.length)return;
 await g(SHEETS+sid+':batchUpdate',{method:'POST',body:JSON.stringify({requests:miss.map(k=>({addSheet:{properties:{title:TAB[k],gridProperties:{frozenRowCount:1}}}}))})});
 miss.filter(k=>k!=='sync').forEach(k=>dirty.add(k)); // the new tab gets what this browser holds (e.g. the default photo categories)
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
  KEYS.forEach((k,i)=>{const rows=(vr[i]||{}).values;if(k==='cfg')S.cfg=cfgFrom(rows);else{S[k]=fromRows(k,rows);noteSynced(k,Date.now())}});
  saveLocal();if(!$('#dlg').open)render();
  setOnline(true);
 }catch(e){onErr(e)}finally{loading=false}
}

// Rows added in the sheet or on another device since this browser last synced are kept; rows that
// were in the sheet then and are gone now were deleted elsewhere (or by hand) and are dropped here,
// unless edited here since. For a row changed in both places the later edit wins.
function noteSynced(k,t){seen[k]=S[k].map(x=>x.id);syncAt[k]=Math.max(t,...S[k].map(x=>x.updated||0))}
function merge(k,rows){
 if(k==='cfg'){S.cfg={...cfgFrom(rows),...S.cfg};return}
 const del=new Set(gone[k]||[]),was=new Set(seen[k]||[]),at=syncAt[k]||0;
 const remote=fromRows(k,rows),ids=new Set(remote.map(r=>r.id));
 S[k]=S[k].filter(x=>ids.has(x.id)||!was.has(x.id)||(x.updated||0)>at);
 for(const r of remote){
  if(del.has(r.id))continue;
  const i=S[k].findIndex(x=>x.id===r.id);
  if(i<0)S[k].push(r);else if((r.updated||0)>(S[k][i].updated||0))S[k][i]=r;
 }
}
let raced=0; // rewrites in a row after another device wrote over a save
const SYNC_KEYS=['stats','sched','notes','ncats','links','pcats','photos','labor','files','cfg','tasks','todo']; // fixed rows in 同步, so adding a tab never moves another tab's row
const syncRow=k=>SYNC_KEYS.indexOf(k)+2;
const syncRange=`'${TAB.sync}'!A1:B${SYNC_KEYS.length+1}`;
// One write per save: each tab is overwritten in place and its leftover rows blanked in the same
// request (no separate clear that could leave a tab empty), with a fresh revision per tab in 同步.
// Reading the revision back tells whether another device wrote over this save; if so it is merged again.
async function flush(){
 clearTimeout(flushTimer);
 if(!dirty.size||flushing)return;
 if(!authed()||!sid){needAuth();return}
 flushing=true;
 const kinds=[...dirty];dirty.clear();
 try{
  const t0=Date.now();
  const ranges=kinds.map(k=>range(TAB[k]));
  const cur=await g(`${SHEETS}${sid}/values:batchGet?${ranges.map(x=>'ranges='+encodeURIComponent(x)).join('&')}&valueRenderOption=UNFORMATTED_VALUE`);
  const old=kinds.map((k,i)=>((cur.valueRanges||[])[i]||{}).values||[]);
  kinds.forEach((k,i)=>merge(k,old[i]));
  const rev={};kinds.forEach(k=>{rev[k]=uid()});
  const data=kinds.map((k,i)=>{
   const rows=k==='cfg'?[['key','value'],...Object.entries(S.cfg).map(([a,b])=>[a,String(b??'')])]:toRows(k);
   const w=Math.max(...rows.map(r=>r.length),...old[i].map(r=>r.length),1);
   const vals=rows.map(r=>r.concat(Array(w-r.length).fill('')));
   for(let n=rows.length;n<old[i].length;n++)vals.push(Array(w).fill(''));
   return {range:`'${TAB[k]}'!A1`,values:vals};
  }).concat(kinds.map(k=>({range:`'${TAB.sync}'!A${syncRow(k)}:B${syncRow(k)}`,values:[[TAB[k],rev[k]]]})));
  await g(`${SHEETS}${sid}/values:batchUpdate`,{method:'POST',body:JSON.stringify({valueInputOption:'RAW',data})});
  kinds.forEach(k=>{delete gone[k];if(k!=='cfg')noteSynced(k,t0)});
  try{
   const chk=await g(`${SHEETS}${sid}/values/${encodeURIComponent(syncRange)}`);
   const now=chk.values||[];
   let lost=false;
   kinds.forEach(k=>{const r=now[syncRow(k)-1]||[];if(r[1]!==rev[k]&&raced<3){lost=true;dirty.add(k);if(k!=='cfg'){seen[k]=[];syncAt[k]=0}}}); // overwritten: keep every local row and write again
   raced=lost?raced+1:0;
  }catch(e){if(e.auth)throw e}
  setOnline(true);
 }catch(e){kinds.forEach(k=>dirty.add(k));if(e&&e.status===400)ensureTabs().catch(()=>{});onErr(e)} // 400: a tab was removed by hand
 finally{flushing=false;saveLocal();if(!dlg.open)render();if(dirty.size&&authed())flushTimer=setTimeout(flush,online?1500:3000)}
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
  try{await findOrCreate();if(dirty.size)await flush();await load();refreshQuota();fillSizes()}catch(e){onErr(e)}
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
function normTime(v){
 if(typeof v==='number'&&v>=0){const m=Math.round((v%1)*1440)%1440;return pad(Math.floor(m/60))+':'+pad(m%60)}
 const t=String(v??'').trim().replace('：',':').match(/^(\d{1,2})[:.](\d{2})/);
 return t&&+t[1]<24&&+t[2]<60?pad(+t[1])+':'+t[2]:'';
}
function sortSched(a,b){
 if(!!a.done!==!!b.done)return a.done?1:-1;
 const x=a.date||'9999',y=b.date||'9999';
 if(x!==y)return x<y?-1:1;
 const p=a.time||'99:99',q=b.time||'99:99';
 if(p!==q)return p<q?-1:1;
 return (a.created||0)-(b.created||0);
}
// Long lists show their first few entries; the rest open with a button, so the page stays short.
const CAP={sched:8,notes:8,files:5},more={sched:false,notes:false,files:false};
const capped=(k,a)=>more[k]||a.length<=CAP[k]+2?a:a.slice(0,CAP[k]);
const moreBtn=(k,n,tag)=>n>CAP[k]+2?`<${tag} class="morew"><button type="button" class="more" data-more="${k}" aria-expanded="${more[k]}">${more[k]?`收合，只顯示前 ${CAP[k]} 項`:`顯示全部 ${n} 項（還有 ${n-CAP[k]} 項）`}</button></${tag}>`:'';
function render(){
 const td=today(),d=new Date();
 $('#today').textContent=td.replace(/-/g,'/')+'（'+WD[d.getDay()]+'）';
 const title=(S.cfg&&S.cfg.title)||'亞灣工作站';
 $('#stName').textContent=PAGE==='home'?title:PAGES[PAGE];document.title=PAGE==='home'?title:PAGES[PAGE]+'｜'+title;
 $('#crumbT').textContent=title;
 document.querySelectorAll('#secnav [data-go]').forEach(x=>{if(x.dataset.go===PAGE)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current')});
 $('#sync').textContent=online?(dirty.size?'儲存中…':'已同步 Google 試算表'):(dirty.size?'有變更未上傳':'尚未登入 Google');

 const tOpen=S.tasks.filter(x=>x.status!=='已完成'),tHot=tOpen.filter(x=>x.due&&x.due<=td).length;
 const mon=td.slice(0,7),lq=S.labor.filter(x=>(x.date||'').slice(0,7)===mon).reduce((s,x)=>s+num(x.qty),0),pNew=S.photos.filter(p=>!p.arch&&p.file&&!num(p.dl)).length;
 const pgTile=(p,d,c,hot)=>`<a class="tile pg" href="/${p}" data-go="${p}"><span class="k">工作站頁面</span><span class="n">${PAGES[p]}</span><span class="c${hot?' hot':''}">${c}</span><span class="d">${d}</span><span class="go">前往 →</span></a>`;
 const kOpen=S.todo.filter(x=>x.status!=='done'),kHot=kOpen.filter(x=>x.due&&x.due<=td).length;
 $('#launch').innerHTML=pgTile('todo','依區域分欄：待辦、進行中、完成',kOpen.length?`未完成 ${kOpen.length}${kHot?` · 到期 ${kHot}`:''}`:'尚無工作',kHot)
  +pgTile('tasks','依負責人、專案、狀態追蹤',tOpen.length?`未完成 ${tOpen.length}${tHot?` · 到期 ${tHot}`:''}`:'尚無任務',tHot)
  +pgTile('labor','每日工種、人數、扣款對象',`本月 ${Math.round(lq*100)/100} 工`)
  +pgTile('files','xlsx 存放資料夾與完整路徑',`${S.files.length} 筆`)
  +pgTile('photos','依分類、拍攝時間整理',`${S.photos.length} 張${pNew?` · 未備份 ${pNew}`:''}`)
  +SYSTEMS.map(s=>`<a class="tile" href="${s.u}" target="_blank" rel="noopener"><span class="k">${s.k}</span><span class="n">${s.n}</span><span class="d">${s.d}</span><span class="go">開啟 →</span></a>`).join('')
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
 const inToday=x=>!x.done&&x.date&&x.date<=td; // done items leave the 今天 tab; 全部 still lists them
 const shown=all.filter(x=>view==='all'?true:view==='open'?!x.done:view==='today'?inToday(x):(!x.done&&x.date&&diff(x.date,td)<=7));
 $('#sched').innerHTML=shown.length?capped('sched',shown).map(x=>{const di=dueInfo(x.date,x.done);return `<li class="${x.done?'done':''}">
   <button class="ck" data-ck="${esc(x.id)}" type="button" aria-label="${x.done?'標為未完成':'標為完成'}：${esc(x.title)}"></button>
   <button class="tt" data-ed="sched" data-id="${esc(x.id)}" type="button">${esc(x.title)}</button>
   ${(di||x.time||x.who||x.memo)?`<div class="mt">${di?`<span class="due ${di.c}">${esc(di.s)}${x.time?' '+esc(x.time):''}</span>`:x.time?`<span class="due">${esc(x.time)}</span>`:''}${x.who?`<span>${esc(x.who)}</span>`:''}${x.memo?`<span>${esc(x.memo)}</span>`:''}</div>`:''}
  </li>`}).join('')+moreBtn('sched',shown.length,'li'):`<li class="empty">${S.sched.length?(view==='today'?'今天沒有待辦的記錄':'這個範圍沒有記錄'):'尚無記錄。隨手記下當下要追的事，日期到了會標示今天或逾期。'}</li>`;
 const open=all.filter(x=>!x.done),late=open.filter(x=>x.date&&x.date<td).length,dueT=open.filter(x=>x.date===td).length;
 $('#scSum').textContent=S.sched.length?`未完成 ${open.length}${dueT?` · 今天 ${dueT}`:''}${late?` · 逾期 ${late}`:''}`:'';
 for(const b of $('#views').children)if(b.dataset.v==='today')b.textContent=dueT+late?`今天 ${dueT+late}`:'今天';
 $('#nSc').textContent=dueT+late?String(dueT+late):'';

 const nt=S.notes.slice().sort((a,b)=>(!!b.pin-!!a.pin)||((b.updated||0)-(a.updated||0)));
 const ncs=sortedNcats(),orphan=x=>!ncatById(x.cat),nOrph=nt.filter(orphan).length;
 if(nfilter!=='all'&&nfilter!=='none'&&!ncatById(nfilter))nfilter='all';
 if(nfilter==='none'&&!nOrph)nfilter='all';
 const chip=(v,label,n)=>`<button type="button" data-nf="${esc(v)}" aria-pressed="${nfilter===v}">${esc(label)}<small>${n}</small></button>`;
 $('#ntabs').innerHTML=chip('all','全部',nt.length)+ncs.map(c=>chip(c.id,c.name,nt.filter(x=>x.cat===c.id).length)).join('')+(nOrph?chip('none','未分類',nOrph):'')+`<button type="button" class="padd" data-add="ncats">＋ 分類</button>`;
 const cur=ncatById(nfilter);
 $('#ncHead').innerHTML=cur?`<b>${esc(cur.name)}</b><button type="button" data-ed="ncats" data-id="${esc(cur.id)}">改名 / 刪除分類</button>`:'';
 $('#ncHead').hidden=!cur;
 const ntShown=nt.filter(x=>nfilter==='all'||(nfilter==='none'?orphan(x):x.cat===nfilter));
 $('#notes').innerHTML=ntShown.length?capped('notes',ntShown).map(x=>`<div class="nt ${x.pin?'pin':''}">${nfilter==='all'&&ncatById(x.cat)?`<span class="ntag">${esc(ncatById(x.cat).name)}</span>`:''}<button class="tt" data-ed="notes" data-id="${esc(x.id)}" type="button">${esc(x.title)}</button>${x.body?`<p>${esc(x.body)}</p>`:''}${okUrl(x.url)?`<a href="${esc(x.url)}" target="_blank" rel="noopener">參考連結 →</a>`:''}</div>`).join('')+moreBtn('notes',ntShown.length,'div'):nt.length?'<p class="empty">這個分類還沒有備註。</p>':'<p class="empty">尚無備註。可記規範條文、聯絡窗口、會議結論或圖說版次。</p>';
 $('#ntSum').textContent=nt.length?nt.length+' 則':'';

 const lowest=st.filter(x=>num(x.total)&&num(x.done)<num(x.total)).sort((a,b)=>num(a.done)/num(a.total)-num(b.done)/num(b.total))[0];
 const parts=[];
 if(late)parts.push(`<strong>${late} 件記錄已逾期</strong>`);
 if(dueT)parts.push(`今天有 ${dueT} 件事項`);
 if(!late&&!dueT&&open.length)parts.push(`未完成記錄 ${open.length} 件，今天無到期`);
 const kLate=S.todo.filter(x=>x.status!=='done'&&x.due&&x.due<td).length;if(kLate)parts.push(`<strong>待辦看板逾期 ${kLate} 件</strong>`);
 const tLate=S.tasks.filter(x=>x.status!=='已完成'&&x.due&&x.due<td).length;if(tLate)parts.push(`<strong>專案任務逾期 ${tLate} 件</strong>`);
 if(lowest)parts.push(`進度最落後：${esc(lowest.name)}（${num(lowest.done)} / ${num(lowest.total)}）`);
 $('#lead').innerHTML=parts.length?parts.join('；')+'。':'從上方入口進入各系統，或在下方記錄現況、當下記錄與備註。';

 renderTodo();
 renderTasks();
 renderLabor();
 renderFiles();
 renderPhotos();
 renderRemind();
}

// ---------- 專案任務 ----------
// One row per task: project, task, planned dates, due date, priority, people (several, 、-separated),
// status. Grouped by person (a task with two people shows under both), by project or by status;
// completed tasks hidden by default. A strip on top lists tasks due within 3 days or overdue.
let tby=lsGet(LS+'.tby')||'people',tq=lsGet(LS+'.tq')||'',thide=lsGet(LS+'.thide')!=='0',tpreset={};
const topen=new Map(),tmore=new Set(),TCAP=8;
const tDone=x=>x.status==='已完成';
const allParties=()=>[...new Set([...DEF_PARTIES,...S.labor.flatMap(x=>splitP(x.party))])];
const allPeople=()=>[...new Set(S.tasks.flatMap(x=>splitP(x.people)))].sort((a,b)=>a.localeCompare(b,'zh-Hant'));
const NOP='無負責人',NOPJ='未指定專案';
const tKeys=x=>tby==='people'?(splitP(x.people).length?splitP(x.people):[NOP]):tby==='proj'?[x.proj||NOPJ]:[x.status||'待處理'];
const chipC=s=>'c'+(parseInt(hashStr(String(s)).slice(0,5),36)%6);
const dShort=d=>{if(!isDate(d))return '';const[y,m,dd]=d.split('-');return (y===today().slice(0,4)?'':y+'/')+(+m)+'/'+(+dd)};
const dueCls=x=>{if(!x.due||tDone(x))return '';const n=diff(x.due,today());return n<0?'late':n===0?'today':n<=3?'soon':''};
const stIdx=s=>{const i=TSTAT.indexOf(s);return i<0?0:i};
function sortTask(a,b){
 if(tDone(a)!==tDone(b))return tDone(a)?1:-1;
 const x=a.due||'9999',y=b.due||'9999';if(x!==y)return x<y?-1:1;
 const p=a.start||'9999',q=b.start||'9999';if(p!==q)return p<q?-1:1;
 return (a.created||0)-(b.created||0);
}
function renderTasks(){
 const td=today(),all=S.tasks.slice().sort(sortTask);
 for(const b of $('#tBy').children)b.setAttribute('aria-pressed',b.dataset.tby===tby);
 $('#tHide').checked=thide;
 if($('#tQ')!==document.activeElement)$('#tQ').value=tq;
 const open=all.filter(x=>!tDone(x)),late=open.filter(x=>x.due&&x.due<td).length,dueT=open.filter(x=>x.due===td).length;
 $('#tSum').textContent=all.length?`未完成 ${open.length}${dueT?` · 今天截止 ${dueT}`:''}${late?` · 逾期 ${late}`:''}`:'';
 $('#nTk').textContent=late+dueT?String(late+dueT):'';
 // due strip
 const soon=open.filter(x=>x.due&&diff(x.due,td)<=3);
 $('#tDue').hidden=!soon.length;
 $('#tDue').innerHTML=soon.length?`<b>到期提醒</b><ul>${soon.slice(0,6).map(x=>{const n=diff(x.due,td),c=dueCls(x);return `<li><button type="button" data-ed="tasks" data-id="${esc(x.id)}"><span class="due ${c}">${dShort(x.due)}（${WD[parse(x.due).getDay()]}）${n<0?` 逾期 ${-n} 天`:n===0?' 今天':n===1?' 明天':` ${n} 天後`}</span> <span class="tdn">${esc(x.title)}</span>${x.proj?` <small>${esc(x.proj)}</small>`:''}${x.people?` <small>· ${esc(x.people)}</small>`:''}</button></li>`}).join('')}</ul>${soon.length>6?`<small>另有 ${soon.length-6} 項</small>`:''}`:'';
 // groups
 const q=tq.trim().toLowerCase();
 const match=x=>!q||[x.title,x.proj,x.people,x.status,x.memo].some(v=>String(v||'').toLowerCase().includes(q));
 const groups=new Map();
 for(const x of all)for(const k of tKeys(x)){if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x)}
 let keys=[...groups.keys()];
 if(tby==='status')keys.sort((a,b)=>stIdx(a)-stIdx(b));
 else{const none=tby==='people'?NOP:NOPJ;keys.sort((a,b)=>(a===none)-(b===none)||a.localeCompare(b,'zh-Hant'))}
 const vis=keys.map(k=>({k,items:groups.get(k),shown:groups.get(k).filter(x=>match(x)&&(!thide||!tDone(x)))})).filter(g=>g.shown.length); // a group whose tasks are all hidden (done, or not matching the search) is left out
 const hot=g=>g.shown.some(x=>dueCls(x)==='late'||dueCls(x)==='today');
 const anyHot=vis.some(hot);
 const isOpen=(g,i)=>topen.has(g.k)?topen.get(g.k):q?true:anyHot?hot(g):i===0;
 if(!all.length){$('#tList').innerHTML='<p class="empty">尚無專案任務。按「＋ 新增任務」，填所屬專案、任務名稱、截止日期與負責人；可依負責人、專案或狀態分組查看。</p>';return}
 if(!vis.length){$('#tList').innerHTML=`<p class="empty">${q?'找不到符合的任務。':'沒有未完成的任務。'}</p>`;return}
 const head=`<div class="tr th" aria-hidden="true"><span>所屬專案</span><span>任務名稱</span><span>預計執行日期</span><span>截止（交件）日期</span><span>優先級</span><span>負責人</span><span>任務狀態</span></div>`;
 $('#tList').innerHTML=vis.map((g,i)=>{
  const o=isOpen(g,i),done=g.items.filter(tDone).length,pct=Math.round(done/g.items.length*100);
  const gl=g.shown.filter(x=>dueCls(x)==='late').length;
  const label=tby==='status'?`<span class="tst s${stIdx(g.k)}">${esc(g.k)}</span>`:(g.k===NOP||g.k===NOPJ)?`<span>${esc(g.k)}</span>`:`<span class="chip ${tby==='people'?chipC(g.k):'cp'}">${esc(g.k)}</span>`;
  const rows=tmore.has(g.k)||g.shown.length<=TCAP+2?g.shown:g.shown.slice(0,TCAP);
  return `<div class="tg"><div class="tgh"><button type="button" class="lsum" data-tg="${esc(g.k)}" aria-expanded="${o}">${label}<small>${tby==='status'?'':pct+'% · '}${g.shown.length} 項${gl?` · <b class="tl">逾期 ${gl}</b>`:''}</small></button><button type="button" class="ladd" data-tadd="${esc(g.k)}" aria-label="在 ${esc(g.k)} 新增任務">＋ 新增</button></div>${o?(head+rows.map(x=>{const c=dueCls(x);return `<div class="tr${tDone(x)?' tdone':''}">
   <span class="tp">${esc(x.proj||'')}</span>
   <button type="button" class="tt" data-ed="tasks" data-id="${esc(x.id)}">${esc(x.title)}</button>
   <span class="td1" data-l="預計">${x.start?esc(dShort(x.start)+(x.end&&x.end!==x.start?' → '+dShort(x.end):'')):''}</span>
   <span class="td2 due ${c}" data-l="截止">${x.due?esc(dShort(x.due))+(c==='late'?` 逾期 ${-diff(x.due,td)} 天`:c==='today'?' 今天':''):''}</span>
   <span class="tpr p${x.prio==='高'?'h':x.prio==='低'?'l':'m'}">${esc(x.prio||'')}</span>
   <span class="tpe">${splitP(x.people).map(p=>`<span class="chip ${chipC(p)}">${esc(p)}</span>`).join('')}</span>
   <select class="tst s${stIdx(x.status)}" data-tst="${esc(x.id)}" aria-label="任務狀態：${esc(x.title)}">${[...new Set([...TSTAT,x.status||'待處理'])].map(s=>`<option ${s===(x.status||'待處理')?'selected':''}>${esc(s)}</option>`).join('')}</select>
  </div>`}).join('')+(g.shown.length>TCAP+2?`<div class="morew"><button type="button" class="more" data-tmore="${esc(g.k)}" aria-expanded="${tmore.has(g.k)}">${tmore.has(g.k)?`收合，只顯示前 ${TCAP} 項`:`顯示全部 ${g.shown.length} 項（還有 ${g.shown.length-TCAP} 項）`}</button></div>`:'')):''}</div>`;
 }).join('')+'<p class="lhint">點組名可展開或收起；狀態可直接在右側切換，點任務名稱可編輯。</p>';
}
$('#tQ').addEventListener('input',e=>{tq=e.target.value;tmore.clear();lsSet(LS+'.tq',tq);renderTasks()});
$('#tHide').addEventListener('change',e=>{thide=e.target.checked;lsSet(LS+'.thide',thide?'1':'0');renderTasks()});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-tby]');if(b){tby=b.dataset.tby;lsSet(LS+'.tby',tby);topen.clear();tmore.clear();renderTasks();return}
 const g=e.target.closest('[data-tg]');if(g){const k=g.dataset.tg;topen.set(k,g.getAttribute('aria-expanded')!=='true');renderTasks();[...document.querySelectorAll('[data-tg]')].find(x=>x.dataset.tg===k)?.focus();return}
 const m=e.target.closest('[data-tmore]');if(m){const k=m.dataset.tmore;if(tmore.has(k))tmore.delete(k);else tmore.add(k);renderTasks();return}
 const a=e.target.closest('[data-tadd]');if(a){const k=a.dataset.tadd;tpreset=tby==='people'?(k===NOP?{}:{people:k}):tby==='proj'?(k===NOPJ?{}:{proj:k}):{status:k};openDlg('tasks');return}
});
document.addEventListener('change',e=>{
 const s=e.target.closest('[data-tst]');if(!s)return;
 const it=S.tasks.find(x=>x.id===s.dataset.tst);if(!it||it.status===s.value)return;
 const prev=it.status;S.tasks=S.tasks.map(x=>x.id===it.id?{...x,status:s.value,updated:Date.now()}:x);mark('tasks');render();
 if(s.value==='已完成'){lastDel={tst:it.id,prev};toast('已完成「'+it.title+'」'+(thide?'，已從清單隱藏':''),true)}
});
// after saving, open the groups the task belongs to
const showTask=x=>{for(const k of tKeys(x))topen.set(k,true)};

// ---------- 待辦看板 ----------
// Moved in from the former 待辦看板 page: site zones as swimlanes, each with 待辦 / 進行中 / 完成 columns,
// due dates, tags, priority and repeat rules; finishing a repeating card schedules the next one.
const KCOLS=[{k:'todo',n:'待辦'},{k:'doing',n:'進行中'},{k:'done',n:'完成'}];
// 區域：要增減或改名，改這裡（k 是存在試算表的代碼，已使用的 k 勿更動）
const KAREAS=[{k:'north',n:'景觀北側',c:'#2e6f8e'},{k:'east',n:'景觀東側',c:'#c26a00'},{k:'court',n:'景觀中庭',c:'#1f8a5b'},{k:'west',n:'景觀西側',c:'#7a4fbf'}];
const KNONE={k:'none',n:'未分區',c:'#8a96a0'},KALL={k:'all',n:'全部區域',c:'var(--rule)'};
const KPAL=['#2e6f8e','#c8371e','#7a4fbf','#1f8a5b','#c26a00','#b0306b','#3d5bd9','#6b7a1f'];
const KWD=[...WD];
const kArea=t=>KAREAS.some(a=>a.k===t.area)?t.area:'none';
const kAreaName=k=>(KAREAS.find(a=>a.k===k)||KNONE).n;
const kTags=v=>Array.isArray(v)?v.map(String):[...new Set(String(v||'').split(/[,，、#]/).map(s=>s.trim()).filter(Boolean))];
const addD=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return fmt(d)};
const addM=(s,n,dom)=>{const d=parse(s);const y=d.getFullYear(),m=d.getMonth()+n;const last=new Date(y,m+1,0).getDate();return fmt(new Date(y,m,Math.min(dom||d.getDate(),last)))};
function nextDue(t,doneDay){
 const r=t.rec||{type:'none'};
 const base=(r.fromDone||!t.due)?doneDay:t.due;
 const ev=Math.max(1,+r.every||1);
 switch(r.type){
  case 'daily':return addD(base,1);
  case 'interval':return addD(base,ev);
  case 'weekdays':{let d=addD(base,1);while([0,6].includes(parse(d).getDay()))d=addD(d,1);return d}
  case 'weekly':{
   const days=(r.days&&r.days.length)?r.days:[parse(t.due||base).getDay()];
   const bw=parse(base).getDay();let d=addD(base,1);
   for(let i=0;i<7;i++){if(days.includes(parse(d).getDay()))break;d=addD(d,1)}
   if(ev>1&&parse(d).getDay()<=bw)d=addD(d,(ev-1)*7);
   return d}
  case 'monthly':return addM(base,ev,r.dom);
  case 'yearly':return addM(base,12,r.dom);
 }
 return null;
}
function recText(r){
 if(!r||!r.type||r.type==='none')return '';
 const ev=+r.every||1;
 return {daily:'每天',weekdays:'工作日',interval:`每 ${ev} 天`,
  weekly:(ev>1?`每 ${ev} 週`:'每週')+((r.days&&r.days.length)?' '+r.days.slice().sort().map(d=>KWD[d]).join('、'):''),
  monthly:(ev>1?`每 ${ev} 個月`:'每月')+(r.dom?` ${r.dom} 日`:''),yearly:'每年'}[r.type]||'';
}
const tagColor=name=>{let h=0;for(const c of name)h=(h*31+c.codePointAt(0))>>>0;return KPAL[h%KPAL.length]};
let kview=lsGet(LS+'.kv')||'all',kq='',ktag=new Set(),karea=lsGet(LS+'.ka')||'all',kfold=new Set(),kundo=[],kedit=null;
try{kfold=new Set(JSON.parse(lsGet(LS+'.kf')||'[]'))}catch(_){}
const kValid=k=>k==='all'||k==='none'||KAREAS.some(a=>a.k===k);
function kSnap(label){kundo.push({label,data:JSON.parse(JSON.stringify(S.todo))});if(kundo.length>30)kundo.shift()}
function kUndo(){
 const u=kundo.pop();if(!u){toast('沒有可復原的動作',false);return}
 const cur=new Map(S.todo.map(t=>[t.id,t])),keep=new Set(u.data.map(t=>t.id)),now=Date.now();
 for(const id of cur.keys())if(!keep.has(id))markGone('todo',id);
 // restored rows get a fresh time, so the sheet copy written since does not win the merge
 S.todo=u.data.map(t=>{unGone('todo',t.id);return JSON.stringify(cur.get(t.id))===JSON.stringify(t)?t:{...t,updated:now}});
 mark('todo');render();toast('已復原：'+u.label,false);
}
function kUpsert(t,label){kSnap(label);const i=S.todo.findIndex(x=>x.id===t.id);if(i<0)S.todo.push(t);else S.todo[i]=t;mark('todo');render()}
function kUndoToast(s){lastDel={kb:1};toast(s,true)}
function kSetStatus(id,st,ar){
 const t=S.todo.find(x=>x.id===id);if(!t)return;
 const moveA=ar!==undefined&&kArea(t)!==ar;
 if(t.status===st&&!moveA)return;
 kSnap(st==='done'&&t.status!=='done'?'完成工作':moveA?'移到'+kAreaName(ar):'移動工作');
 const was=t.status,now=Date.now(),n={...t,status:st,updated:now};
 if(moveA)n.area=ar==='none'?'':ar;
 if(st===was){S.todo=S.todo.map(x=>x.id===id?n:x);mark('todo');render();kUndoToast('已移到「'+kAreaName(ar)+'」');return}
 n.doneAt=st==='done'?today():null;
 let spawned=null;
 if(st==='done'&&was!=='done'&&t.rec&&t.rec.type!=='none'&&!t.spawned){
  const nd=nextDue(t,today());
  if(nd){spawned={...n,id:uid(),status:'todo',due:nd,doneAt:null,spawned:false,edited:false,created:now,updated:now};n.spawned=spawned.id}
 }
 if(st!=='done'&&n.spawned){ // reopening: drop the untouched next occurrence
  const s=S.todo.find(x=>x.id===n.spawned);
  if(s&&s.status==='todo'&&!s.edited){S.todo=S.todo.filter(x=>x.id!==s.id);markGone('todo',s.id)}
  n.spawned=false;
 }
 S.todo=S.todo.map(x=>x.id===id?n:x);if(spawned)S.todo.push(spawned);
 mark('todo');render();
 if(spawned)kUndoToast(`已完成，下一次：${spawned.due}（${recText(t.rec)}）`);
 else if(st==='done')kUndoToast('已完成「'+t.title+'」');
 else if(moveA)kUndoToast('已移到「'+kAreaName(ar)+'」');
}
function kDel(id){kSnap('刪除工作');const t=S.todo.find(x=>x.id===id);S.todo=S.todo.filter(x=>x.id!==id);markGone('todo',id);mark('todo');render();kUndoToast('已刪除「'+(t?t.title:'')+'」')}
function kDue(t){
 if(!t.due)return null;
 const d=diff(t.due,today());
 if(t.status==='done')return{c:'',s:t.due.slice(5).replace('-','/')};
 if(d<0)return{c:'late',s:`逾期 ${-d} 天`};
 if(d===0)return{c:'today',s:'今天'};
 if(d===1)return{c:'',s:'明天'};
 if(d<7)return{c:'',s:`週${KWD[parse(t.due).getDay()]} · ${d} 天後`};
 return{c:'',s:t.due.slice(5).replace('-','/')};
}
function kMatch(t){
 if(ktag.size&&!(t.tags||[]).some(g=>ktag.has(g)))return false;
 if(kq){const s=(t.title+' '+(t.notes||'')+' '+(t.tags||[]).join(' ')).toLowerCase();if(!s.includes(kq))return false}
 if(kview!=='all'){
  if(t.status==='done'&&kview!=='today')return false;
  if(!t.due)return false;const d=diff(t.due,today());
  if(kview==='today'&&!(t.status==='done'?t.doneAt===today():d<=0))return false;
  if(kview==='week'&&d>7)return false;
  if(kview==='late'&&d>=0)return false;
 }
 return true;
}
function kSort(a,b){
 if(a.status==='done'&&b.status==='done')return (b.updated||0)-(a.updated||0);
 const x=a.due||'9999',y=b.due||'9999';if(x!==y)return x<y?-1:1;
 if((b.pri||0)!==(a.pri||0))return (b.pri||0)-(a.pri||0);
 return (a.created||0)-(b.created||0);
}
function kCard(t){
 const di=kDue(t),r=recText(t.rec),idx=KCOLS.findIndex(c=>c.k===t.status);
 return `<article class="kb-card${t.status==='done'?' done':''}${t.pri?' pri':''}" draggable="true" data-kid="${esc(t.id)}">
  <div class="kb-r1"><button type="button" class="kb-ck" data-ka="ck" aria-label="${t.status==='done'?'標為未完成':'標為完成'}：${esc(t.title)}"></button><button type="button" class="kb-t" data-ka="ed">${esc(t.title)}</button></div>
  ${t.notes?`<div class="kb-n">${esc(t.notes)}</div>`:''}
  ${(di||r||(t.tags||[]).length)?`<div class="kb-meta">${di?`<span class="kb-due ${di.c}">${esc(di.s)}</span>`:''}${r?`<span class="kb-rec">↻ ${esc(r)}</span>`:''}${(t.tags||[]).map(g=>`<span class="kb-tg" style="--c:${tagColor(g)}">#${esc(g)}</span>`).join('')}</div>`:''}
  <div class="kb-mv">${idx>0?`<button type="button" data-ka="l">← ${KCOLS[idx-1].n}</button>`:''}${idx<2?`<button type="button" data-ka="r">${KCOLS[idx+1].n} →</button>`:''}</div>
 </article>`;
}
function kStat(list){const td=today(),open=list.filter(t=>t.status!=='done');return {open:open.length,late:open.filter(t=>t.due&&t.due<td).length,done:list.length-open.length,total:list.length}}
function kColHTML(c,a,lt){
 const items=lt.filter(t=>t.status===c.k&&kMatch(t)).sort(kSort),total=lt.filter(t=>t.status===c.k).length;
 return `<section class="kb-col" data-kcol="${c.k}" data-karea="${a.k}"><h4>${c.n}<small>${items.length===total?total:items.length+' / '+total}</small></h4>
  <div class="kb-list">${items.map(kCard).join('')||`<div class="kb-empty">${total?'沒有符合篩選的工作':'拖曳卡片到這裡'}</div>`}
  ${c.k!=='done'?`<button type="button" class="kb-add" data-ka="new" data-kcol="${c.k}" data-karea="${a.k}">＋ 新增到「${c.n}」</button>`:''}</div></section>`;
}
function kLane(a){
 const lt=S.todo.filter(t=>kArea(t)===a.k),s=kStat(lt),fold=karea==='all'&&(kfold.has(a.k)||(!lt.length&&!kfold.has('+'+a.k))); // a zone with no cards starts folded
 return `<section class="kb-lane${fold?' kb-fold':''}" style="--c:${a.c}">
  <div class="kb-lh"><h3><i class="kb-dot"></i>${esc(a.n)}</h3><span class="kb-sum">未完成 ${s.open}${s.late?` · <span class="kb-late">逾期 ${s.late}</span>`:''} · 完成 ${s.done}/${s.total}</span><span class="kb-sp"></span>
  <button type="button" class="kb-lb" data-ka="new" data-kcol="todo" data-karea="${a.k}">＋ 新增</button>${karea==='all'?`<button type="button" class="kb-lb" data-ka="fold" data-karea="${a.k}" aria-expanded="${!fold}">${fold?'展開':'收合'}</button>`:''}</div>
  <div class="kb-cols">${KCOLS.map(c=>kColHTML(c,a,lt)).join('')}</div></section>`;
}
function renderTodo(){
 const td=today(),all=S.todo;
 if(!kValid(karea)||(karea==='none'&&!all.some(t=>kArea(t)==='none')))karea='all';
 const scope=karea==='all'?all:all.filter(t=>kArea(t)===karea);
 const open=scope.filter(t=>t.status!=='done'),late=open.filter(t=>t.due&&t.due<td).length,dueT=open.filter(t=>t.due===td).length;
 const wk=open.filter(t=>t.due&&diff(t.due,td)>=0&&diff(t.due,td)<=7).length,doneT=scope.filter(t=>t.status==='done'&&t.doneAt===td).length;
 const aOpen=all.filter(t=>t.status!=='done'),aLate=aOpen.filter(t=>t.due&&t.due<td).length,aToday=aOpen.filter(t=>t.due===td).length;
 $('#nKb').textContent=aLate+aToday?String(aLate+aToday):'';
 $('#kSum').textContent=all.length?`未完成 ${aOpen.length}${aToday?` · 今天 ${aToday}`:''}${aLate?` · 逾期 ${aLate}`:''}`:'';
 for(const b of $('#kViews').children)b.setAttribute('aria-pressed',b.dataset.kv===kview);
 $('#kStats').innerHTML=all.length?[[late,'逾期',late>0],[dueT,'今天到期'],[wk,'7 天內'],[doneT,'今天完成']].map(([n,l,h])=>`<div class="kb-stat${h?' hot':''}"><b>${n}</b><span>${l}</span></div>`).join(''):'';
 const pre=karea==='all'?'':kAreaName(karea)+'：';
 $('#kLead').textContent=!all.length?'':pre+(late?`有 ${late} 件工作已逾期`:dueT?`今天有 ${dueT} 件工作到期`:open.length?`手上 ${open.length} 件工作，今天無到期`:scope.length?'全部完成，做得好':'尚無工作');
 const hasNone=all.some(t=>kArea(t)==='none');
 $('#kZones').innerHTML=all.length?[KALL,...KAREAS,...(hasNone?[KNONE]:[])].map(a=>{
  const s=kStat(a.k==='all'?all:all.filter(t=>kArea(t)===a.k)),pct=s.total?Math.round(s.done/s.total*100):0;
  return `<button type="button" class="kb-zone" data-kz="${a.k}" aria-pressed="${karea===a.k}" style="--c:${a.c}"><b><i class="kb-dot"></i>${esc(a.n)}</b><small>未完成 ${s.open}${s.late?` · <span class="kb-late">逾期 ${s.late}</span>`:''} · ${pct}%</small><span class="kb-pg"><i style="width:${pct}%"></i></span></button>`;
 }).join(''):'';
 const tags=[...new Set(scope.flatMap(t=>t.tags||[]))].sort((a,b)=>a.localeCompare(b,'zh-Hant'));
 for(const g of [...ktag])if(!tags.includes(g))ktag.delete(g);
 $('#kTagBar').innerHTML=tags.length?tags.map(g=>`<button type="button" class="kb-chip" style="--c:${tagColor(g)}" data-ktag="${esc(g)}" aria-pressed="${ktag.has(g)}"><i></i>${esc(g)} <span>${scope.filter(t=>t.status!=='done'&&(t.tags||[]).includes(g)).length}</span></button>`).join('')+(ktag.size?`<button type="button" class="kb-chip" data-ktag="" style="--c:var(--mute)">清除篩選</button>`:''):'';
 if(!all.length){$('#kBoard').innerHTML='<p class="empty">看板是空的。按「＋ 新增工作」，可設到期日、區域、標籤和重複（每天、工作日、每週、每月…）；完成重複工作會自動排下一次。</p>';return}
 const lanes=karea==='all'?[...KAREAS,...(hasNone?[KNONE]:[])]:[KAREAS.find(a=>a.k===karea)||KNONE];
 $('#kBoard').innerHTML=lanes.map(kLane).join('');
}
// dialog
const kdlg=$('#kdlg');
$('#kArea').innerHTML=KAREAS.map(a=>`<option value="${a.k}">${esc(a.n)}</option>`).join('')+'<option value="">未分區</option>';
$('#kWeekly').innerHTML=KWD.map((w,i)=>`<label><input type="checkbox" value="${i}" id="kwd${i}"><span>${w}</span></label>`).join('');
function kRecUI(){
 const v=$('#kRec').value;
 $('#kWeekly').hidden=v!=='weekly';
 $('#kEvery').hidden=!['interval','weekly','monthly'].includes(v);
 $('#kUnit').textContent={interval:'天',weekly:'週',monthly:'個月'}[v]||'天';
 $('#kFrom').hidden=v==='none';
}
function kOpen(t,colKey,areaKey){
 kedit=t||null;
 $('#kdlgT').textContent=t?'編輯工作':'新增工作';
 $('#kTitle').value=t?t.title:'';$('#kNotes').value=t?t.notes||'':'';$('#kDue').value=t?t.due||'':'';
 $('#kStatus').value=t?t.status:(colKey||'todo');
 $('#kTagsIn').value=t?(t.tags||[]).join(', '):[...ktag].join(', ');
 $('#kTagList').innerHTML=[...new Set(S.todo.flatMap(x=>x.tags||[]))].map(g=>`<option value="${esc(g)}">`).join('');
 const la=lsGet(LS+'.kla')||'';
 const ak=t?kArea(t):(areaKey&&areaKey!=='all'?areaKey:(karea!=='all'?karea:(KAREAS.some(a=>a.k===la)?la:KAREAS[0].k)));
 $('#kArea').value=ak==='none'?'':ak;
 $('#kPri').value=String(t?t.pri||0:0);
 const r=(t&&t.rec)||{type:'none'};
 $('#kRec').value=r.type||'none';$('#kEveryN').value=r.every||(r.type==='interval'?2:1);
 $('#kFromDone').checked=!!r.fromDone;
 KWD.forEach((_,i)=>{$('#kwd'+i).checked=(r.days||[]).includes(i)});
 $('#kDel').hidden=!t;$('#kErr').hidden=true;
 kRecUI();kdlg.showModal();$('#kTitle').focus();
}
$('#kRec').addEventListener('change',()=>{
 kRecUI();
 if($('#kRec').value==='weekly'&&!KWD.some((_,i)=>$('#kwd'+i).checked)){const d=$('#kDue').value?parse($('#kDue').value).getDay():new Date().getDay();$('#kwd'+d).checked=true}
 if($('#kRec').value!=='none'&&!$('#kDue').value)$('#kDue').value=today();
});
$('#kQd').addEventListener('click',e=>{
 const d=e.target.dataset.d;if(d===undefined)return;
 if(d==='x')$('#kDue').value='';
 else if(d==='w'){const k=(8-new Date().getDay())%7||7;$('#kDue').value=addD(today(),k)}
 else $('#kDue').value=addD(today(),+d);
});
$('#kfrm').addEventListener('submit',e=>{
 e.preventDefault();
 const title=$('#kTitle').value.trim();if(!title)return;
 const type=$('#kRec').value,due=$('#kDue').value,rec={type};
 if(type==='weekly'&&!KWD.some((_,i)=>$('#kwd'+i).checked)){$('#kErr').textContent='每週重複請至少選一天';$('#kErr').hidden=false;return}
 if(['interval','weekly','monthly'].includes(type))rec.every=Math.min(365,Math.max(1,parseInt($('#kEveryN').value)||1));
 if(type==='weekly')rec.days=KWD.map((_,i)=>i).filter(i=>$('#kwd'+i).checked);
 if(type==='monthly'||type==='yearly')rec.dom=due?parse(due).getDate():new Date().getDate();
 if(type!=='none'&&$('#kFromDone').checked)rec.fromDone=true;
 const tags=kTags($('#kTagsIn').value).slice(0,12),status=$('#kStatus').value,ar=$('#kArea').value;
 if(ar)lsSet(LS+'.kla',ar);
 const base=kedit||{id:uid(),created:Date.now(),spawned:false,doneAt:null};
 const t={...base,title,area:ar,notes:$('#kNotes').value.trim(),due,tags,pri:+$('#kPri').value,rec,updated:Date.now(),edited:!!kedit};
 const was=kedit;kdlg.close();
 if(was&&was.status!==status){t.status=was.status;kUpsert(t,'編輯工作');kSetStatus(t.id,status)}
 else{t.status=status;if(status==='done'&&!t.doneAt)t.doneAt=today();kUpsert(t,was?'編輯工作':'新增工作')}
});
$('#kCancel').addEventListener('click',()=>kdlg.close());
$('#kDel').addEventListener('click',()=>{const id=kedit&&kedit.id;kdlg.close();if(id)kDel(id)});
kdlg.addEventListener('close',()=>{kedit=null});
// events
$('#kNew').addEventListener('click',()=>kOpen(null));
$('#kQ').addEventListener('input',e=>{kq=e.target.value.trim().toLowerCase();renderTodo()});
$('#kUndo').addEventListener('click',kUndo);
$('#kClear').addEventListener('click',()=>{const d=S.todo.filter(t=>t.status==='done');if(!d.length)return toast('沒有已完成的工作',false);kSnap('清除已完成');S.todo=S.todo.filter(t=>t.status!=='done');d.forEach(t=>markGone('todo',t.id));mark('todo');render();kUndoToast(`已清除 ${d.length} 件已完成工作`)});
$('#todo').addEventListener('click',e=>{
 const v=e.target.closest('[data-kv]');if(v){kview=v.dataset.kv;lsSet(LS+'.kv',kview);renderTodo();return}
 const z=e.target.closest('[data-kz]');if(z){karea=z.dataset.kz;lsSet(LS+'.ka',karea);renderTodo();return}
 const g=e.target.closest('[data-ktag]');if(g){const k=g.dataset.ktag;if(!k)ktag.clear();else if(ktag.has(k))ktag.delete(k);else ktag.add(k);renderTodo();return}
 const b=e.target.closest('[data-ka]');if(!b)return;const a=b.dataset.ka;
 if(a==='new')return kOpen(null,b.dataset.kcol,b.dataset.karea);
 if(a==='fold'){const k=b.dataset.karea;if(b.getAttribute('aria-expanded')==='true'){kfold.add(k);kfold.delete('+'+k)}else{kfold.delete(k);kfold.add('+'+k)}lsSet(LS+'.kf',JSON.stringify([...kfold]));return renderTodo()}
 const id=b.closest('.kb-card')?.dataset.kid,t=S.todo.find(x=>x.id===id);if(!t)return;
 const idx=KCOLS.findIndex(c=>c.k===t.status);
 if(a==='ck')kSetStatus(id,t.status==='done'?'todo':'done');
 else if(a==='ed')kOpen(t);
 else if(a==='l'&&idx>0)kSetStatus(id,KCOLS[idx-1].k);
 else if(a==='r'&&idx<2)kSetStatus(id,KCOLS[idx+1].k);
});
// drag a card to another column or zone
let kDrag=null;
const kb=$('#kBoard');
kb.addEventListener('dragstart',e=>{const c=e.target.closest('.kb-card');if(!c)return;kDrag=c.dataset.kid;c.classList.add('dragging');e.dataTransfer.effectAllowed='move';try{e.dataTransfer.setData('text/plain',kDrag)}catch(_){}});
kb.addEventListener('dragend',e=>{e.target.closest('.kb-card')?.classList.remove('dragging');document.querySelectorAll('.kb-col.over').forEach(x=>x.classList.remove('over'))});
kb.addEventListener('dragover',e=>{const c=e.target.closest('.kb-col');if(!c||!kDrag)return;e.preventDefault();document.querySelectorAll('.kb-col.over').forEach(x=>x!==c&&x.classList.remove('over'));c.classList.add('over')});
kb.addEventListener('drop',e=>{const c=e.target.closest('.kb-col');if(!c||!kDrag)return;e.preventDefault();const id=kDrag;kDrag=null;c.classList.remove('over');kSetStatus(id,c.dataset.kcol,c.dataset.karea)});

// ---------- 點工紀錄 ----------
// One row per trade per day (e.g. 粗工 ×2 扣景觀). The month view groups rows by day and totals
// 工 and overtime by trade and by who pays, for 扣款 and 請款.
let lmonth=lsGet(LS+'.lm')||today().slice(0,7),lastLaborDate='';
const LCAP=7;let lopen=new Map(),lall=false; // per day: shown open or closed; show every day of the month
const fq=n=>String(Math.round(num(n)*100)/100);
function laborLine(x){return `${x.task?x.task+' ':''}${x.trade||'點工'}*${fq(x.qty)}${x.party?`（${x.party}）`:''}${num(x.ot)?`，加班 ${fq(x.ot)} 小時`:''}${x.memo?`［${x.memo}］`:''}`}
function renderLabor(){
 const [y,m]=lmonth.split('-').map(Number);
 $('#lMonth').textContent=`${y} 年 ${m} 月`;
 const rows=S.labor.filter(x=>(x.date||'').slice(0,7)===lmonth).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:(a.created||0)-(b.created||0));
 const tot=rows.reduce((a,x)=>a+num(x.qty),0),otH=rows.reduce((a,x)=>a+num(x.qty)*num(x.ot),0);
 $('#lSum').textContent=S.labor.length?`本月 ${fq(tot)} 工${otH?` · 加班 ${fq(otH)} 工時`:''}`:'';
 const days=[];for(const x of rows){const l=days[days.length-1];if(l&&l.d===x.date)l.items.push(x);else days.push({d:x.date,items:[x]})}
 days.reverse(); // newest day on top
 const newest=days[0]&&days[0].d,isOpen=d=>lopen.has(d)?lopen.get(d):d===newest;
 const vis=lall||days.length<=LCAP+1?days:days.slice(0,LCAP);
 const brief=xs=>{const m=new Map();for(const x of xs){const k=x.trade||'點工';m.set(k,(m.get(k)||0)+num(x.qty))}return [...m].map(([k,q])=>`${k}×${fq(q)}`).join('、')+(xs.some(x=>num(x.ot))?' · 有加班':'')};
 $('#lList').innerHTML=days.length?vis.map(dy=>{const o=isOpen(dy.d);return `<div class="lday"><h3><button type="button" class="lsum" data-lday="${esc(dy.d)}" aria-expanded="${o}">${dy.d.slice(5).replace('-','/')}（${WD[parse(dy.d).getDay()]}）<small>${fq(dy.items.reduce((a,x)=>a+num(x.qty),0))} 工 · ${dy.items.length} 筆</small>${o?'':`<span class="lbrief">${esc(brief(dy.items))}</span>`}</button><button type="button" class="ladd" data-ladd="${esc(dy.d)}" aria-label="${esc(dy.d)} 再加一筆">＋ 同日</button></h3>${o?`<ul>${dy.items.map(x=>`<li><button type="button" class="lrow" data-ed="labor" data-id="${esc(x.id)}"><b>${esc(x.trade||'點工')} ×${fq(x.qty)}</b>${num(x.ot)?`<span class="lot">加班 ${fq(x.ot)} 小時</span>`:''}${splitP(x.party).map(p=>`<span class="lp">${esc(p)}</span>`).join('')}${x.task?`<span class="lt">${esc(x.task)}</span>`:''}${x.memo?`<span class="lm">${esc(x.memo)}</span>`:''}</button></li>`).join('')}</ul>`:''}</div>`}).join('')
  +(days.length>LCAP+1?`<div class="morew"><button type="button" class="more" data-lall aria-expanded="${lall}">${lall?`收合，只顯示最近 ${LCAP} 天`:`顯示本月其他 ${days.length-LCAP} 天`}</button></div>`:'')
  +`<p class="lhint">新的日期在上面；點日期可展開或收起明細。</p>`
  :`<p class="empty">${y} 年 ${m} 月還沒有點工紀錄。按「＋ 新增點工」，一天有多種工種就分多筆記（例如 打石工 ×1、粗工 ×2）。</p>`;
 // a row with several 對象 is shared evenly among them, so the column still adds up to the month's total
 const group=key=>{const g=new Map();for(const x of rows){const ks=key(x),n=ks.length||1;for(const k of ks.length?ks:['（未填）']){const v=g.get(k)||{q:0,o:0};v.q+=num(x.qty)/n;v.o+=num(x.qty)*num(x.ot)/n;g.set(k,v)}}return [...g].sort((a,b)=>b[1].q-a[1].q)};
 const tbl=(title,arr)=>`<table class="ltab"><caption>${title}</caption><thead><tr><th scope="col">${title.slice(1)}</th><th scope="col">工</th><th scope="col">加班工時</th></tr></thead><tbody>${arr.map(([k,v])=>`<tr><th scope="row">${esc(k)}</th><td>${fq(v.q)}</td><td>${v.o?fq(v.o):'—'}</td></tr>`).join('')}</tbody><tfoot><tr><th scope="row">合計</th><td>${fq(tot)}</td><td>${otH?fq(otH):'—'}</td></tr></tfoot></table>`;
 $('#lStat').innerHTML=rows.length?tbl('依工種',group(x=>x.trade?[x.trade]:[]))+tbl('依對象',group(x=>splitP(x.party)))+(rows.some(x=>splitP(x.party).length>1)?'<p class="lhint">一筆有多個對象時，工數平均分攤到各對象。</p>':''):'';
 $('#lCopy').disabled=!rows.length;
}
function laborText(){
 const rows=S.labor.filter(x=>(x.date||'').slice(0,7)===lmonth).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:(a.created||0)-(b.created||0));
 const by=new Map();for(const x of rows){if(!by.has(x.date))by.set(x.date,[]);by.get(x.date).push(x)}
 return [...by].map(([d,xs])=>`${d.slice(5).replace('-','/')}(${WD[parse(d).getDay()]})：${xs.map(laborLine).join('、')}`).join('\n');
}
const shiftMonth=n=>{const [y,m]=lmonth.split('-').map(Number);const d=new Date(y,m-1+n,1);lmonth=ymOf(d);lsSet(LS+'.lm',lmonth);lopen.clear();lall=false;render()};
$('#lPrev').addEventListener('click',()=>shiftMonth(-1));
$('#lNext').addEventListener('click',()=>shiftMonth(1));
$('#lCopy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(laborText());toast('已複製本月點工文字，可貼到 LINE 或報表',false)}catch(_){toast('無法存取剪貼簿',false)}});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-ladd]');if(b){lastLaborDate=b.dataset.ladd;openDlg('labor');return}
 const t=e.target.closest('[data-lday]');if(t){const d=t.dataset.lday;lopen.set(d,t.getAttribute('aria-expanded')!=='true');render();document.querySelector(`[data-lday="${CSS.escape(d)}"]`)?.focus();return}
 if(e.target.closest('[data-lall]')){lall=!lall;render();if(!lall)$('#labor').scrollIntoView({block:'start'})}
});
// after saving a row, show its day opened, even when it is older than the latest few days
function showLaborDay(d){
 lopen.set(d,true);
 const ds=[...new Set(S.labor.filter(x=>(x.date||'').slice(0,7)===lmonth).map(x=>x.date))].sort().reverse();
 if(ds.indexOf(d)>=LCAP)lall=true;
}

// ---------- 檔案位置 ----------
// Where each spreadsheet (e.g. 數量計算表 .xlsx) lives on the PC / NAS. A web page may not open a
// local folder, so each row offers its path to copy into File Explorer's address bar.
let fq2=lsGet(LS+'.fq')||'',ftype=lsGet(LS+'.ft')||'all';
const sepOf=p=>/\\/.test(p)||!/\//.test(p)?'\\':'/';
const fullPath=x=>{const p=String(x.path||'').trim();if(!x.fname)return p;const sp=sepOf(p);return p&&!/[\\/]$/.test(p)?p+sp+x.fname:p+x.fname};
function renderFiles(){
 const all=S.files.slice().sort((a,b)=>(a.type||'').localeCompare(b.type||'','zh-Hant')||(a.name||'').localeCompare(b.name||'','zh-Hant'));
 const types=[...new Set(all.map(x=>x.type||'未分類'))];
 if(ftype!=='all'&&!types.includes(ftype))ftype='all';
 $('#fTabs').innerHTML=all.length?[['all','全部',all.length],...types.map(t=>[t,t,all.filter(x=>(x.type||'未分類')===t).length])].map(([v,l,n])=>`<button type="button" data-ft="${esc(v)}" aria-pressed="${ftype===v}">${esc(l)}<small>${n}</small></button>`).join(''):'';
 if($('#fQ')!==document.activeElement)$('#fQ').value=fq2;
 const q=fq2.trim().toLowerCase();
 const shown=all.filter(x=>(ftype==='all'||(x.type||'未分類')===ftype)&&(!q||[x.name,x.type,x.path,x.fname,x.ver,x.memo].some(v=>String(v||'').toLowerCase().includes(q))));
 $('#fSum').textContent=all.length?`${all.length} 筆`:'';
 $('#fList').innerHTML=shown.length?capped('files',shown).map(x=>`<li class="fi">
  <div class="fh"><button type="button" class="tt" data-ed="files" data-id="${esc(x.id)}">${esc(x.name)}</button>${x.type?`<span class="lp">${esc(x.type)}</span>`:''}${x.ver?`<span class="fv">${esc(x.ver)}</span>`:''}</div>
  <code class="fp">${esc(fullPath(x))}</code>
  ${x.memo?`<p class="fm">${esc(x.memo)}</p>`:''}
  <div class="fa"><button type="button" class="btn" data-fcp="${esc(x.id)}" data-w="dir">複製資料夾路徑</button>${x.fname?`<button type="button" class="btn" data-fcp="${esc(x.id)}" data-w="file">複製檔案路徑</button>`:''}${okUrl(x.url)?`<a class="btn" href="${esc(x.url)}" target="_blank" rel="noopener">開啟雲端檔案 →</a>`:''}<button type="button" class="lk" data-ed="files" data-id="${esc(x.id)}">編輯</button></div>
 </li>`).join('')+moreBtn('files',shown.length,'li'):`<li class="empty">${all.length?'找不到符合的檔案。':'尚無紀錄。按「＋ 新增檔案位置」，填檔名用途與資料夾路徑（例：D:\\亞灣\\數量計算\\景觀），以後在這裡搜尋就找得到。'}</li>`;
}
$('#fQ').addEventListener('input',e=>{fq2=e.target.value;more.files=false;lsSet(LS+'.fq',fq2);renderFiles()});
document.addEventListener('click',async e=>{
 const t=e.target.closest('[data-ft]');if(t){ftype=t.dataset.ft;more.files=false;lsSet(LS+'.ft',ftype);renderFiles();return}
 const c=e.target.closest('[data-fcp]');if(!c)return;
 const x=S.files.find(f=>f.id===c.dataset.fcp);if(!x)return;
 const v=c.dataset.w==='file'?fullPath(x):String(x.path||'').trim();
 try{await navigator.clipboard.writeText(v);toast('已複製路徑：貼到檔案總管上方的網址列，按 Enter 開啟',false)}catch(_){toast('無法存取剪貼簿，請手動選取路徑文字複製',false)}
});

// ---------- photos ----------
// Files go to Drive: <station>照片/<分類>/YYYYMMDD_HHMM_name, small previews to <station>照片/_縮圖.
// The sheet's 現場照片 tab keeps one row per photo with its taken time, note and Drive ids.
let pcat=lsGet(LS+'.pcat')||'',porder=lsGet(LS+'.porder')||'desc';
const PSTEP=matchMedia('(max-width:520px)').matches?12:24;let plimit=PSTEP; // the most recent photos of a category; earlier ones load on request
let pq=lsGet(LS+'.pq')||(lsGet(LS+'.pcompress')==='0'?'orig':'1920');
let quota=null,sizesChecked=false;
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
 $('#phQ').value=pq;
 renderQuota();
 $('#phUp').disabled=uploading||!pcat;
 $('#phUp').textContent=uploading?'上傳中…':'＋ 上傳照片';
 $('#phSum').textContent=S.photos.length?`共 ${S.photos.length} 張`:'';
 const cat=catById(pcat);
 if(!cat){$('#pgrid').innerHTML='<p class="empty">尚無分類，先按「＋ 分類」新增。</p>';return}
 const list=S.photos.filter(p=>p.cat===cat.id).sort((a,b)=>((a.taken||'')<(b.taken||'')?-1:(a.taken||'')>(b.taken||'')?1:(a.created||0)-(b.created||0)));
 const live=list.filter(p=>!p.arch),narch=list.length-live.length;
 const head=`<div class="pcat"><b>${esc(cat.name)}</b><span>${list.length} 張${live.length?' · '+mb(live.reduce((a,p)=>a+(num(p.size)||0),0)):''}${narch?` · 已封存 ${narch} 張`:''}</span><button data-ed="pcats" data-id="${esc(cat.id)}" type="button">改名 / 刪除分類</button>${live.length?`<button type="button" data-arc="${esc(cat.id)}">封存原圖…</button>`:''}${cat.folder?`<a href="https://drive.google.com/drive/folders/${encodeURIComponent(cat.folder)}" target="_blank" rel="noopener">在雲端硬碟開啟資料夾 →</a>`:''}</div>`;
 if(!list.length){$('#pgrid').innerHTML=head+`<p class="empty">這個分類還沒有照片。${authed()?'按「＋ 上傳照片」，手機可直接拍照或從相簿選。':'登入 Google 後即可上傳，手機可直接拍照或從相簿選。'}</p>`;return}
 const vis=list.slice(-plimit);if(porder==='desc')vis.reverse();
 const left=list.length-vis.length,moreP=left?`<div class="pmore"><button type="button" class="more" data-pmore>顯示較早的照片（還有 ${left} 張）</button></div>`:'';
 const days=[];for(const p of vis){const k=(p.taken||'').slice(0,10)||'未知日期';const last=days[days.length-1];if(last&&last.k===k)last.items.push(p);else days.push({k,items:[p]})}
const before=porder==='asc'?moreP:'',after=porder==='asc'?'':moreP;
 $('#pgrid').innerHTML=head+before+days.map(dy=>`<h3 class="pday">${isDate(dy.k)?dy.k.replace(/-/g,'/')+'（'+WD[parse(dy.k).getDay()]+'）':esc(dy.k)} <small>${dy.items.length} 張</small></h3><div class="pgrid">${dy.items.map(p=>{
  const u=p.thumb&&thumbs.get(p.thumb);
  const im=p.thumb?`<img data-th="${esc(p.thumb)}" ${u?`src="${esc(u)}"`:''} alt="">`:`<span class="noth">${p.arch?'無縮圖':'無縮圖，點此看原圖'}</span>`;
  const box=p.arch?`<button class="pim" type="button" data-ed="photos" data-id="${esc(p.id)}" aria-label="已封存照片 ${esc(p.taken)}，原圖在 ${esc(p.arch)}">${im}<span class="arcb">已封存</span></button>`
   :`<a class="pim" href="https://drive.google.com/file/d/${encodeURIComponent(p.file)}/view" target="_blank" rel="noopener" aria-label="開啟原圖 ${esc(p.taken)} ${esc(p.memo||p.name||'')}">${im}</a>`;
  return `<figure class="ph">${box}<figcaption><span class="pt">${esc((p.taken||'').slice(11)||'—')}</span><button class="ped" data-ed="photos" data-id="${esc(p.id)}" type="button" aria-label="編輯照片 ${esc(p.taken)}">編輯</button>${p.memo?`<span class="pm2">${esc(p.memo)}</span>`:''}${p.arch?`<span class="pm2 parc">原圖：${esc(p.arch)}</span>`:''}</figcaption></figure>`}).join('')}</div>`).join('')+after;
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
    if(img&&pq!=='orig'){const c=await toJpeg(img,Number(pq)||1920,.82);if(c&&c.size<f.size){body=c;type='image/jpeg';name=name.replace(/\.[^.]+$/,'')+'.jpg'}}
    const th=img?await toJpeg(img,480,.72):null;
    if(img&&img.close)img.close();
    const fname=taken.slice(0,10).replace(/-/g,'')+'_'+taken.slice(11,16).replace(':','')+'_'+name;
    const up=await uploadFile(body,type,fname,folder);
    let thId='';
    if(th){try{thId=(await uploadFile(th,'image/jpeg',fname.replace(/\.[^.]+$/,'')+'_縮圖.jpg',tf)).id;thumbs.set(thId,URL.createObjectURL(th))}catch(e){if(e.auth)throw e}}
    const now=Date.now();
    S.photos.push({id:uid(),cat:cat.id,taken,memo:'',name:fname,file:up.id,thumb:thId,size:body.size+(th&&thId?th.size:0),created:now,updated:now});
    mark('photos');ok++;render();
   }catch(e){if(e&&e.auth)throw e;fail++;errs.push(f.name+(e&&e.message?`（${e.message}）`:''))}
  }
 }catch(e){onErr(e);if(e&&e.auth)phMsg('Google 連線已逾時，重新連線後再上傳一次。')}
 finally{
  uploading=false;
  if(!(phNote||'').startsWith('Google'))phMsg(fail?`已上傳 ${ok} 張，${fail} 張失敗：${errs.join('、')}`:`已上傳 ${ok} 張到「${cat.name}」。`);
  render();refreshQuota();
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
$('#phOrder').addEventListener('click',()=>{porder=porder==='asc'?'desc':'asc';plimit=PSTEP;lsSet(LS+'.porder',porder);render()});
$('#phQ').addEventListener('change',e=>{pq=e.target.value;lsSet(LS+'.pq',pq)});

// ---------- storage use ----------
const mb=b=>{b=Number(b)||0;return b>=1e9?(b/1e9).toFixed(2)+' GB':b>=1e6?(b/1e6).toFixed(b>=1e8?0:1)+' MB':Math.max(b?1:0,Math.round(b/1e3))+' KB'};
async function refreshQuota(){
 if(!authed())return;
 try{const a=await g(`${ABOUT}?fields=storageQuota`);quota=a.storageQuota||null;renderQuota()}catch(e){}
}
function renderQuota(){
 const el=$('#phQuota');
 const live=S.photos.filter(p=>!p.arch),mine=live.reduce((a,p)=>a+(num(p.size)||0),0);
 const mineTxt=live.length?`工作站照片（未封存）約 ${mb(mine)}`:'';
 if(!quota||!authed()){el.hidden=!mineTxt;el.innerHTML=mineTxt?`<span>${mineTxt}</span>`:'';el.classList.remove('warn');return}
 const lim=Number(quota.limit)||0,use=Number(quota.usage)||0,tr=Number(quota.usageInDriveTrash)||0,p=lim?Math.min(100,Math.round(use/lim*100)):0;
 const warn=lim&&use/lim>=0.85;
 el.hidden=false;el.classList.toggle('warn',!!warn);
 el.innerHTML=`<span>Google 帳號空間：已用 <b>${mb(use)}</b>${lim?` / ${mb(lim)}（${p}%）`:''}</span>`
  +(lim?`<span class="qbar" aria-hidden="true"><i style="width:${p}%"></i></span>`:'')
  +`<span>雲端硬碟 ${mb(quota.usageInDrive)}${tr?`，其中垃圾桶 ${mb(tr)}`:''}${mineTxt?'；'+mineTxt:''}</span>`
  +(warn?`<span class="qwarn">空間快滿了：可封存已完成分類的原圖${tr?'，或到雲端硬碟清空垃圾桶':''}；Gmail 與 Google 相簿也共用這個空間。</span>`:'')
  +`<button type="button" id="qRefresh">重新整理</button>`;
}
// photos uploaded before sizes were recorded: ask Drive once per visit
async function fillSizes(){
 if(sizesChecked||!authed())return;sizesChecked=true;
 const need=S.photos.filter(p=>!p.arch&&p.file&&!num(p.size));
 if(!need.length)return;
 let changed=false;const q=need.slice();
 const work=async()=>{while(q.length){const p=q.shift();try{
  const a=await g(`${DRIVE}/${encodeURIComponent(p.file)}?fields=size`);
  let t=0;if(p.thumb){try{t=Number((await g(`${DRIVE}/${encodeURIComponent(p.thumb)}?fields=size`)).size)||0}catch(e){if(e.auth)throw e}}
  const sz=(Number(a.size)||0)+t;if(sz){const i=S.photos.findIndex(x=>x.id===p.id);if(i>=0){S.photos[i]={...S.photos[i],size:sz};changed=true}}
 }catch(e){if(e&&e.auth)return}}};
 await Promise.all([work(),work(),work(),work()]);
 if(changed){mark('photos');if(!dlg.open)render()}
}
document.addEventListener('click',e=>{if(e.target.closest('#qRefresh'))refreshQuota()});

// ---------- archive ----------
// 1. download the chosen originals as ZIP files (≤ 200 MB each) with a 清單.csv
// 2. after the user confirms the ZIP is stored elsewhere, remove the originals from Drive
// The thumbnail, time and note stay in the workstation; the row records where the original went.
const ZIP_PART=200e6;
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(u){let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=CRC[(c^u[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
function makeZip(entries){
 const enc=new TextEncoder(),parts=[],cd=[];let off=0;
 for(const e of entries){
  const nm=enc.encode(e.name),crc=crc32(e.data),d=e.date,len=e.data.length;
  const yr=Math.max(1980,d.getFullYear());
  const dt=((d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1))&0xFFFF,dd=(((yr-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate())&0xFFFF;
  const h=new DataView(new ArrayBuffer(30));
  h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,0,true);h.setUint16(10,dt,true);h.setUint16(12,dd,true);
  h.setUint32(14,crc,true);h.setUint32(18,len,true);h.setUint32(22,len,true);h.setUint16(26,nm.length,true);h.setUint16(28,0,true);
  parts.push(h,nm,e.data);
  const c=new DataView(new ArrayBuffer(46));
  c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(10,0,true);c.setUint16(12,dt,true);c.setUint16(14,dd,true);
  c.setUint32(16,crc,true);c.setUint32(20,len,true);c.setUint32(24,len,true);c.setUint16(28,nm.length,true);c.setUint32(38,0,true);c.setUint32(42,off,true);
  cd.push(c,nm);off+=30+nm.length+len;
 }
 const cds=cd.reduce((a,x)=>a+x.byteLength,0),end=new DataView(new ArrayBuffer(22));
 end.setUint32(0,0x06054b50,true);end.setUint16(8,entries.length,true);end.setUint16(10,entries.length,true);end.setUint32(12,cds,true);end.setUint32(16,off,true);
 return new Blob([...parts,...cd,end],{type:'application/zip'});
}
const takenDate=t=>{const m=/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/.exec(t||'');return m?new Date(+m[1],m[2]-1,+m[3],+m[4],+m[5]):new Date()};
const csvCell=v=>{v=String(v??'');return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
function saveBlob(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}

const arc=$('#arc');
let arcDone=null,arcBusy=false; // ids whose originals are in a downloaded ZIP, for the current selection
function arcSel(){
 const c=$('#arcCat').value,f=$('#arcFrom').value,t=$('#arcTo').value,nw=$('#arcNew').checked;
 return S.photos.filter(p=>(c==='*'||p.cat===c)&&(!nw||!num(p.dl)||(arcDone&&arcDone.has(p.id)))&&!p.arch&&p.file&&(!f||(p.taken||'').slice(0,10)>=f)&&(!t||(p.taken||'').slice(0,10)<=t)).sort((a,b)=>(a.taken||'')<(b.taken||'')?-1:1);
}
function arcRender(){
 const sel=arcSel(),bytes=sel.reduce((a,p)=>a+(num(p.size)||0),0),unknown=sel.filter(p=>!num(p.size)).length;
 $('#arcInfo').textContent=sel.length?`符合 ${sel.length} 張，約 ${mb(bytes)}${unknown?`（另有 ${unknown} 張大小未知）`:''}${bytes>ZIP_PART?`，會分成 ${Math.ceil(bytes/ZIP_PART)} 個 ZIP 下載`:''}。`:'這個範圍沒有未封存的照片。';
 $('#arcDl').disabled=arcBusy||!sel.length;
 const same=arcDone&&sel.length&&sel.every(p=>arcDone.has(p.id));
 const ready=arcDone&&arcDone.size&&sel.some(p=>arcDone.has(p.id));
 $('#arcStep2').hidden=!ready;
 $('#arcGo').disabled=arcBusy||!ready||!$('#arcOk').checked||!$('#arcLoc').value.trim();
 const n=ready?sel.filter(p=>arcDone.has(p.id)).length:0;
 $('#arcGo').textContent=`3. 從雲端硬碟${$('#arcHard').checked?'永久刪除':'刪除'} ${n} 張原圖`;
 if(arcDone&&!same&&ready)$('#arcNote').textContent='範圍改過了：只會刪除已下載到 ZIP 的照片。';
 else if(!$('#arcNote').dataset.keep)$('#arcNote').textContent='';
}
function openArc(catId,opt={}){
 if(!authed()||!sid){needAuth();phMsg('請先登入 Google 才能下載或封存。');return false}
 $('#arcCat').innerHTML=`<option value="*" ${catId==='*'?'selected':''}>全部分類</option>`+sortedCats().map(c=>`<option value="${esc(c.id)}" ${c.id===catId?'selected':''}>${esc(c.name)}</option>`).join('');
 $('#arcFrom').value='';$('#arcTo').value=opt.to||'';$('#arcNew').checked=!!opt.onlyNew;$('#arcLoc').value='';$('#arcOk').checked=false;$('#arcHard').checked=false;
 $('#arcProg').textContent='';$('#arcNote').textContent='';delete $('#arcNote').dataset.keep;arcDone=null;
 arc.showModal();arcRender();return true;
}
['#arcCat','#arcFrom','#arcTo','#arcNew','#arcLoc','#arcOk','#arcHard'].forEach(s=>{$(s).addEventListener('input',arcRender);$(s).addEventListener('change',arcRender)});
$('#arcCancel').addEventListener('click',()=>{if(!arcBusy)arc.close()});
arc.addEventListener('cancel',e=>{if(arcBusy)e.preventDefault()});
$('#arcDl').addEventListener('click',async()=>{
 const sel=arcSel();if(!sel.length||arcBusy)return;
 const all=$('#arcCat').value==='*',cat=all?null:catById($('#arcCat').value),cname=p=>(catById(p.cat)||{}).name||'未分類';arcBusy=true;arcDone=new Set();arcRender();
 const fails=[];let part=[],partBytes=0,partNo=0,rows=[];
 const now0=new Date(),stampNow=fmt(now0).replace(/-/g,'')+'_'+pad(now0.getHours())+pad(now0.getMinutes()); // ASCII file name: some browsers drop non-ASCII download names; the category name is the folder inside the ZIP
 const flushPart=last=>{
  if(!part.length)return;partNo++;
  const csv='\ufeff分類,拍攝時間,說明,檔名\n'+rows.map(r=>r.map(csvCell).join(',')).join('\n')+'\n';
  part.push({name:all?'清單.csv':`${cat.name}/清單.csv`,data:new TextEncoder().encode(csv),date:new Date()});
  saveBlob(makeZip(part),`photo-archive_${stampNow}${partNo>1||!last?'_'+partNo:''}.zip`);
  part=[];partBytes=0;rows=[];
 };
 try{
  const used=new Set();
  for(const [i,p] of sel.entries()){
   $('#arcProg').textContent=`下載中 ${i+1} / ${sel.length}：${p.name||p.taken}`;
   try{
    const b=await g(`${DRIVE}/${encodeURIComponent(p.file)}?alt=media`,{as:'blob'});
    const data=new Uint8Array(await b.arrayBuffer());
    if(partBytes&&partBytes+data.length>ZIP_PART)flushPart(false);
    const cn=cname(p);
    let nm=`${cn}/${p.name||p.id+'.jpg'}`,k=2;while(used.has(nm))nm=`${cn}/${k++}_${p.name||p.id+'.jpg'}`;used.add(nm);
    part.push({name:nm,data,date:takenDate(p.taken)});partBytes+=data.length;
    rows.push([cn,p.taken,p.memo,nm.slice(cn.length+1)]);
    arcDone.add(p.id);
   }catch(e){if(e&&e.auth)throw e;fails.push(p.name||p.taken)}
  }
  flushPart(true);
  if(arcDone.size){const now=Date.now();S.photos=S.photos.map(x=>arcDone.has(x.id)?{...x,dl:now,updated:now}:x);mark('photos');render()}
  $('#arcProg').textContent=`已下載 ${arcDone.size} 張，共 ${partNo} 個 ZIP 檔（檔名 photo-archive_${stampNow}…zip，裡面${all?'依分類分資料夾':`是「${cat.name}」資料夾`}）。${fails.length?`${fails.length} 張下載失敗（不會被刪除）：${fails.join('、')}。`:''}請到瀏覽器的下載資料夾確認 ZIP 檔能打開，再移到公司電腦、NAS 或外接硬碟。`;
 }catch(e){onErr(e);$('#arcProg').textContent='Google 連線中斷，請重新連線後再下載一次。';arcDone=null}
 finally{arcBusy=false;arcRender()}
});
$('#arcFrm').addEventListener('submit',async e=>{
 e.preventDefault();if(arcBusy||!arcDone)return;
 const loc=$('#arcLoc').value.trim(),hard=$('#arcHard').checked;
 const sel=arcSel().filter(p=>arcDone.has(p.id));if(!sel.length||!loc)return;
 arcBusy=true;arcRender();let ok=0,fail=0,freed=0;
 try{
  for(const [i,p] of sel.entries()){
   $('#arcProg').textContent=`刪除原圖 ${i+1} / ${sel.length}`;
   try{
    if(hard)await g(`${DRIVE}/${encodeURIComponent(p.file)}`,{method:'DELETE'});
    else await g(`${DRIVE}/${encodeURIComponent(p.file)}?fields=id`,{method:'PATCH',body:JSON.stringify({trashed:true})});
    const now=Date.now(),j=S.photos.findIndex(x=>x.id===p.id);
    if(j>=0)S.photos[j]={...S.photos[j],arch:loc,archAt:now,updated:now};
    freed+=num(p.size)||0;ok++;
   }catch(e2){if(e2&&e2.auth)throw e2;if(e2&&e2.status===404){const now=Date.now(),j=S.photos.findIndex(x=>x.id===p.id);if(j>=0)S.photos[j]={...S.photos[j],arch:loc,archAt:now,updated:now};ok++}else fail++}
  }
 }catch(e3){onErr(e3)}
 finally{
  arcBusy=false;if(ok)mark('photos');
  $('#arcNote').dataset.keep='1';
  $('#arcNote').textContent=`已封存 ${ok} 張${fail?`，${fail} 張失敗`:''}。`+(hard?`約釋放 ${mb(freed)}。`:`原圖已移到雲端硬碟垃圾桶（約 ${mb(freed)}），30 天後自動清除；要立刻釋放空間，請到雲端硬碟清空垃圾桶。`);
  $('#arcProg').textContent='';arcDone=null;render();arcRender();refreshQuota();
 }
});

// ---------- monthly download reminder ----------
// From the chosen day each month, photos taken before that month that were never downloaded
// to a ZIP are counted; a banner asks to download them until none are left or it is put off.
const remDay=()=>Math.min(28,Math.max(1,parseInt(S.cfg.remindDay,10)||1));
const ymOf=d=>d.getFullYear()+'-'+pad(d.getMonth()+1);
function remindInfo(){
 const d=new Date(),day=remDay();
 const due=d.getDate()>=day?new Date(d.getFullYear(),d.getMonth(),1):new Date(d.getFullYear(),d.getMonth()-1,1);
 const cut=fmt(due); // photos taken before the first day of the due month
 const pend=S.photos.filter(p=>!p.arch&&p.file&&!num(p.dl)&&(p.taken||'').slice(0,10)<cut);
 const allNew=S.photos.filter(p=>!p.arch&&p.file&&!num(p.dl));
 return {day,month:ymOf(due),cut,pend,allNew,bytes:pend.reduce((a,p)=>a+(num(p.size)||0),0)};
}
function renderRemind(){
 const r=remindInfo(),off=S.cfg.remindOff==='1';
 const show=!off&&r.pend.length&&S.cfg.remindSkip!==r.month&&lsGet(LS+'.rsnooze')!==today();
 const el=$('#rbar');el.hidden=!show;
 if(show){
  const [y,m]=r.cut.split('-');
  $('#rmsg').innerHTML=`<b>每月照片下載提醒</b>：${Number(y)}/${Number(m)}/1 以前拍的照片有 <b>${r.pend.length} 張</b>${r.bytes?`（約 ${mb(r.bytes)}）`:''}還沒下載備份。`;
 }
 const last=S.photos.reduce((a,p)=>Math.max(a,num(p.dl)||0),0);
 $('#phRem').innerHTML=`<span>${off?'每月下載提醒已關閉':`每月 ${r.day} 日提醒下載照片備份`}</span><span>尚未下載備份 ${r.allNew.length} 張${last?` · 上次下載 ${fmt(new Date(last)).replace(/-/g,'/')}`:''}</span>${r.allNew.length?`<button type="button" data-rem="all">下載未備份照片…</button>`:''}<button type="button" data-rem="set">提醒設定</button>`;
}
function lastDayBefore(cut){const d=parse(cut);d.setDate(d.getDate()-1);return fmt(d)}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-rem]');if(!b)return;
 const a=b.dataset.rem,r=remindInfo();
 if(a==='go'){if(openArc('*',{to:lastDayBefore(r.cut),onlyNew:true})===false)toast('請先按上方「用 Google 登入」再下載',false)}
 else if(a==='all'){if(openArc('*',{onlyNew:true})===false)toast('請先按上方「用 Google 登入」再下載',false)}
 else if(a==='later'){lsSet(LS+'.rsnooze',today());render();toast('明天再提醒你',false)}
 else if(a==='skip'){S.cfg={...S.cfg,remindSkip:r.month};mark('cfg');render();toast(`這個月不再提醒，下個月 ${r.day} 日再提醒`,false)}
 else if(a==='set')openDlg('rem');
});

// ---------- edit dialog ----------
const dlg=$('#dlg');
const dtIn=s=>(s||'').replace(' ','T');
function fieldsOf(kind,item){
 if(kind==='cfg')return [['title','名稱','text',1]];
 if(kind==='rem')return [['remindDay','每月提醒日（1～28 日）','number',1],['remindOn','開啟每月下載提醒','check']];
 if(kind==='photos'&&item&&item.arch)return [...KINDS.photos.f,['arch','原圖封存位置','text',1]];
 return KINDS[kind].f;
}
function openDlg(kind,item){
 editing={kind,item:item||null};
 const K={t:kind==='cfg'?'工作站名稱':kind==='rem'?'下載提醒':KINDS[kind].t,f:fieldsOf(kind,item)};
 $('#dlgT').textContent=kind==='cfg'?'修改工作站名稱':kind==='rem'?'每月照片下載提醒':(item?'編輯':'新增')+K.t;
 const v=kind==='rem'?{remindDay:remDay(),remindOn:S.cfg.remindOff!=='1'}:item||(kind==='cfg'?S.cfg:{});
 const pre=kind==='tasks'&&!item?{status:'待處理',...tpreset}:{};tpreset={};
 $('#fields').innerHTML=K.f.map(([k,l,t,req])=>{
  const val=v[k]??pre[k]??(kind==='sched'&&k==='date'&&!item?today():kind==='labor'&&k==='date'&&!item?(lastLaborDate||(today().slice(0,7)===lmonth?today():lmonth+'-01')):kind==='labor'&&k==='qty'&&!item?1:kind==='files'&&k==='type'&&!item?(ftype!=='all'&&ftype!=='未分類'?ftype:'數量計算表'):kind==='notes'&&k==='cat'&&!item&&ncatById(nfilter)?nfilter:'');
  if(t==='check')return `<label class="cb"><input type="checkbox" id="f_${k}" ${val?'checked':''}> ${l}</label>`;
  if(t==='textarea')return `<label>${l}<textarea class="f" id="f_${k}" maxlength="2000">${esc(val)}</textarea></label>`;
  if(t==='select'){const opts=kind==='notes'?[{id:'',name:'未分類'},...sortedNcats()]:sortedCats();return `<label>${l}<select class="f" id="f_${k}">${opts.map(c=>`<option value="${esc(c.id)}" ${c.id===(ncatById(val)||kind!=='notes'?val:'')?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label>`}
  if(t==='opts')return `<label>${l}<select class="f" id="f_${k}">${[...new Set([...OPTS[k],String(val||'')])].map(x=>`<option value="${esc(x)}" ${x===String(val||'')?'selected':''}>${esc(x||'（未設定）')}</option>`).join('')}</select></label>`;
  if(t==='people'){const cur=splitP(val),isP=k==='party',ps=[...new Set([...(isP?allParties():allPeople()),...cur])];return `<fieldset class="pp"><legend>${l}（可複選）</legend>${ps.map(p=>`<label class="cb"><input type="checkbox" name="f_pp" value="${esc(p)}" ${cur.includes(p)?'checked':''}> ${esc(p)}</label>`).join('')}<input class="f" id="f_${k}" maxlength="200" placeholder="${isP?'其他對象：輸入名稱，多個用「、」分隔':(ps.length?'其他人：':'')+'輸入姓名，多人用「、」分隔'}" autocomplete="off"></fieldset>`}
  if(t==='list'){const base=k==='trade'?DEF_TRADES:k==='type'?DEF_FTYPES:k==='proj'?[]:DEF_PARTIES,src=k==='type'?S.files:k==='proj'?S.tasks:S.labor;const seen=[...new Set([...base,...src.map(x=>x[k]).filter(Boolean)])];return `<label>${l}<input class="f" id="f_${k}" list="dl_${k}" ${req?'required':''} maxlength="100" value="${esc(val)}" autocomplete="off"><datalist id="dl_${k}">${seen.map(x=>`<option value="${esc(x)}">`).join('')}</datalist></label>`}
  if(t==='datetime')return `<label>${l}<input class="f" id="f_${k}" type="datetime-local" ${req?'required':''} value="${esc(dtIn(val))}"></label>`;
  return `<label>${l}<input class="f" id="f_${k}" type="${t==='number'?'number':t==='date'?'date':t==='time'?'time':t==='url'?'url':'text'}" ${t==='number'?'min="0" step="any" inputmode="decimal"':''} ${req?'required':''} maxlength="300" value="${esc(val)}" autocomplete="off"></label>`;
 }).join('')+(kind==='photos'&&item&&!item.arch?`<a href="https://drive.google.com/file/d/${encodeURIComponent(item.file)}/view" target="_blank" rel="noopener" style="color:var(--brick);font-weight:600">在雲端硬碟開啟原圖 →</a>`:'');
 $('#delBtn').hidden=!item||kind==='cfg'||kind==='rem';$('#delBtn').textContent=kind==='photos'?'刪除照片':kind==='pcats'||kind==='ncats'?'刪除分類':'刪除';$('#err').hidden=true;
 dlg.showModal();const first=$('#fields .f');if(first)first.focus();
}
const showErr=s=>{$('#err').textContent=s;$('#err').hidden=false};
$('#frm').addEventListener('submit',e=>{
 e.preventDefault();if(!editing)return;
 const {kind,item}=editing;
 const F=fieldsOf(kind,item);
 const o={};
 for(const[k,,t]of F){const el=$('#f_'+k);o[k]=t==='people'?splitP([...document.querySelectorAll('#fields input[name="f_pp"]:checked')].map(x=>x.value).concat(el.value).join('、')).join('、'):t==='check'?el.checked:t==='number'?num(el.value):t==='datetime'?normTaken(el.value.replace('T',' ')):el.value.trim()}
 for(const[k,,t]of F)if(t==='url'&&o[k]&&!okUrl(o[k]))return showErr('網址需以 https:// 開頭');
 if(kind==='tasks'&&o.start&&o.end&&o.end<o.start)return showErr('預計結束日期不能早於開始日期');
 if((kind==='pcats'||kind==='ncats')&&S[kind].some(c=>c.name===o.name&&(!item||c.id!==item.id)))return showErr('已有同名分類');
 dlg.close();
 if(kind==='cfg'){S.cfg={...S.cfg,title:o.title||'亞灣工作站'};mark('cfg');render();return}
 if(kind==='rem'){S.cfg={...S.cfg,remindDay:String(Math.min(28,Math.max(1,Math.round(o.remindDay)||1))),remindOff:o.remindOn?'0':'1'};mark('cfg');render();return}
 const now=Date.now();
 if((kind==='pcats'||kind==='ncats')&&!item&&!o.order)o.order=Math.max(0,...S[kind].map(c=>num(c.order)))+1;
 const n=item?{...item,...o,updated:now}:{id:uid(),created:now,updated:now,...o};
 const i=S[kind].findIndex(x=>x.id===n.id);
 if(i<0)S[kind].push(n);else S[kind][i]=n;
 mark(kind);
 if(kind==='pcats'){if(!item)pcat=n.id,lsSet(LS+'.pcat',pcat);else if(item.name!==n.name){mark('photos');renameFolder(n)}}
 if(kind==='tasks')showTask(n);
 if(kind==='labor'){lastLaborDate=n.date;if(n.date&&n.date.slice(0,7)!==lmonth){lmonth=n.date.slice(0,7);lsSet(LS+'.lm',lmonth);lopen.clear();lall=false}if(n.date)showLaborDay(n.date)}
 if(kind==='ncats'){if(!item){nfilter=n.id;lsSet(LS+'.nf',nfilter)}else if(item.name!==n.name)mark('notes')}
 if(kind==='photos'&&item&&item.cat!==n.cat&&!n.arch){const to=catById(n.cat);if(to)movePhoto(n,catById(item.cat),to)}
 render();
});
$('#cancelBtn').addEventListener('click',()=>dlg.close());
$('#delBtn').addEventListener('click',()=>{
 const {kind,item}=editing||{};if(!item)return;
 if(kind==='pcats'){const n=S.photos.filter(p=>p.cat===item.id).length;if(n)return showErr(`這個分類還有 ${n} 張照片，請先把照片改到其他分類或刪除。`)}
 dlg.close();
 let moved=[];
 if(kind==='ncats'){const now=Date.now();S.notes=S.notes.map(x=>x.cat===item.id?(moved.push(x.id),{...x,cat:'',updated:now}):x);if(moved.length)mark('notes')}
 S[kind]=S[kind].filter(x=>x.id!==item.id);markGone(kind,item.id);mark(kind);lastDel={kind,item,moved};
 if(kind==='photos')trashFiles(item,true);
 render();toast(kind==='photos'?'已刪除照片（雲端硬碟檔案移到垃圾桶）':kind==='labor'?`已刪除 ${item.date} ${item.trade}×${fq(item.qty)}`:kind==='files'?`已刪除「${item.name}」的位置紀錄`:'已刪除「'+(item.name||item.title)+'」'+(moved.length?`，${moved.length} 則備註改為未分類`:''),true);
});

// ---------- import ----------
const imp=$('#imp');
$('#importBtn').addEventListener('click',()=>{$('#impTxt').value='';$('#impErr').hidden=true;imp.showModal();$('#impTxt').focus()});
$('#impCancel').addEventListener('click',()=>imp.close());
$('#impFrm').addEventListener('submit',e=>{
 e.preventDefault();
 let v;try{v=JSON.parse($('#impTxt').value)}catch(_){$('#impErr').textContent='不是有效的 JSON';$('#impErr').hidden=false;return}
 if(Array.isArray(v))v={todo:v}; // backup copied from the former 待辦看板 page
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
   if(k==='todo'){it.title=String(it.title||'');it.tags=kTags(it.tags);it.rec=it.rec&&it.rec.type?it.rec:{type:'none'};it.status=KCOLS.some(c=>c.k===it.status)?it.status:'todo';it.pri=+it.pri?2:0}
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
$('#toastU').addEventListener('click',()=>{$('#toast').style.display='none';if(!lastDel)return;
 if(lastDel.kb){lastDel=null;kUndo();return}
 if(lastDel.tst){const{tst,prev}=lastDel;lastDel=null;S.tasks=S.tasks.map(x=>x.id===tst?{...x,status:prev,updated:Date.now()}:x);mark('tasks');render();return}
 if(lastDel.ck){const id=lastDel.ck;lastDel=null;S.sched=S.sched.map(x=>x.id===id?{...x,done:false,updated:Date.now()}:x);mark('sched');render();return}
 const{kind,item,moved}=lastDel;lastDel=null;S[kind].push(item);unGone(kind,item.id);mark(kind);if(moved&&moved.length){const now=Date.now();S.notes=S.notes.map(x=>moved.includes(x.id)?{...x,cat:item.id,updated:now}:x);mark('notes')}if(kind==='photos')trashFiles(item,false);render()});

// ---------- events ----------
document.addEventListener('click',e=>{
 const a=e.target.closest('[data-add]');if(a)return openDlg(a.dataset.add);
 const ed=e.target.closest('[data-ed]');if(ed){const it=S[ed.dataset.ed].find(x=>x.id===ed.dataset.id);if(it)openDlg(ed.dataset.ed,it);return}
 const ar=e.target.closest('[data-arc]');if(ar)return openArc(ar.dataset.arc);
 const mo=e.target.closest('[data-more]');if(mo){const k=mo.dataset.more;more[k]=!more[k];render();if(!more[k])document.getElementById(k==='sched'?'sec-sc':k==='notes'?'sec-nt':'files').scrollIntoView({block:'start'});return}
 const nf=e.target.closest('[data-nf]');if(nf){nfilter=nf.dataset.nf;more.notes=false;lsSet(LS+'.nf',nfilter);render();return}
 if(e.target.closest('[data-pmore]')){plimit+=PSTEP;render();return}
 const pc=e.target.closest('[data-pc]');if(pc){pcat=pc.dataset.pc;plimit=PSTEP;lsSet(LS+'.pcat',pcat);phMsg('');render();return}
 const pm=e.target.closest('[data-pm]');if(pm){
  const it=S.stats.find(x=>x.id===pm.dataset.id);if(!it)return;
  const t=num(it.total);let v=num(it.done)+Number(pm.dataset.pm);v=Math.max(0,t?Math.min(t,v):v);if(v===num(it.done))return;
  const n={...it,done:v,updated:Date.now()};S.stats=S.stats.map(x=>x.id===n.id?n:x);mark('stats');render();
  document.querySelector(`[data-pm="${pm.dataset.pm}"][data-id="${CSS.escape(n.id)}"]`)?.focus();return}
 const ck=e.target.closest('[data-ck]');if(ck){
  const it=S.sched.find(x=>x.id===ck.dataset.ck);if(!it)return;
  const n={...it,done:!it.done,updated:Date.now()};S.sched=S.sched.map(x=>x.id===n.id?n:x);mark('sched');render();
  if(n.done){lastDel={ck:n.id};toast('已完成「'+n.title+'」'+(view==='today'?'，已移出今天':''),true)}return}
});
$('#views').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;view=b.dataset.v;more.sched=false;lsSet(LS+'.view',view);render()});
$('#renameBtn').addEventListener('click',()=>openDlg('cfg',S.cfg));
$('#copyBtn').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(JSON.stringify({stats:S.stats,sched:S.sched,notes:S.notes,ncats:S.ncats,links:S.links,pcats:S.pcats,photos:S.photos,labor:S.labor,files:S.files,tasks:S.tasks,todo:S.todo,cfg:{title:S.cfg.title}},null,1));toast('已複製 JSON 備份',false)}catch(_){toast('無法存取剪貼簿',false)}});

// pick up edits made directly in the spreadsheet or on another device
setInterval(()=>{if(document.visibilityState==='visible'&&authed()&&!dlg.open&&!imp.open&&!kdlg.open&&!dirty.size&&!uploading)load();else if(!dlg.open)render()},60000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&authed()&&!dirty.size&&!uploading)load()});
window.addEventListener('online',()=>{if(dirty.size)flush()});

// ---------- folding & jump bar ----------
let folded=new Set();try{folded=new Set(JSON.parse(lsGet(LS+'.fold')||'[]'))}catch(_){}
function applyFold(){
 document.querySelectorAll('[data-fold]').forEach(b=>{
  const id=b.dataset.fold,f=folded.has(id)&&!PAGES[id],sec=document.getElementById(id);
  if(sec)sec.classList.toggle('folded',f);
  b.setAttribute('aria-expanded',String(!f));b.textContent=f?'展開':'收合';
  b.setAttribute('aria-label',(f?'展開':'收合')+(sec&&sec.querySelector('h2 span')?sec.querySelector('h2 span').textContent:''));
 });
}
const setFold=(id,f)=>{if(f)folded.add(id);else folded.delete(id);lsSet(LS+'.fold',JSON.stringify([...folded]));applyFold()};
document.addEventListener('click',e=>{
 const f=e.target.closest('[data-fold]');if(f){setFold(f.dataset.fold,!folded.has(f.dataset.fold));return}
 const a=e.target.closest('a[href^="#"]');if(a&&a.getAttribute('href').length>1&&folded.has(a.getAttribute('href').slice(1)))setFold(a.getAttribute('href').slice(1),false); // jumping to a folded section opens it
});
$('#toTop').addEventListener('click',()=>window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
if(location.hash&&folded.has(location.hash.slice(1)))setFold(location.hash.slice(1),false);
applyFold();

function pageOf(){const s=location.pathname.replace(/^\/+|\/+$/g,'').replace(/\.html$/,''),q=new URLSearchParams(location.search).get('p');return PAGES[s]?s:PAGES[q]?q:'home'}
function go(p,push){
 PAGE=PAGES[p]?p:'home';document.documentElement.dataset.page=PAGE;
 if(push)history.pushState(null,'',PAGE==='home'?'/':'/'+PAGE);
 render();window.scrollTo(0,0);
}
document.addEventListener('click',e=>{
 const a=e.target.closest('a[data-go]');if(!a||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return; // modified clicks open a new tab as usual
 e.preventDefault();if(dlg.open)dlg.close();if(kdlg.open)kdlg.close();go(a.dataset.go,a.dataset.go!==PAGE);
});
window.addEventListener('popstate',()=>go(pageOf(),false));
// old bookmarks such as /#photos open that page under its own address
if(PAGE!=='home'&&pageOf()!==PAGE)history.replaceState(null,'','/'+PAGE);

render();
initGis();
}
