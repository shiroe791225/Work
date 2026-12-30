{
// ---------- constants ----------
const SYSTEMS=[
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
 zones:{t:'分區',f:[['name','分區名稱','text',1],['order','排序（數字小的排前面）','number']]},
 works:{t:'工項',f:[['name','工項名稱','text',1],['zone','分區','select'],['pct','進度（%，0～100）','number'],['order','排序（數字小的排前面）','number'],['memo','備註','textarea']]},
 memo:{t:'記事',f:[['title','標題（可空白）','text'],['body','內容（清單：每行開頭打 [ ] ，完成打 [x]）','textarea'],['label','標籤','list'],['due','提醒日期','date'],['color','顏色','opts'],['pin','置頂','check'],['arch','封存','check']]},
 labor:{t:'點工紀錄',f:[['date','日期','date',1],['trade','工種','list',1],['qty','人數（工，可填 0.5）','number',1],['ot','加班時數（每人）','number'],['task','工作內容 / 地點','textarea'],['party','需求 / 扣款對象','people'],['memo','備註','text']]}
};
const LIST=['stats','sched','notes','ncats','links','pcats','photos','labor','files','tasks','zones','works','memo'];
// Sheet layout: one tab per kind, header row = Chinese labels, one item per row.
const TAB={stats:'現況統計',sched:'事項排程',notes:'參考備註',ncats:'備註分類',links:'入口連結',pcats:'照片分類',photos:'現場照片',labor:'點工紀錄',files:'檔案位置',tasks:'專案任務',zones:'進度分區',works:'進度工項',memo:'記事',cfg:'設定',sync:'同步'};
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
 zones:[['id','ID'],['name','分區名稱'],['order','排序'],['created','建立時間'],['updated','更新時間']],
 works:[['id','ID'],['zoneName','分區'],['name','工項'],['pct','進度(%)'],['order','排序'],['memo','備註'],['zone','分區ID'],['created','建立時間'],['updated','更新時間']],
 memo:[['id','ID'],['label','標籤'],['title','標題'],['body','內容'],['due','提醒日期'],['pin','置頂'],['arch','封存'],['color','顏色'],['created','建立時間'],['updated','更新時間']],
 labor:[['id','ID'],['date','日期'],['trade','工種'],['qty','人數(工)'],['ot','加班時數(每人)'],['task','工作內容/地點'],['party','需求/扣款對象'],['memo','備註'],['created','建立時間'],['updated','更新時間']]
};
const BOOL={sched:['done'],notes:['pin'],memo:['pin','arch']},NUM={stats:['done','total'],ncats:['order'],pcats:['order'],photos:['size','archAt','dl'],labor:['qty','ot'],zones:['order'],works:['pct','order']};
const DEF_TRADES=['點工','粗工','打石工','泥作','洗孔'],DEF_PARTIES=['永青','扣景觀','扣泥作','扣石材','扣水電'];
const DEF_FTYPES=['數量計算表','估驗請款','圖說','規範 / 型錄','會議紀錄'];
const DEF_NCATS=['水電工程','請款備註'];
const TSTAT=['待處理','進行中','完成待審','延遲','已完成'],OPTS={status:TSTAT,prio:['','高','中','低'],color:['','黃','綠','藍','紅','灰']};
const DATEF={sched:['date'],labor:['date'],tasks:['start','end','due'],memo:['due']};
const splitP=v=>[...new Set(String(v||'').split(/[、,，;；/\n]+/).map(s=>s.trim()).filter(Boolean))];
// 施工進度板 defaults: fixed ids, so every device starts from the same rows
const DEF_ZONES=['景觀北側','景觀中庭','景觀東側','景觀西側'];
const DEF_WORKS=[[1,'花台角鋼'],[1,'B式排水溝'],[2,'C式排水溝'],[2,'景觀座椅E'],[3,'HDPE管'],[3,'C式排水溝'],[3,'腳踏車架'],[4,'景觀座椅E'],[4,'C式集水井'],[4,'C式排水溝']];
const DEF_CATS=['景觀北側','景觀東側','景觀西側','景觀外廊','景觀中庭','5G桌交缺失'];
const SCOPE='https://www.googleapis.com/auth/drive.file';
const SHEETS='https://sheets.googleapis.com/v4/spreadsheets/';
const DRIVE='https://www.googleapis.com/drive/v3/files';
const UPLOAD='https://www.googleapis.com/upload/drive/v3/files';
const ABOUT='https://www.googleapis.com/drive/v3/about';
const LS='workstation.web.v1';
const CLIENT_ID=((window.WS_CONFIG||{}).clientId||'').trim();
// Pages: the station home (統計 / 記錄 / 備註) and one page per larger tool, each with its own address
// (/progress, /tasks, /memo, /labor, /files, /photos). Switching pages keeps this document, so the Google sign-in stays.
const PAGES={progress:'施工進度板',tasks:'專案任務',memo:'記事',labor:'點工紀錄',files:'檔案位置',photos:'現場照片'};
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
const defZones=()=>DEF_ZONES.map((name,i)=>({id:'z'+(i+1),name,order:i+1,created:i+1,updated:i+1}));
const defWorks=()=>DEF_WORKS.map(([z,name],i)=>({id:'w'+(i+1),zone:'z'+z,name,pct:0,order:i+1,memo:'',created:i+1,updated:i+1}));
let S={stats:[],sched:[],notes:[],ncats:defNcats(),links:[],pcats:defCats(),photos:[],labor:[],files:[],tasks:[],zones:defZones(),works:defWorks(),memo:[],cfg:{title:'亞灣工作站'}};
let view='open',editing=null,lastDel=null,nfilter='all';
let token=null,tokenExp=0,tokenClient=null,sid=null,online=false;
const dirty=new Set();
let gone={}; // ids deleted here and not yet written, so a merge does not bring them back
let seen={},syncAt={}; // per kind: ids the sheet held at the last load or write, and when; a seen id missing later was deleted elsewhere
let flushing=false,flushTimer=null,loading=false;

const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
try{const v=JSON.parse(lsGet(LS)||'null');if(v&&typeof v==='object'){for(const k of Object.keys(S))if(v[k])S[k]=v[k];(v.dirty||[]).filter(k=>k==='cfg'||LIST.includes(k)).forEach(k=>dirty.add(k));if(v.gone&&typeof v.gone==='object')gone=v.gone;if(v.seen&&typeof v.seen==='object')seen=v.seen;if(v.syncAt&&typeof v.syncAt==='object')syncAt=v.syncAt}}catch(e){}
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
  if(k==='zoneName')return (zoneById(it.zone)||{}).name||'';
  if(kind==='photos'&&(k==='archAt'||k==='size'||k==='dl')&&!num(it[k]))return '';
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
  if(o.zoneName!==undefined){if(!o.zone&&o.zoneName){const z=S.zones.find(z=>z.name===String(o.zoneName).trim());if(z)o.zone=z.id}delete o.zoneName} // a row typed in the sheet with only the 分區 name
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
const SYNC_KEYS=['stats','sched','notes','ncats','links','pcats','photos','labor','files','cfg','tasks','zones','works','checks','memo']; // fixed rows in 同步, so adding a tab never moves another tab's row ('checks' was the removed 施工備註; its row stays so the others keep their place)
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
const CAP={sched:8,notes:8,files:5,tdy:8},more={sched:false,notes:false,files:false,tdy:false};
const capped=(k,a)=>more[k]||a.length<=CAP[k]+2?a:a.slice(0,CAP[k]);
const moreBtn=(k,n,tag)=>n>CAP[k]+2?`<${tag} class="morew"><button type="button" class="more" data-more="${k}" aria-expanded="${more[k]}">${more[k]?`收合，只顯示前 ${CAP[k]} 項`:`顯示全部 ${n} 項（還有 ${n-CAP[k]} 項）`}</button></${tag}>`:'';
function render(){
 const td=today(),d=new Date();
 $('#today').textContent=td.replace(/-/g,'/')+'（'+WD[d.getDay()]+'）';
 const title=(S.cfg&&S.cfg.title)||'亞灣工作站';
 PAGES.progress=title.replace(/工作站$/,'')+'施工進度板';
 $('#stName').textContent=PAGE==='home'?title:PAGES[PAGE];document.title=PAGE==='home'?title:PAGES[PAGE]+'｜'+title;
 $('#crumbT').textContent=title;
 document.querySelectorAll('#secnav [data-go]').forEach(x=>{if(x.dataset.go===PAGE)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current')});
 $('#sync').textContent=online?(dirty.size?'儲存中…':'已同步 Google 試算表'):(dirty.size?'有變更未上傳':'尚未登入 Google');

 const tOpen=S.tasks.filter(x=>x.status!=='已完成'),tHot=tOpen.filter(x=>x.due&&x.due<=td).length;
 const mon=td.slice(0,7),lq=S.labor.filter(x=>(x.date||'').slice(0,7)===mon).reduce((s,x)=>s+num(x.qty),0),pNew=S.photos.filter(p=>!p.arch&&p.file&&!num(p.dl)).length;
 const pgTile=(p,d,c,hot)=>`<a class="tile pg" href="/${p}" data-go="${p}"><span class="k">工作站頁面</span><span class="n">${PAGES[p]}</span><span class="c${hot?' hot':''}">${c}</span><span class="d">${d}</span><span class="go">前往 →</span></a>`;
 $('#launch').innerHTML=pgTile('progress','各分區工項與完成進度',`工項 ${liveWorks().length} · 平均 ${avgPct(liveWorks())}%`)
  +pgTile('tasks','依負責人、專案、狀態追蹤',tOpen.length?`未完成 ${tOpen.length}${tHot?` · 到期 ${tHot}`:''}`:'尚無任務',tHot)
  +pgTile('memo','隨手記、勾選清單、標籤、提醒',`${mLive().length} 則${mDue().length?` · 提醒 ${mDue().length}`:''}`,mDue().length)
  +pgTile('labor','每日工種、人數、扣款對象',`本月 ${Math.round(lq*100)/100} 工`)
  +pgTile('files','xlsx 存放資料夾與完整路徑',`${S.files.length} 筆`)
  +pgTile('photos','依分類、拍攝時間整理',`${S.photos.length} 張${pNew?` · 未備份 ${pNew}`:''}`)
  +SYSTEMS.map(s=>`<a class="tile" href="${s.u}" target="_blank" rel="noopener"><span class="k">${s.k}</span><span class="n">${s.n}</span><span class="d">${s.d}</span><span class="go">開啟 →</span></a>`).join('')
  +S.links.slice().sort((a,b)=>(a.created||0)-(b.created||0)).map(l=>`<div class="tile own">${okUrl(l.url)?`<a href="${esc(l.url)}" target="_blank" rel="noopener" style="text-decoration:none;display:flex;flex-direction:column;gap:4px;flex:1"><span class="k">自訂入口</span><span class="n">${esc(l.name)}</span><span class="d">${esc(l.desc||'')}</span><span class="go">開啟 →</span></a>`:`<span class="n">${esc(l.name)}</span><span class="d">網址無效</span>`}<button class="x" data-ed="links" data-id="${esc(l.id)}" type="button" aria-label="編輯 ${esc(l.name)}">編輯</button></div>`).join('')
  +`<button class="tile add" data-add="links" type="button">＋ 加入其他網頁入口</button>`;

 // 今日任務 (the home column that used to hold 現況統計): open project tasks that are overdue,
 // due today, or planned to run today (start ≤ today ≤ end; a task with only a start date runs that day).
 const tdy=S.tasks.filter(x=>!tDone(x)).map(x=>{
  const s=x.start||'',e=x.end||x.start||'';
  const r=x.due&&x.due<td?0:x.due===td?1:s&&s<=td&&td<=e?2:-1;
  return {x,r};
 }).filter(o=>o.r>=0).sort((a,b)=>a.r-b.r||((a.x.due||'9999')<(b.x.due||'9999')?-1:(a.x.due||'9999')>(b.x.due||'9999')?1:0)||sortTask(a.x,b.x));
 const tdyLate=tdy.filter(o=>o.r===0).length;
 $('#stats').innerHTML=tdy.length?capped('tdy',tdy).map(({x,r})=>{
  const tag=r===0?`<span class="due late">逾期 ${-diff(x.due,td)} 天（截止 ${dShort(x.due)}）</span>`:r===1?`<span class="due today">今天截止</span>`:`<span class="due">執行中 ${esc(dShort(x.start))}${x.end&&x.end!==x.start?' → '+esc(dShort(x.end)):''}</span>`;
  return `<div class="tdy">
   <div class="r1"><button class="tt" data-ed="tasks" data-id="${esc(x.id)}" type="button">${esc(x.title)}</button><select class="tst s${stIdx(x.status)}" data-tst="${esc(x.id)}" aria-label="任務狀態：${esc(x.title)}">${[...new Set([...TSTAT,x.status||'待處理'])].map(s=>`<option ${s===(x.status||'待處理')?'selected':''}>${esc(s)}</option>`).join('')}</select></div>
   <div class="mt">${tag}${r!==1&&x.due&&r!==0?`<span>截止 ${esc(dShort(x.due))}</span>`:''}${x.proj?`<span>${esc(x.proj)}</span>`:''}${x.people?`<span>${esc(x.people)}</span>`:''}</div>
  </div>`}).join('')+moreBtn('tdy',tdy.length,'div'):`<p class="empty">${S.tasks.length?'今天沒有要執行或到期的專案任務。':'尚無專案任務。按下方「＋ 新增今日任務」，或到「專案任務」頁新增。'}</p>`;
 $('#stSum').textContent=tdy.length?`${tdy.length} 項${tdyLate?` · 逾期 ${tdyLate}`:''}`:'';
 $('#nSt').textContent=tdy.length?String(tdy.length):'';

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

 const parts=[];
 if(late)parts.push(`<strong>${late} 件記錄已逾期</strong>`);
 if(dueT)parts.push(`今天有 ${dueT} 件事項`);
 if(!late&&!dueT&&open.length)parts.push(`未完成記錄 ${open.length} 件，今天無到期`);
 const tLate=S.tasks.filter(x=>x.status!=='已完成'&&x.due&&x.due<td).length;if(tLate)parts.push(`<strong>專案任務逾期 ${tLate} 件</strong>`);
 const mD=mDue().length;if(mD)parts.push(`<strong>記事提醒 ${mD} 則到期</strong>`);
 $('#lead').innerHTML=parts.length?parts.join('；')+'。':'從上方入口進入各系統，或在下方記錄現況、當下記錄與備註。';

 renderProgress();
 renderTasks();
 renderMemo();
 renderLabor();
 renderFiles();
 renderPhotos();
 renderRemind();
}

// ---------- 施工進度板 ----------
// One card per 分區 (A, B, C…) with its 工項 and their progress in %; the top tiles show the overall and per-分區 progress.
const sortedZones=()=>S.zones.slice().sort((a,b)=>(num(a.order)-num(b.order))||((a.created||0)-(b.created||0)));
const zoneById=id=>S.zones.find(z=>z.id===id);
const liveWorks=()=>S.works.filter(w=>zoneById(w.zone)); // a 工項 whose 分區 was removed (e.g. in the sheet) is not shown or counted
const zLetter=i=>i<25?String.fromCharCode(65+i):'#';
const pctOf=w=>Math.min(100,num(w.pct));
const avgPct=a=>a.length?Math.round(a.reduce((s,w)=>s+pctOf(w),0)/a.length):0;
const sortWork=(a,b)=>(num(a.order)-num(b.order))||((a.created||0)-(b.created||0));
function renderProgress(){
 const td=today(),zs=sortedZones(),zi=new Map(zs.map((z,i)=>[z.id,i]));
 const ws=liveWorks(),w100=ws.filter(w=>pctOf(w)>=100).length,ap=avgPct(ws);
 $('#pgSum').textContent=`${zs.length} 分區 · ${ws.length} 工項`;
 const bar=p=>`<span class="pbar" aria-hidden="true"><i style="width:${p}%"></i></span>`;
 $('#pgTiles').innerHTML=`<div class="ptile"><span class="k">整體工項進度（平均）</span><span class="v">${ws.length?ap+'%':'—'}</span>${ws.length?bar(ap):''}<span class="d">${ws.length?`完成 ${w100} / ${ws.length} 項`:'尚無工項'}</span></div>`
  +`<div class="ptile"><span class="k">各分區進度</span><ul class="pzl">${zs.map((z,i)=>{const it=ws.filter(w=>w.zone===z.id);return `<li><span>${zLetter(i)} ${esc(z.name)}</span><b>${it.length?avgPct(it)+'%':'—'}</b></li>`}).join('')||'<li>尚無分區</li>'}</ul></div>`;
 // A, B, C… 分區
 const card=(letter,z,items)=>`<div class="zc"><div class="zh"><b class="zl">${letter}</b>${z?`<button class="tt" type="button" data-ed="zones" data-id="${esc(z.id)}" aria-label="改名或刪除分區 ${esc(z.name)}">${esc(z.name)}</button>`:'<span>未指定分區</span>'}<span class="zp">${items.length?avgPct(items)+'%':''}</span></div>${items.length?`<ol class="wl">${items.map(w=>{const p=pctOf(w);return `<li class="${p>=100?'wdone':''}"><button class="tt" type="button" data-ed="works" data-id="${esc(w.id)}">${esc(w.name)}</button><span class="wrow">${bar(p)}<span class="wp">${p}%</span><span class="pm"><button type="button" data-wp="-10" data-id="${esc(w.id)}" aria-label="${esc(w.name)} 進度減 10%">−</button><button type="button" data-wp="10" data-id="${esc(w.id)}" aria-label="${esc(w.name)} 進度加 10%">＋</button></span></span>${w.memo?`<span class="wm">${esc(w.memo)}</span>`:''}</li>`}).join('')}</ol>`:'<p class="empty">尚無工項。</p>'}${z?`<button class="addb" type="button" data-wadd="${esc(z.id)}">＋ 新增工項</button>`:''}</div>`;
 $('#zGrid').innerHTML=zs.map((z,i)=>card(zLetter(i),z,ws.filter(w=>w.zone===z.id).sort(sortWork))).join('')
  +`<button class="zadd" type="button" data-add="zones">＋ 新增分區</button>`;
}
document.addEventListener('click',e=>{
 const wp=e.target.closest('[data-wp]');if(wp){const it=S.works.find(x=>x.id===wp.dataset.id);if(!it)return;const v=Math.max(0,Math.min(100,pctOf(it)+Number(wp.dataset.wp)));if(v===num(it.pct))return;S.works=S.works.map(x=>x.id===it.id?{...x,pct:v,updated:Date.now()}:x);mark('works');render();document.querySelector(`[data-wp="${wp.dataset.wp}"][data-id="${CSS.escape(it.id)}"]`)?.focus();return}
 const wa=e.target.closest('[data-wadd]');if(wa){tpreset={zone:wa.dataset.wadd};openDlg('works');return}
});

// ---------- 記事 ----------
// Google Keep style: one quick-entry box (Enter saves), a wall of cards, checklists ([ ] / [x] lines
// toggled right on the card), labels, pin, colour, archive and a reminder date.
let mtab=lsGet(LS+'.mt')||'all',mq=lsGet(LS+'.mq')||'',mlist=lsGet(LS+'.ml')==='1';
const MCOL={'黃':'mc1','綠':'mc2','藍':'mc3','紅':'mc4','灰':'mc5'};
const mLive=()=>S.memo.filter(x=>!x.arch);
const mDue=()=>mLive().filter(x=>x.due&&x.due<=today());
const mLabels=()=>[...new Set(S.memo.map(x=>String(x.label||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'zh-Hant'));
const CKL=/^\s*\[( |x|X|v|V|✓)?\]\s?/;
function memoBody(x){
 const lines=String(x.body||'').split('\n'),out=[];let para=[];
 const endP=()=>{if(para.length){out.push(`<p class="mtx">${esc(para.join('\n'))}</p>`);para=[]}};
 lines.forEach((ln,i)=>{const m=CKL.exec(ln);if(!m){para.push(ln);return}endP();const on=!!(m[1]&&m[1].trim());
  out.push(`<button type="button" class="mck${on?' on':''}" data-mck="${esc(x.id)}" data-ln="${i}" aria-pressed="${on}"><span class="mbox" aria-hidden="true"></span><span>${esc(ln.replace(CKL,''))}</span></button>`)});
 endP();
 while(out.length&&out[out.length-1]==='<p class="mtx"></p>')out.pop();
 return out.join('');
}
function renderMemo(){
 const td=today(),labs=mLabels();
 if(mtab.startsWith('l:')&&!labs.includes(mtab.slice(2)))mtab='all';
 const live=mLive(),due=mDue();
 const tab=(v,l,n)=>`<button type="button" data-mt="${esc(v)}" aria-pressed="${mtab===v}">${esc(l)}${n!==''?`<small>${n}</small>`:''}</button>`;
 $('#mTabs').innerHTML=tab('all','記事',live.length)+tab('rem','提醒',live.filter(x=>x.due).length)+labs.map(l=>tab('l:'+l,'🏷 '+l,live.filter(x=>x.label===l).length)).join('')+tab('arc','封存',S.memo.length-live.length);
 if($('#mQ')!==document.activeElement)$('#mQ').value=mq;
 $('#mListBtn').setAttribute('aria-pressed',mlist);
 $('#mIn').placeholder=mlist?'清單：每行一項，按「新增」儲存':'輸入記事內容…';
 $('#mNew').hidden=mtab==='arc';
 $('#mSum').textContent=S.memo.length?`${live.length} 則${due.length?` · 提醒到期 ${due.length}`:''}`:'';
 $('#nMm').textContent=due.length?String(due.length):'';
 const q=mq.trim().toLowerCase();
 let list=S.memo.filter(x=>mtab==='arc'?x.arch:!x.arch).filter(x=>mtab==='rem'?!!x.due:mtab.startsWith('l:')?x.label===mtab.slice(2):true)
  .filter(x=>!q||[x.title,x.body,x.label].some(v=>String(v||'').toLowerCase().includes(q)));
 list.sort(mtab==='rem'?(a,b)=>(a.due<b.due?-1:a.due>b.due?1:(b.updated||0)-(a.updated||0)):(a,b)=>(b.updated||0)-(a.updated||0));
 const card=x=>{
  const di=x.due?diff(x.due,td):null,dc=di===null?'':di<0?'late':di===0?'today':'';
  return `<article class="mc ${MCOL[x.color]||''}${x.pin?' pin':''}">
  ${x.title?`<button type="button" class="mtt" data-ed="memo" data-id="${esc(x.id)}">${esc(x.title)}</button>`:''}
  <div class="mbd">${memoBody(x)||(x.title?'':'<p class="mtx">（空白）</p>')}</div>
  <div class="mft">${x.label?`<button type="button" class="mlab" data-mt="l:${esc(x.label)}">${esc(x.label)}</button>`:''}${x.due?`<span class="mdue ${dc}">⏰ ${esc(dShort(x.due))}${dc==='late'?` 逾期 ${-di} 天`:dc==='today'?' 今天':''}</span>`:''}</div>
  <div class="mact"><button type="button" data-mpin="${esc(x.id)}" aria-pressed="${!!x.pin}">${x.pin?'取消置頂':'置頂'}</button><button type="button" data-marc="${esc(x.id)}">${x.arch?'取消封存':'封存'}</button><button type="button" data-ed="memo" data-id="${esc(x.id)}">編輯</button></div>
 </article>`};
 const pins=mtab==='arc'||mtab==='rem'?[]:list.filter(x=>x.pin),rest=mtab==='arc'||mtab==='rem'?list:list.filter(x=>!x.pin);
 if(!list.length){$('#mGrid').innerHTML=`<p class="empty">${q?'找不到符合的記事。':mtab==='arc'?'沒有封存的記事。':mtab==='rem'?'沒有設定提醒日期的記事。按卡片的「編輯」可設定提醒日期。':S.memo.length?'這個標籤還沒有記事。':'尚無記事。在上方輸入框打字，按 Enter 就存起來；按「☑ 清單」可做勾選清單（例如：全聯－買優格）。'}</p>`;return}
 $('#mGrid').innerHTML=(pins.length?`<h3 class="mhd">已置頂</h3><div class="mgrid">${pins.map(card).join('')}</div>${rest.length?'<h3 class="mhd">其他</h3>':''}`:'')+(rest.length?`<div class="mgrid">${rest.map(card).join('')}</div>`:'');
}
function addMemo(){
 const raw=$('#mIn').value.replace(/\s+$/,'');if(!raw.trim())return;
 const body=mlist?raw.split('\n').filter(l=>l.trim()).map(l=>CKL.test(l)?l:'[ ] '+l.trim()).join('\n'):raw;
 const now=Date.now();
 S.memo.push({id:uid(),title:'',body,label:mtab.startsWith('l:')?mtab.slice(2):'',due:'',color:'',pin:false,arch:false,created:now,updated:now});
 $('#mIn').value='';$('#mIn').style.height='';mark('memo');render();$('#mIn').focus();
}
$('#mNew').addEventListener('submit',e=>{e.preventDefault();addMemo()});
$('#mIn').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!mlist&&!e.isComposing){e.preventDefault();addMemo()}});
$('#mIn').addEventListener('input',e=>{const t=e.target;t.style.height='';t.style.height=Math.min(320,t.scrollHeight+2)+'px'});
$('#mQ').addEventListener('input',e=>{mq=e.target.value;lsSet(LS+'.mq',mq);renderMemo()});
$('#mListBtn').addEventListener('click',()=>{mlist=!mlist;lsSet(LS+'.ml',mlist?'1':'0');renderMemo();$('#mIn').focus()});
const setMemo=(id,f)=>{S.memo=S.memo.map(x=>x.id===id?{...x,...f(x),updated:Date.now()}:x);mark('memo');render()};
document.addEventListener('click',e=>{
 const t=e.target.closest('[data-mt]');if(t){mtab=t.dataset.mt;lsSet(LS+'.mt',mtab);renderMemo();return}
 const c=e.target.closest('[data-mck]');if(c){const id=c.dataset.mck,i=+c.dataset.ln;setMemo(id,x=>{const ls=String(x.body||'').split('\n');const m=CKL.exec(ls[i]||'');if(m)ls[i]=(m[1]&&m[1].trim()?'[ ] ':'[x] ')+ls[i].replace(CKL,'');return {body:ls.join('\n')}});document.querySelector(`[data-mck="${CSS.escape(id)}"][data-ln="${i}"]`)?.focus();return}
 const p=e.target.closest('[data-mpin]');if(p){setMemo(p.dataset.mpin,x=>({pin:!x.pin}));return}
 const a=e.target.closest('[data-marc]');if(a){const id=a.dataset.marc,it=S.memo.find(x=>x.id===id);if(!it)return;setMemo(id,x=>({arch:!x.arch,pin:x.arch?x.pin:false}));lastDel={marc:id,prev:{arch:it.arch,pin:it.pin}};toast(it.arch?'已取消封存':'已封存記事',true);return}
});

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
 if(e.target.closest('[data-ttoday]')){tpreset={start:today()};openDlg('tasks');return}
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
 const pre=!item?{...(kind==='tasks'?{status:'待處理'}:{}),...(kind==='memo'&&mtab.startsWith('l:')?{label:mtab.slice(2)}:{}),...tpreset}:{};tpreset={};
 $('#fields').innerHTML=K.f.map(([k,l,t,req])=>{
  const val=v[k]??pre[k]??(kind==='sched'&&k==='date'&&!item?today():kind==='labor'&&k==='date'&&!item?(lastLaborDate||(today().slice(0,7)===lmonth?today():lmonth+'-01')):kind==='labor'&&k==='qty'&&!item?1:kind==='files'&&k==='type'&&!item?(ftype!=='all'&&ftype!=='未分類'?ftype:'數量計算表'):kind==='notes'&&k==='cat'&&!item&&ncatById(nfilter)?nfilter:'');
  if(t==='check')return `<label class="cb"><input type="checkbox" id="f_${k}" ${val?'checked':''}> ${l}</label>`;
  if(t==='textarea')return `<label>${l}<textarea class="f" id="f_${k}" maxlength="2000">${esc(val)}</textarea></label>`;
  if(t==='select'){const opts=kind==='notes'?[{id:'',name:'未分類'},...sortedNcats()]:kind==='works'?sortedZones():sortedCats();return `<label>${l}<select class="f" id="f_${k}">${opts.map(c=>`<option value="${esc(c.id)}" ${c.id===(ncatById(val)||kind!=='notes'?val:'')?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label>`}
  if(t==='opts')return `<label>${l}<select class="f" id="f_${k}">${[...new Set([...OPTS[k],String(val||'')])].map(x=>`<option value="${esc(x)}" ${x===String(val||'')?'selected':''}>${esc(x||(k==='color'?'白色（預設）':'（未設定）'))}</option>`).join('')}</select></label>`;
  if(t==='people'){const cur=splitP(val),isP=k==='party',ps=[...new Set([...(isP?allParties():allPeople()),...cur])];return `<fieldset class="pp"><legend>${l}（可複選）</legend>${ps.map(p=>`<label class="cb"><input type="checkbox" name="f_pp" value="${esc(p)}" ${cur.includes(p)?'checked':''}> ${esc(p)}</label>`).join('')}<input class="f" id="f_${k}" maxlength="200" placeholder="${isP?'其他對象：輸入名稱，多個用「、」分隔':(ps.length?'其他人：':'')+'輸入姓名，多人用「、」分隔'}" autocomplete="off"></fieldset>`}
  if(t==='list'){const base=k==='trade'?DEF_TRADES:k==='type'?DEF_FTYPES:k==='proj'||k==='label'?[]:DEF_PARTIES,src=k==='type'?S.files:k==='proj'?S.tasks:k==='label'?S.memo:S.labor;const seen=[...new Set([...base,...src.map(x=>x[k]).filter(Boolean)])];return `<label>${l}<input class="f" id="f_${k}" list="dl_${k}" ${req?'required':''} maxlength="100" value="${esc(val)}" autocomplete="off"><datalist id="dl_${k}">${seen.map(x=>`<option value="${esc(x)}">`).join('')}</datalist></label>`}
  if(t==='datetime')return `<label>${l}<input class="f" id="f_${k}" type="datetime-local" ${req?'required':''} value="${esc(dtIn(val))}"></label>`;
  return `<label>${l}<input class="f" id="f_${k}" type="${t==='number'?'number':t==='date'?'date':t==='time'?'time':t==='url'?'url':'text'}" ${t==='number'?'min="0" step="any" inputmode="decimal"':''} ${req?'required':''} maxlength="300" value="${esc(val)}" autocomplete="off"></label>`;
 }).join('')+(kind==='photos'&&item&&!item.arch?`<a href="https://drive.google.com/file/d/${encodeURIComponent(item.file)}/view" target="_blank" rel="noopener" style="color:var(--brick);font-weight:600">在雲端硬碟開啟原圖 →</a>`:'');
 $('#delBtn').hidden=!item||kind==='cfg'||kind==='rem';$('#delBtn').textContent=kind==='photos'?'刪除照片':kind==='pcats'||kind==='ncats'?'刪除分類':kind==='zones'?'刪除分區':'刪除';$('#err').hidden=true;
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
 if((kind==='pcats'||kind==='ncats'||kind==='zones')&&S[kind].some(c=>c.name===o.name&&(!item||c.id!==item.id)))return showErr(kind==='zones'?'已有同名分區':'已有同名分類');
 if(kind==='works')o.pct=Math.min(100,o.pct);
 if(kind==='memo'&&!o.title&&!o.body)return showErr('標題或內容至少填一項');
 dlg.close();
 if(kind==='cfg'){S.cfg={...S.cfg,title:o.title||'亞灣工作站'};mark('cfg');render();return}
 if(kind==='rem'){S.cfg={...S.cfg,remindDay:String(Math.min(28,Math.max(1,Math.round(o.remindDay)||1))),remindOff:o.remindOn?'0':'1'};mark('cfg');render();return}
 const now=Date.now();
 if(['pcats','ncats','zones','works'].includes(kind)&&!item&&!o.order)o.order=Math.max(0,...S[kind].map(c=>num(c.order)))+1;
 const n=item?{...item,...o,updated:now}:{id:uid(),created:now,updated:now,...o};
 const i=S[kind].findIndex(x=>x.id===n.id);
 if(i<0)S[kind].push(n);else S[kind][i]=n;
 mark(kind);
 if(kind==='pcats'){if(!item)pcat=n.id,lsSet(LS+'.pcat',pcat);else if(item.name!==n.name){mark('photos');renameFolder(n)}}
 if(kind==='tasks')showTask(n);
 if(kind==='zones'&&item&&item.name!==n.name)mark('works')
 if(kind==='labor'){lastLaborDate=n.date;if(n.date&&n.date.slice(0,7)!==lmonth){lmonth=n.date.slice(0,7);lsSet(LS+'.lm',lmonth);lopen.clear();lall=false}if(n.date)showLaborDay(n.date)}
 if(kind==='ncats'){if(!item){nfilter=n.id;lsSet(LS+'.nf',nfilter)}else if(item.name!==n.name)mark('notes')}
 if(kind==='photos'&&item&&item.cat!==n.cat&&!n.arch){const to=catById(n.cat);if(to)movePhoto(n,catById(item.cat),to)}
 render();
});
$('#cancelBtn').addEventListener('click',()=>dlg.close());
$('#delBtn').addEventListener('click',()=>{
 const {kind,item}=editing||{};if(!item)return;
 if(kind==='pcats'){const n=S.photos.filter(p=>p.cat===item.id).length;if(n)return showErr(`這個分類還有 ${n} 張照片，請先把照片改到其他分類或刪除。`)}
 if(kind==='zones'){const n=S.works.filter(w=>w.zone===item.id).length;if(n)return showErr(`這個分區還有 ${n} 個工項，請先把工項改到其他分區或刪除。`)}
 dlg.close();
 let moved=[];
 if(kind==='ncats'){const now=Date.now();S.notes=S.notes.map(x=>x.cat===item.id?(moved.push(x.id),{...x,cat:'',updated:now}):x);if(moved.length)mark('notes')}
 S[kind]=S[kind].filter(x=>x.id!==item.id);markGone(kind,item.id);mark(kind);lastDel={kind,item,moved};
 if(kind==='photos')trashFiles(item,true);
 render();toast(kind==='photos'?'已刪除照片（雲端硬碟檔案移到垃圾桶）':kind==='labor'?`已刪除 ${item.date} ${item.trade}×${fq(item.qty)}`:kind==='files'?`已刪除「${item.name}」的位置紀錄`:kind==='memo'?'已刪除記事':'已刪除「'+(item.name||item.title)+'」'+(moved.length?`，${moved.length} 則備註改為未分類`:''),true);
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
$('#toastU').addEventListener('click',()=>{$('#toast').style.display='none';if(!lastDel)return;
 if(lastDel.marc){const{marc,prev}=lastDel;lastDel=null;setMemo(marc,()=>prev);return}
 if(lastDel.tst){const{tst,prev}=lastDel;lastDel=null;S.tasks=S.tasks.map(x=>x.id===tst?{...x,status:prev,updated:Date.now()}:x);mark('tasks');render();return}
 if(lastDel.ck){const id=lastDel.ck;lastDel=null;S.sched=S.sched.map(x=>x.id===id?{...x,done:false,updated:Date.now()}:x);mark('sched');render();return}
 const{kind,item,moved}=lastDel;lastDel=null;S[kind].push(item);unGone(kind,item.id);mark(kind);if(moved&&moved.length){const now=Date.now();S.notes=S.notes.map(x=>moved.includes(x.id)?{...x,cat:item.id,updated:now}:x);mark('notes')}if(kind==='photos')trashFiles(item,false);render()});

// ---------- events ----------
document.addEventListener('click',e=>{
 const a=e.target.closest('[data-add]');if(a)return openDlg(a.dataset.add);
 const ed=e.target.closest('[data-ed]');if(ed){const it=S[ed.dataset.ed].find(x=>x.id===ed.dataset.id);if(it)openDlg(ed.dataset.ed,it);return}
 const ar=e.target.closest('[data-arc]');if(ar)return openArc(ar.dataset.arc);
 const mo=e.target.closest('[data-more]');if(mo){const k=mo.dataset.more;more[k]=!more[k];render();if(!more[k])document.getElementById(k==='sched'?'sec-sc':k==='notes'?'sec-nt':k==='tdy'?'sec-st':'files').scrollIntoView({block:'start'});return}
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
$('#copyBtn').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(JSON.stringify({stats:S.stats,sched:S.sched,notes:S.notes,ncats:S.ncats,links:S.links,pcats:S.pcats,photos:S.photos,labor:S.labor,files:S.files,tasks:S.tasks,zones:S.zones,works:S.works,memo:S.memo,cfg:{title:S.cfg.title}},null,1));toast('已複製 JSON 備份',false)}catch(_){toast('無法存取剪貼簿',false)}});

// pick up edits made directly in the spreadsheet or on another device
setInterval(()=>{if(document.visibilityState==='visible'&&authed()&&!dlg.open&&!imp.open&&!dirty.size&&!uploading)load();else if(!dlg.open)render()},60000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&authed()&&!dirty.size&&!uploading)load()});
window.addEventListener('online',()=>{if(dirty.size)flush()});

// ---------- folding & jump bar ----------
let folded=new Set();try{folded=new Set(JSON.parse(lsGet(LS+'.fold')||'[]'))}catch(_){}
function applyFold(){
 document.querySelectorAll('[data-fold]').forEach(b=>{
  const id=b.dataset.fold,f=folded.has(id)&&!PAGES[id],sec=document.getElementById(id);
  if(sec)sec.classList.toggle('folded',f);
  b.setAttribute('aria-expanded',String(!f));b.textContent=f?'展開':'收合';
  b.setAttribute('aria-label',(f?'展開':'收合')+(sec&&sec.querySelector('h2 span,h3 span')?sec.querySelector('h2 span,h3 span').textContent:''));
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
 e.preventDefault();if(dlg.open)dlg.close();go(a.dataset.go,a.dataset.go!==PAGE);
});
window.addEventListener('popstate',()=>go(pageOf(),false));
// old bookmarks such as /#photos open that page under its own address
if(PAGE!=='home'&&pageOf()!==PAGE)history.replaceState(null,'','/'+PAGE);

render();
initGis();
}
