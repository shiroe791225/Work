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
 links:{t:'入口連結',f:[['name','名稱','text',1],['url','網址（https://）','url',1],['desc','說明','text']]}
};
const LIST=['stats','sched','notes','links'];
// Sheet layout: one tab per kind, header row = Chinese labels, one item per row.
const TAB={stats:'現況統計',sched:'事項排程',notes:'參考備註',links:'入口連結',cfg:'設定'};
const COLS={
 stats:[['id','ID'],['name','項目名稱'],['done','已完成'],['total','總數'],['unit','單位'],['memo','說明'],['created','建立時間'],['updated','更新時間']],
 sched:[['id','ID'],['title','事項'],['date','日期'],['who','負責/地點'],['memo','備註'],['done','已完成'],['created','建立時間'],['updated','更新時間']],
 notes:[['id','ID'],['title','標題'],['body','內容'],['url','連結'],['pin','置頂'],['created','建立時間'],['updated','更新時間']],
 links:[['id','ID'],['name','名稱'],['url','網址'],['desc','說明'],['created','建立時間'],['updated','更新時間']]
};
const BOOL={sched:['done'],notes:['pin']},NUM={stats:['done','total']};
const SCOPE='https://www.googleapis.com/auth/drive.file';
const SHEETS='https://sheets.googleapis.com/v4/spreadsheets/';
const DRIVE='https://www.googleapis.com/drive/v3/files';
const LS='workstation.web.v1';
const CLIENT_ID=((window.WS_CONFIG||{}).clientId||'').trim();

// ---------- helpers ----------
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const okUrl=u=>/^https:\/\/[^\s"'<>]+$/i.test(String(u||''));
const pad=n=>String(n).padStart(2,'0');
const fmt=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const isDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(String(s||''));
const today=()=>fmt(new Date());
const diff=(a,b)=>Math.round((parse(a)-parse(b))/864e5);
const WD='日一二三四五六';
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const num=v=>{const n=Number(v);return isFinite(n)&&n>=0?Math.round(n*100)/100:0};
const truthy=v=>v===true||/^(true|1|是|v|y|yes|✓)$/i.test(String(v??'').trim());

// ---------- state ----------
let S={stats:[],sched:[],notes:[],links:[],cfg:{title:'亞灣工作站'}};
let view='open',editing=null,lastDel=null;
let token=null,tokenExp=0,tokenClient=null,sid=null,online=false;
const dirty=new Set();
let flushing=false,flushTimer=null,loading=false;

const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
try{const v=JSON.parse(lsGet(LS)||'null');if(v&&typeof v==='object'){for(const k of Object.keys(S))if(v[k])S[k]=v[k];(v.dirty||[]).forEach(k=>dirty.add(k))}}catch(e){}
view=lsGet(LS+'.view')||view;
sid=lsGet(LS+'.sid');
const saveLocal=()=>lsSet(LS,JSON.stringify({...S,dirty:[...dirty]}));

// ---------- Google API ----------
function authed(){return token&&Date.now()<tokenExp-60000}
async function g(url,opt={}){
 if(!authed()){needAuth();throw {auth:true}}
 const r=await fetch(url,{...opt,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'}});
 if(r.status===401){token=null;needAuth();throw {auth:true}}
 if(!r.ok){let m='';try{m=(await r.json()).error.message}catch(e){}throw {status:r.status,message:m}}
 return r.status===204?null:r.json();
}
const range=t=>`'${t}'!A1:Z5000`;

function toRows(kind){
 const cols=COLS[kind];
 return [cols.map(c=>c[1]),...S[kind].map(it=>cols.map(([k])=>{const v=it[k];return v===undefined||v===null?'':v}))];
}
function fromRows(kind,rows){
 if(!rows||!rows.length)return [];
 const head=rows[0].map(h=>String(h).trim());
 const map=head.map(h=>{const c=COLS[kind].find(([k,l])=>l===h||k===h);return c?c[0]:null});
 const out=[];
 for(const r of rows.slice(1)){
  const o={};map.forEach((k,i)=>{if(k)o[k]=r[i]??''});
  if(!Object.values(o).some(v=>v!==''))continue;
  if(!o.id)o.id=uid();
  for(const k of BOOL[kind]||[])o[k]=truthy(o[k]);
  for(const k of NUM[kind]||[])o[k]=num(o[k]);
  for(const k of ['created','updated'])o[k]=Number(o[k])||0;
  if(kind==='sched'&&typeof o.date==='number'){const d=new Date(Date.UTC(1899,11,30)+o.date*864e5);o.date=d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate())}
  if(kind==='sched'&&o.date&&!isDate(o.date))o.date=String(o.date).replace(/\//g,'-').replace(/-(\d)(?=-|$)/g,'-0$1');
  if(kind==='sched'&&!isDate(o.date))o.date='';
  for(const k of Object.keys(o))if(typeof o[k]==='number'&&!['done','total','created','updated'].includes(k))o[k]=String(o[k]);
  out.push(o);
 }
 return out;
}

async function findOrCreate(){
 if(sid){
  try{await g(SHEETS+sid+'?fields=spreadsheetId');return}catch(e){if(e.auth)throw e;sid=null}
 }
 const q=encodeURIComponent("appProperties has { key='workstation' and value='v1' } and trashed=false");
 const r=await g(`${DRIVE}?q=${q}&fields=files(id)&orderBy=createdTime&pageSize=5`);
 if(r.files&&r.files.length){sid=r.files[0].id;lsSet(LS+'.sid',sid);return}
 const f=await g(DRIVE,{method:'POST',body:JSON.stringify({name:'亞灣工作站資料',mimeType:'application/vnd.google-apps.spreadsheet',appProperties:{workstation:'v1'}})});
 sid=f.id;lsSet(LS+'.sid',sid);
 const meta=await g(SHEETS+sid+'?fields=sheets.properties');
 const first=meta.sheets[0].properties.sheetId;
 const reqs=[{updateSheetProperties:{properties:{sheetId:first,title:TAB.stats,gridProperties:{frozenRowCount:1}},fields:'title,gridProperties.frozenRowCount'}}];
 for(const k of ['sched','notes','links','cfg'])reqs.push({addSheet:{properties:{title:TAB[k],gridProperties:{frozenRowCount:1}}}});
 await g(SHEETS+sid+':batchUpdate',{method:'POST',body:JSON.stringify({requests:reqs})});
 // a new sheet gets whatever this browser already holds (local data or imported backup)
 LIST.forEach(k=>dirty.add(k));dirty.add('cfg');
}

async function load(){
 if(!sid||loading)return;loading=true;
 try{
  const qs=[...LIST,'cfg'].map(k=>'ranges='+encodeURIComponent(range(TAB[k]))).join('&');
  const r=await g(`${SHEETS}${sid}/values:batchGet?${qs}&valueRenderOption=UNFORMATTED_VALUE`);
  if(dirty.size||flushing)return; // local edits win until written
  const vr=r.valueRanges||[];
  LIST.forEach((k,i)=>{S[k]=fromRows(k,(vr[i]||{}).values)});
  const cfgRows=(vr[4]||{}).values||[];
  const cfg={title:'亞灣工作站'};for(const row of cfgRows.slice(1))if(row[0]==='title'&&row[1])cfg.title=String(row[1]);
  S.cfg=cfg;
  saveLocal();if(!$('#dlg').open)render();
  setOnline(true);
 }catch(e){onErr(e)}finally{loading=false}
}

async function flush(){
 clearTimeout(flushTimer);
 if(!dirty.size||flushing)return;
 if(!authed()||!sid){needAuth();return}
 flushing=true;
 const kinds=[...dirty];dirty.clear();
 try{
  const ranges=kinds.map(k=>range(TAB[k]));
  await g(`${SHEETS}${sid}/values:batchClear`,{method:'POST',body:JSON.stringify({ranges})});
  const data=kinds.map(k=>({range:`'${TAB[k]}'!A1`,values:k==='cfg'?[['key','value'],['title',S.cfg.title||'']]:toRows(k)}));
  await g(`${SHEETS}${sid}/values:batchUpdate`,{method:'POST',body:JSON.stringify({valueInputOption:'RAW',data})});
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
 $('#sync').textContent=online?(dirty.size?'儲存中…':'已同步 Google 試算表'):(dirty.size?'有變更未上傳':'本機暫存');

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
  </li>`}).join(''):`<li style="display:block" class="empty">${S.sched.length?'這個範圍沒有事項':'尚無排程。新增第一件事項，日期到了會標示今天或逾期。'}</li>`;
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
}

// ---------- edit dialog ----------
const dlg=$('#dlg');
function openDlg(kind,item){
 editing={kind,item:item||null};
 const K=kind==='cfg'?{t:'工作站名稱',f:[['title','名稱','text',1]]}:KINDS[kind];
 $('#dlgT').textContent=kind==='cfg'?'修改工作站名稱':(item?'編輯':'新增')+K.t;
 const v=item||(kind==='cfg'?S.cfg:{});
 $('#fields').innerHTML=K.f.map(([k,l,t,req])=>{
  const val=v[k]??(kind==='sched'&&k==='date'&&!item?today():'');
  if(t==='check')return `<label class="cb"><input type="checkbox" id="f_${k}" ${val?'checked':''}> ${l}</label>`;
  if(t==='textarea')return `<label>${l}<textarea class="f" id="f_${k}" maxlength="2000">${esc(val)}</textarea></label>`;
  return `<label>${l}<input class="f" id="f_${k}" type="${t==='number'?'number':t==='date'?'date':t==='url'?'url':'text'}" ${t==='number'?'min="0" step="any" inputmode="decimal"':''} ${req?'required':''} maxlength="300" value="${esc(val)}" autocomplete="off"></label>`;
 }).join('');
 $('#delBtn').hidden=!item||kind==='cfg';$('#err').hidden=true;
 dlg.showModal();const first=$('#fields .f');if(first)first.focus();
}
$('#frm').addEventListener('submit',e=>{
 e.preventDefault();if(!editing)return;
 const {kind,item}=editing;
 const F=kind==='cfg'?[['title','名稱','text',1]]:KINDS[kind].f;
 const o={};
 for(const[k,,t]of F){const el=$('#f_'+k);o[k]=t==='check'?el.checked:t==='number'?num(el.value):el.value.trim()}
 for(const[k,,t]of F)if(t==='url'&&o[k]&&!okUrl(o[k])){$('#err').textContent='網址需以 https:// 開頭';$('#err').hidden=false;return}
 dlg.close();
 if(kind==='cfg'){S.cfg={...S.cfg,title:o.title||'亞灣工作站'};mark('cfg');render();return}
 const now=Date.now();
 const n=item?{...item,...o,updated:now}:{id:uid(),created:now,updated:now,...o};
 const i=S[kind].findIndex(x=>x.id===n.id);
 if(i<0)S[kind].push(n);else S[kind][i]=n;
 mark(kind);render();
});
$('#cancelBtn').addEventListener('click',()=>dlg.close());
$('#delBtn').addEventListener('click',()=>{
 const {kind,item}=editing||{};if(!item)return;dlg.close();
 S[kind]=S[kind].filter(x=>x.id!==item.id);mark(kind);lastDel={kind,item};render();toast('已刪除「'+(item.name||item.title)+'」',true);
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
   const i=S[k].findIndex(x=>x.id===it.id);if(i<0)S[k].push(it);else S[k][i]=it;n++;
  }
  dirty.add(k);
 }
 if(v.cfg&&v.cfg.title){S.cfg={...S.cfg,title:String(v.cfg.title)};dirty.add('cfg')}
 imp.close();saveLocal();render();flush();toast(`已匯入 ${n} 筆`,false);
});

// ---------- toast ----------
let tt;
function toast(s,undo){$('#toastT').textContent=s;$('#toastU').hidden=!undo;const el=$('#toast');el.style.display='flex';clearTimeout(tt);tt=setTimeout(()=>el.style.display='none',5000)}
$('#toastU').addEventListener('click',()=>{$('#toast').style.display='none';if(!lastDel)return;const{kind,item}=lastDel;lastDel=null;S[kind].push(item);mark(kind);render()});

// ---------- events ----------
document.addEventListener('click',e=>{
 const a=e.target.closest('[data-add]');if(a)return openDlg(a.dataset.add);
 const ed=e.target.closest('[data-ed]');if(ed){const it=S[ed.dataset.ed].find(x=>x.id===ed.dataset.id);if(it)openDlg(ed.dataset.ed,it);return}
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
$('#copyBtn').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(JSON.stringify({stats:S.stats,sched:S.sched,notes:S.notes,links:S.links,cfg:S.cfg},null,1));toast('已複製 JSON 備份',false)}catch(_){toast('無法存取剪貼簿',false)}});

// pick up edits made directly in the spreadsheet or on another device
setInterval(()=>{if(document.visibilityState==='visible'&&authed()&&!dlg.open&&!imp.open&&!dirty.size)load();else if(!dlg.open)render()},60000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&authed()&&!dirty.size)load()});
window.addEventListener('online',()=>{if(dirty.size)flush()});

render();
initGis();
}
