{
const $=s=>document.querySelector(s), app=$('#app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ds=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const pd=s=>{const[y,m,d]=String(s).split('-').map(Number);return new Date(y,m-1,d)};
const today=()=>{const d=new Date();d.setHours(0,0,0,0);return d};
const plus=(s,n,u)=>{const d=pd(s);if(u==='m')d.setMonth(d.getMonth()+n);else d.setDate(d.getDate()+n*(u==='w'?7:1));return d};
const nice=d=>d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:d.getFullYear()!==today().getFullYear()?'numeric':undefined});
const ls={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const USERS=['Or','Kobi'];
const DEF={cats:['Dairy','Meat & Fish','Produce','Bakery','Dry Goods','Snacks','Drinks','Cleaning','Laundry','Toiletries','Pharmacy','Pets','Household'],
 areas:['Fridge','Freezer','Pantry','Kitchen','Dishwasher','Laundry','Bathroom & shower','Toilet','Cleaning closet'],
 stores:['Supermarket','Butcher','Super-Pharm','Greengrocer','Bakery','Pet store','Online','Other'],lead:3,
 payCats:['Housing','Utilities','Communication','Insurance','Subscriptions','Loans','Other'],methods:['Credit card','Standing order','Bank transfer','Bit / PayBox','Cash']};
const FREQ=[[3,'d','Every 3 days'],[1,'w','Weekly'],[2,'w','Every 2 weeks'],[1,'m','Monthly'],[2,'m','Every 2 months'],[3,'m','Every 3 months']];
const fLabel=(n,u)=>{const p=FREQ.find(f=>f[0]==n&&f[1]==u);if(p)return p[2];const w={d:'day',w:'week',m:'month'}[u]||'day';return n==1?`Every ${w}`:`Every ${n} ${w}s`};

let S={items:[],cfg:{...DEF},me:ls.get('okh-me',null),tab:ls.get('okh-tab','stock'),view:ls.get('okh-view','buy'),pm:'',pays:[],who:'',seg:'all',q:'',only:{stores:true,areas:false,people:true},mode:'loading',err:''};
let draft=null, P=null, toastT=0, pending=0, lastSnap='';
const API={
 async call(path,opt={}){const r=await fetch('/api/'+path,{headers:{'Content-Type':'application/json'},...opt});if(!r.ok)throw new Error(`${r.status} ${path}`);return r.status===204?null:r.json()},
 list:c=>API.call(c),
 put:(c,id,doc)=>API.call(`${c}/${encodeURIComponent(id)}`,{method:'PUT',body:JSON.stringify(doc)}),
 del:(c,id)=>API.call(`${c}/${encodeURIComponent(id)}`,{method:'DELETE'}),
 config:()=>API.call('config'),
 putConfig:cfg=>API.call('config',{method:'PUT',body:JSON.stringify(cfg)})
};
const clone=o=>JSON.parse(JSON.stringify(o));
if(!USERS.includes(S.me))S.me=null;
const other=()=>S.me==='Or'?'Kobi':'Or';

const ORDER={over:0,out:1,low:2,soon:3,new:4,ok:5};
function st(it){
 const r={k:'ok',days:null,due:null},t=today();
 if(it.last){r.due=plus(it.last,+it.freqN||1,it.freqU||'w');r.days=Math.round((r.due-t)/864e5);r.k=r.days<0?'over':r.days<=(+S.cfg.lead||3)?'soon':'ok'}
 else r.k='new';
 const q=+it.qty||0,m=it.minQty===''||it.minQty==null?null:+it.minQty;
 if(r.k!=='over'&&(q<=0||(m!=null&&q<=m)))r.k=q<=0?'out':'low';
 return r;
}
const needs=it=>st(it).k!=='ok';
function badge(s){
 const d=s.days;
 switch(s.k){
  case 'over':return['red',`Overdue ${-d} day${d===-1?'':'s'}`];
  case 'out':return['red','Out of stock'];
  case 'low':return['red','Running low'];
  case 'soon':return['orange',d===0?'Due today':d===1?'Due tomorrow':`Due in ${d} days`];
  case 'new':return['blue','Never bought'];
  default:return['grey',`In ${d} days`];
 }
}
const byUrg=(a,b)=>{const x=st(a),y=st(b);return ORDER[x.k]-ORDER[y.k]||(x.days??99)-(y.days??99)||a.name.localeCompare(b.name)};
const av=(u,cl='')=>u?`<span class="av ${esc(u)} ${cl}" aria-hidden="true">${esc(u==='Shared'?'OK':u[0])}</span>`:`<span class="av none ${cl}" aria-hidden="true">?</span>`;

function icon(sz){const k='g'+Math.random().toString(36).slice(2,7);return `<svg viewBox="0 0 100 100" width="${sz}" height="${sz}" aria-hidden="true"><defs><linearGradient id="${k}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff5e6"/><stop offset="1" stop-color="#ffd0a0"/></linearGradient><radialGradient id="${k}c" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="#f0bd75"/><stop offset=".7" stop-color="#c98336"/><stop offset="1" stop-color="#a9662a"/></radialGradient></defs><rect width="100" height="100" rx="23" fill="url(#${k}b)"/><ellipse cx="50" cy="80" rx="33" ry="4.5" fill="#b0692b" opacity=".22"/><g transform="rotate(-12 33 57)"><circle cx="33" cy="57" r="20" fill="url(#${k}c)"/><circle cx="33" cy="57" r="20" fill="none" stroke="#9a5a22" stroke-width="1.2" opacity=".5"/><g fill="#5a321a"><ellipse cx="26" cy="50" rx="3" ry="2.4"/><ellipse cx="38" cy="47" rx="2.6" ry="2.1"/><ellipse cx="30" cy="63" rx="2.8" ry="2.2"/><ellipse cx="41" cy="61" rx="2.2" ry="1.9"/><ellipse cx="22" cy="59" rx="1.8" ry="1.6"/></g></g><g transform="rotate(12 67 57)"><circle cx="67" cy="57" r="20" fill="url(#${k}c)"/><circle cx="67" cy="57" r="20" fill="none" stroke="#9a5a22" stroke-width="1.2" opacity=".5"/><g fill="#5a321a"><ellipse cx="62" cy="47" rx="2.6" ry="2.1"/><ellipse cx="74" cy="50" rx="3" ry="2.4"/><ellipse cx="59" cy="61" rx="2.2" ry="1.9"/><ellipse cx="70" cy="63" rx="2.8" ry="2.2"/><ellipse cx="78" cy="59" rx="1.8" ry="1.6"/></g></g><path d="M50 36C43.5 31 41.5 27.6 44.2 24.6c2.2-2.4 5-1.4 5.8.8.8-2.2 3.6-3.2 5.8-.8C58.5 27.6 56.5 31 50 36Z" fill="#e5484d"/></svg>`}
const IC={stock:'<path d="M3 4h2.6l2.2 11h10.4l2.1-8H6.6"/><circle cx="9.6" cy="19.4" r="1.4"/><circle cx="16.9" cy="19.4" r="1.4"/>',pay:'<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 15h4"/>',buy:'<path d="M3 4h2.6l2.2 11h10.4l2.1-8H6.6"/><circle cx="9.6" cy="19.4" r="1.4"/><circle cx="16.9" cy="19.4" r="1.4"/>',
 stores:'<path d="M4.5 9 6 4.5h12L19.5 9M4.5 9h15M4.5 9a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0M5.5 11.5v8h13v-8M10 19.5V15h4v4.5"/>',
 areas:'<path d="M3.5 11 12 4l8.5 7M6 9.4V20h12V9.4M10 20v-5h4v5"/>',
 people:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.6 3-5.5 6-5.5s5.4 1.9 6 5.5"/><circle cx="17" cy="9" r="2.6"/><path d="M16.6 14.6c2.4.2 4 1.9 4.4 4.9"/>',
 settings:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.1"/><circle cx="9" cy="17" r="2.1"/>'};
const TABS={stock:'Stock',people:'People',pay:'Payments',settings:'Settings'};
const VIEWS={buy:'To buy',stores:'Store',areas:'Area'};
const TITLE={buy:'To Buy',stores:'By Store',areas:'Around the House',people:'Who Does What',pay:'Monthly Payments',settings:'Settings'};
const KEY={stores:'store',areas:'area'};

function signin(){return `<div class="signin"><div class="logo">${icon(136)}</div><h1>OK Home</h1><p>Everything at home, OK. Who's here?</p><div class="who">${USERS.map(u=>`<button data-a="login" data-v="${u}">${av(u)}<span>${u}</span></button>`).join('')}</div></div>`}
function myCount(){return S.items.filter(i=>needs(i)&&(i.owner===S.me||!i.owner)).length}
function render(){
 const f=document.activeElement&&document.activeElement.id==='q'?$('#q').selectionStart:null;
 if(!S.me){app.innerHTML=signin();return}
 const t=S.tab,cnt={stock:myCount(),pay:payCount(),people:0},addA=t==='pay'?'padd':'add';
 app.innerHTML=`<header class="top"><button class="ib" data-a="switch" aria-label="Signed in as ${S.me}. Switch user">${av(S.me)}</button><span class="brand">${icon(26)}OK Home</span>${t==='settings'?'<span class="ib"></span>':'<button class="ib" data-a="'+addA+'" aria-label="Add"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>'}</header>
 <main><h1>${TITLE[t==='stock'?S.view:t]}</h1>${banner()}${controls()}<div id="list">${list()}</div></main>
${t==='settings'?'':`<button class="fab" data-a="${addA}"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>${t==='pay'?'Add payment':'Add item'}</button>`}
 <div class="tabs"><nav>${Object.keys(TABS).map(k=>`<button data-a="tab" data-v="${k}" class="${k===t?'on':''}" ${k===t?'aria-current="page"':''}><svg viewBox="0 0 24 24">${IC[k]}</svg>${TABS[k]}${cnt[k]?`<span class="bd">${cnt[k]}</span>`:''}</button>`).join('')}</nav></div>`;
 if(f!=null){const q=$('#q');q.focus();q.setSelectionRange(f,f)}
}
const relist=()=>{$('#list').innerHTML=list()};
function banner(){
 if(S.mode==='err')return `<div class="ban">${esc(S.err)} Retrying…</div>`;
 if(S.mode==='loading')return '<div class="ban">Loading your home…</div>';
 return '';
}
function controls(){
 if(S.tab==='settings')return '';
 if(S.tab==='pay'){const cur=ym(today());return `<div class="mon"><button class="ib" data-a="pm" data-v="-1" aria-label="Previous month"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><div style="text-align:center"><b>${ymName(S.pm)}</b>${S.pm!==cur?'<br><button class="lnk" data-a="pm" data-v="0" style="min-height:28px;font-size:14px">Back to this month</button>':''}</div><button class="ib" data-a="pm" data-v="1" aria-label="Next month"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div>`}
 if(S.tab==='people'){const w=S.who||S.me;return `<div class="seg vseg" role="tablist" aria-label="Person">${['Or','Kobi','Shared'].map(u=>`<button role="tab" aria-selected="${u===w}" class="${u===w?'on':''}" data-a="who" data-v="${u}">${u}</button>`).join('')}</div><label class="tg"><span>Only what's due</span><input id="only" class="sw" type="checkbox" ${S.only.people?'checked':''}></label>`}
 const t=S.view;
 let h=`<div class="seg vseg" role="tablist" aria-label="View">${Object.entries(VIEWS).map(([k,l])=>`<button role="tab" aria-selected="${k===t}" class="${k===t?'on':''}" data-a="view" data-v="${k}">${l}</button>`).join('')}</div><label class="search"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg><input id="q" type="search" dir="auto" placeholder="Search" value="${esc(S.q)}" aria-label="Search items" autocomplete="off"></label>`;
 if(t==='buy')h+=`<div class="seg" role="tablist">${[['all','Everyone'],['mine','Mine'],['other',other()+"'s"]].map(([k,l])=>`<button role="tab" aria-selected="${S.seg===k}" class="${S.seg===k?'on':''}" data-a="seg" data-v="${k}">${l}</button>`).join('')}</div>`;
 else h+=`<label class="tg"><span>Only items to buy</span><input id="only" class="sw" type="checkbox" ${S.only[t]?'checked':''}></label>`;
 return h;
}
function filt(L){const q=S.q.trim().toLowerCase();return q?L.filter(i=>[i.name,i.brand,i.notes,i.category,i.store,i.area].join(' ').toLowerCase().includes(q)):L}
function row(it){
 const s=st(it),[c,b]=badge(s),q=+it.qty||0;
 return `<li class="row" id="r-${esc(it.id)}"><button class="chk" data-a="buy" data-v="${esc(it.id)}" aria-label="Mark ${esc(it.name)} as bought"><i></i></button><button class="rm" data-a="open" data-v="${esc(it.id)}"><span class="em" aria-hidden="true">${esc(it.emoji||'•')}</span><span class="rt"><b><bdi>${esc(it.name)}</bdi>${it.brand?` <span class="br">· <bdi>${esc(it.brand)}</bdi></span>`:''}</b><small><span class="bdg ${c}">${b}</span><span>${esc(it.area)}<span class="x2"> · ${esc(it.store)}</span></span></small></span><span class="rr"><span class="qty">${q} ${esc(it.unit||'left')}</span></span>${av(it.owner,'s')}</button></li>`;
}
function empty(t,s,add){return `<div class="empty">${icon(96)}<b>${t}</b>${s}${add?`<br><button class="add" data-a="${add===2?'padd':'add'}">${add===2?'+ Add a payment':'+ Add your first item'}</button>`:''}</div>`}
function list(){
 if(S.mode==='loading')return '';
 if(S.tab==='settings')return settings();
 if(S.tab==='pay')return payList();
 if(S.tab==='people')return peopleList();
 const t=S.view;
 if(!S.items.length)return empty('Nothing here yet','Add the first thing your home needs.',1);
 if(t==='buy'){
  let L=filt(S.items.filter(needs));
  if(S.seg==='mine')L=L.filter(i=>i.owner===S.me);else if(S.seg==='other')L=L.filter(i=>i.owner===other());
  return L.length?`<ul class="grp">${L.sort(byUrg).map(row).join('')}</ul>`:empty(S.q?'No matches':'All stocked up',S.q?'Try another search.':'Nothing needs buying right now. OK Home.');
 }
 let L=filt(S.items);if(S.only[t])L=L.filter(needs);
 const key=i=>i[KEY[t]]||'Other';
 const order=t==='stores'?S.cfg.stores:S.cfg.areas;
 const g={};L.forEach(i=>(g[key(i)]=g[key(i)]||[]).push(i));
 const keys=[...order.filter(k=>g[k]),...Object.keys(g).filter(k=>!order.includes(k))];
 if(!keys.length)return empty(S.q?'No matches':'All stocked up',S.q?'Try another search.':'Nothing needs buying right now.');
 return keys.map(k=>{const n=g[k].filter(needs).length;return `<div class="sh"><b>${esc(k)}</b><small>${n?n+' to buy':'All set'}</small></div><ul class="grp">${g[k].sort(byUrg).map(row).join('')}</ul>`}).join('');
}
function settings(){
 const L=(k,title)=>`<div class="fl">${title}</div><div class="fg">${S.cfg[k].map((v,i)=>`<div class="crow"><span>${esc(v)}</span><button class="x" data-a="cdel" data-v="${k}:${i}" aria-label="Remove ${esc(v)}"><i></i></button></div>`).join('')}<form class="crow" data-k="${k}"><input dir="auto" placeholder="Add ${title.toLowerCase().replace(/ies$/,'y').replace(/s$/,'')}…" aria-label="Add to ${title}"><button class="lnk r" type="submit">Add</button></form></div>`;
 return `<div class="fl">Signed in</div><div class="fg"><div class="f">${av(S.me)}<span>${S.me}</span><button class="lnk r" data-a="switch">Switch to ${other()}</button></div></div>
 <div class="fl">Reminders</div><div class="fg"><div class="f"><span>Flag items this many days before they're due</span><div class="step"><button data-a="step" data-v="s-lead:-1" aria-label="Fewer days">−</button><input id="s-lead" type="number" inputmode="numeric" min="0" max="14" value="${+S.cfg.lead||3}" aria-label="Days before due"><button data-a="step" data-v="s-lead:1" aria-label="More days">+</button></div></div></div>
 <p class="foot">Items and payments due within this window get an orange badge, and the tab badges count what's yours. Phone notifications need the native iOS app.</p>
 ${L('stores','Stores')}${L('areas','Home areas')}${L('cats','Categories')}${L('payCats','Payment categories')}${L('methods','Payment methods')}
 <div class="fl">Data</div><div class="fg"><button class="act" data-a="copy">Copy all items as JSON</button></div>
 <p class="foot">${S.mode==='db'?'Saved on the OK Home server: Or and Kobi see the same list.':'Not connected to the server.'} ${S.items.length} items.</p>`;
}

// ---------- sheets ----------
function sheet(h){$('#sheet').innerHTML=`<div class="ov" data-a="close-ov"><div class="sheet" role="dialog" aria-modal="true">${h}</div></div>`;const i=$('#sheet input:not([type=hidden])');if(i&&!matchMedia('(pointer:coarse)').matches)i.focus()}
const close=()=>{$('#sheet').innerHTML='';draft=null;P=null};
const opts=(arr,v)=>{const a=v&&!arr.includes(v)?[...arr,v]:arr;return a.map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join('')};
function edit(id){
 const it=S.items.find(i=>i.id===id);
 draft=it?{...it}:{id:'i'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),name:'',brand:'',emoji:'',category:S.cfg.cats[0],area:S.cfg.areas[0],store:S.cfg.stores[0],owner:S.me,freqN:1,freqU:'w',qty:0,unit:'',minQty:null,last:null,lastBy:'',notes:'',history:[]};
 const d=draft,s=it&&st(it);
 sheet(`<div class="sbar"><button class="lnk" data-a="close">Cancel</button><h2>${it?'Item':'New Item'}</h2><button class="lnk r" data-a="save" id="saveb" ${d.name?'':'disabled'}>${it?'Save':'Add'}</button></div>
 <div class="fg"><div class="f l"><input class="emo" id="f-emoji" value="${esc(d.emoji)}" placeholder="🛒" aria-label="Emoji" maxlength="4"><input id="f-name" dir="auto" value="${esc(d.name)}" placeholder="Item name (any language)" aria-label="Item name" autocomplete="off"></div><div class="f l"><label for="f-brand" style="flex:none;width:58px">Brand</label><input id="f-brand" dir="auto" value="${esc(d.brand||'')}" placeholder="e.g. תנובה, Fairy" autocomplete="off"></div></div>
 ${it?`<div class="fg"><button class="act" data-a="buy" data-v="${esc(it.id)}">Mark as bought</button></div>`:''}
 <div class="fl">Stock</div><div class="fg">
  <div class="f"><span>At home now</span><div class="step"><button data-a="step" data-v="f-qty:-1" aria-label="Decrease">−</button><input id="f-qty" type="number" inputmode="decimal" min="0" value="${+d.qty||0}" aria-label="Quantity at home"><button data-a="step" data-v="f-qty:1" aria-label="Increase">+</button></div></div>
  <div class="f"><label for="f-unit">Unit</label><input id="f-unit" dir="auto" value="${esc(d.unit)}" placeholder="packs, liters…"></div>
  <div class="f"><label for="f-min">Flag when at or below</label><input id="f-min" type="number" inputmode="decimal" min="0" value="${d.minQty??''}" placeholder="Optional"></div></div>
 <div class="fl">Schedule</div><div class="fg">
  <div class="f"><label for="f-freq">Buy</label><select id="f-freq">${FREQ.map(f=>`<option value="${f[0]}${f[1]}" ${f[0]==d.freqN&&f[1]==d.freqU?'selected':''}>${f[2]}</option>`).join('')}${FREQ.some(f=>f[0]==d.freqN&&f[1]==d.freqU)?'':`<option value="${+d.freqN}${esc(d.freqU)}" selected>${fLabel(d.freqN,d.freqU)}</option>`}<option value="custom">Custom…</option></select></div>
  <div class="f" id="cust" hidden><span>Every</span><input id="f-n" type="number" min="1" value="${+d.freqN||1}" style="max-width:60px" aria-label="Every how many"><select id="f-u" aria-label="Unit of time"><option value="d" ${d.freqU==='d'?'selected':''}>days</option><option value="w" ${d.freqU==='w'?'selected':''}>weeks</option><option value="m" ${d.freqU==='m'?'selected':''}>months</option></select></div>
  <div class="f"><label for="f-last">Last bought</label><input id="f-last" type="date" value="${esc(d.last||'')}" max="${ds(today())}"></div>
  ${s&&s.due?`<div class="f"><span>Next due</span><span class="v">${nice(s.due)}</span></div>`:''}</div>
 <div class="fl">Where</div><div class="fg">
  <div class="f"><label for="f-cat">Category</label><select id="f-cat">${opts(S.cfg.cats,d.category)}</select></div>
  <div class="f"><label for="f-area">Home area</label><select id="f-area">${opts(S.cfg.areas,d.area)}</select></div>
  <div class="f"><label for="f-store">Store</label><select id="f-store">${opts(S.cfg.stores,d.store)}</select></div></div>
 <div class="fl">Who buys it</div><div class="fg"><div class="f"><span>Responsible</span><div class="seg" id="own">${ownSeg(d.owner)}</div></div></div>
 <div class="fl">Notes</div><div class="fg"><div class="f"><textarea id="f-notes" dir="auto" placeholder="Brand, size, anything to remember" aria-label="Notes">${esc(d.notes)}</textarea></div></div>
 ${it&&it.history&&it.history.length?`<div class="fl">Purchase history</div><div class="fg">${it.history.map(h=>`<div class="f hist">${esc(h.by)} bought ${+h.q||0} ${esc(it.unit||'')}<span>${nice(pd(h.d))}</span></div>`).join('')}</div>`:''}
 ${it?'<div class="fg"><button class="act red" data-a="del">Delete item</button></div>':''}`);
}
const ownSeg=o=>[['Or','Or'],['Kobi','Kobi'],['','Anyone']].map(([v,l])=>`<button data-a="own" data-v="${v}" class="${(o||'')===v?'on':''}" aria-pressed="${(o||'')===v}">${l}</button>`).join('');
function buySheet(id){
 const it=S.items.find(i=>i.id===id);if(!it)return;
 sheet(`<div class="sbar"><button class="lnk" data-a="close">Cancel</button><h2>Bought</h2><button class="lnk r" data-a="bdone" data-v="${esc(id)}">Done</button></div>
 <div class="big"><div class="e" aria-hidden="true">${esc(it.emoji||'🛒')}</div><b><bdi>${esc(it.name)}</bdi></b>${it.brand?`<p><bdi>${esc(it.brand)}</bdi></p>`:''}<p>How many do you have at home now?</p></div>
 <div class="bstep"><button data-a="step" data-v="b-qty:-1" aria-label="Decrease">−</button><input id="b-qty" type="number" inputmode="decimal" min="0" value="${(+it.qty||0)+1}" aria-label="Quantity now"><button data-a="step" data-v="b-qty:1" aria-label="Increase">+</button></div>
 <p class="foot" style="text-align:center;margin:0">${esc(it.unit||'')} · next due ${nice(plus(ds(today()),+it.freqN||1,it.freqU||'w'))}</p>`);
}

// ---------- data ----------
const strip=it=>{const o={...it};delete o.id;return o};
const KK=c=>c==='payments'?'pays':'items';
function persist(it,prev,c='items'){
 const k=KK(c),i=S[k].findIndex(x=>x.id===it.id);if(i<0)S[k].push(it);else S[k][i]=it;render();
 track(API.put(c,it.id,strip(it))).catch(()=>fail(prev,it.id,c));
}
function removeIt(id,c='items'){
 const k=KK(c),it=S[k].find(i=>i.id===id);S[k]=S[k].filter(i=>i.id!==id);render();
 track(API.del(c,id)).catch(()=>fail(it,id,c));
 toast(`${it?it.name:'Item'} deleted`,()=>it&&persist(it,null,c));
}
function fail(prev,id,c='items'){
 const k=KK(c);
 if(prev){const i=S[k].findIndex(x=>x.id===id);if(i<0)S[k].push(prev);else S[k][i]=prev}else S[k]=S[k].filter(x=>x.id!==id);
 render();toast("Couldn't save. Check your connection and try again.");
}
function saveCfg(){render();track(API.putConfig(S.cfg)).catch(()=>toast("Couldn't save settings."))}
// Holds back polling while a save is in flight, so a stale read can't undo an optimistic change.
function track(p){pending++;return p.finally(()=>pending--)}
function toast(m,undo){
 clearTimeout(toastT);const t=$('#toast');
 t.innerHTML=`<div class="toast" role="status"><span>${esc(m)}</span>${undo?'<button data-a="undo">Undo</button>':''}</div>`;
 t._u=undo;toastT=setTimeout(()=>{t.innerHTML='';t._u=null},5000);
}
function collect(){
 const g=id=>$('#'+id),d=draft;
 d.name=g('f-name').value.trim();d.brand=g('f-brand').value.trim();d.emoji=g('f-emoji').value.trim();d.qty=Math.max(0,+g('f-qty').value||0);d.unit=g('f-unit').value.trim();
 const m=g('f-min').value;d.minQty=m===''?null:Math.max(0,+m);
 const fv=g('f-freq').value;if(fv==='custom'){d.freqN=Math.max(1,+g('f-n').value||1);d.freqU=g('f-u').value}else{d.freqN=parseInt(fv);d.freqU=fv.replace(/\d+/,'')}
 d.last=g('f-last').value||null;d.category=g('f-cat').value;d.area=g('f-area').value;d.store=g('f-store').value;d.notes=g('f-notes').value.trim();
 return d;
}

// ---------- events ----------
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,v=b.dataset.v;
 if(a==='close-ov'){if(e.target===b)close();return}
 switch(a){
  case 'login':S.me=v;ls.set('okh-me',v);S.seg='all';render();break;
  case 'switch':S.me=other();ls.set('okh-me',S.me);render();toast(`Hi ${S.me}!`);break;
  case 'who':S.who=v;render();break;
  case 'tab':if(v==='people')S.pm=ym(today());S.tab=v;ls.set('okh-tab',v);render();scrollTo(0,0);break;
  case 'view':S.view=v;ls.set('okh-view',v);render();break;
  case 'pm':S.pm=v==='0'?ym(today()):ymAdd(S.pm,+v);render();break;
  case 'padd':pedit(null);break;
  case 'popen':pedit(v);break;
  case 'qadd':pedit(null,QUICK[+v]);break;
  case 'pown':P.payer=v;$('#pown').innerHTML=pownSeg(v);break;
  case 'ppay':{const p=S.pays.find(x=>x.id===v);if(!p)break;const rec=(p.paid||{})[S.pm];if(rec){const prev=clone(p),nx=clone(p);delete nx.paid[S.pm];persist(nx,prev,'payments');toast(`${p.name} marked unpaid`,()=>persist(prev,nx,'payments'))}else{b.classList.add('done');setTimeout(()=>paySheet(v),180)}break}
  case 'pdone':{const p=S.pays.find(x=>x.id===v);if(!p)return close();const prev=clone(p),nx=clone(p),m=$('#pay-m').value;nx.paid=nx.paid||{};nx.paid[m]={by:S.me,d:ds(today()),amt:Math.max(0,+$('#pay-amt').value||0)};close();persist(nx,prev,'payments');toast(`${p.name} paid`,()=>persist(prev,nx,'payments'));break}
  case 'psave':{if(!$('#p-name').value.trim())return;const prev=S.pays.find(x=>x.id===P.id);const d=pcollect();close();persist(d,prev&&clone(prev),'payments');toast(prev?'Saved':`${d.name} added`);break}
  case 'pdel':if(b.dataset.sure){const id=P.id;close();removeIt(id,'payments')}else{b.dataset.sure=1;b.textContent='Tap again to delete'}break;
  case 'seg':S.seg=v;render();break;
  case 'add':edit(null);break;
  case 'open':edit(v);break;
  case 'buy':{const c=b.classList.contains('chk')?b:null;if(c)c.classList.add('done');setTimeout(()=>{if(c)c.classList.remove('done');buySheet(v)},c?180:0);break}
  case 'bdone':{
   const it=S.items.find(i=>i.id===v);if(!it)return close();
   const prev={...it,history:[...(it.history||[])]},q=Math.max(0,+$('#b-qty').value||0),d=ds(today());
   const nx={...it,qty:q,last:d,lastBy:S.me,history:[{d,by:S.me,q},...(it.history||[])].slice(0,10)};
   close();if(navigator.vibrate)try{navigator.vibrate(15)}catch(x){}
   const r=$('#r-'+CSS.escape(v));if(r&&!needs(nx)&&(S.view==='buy'||S.only[S.view]))r.classList.add('gone');
   setTimeout(()=>persist(nx,prev),r?260:0);toast(`${it.name} bought`,()=>persist(prev,nx));break}
  case 'step':{const[id,dd]=v.split(':'),i=$('#'+id),lo=i.min===''?0:+i.min,hi=i.max===''?9999:+i.max;i.value=Math.max(lo,Math.min(hi,(+i.value||0)+ +dd));i.dispatchEvent(new Event('change',{bubbles:true}));break}
  case 'own':draft.owner=v;$('#own').innerHTML=ownSeg(v);break;
  case 'save':{if(!$('#f-name').value.trim())return;const prev=S.items.find(i=>i.id===draft.id);const d=collect();close();persist(d,prev&&{...prev});toast(prev?'Saved':`${d.name} added`);break}
  case 'del':if(b.dataset.sure){const id=draft.id;close();removeIt(id)}else{b.dataset.sure=1;b.textContent='Tap again to delete'}break;
  case 'close':close();break;
  case 'undo':{const t=$('#toast');if(t._u)t._u();t.innerHTML='';t._u=null;break}
  case 'cdel':{const[k,i]=v.split(':');S.cfg={...S.cfg,[k]:S.cfg[k].filter((_,j)=>j!=i)};saveCfg();break}
  case 'copy':{const txt=JSON.stringify(S.items,null,2);(navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>toast('Copied to clipboard'),()=>toast("Couldn't copy here"));break}
 }
});
document.addEventListener('input',e=>{
 if(e.target.id==='q'){S.q=e.target.value;relist()}
 if(e.target.id==='f-name')$('#saveb').disabled=!e.target.value.trim();
 if(e.target.id==='p-name')$('#psaveb').disabled=!e.target.value.trim();
});
document.addEventListener('change',e=>{
 const t=e.target;
 if(t.id==='only'){S.only[S.tab==='stock'?S.view:S.tab]=t.checked;relist()}
 if(t.id==='p-freq')$('#p-startrow').hidden=t.value==='1';
 if(t.id==='s-lead'){const n=Math.max(0,Math.min(14,+t.value||0));if(n!==S.cfg.lead){S.cfg={...S.cfg,lead:n};saveCfg()}}
 if(t.id==='f-freq')$('#cust').hidden=t.value!=='custom';
});
document.addEventListener('submit',e=>{
 e.preventDefault();const f=e.target,k=f.dataset.k,i=f.querySelector('input'),v=i.value.trim();
 if(k&&v&&!S.cfg[k].includes(v)){S.cfg={...S.cfg,[k]:[...S.cfg[k],v]};saveCfg()}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#sheet').innerHTML)close()});

// ---------- payments ----------
const ym=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}`;
const ymAdd=(m,n)=>{const[y,mo]=m.split('-').map(Number);return ym(new Date(y,mo-1+n,1))};
const ymDiff=(a,b)=>{const[y1,m1]=a.split('-').map(Number),[y2,m2]=b.split('-').map(Number);return (y1-y2)*12+(m1-m2)};
const ymName=m=>{const[y,mo]=m.split('-').map(Number);return new Date(y,mo-1,1).toLocaleDateString('en-GB',{month:'long',year:'numeric'})};
const money=n=>'₪'+(+n||0).toLocaleString('en-US',{maximumFractionDigits:2});
const ord=n=>n+((n%10==1&&n!=11)?'st':(n%10==2&&n!=12)?'nd':(n%10==3&&n!=13)?'rd':'th');
S.pm=ym(today());if(!TABS[S.tab])S.tab='stock';if(!VIEWS[S.view])S.view='buy';
const PFREQ=[[1,'Monthly'],[2,'Every 2 months'],[3,'Every 3 months'],[6,'Every 6 months'],[12,'Yearly']];
const QUICK=[['🏠','Rent','Housing',1],['🏛️','Arnona','Housing',2],['🏢','Building fee','Housing',1],['💡','Electricity','Utilities',2],['💧','Water','Utilities',2],['🔥','Gas','Utilities',1],['🌐','Internet','Communication',1],['📱','Phone','Communication',1],['🛡️','Insurance','Insurance',1],['🎬','Streaming','Subscriptions',1]];
const applies=(p,m)=>{const k=ymDiff(m,p.start||m);return k>=0&&k%(+p.freq||1)===0};
function pst(p,m){
 const rec=(p.paid||{})[m];if(rec)return{k:'paid',rec,amt:+rec.amt||0};
 const[y,mo]=m.split('-').map(Number),due=new Date(y,mo-1,Math.min(+p.day||1,new Date(y,mo,0).getDate())),days=Math.round((due-today())/864e5);
 if(p.auto&&days<=0)return{k:'auto',due,days,amt:+p.amount||0};
 return{k:days<0?'over':days<=(+S.cfg.lead||3)?'soon':'up',due,days,amt:+p.amount||0};
}
function pbadge(s){const d=s.days;switch(s.k){
 case 'paid':return['green',`Paid by ${s.rec.by}`];case 'auto':return['green','Auto-paid'];
 case 'over':return['red',`Overdue ${-d} day${d===-1?'':'s'}`];
 case 'soon':return['orange',d===0?'Due today':d===1?'Due tomorrow':`Due in ${d} days`];
 default:return['grey',`Due ${nice(s.due)}`]}}
function payCount(){const m=ym(today());return S.pays.filter(p=>applies(p,m)&&(p.payer===S.me||p.payer==='Shared')&&['over','soon'].includes(pst(p,m).k)).length}
function prow({p,s}){
 const[c,b]=pbadge(s),done=s.k==='paid'||s.k==='auto';
 return `<li class="row"><button class="chk ${done?'done':''}" data-a="ppay" data-v="${esc(p.id)}" aria-label="${done?'Mark unpaid':'Mark paid'}: ${esc(p.name)}"><i></i></button><button class="rm" data-a="popen" data-v="${esc(p.id)}"><span class="em" aria-hidden="true">${esc(p.emoji||'💳')}</span><span class="rt"><b><bdi>${esc(p.name)}</bdi></b><small><span class="bdg ${c}">${b}</span><span>${ord(Math.min(+p.day||1,31))}<span class="x2"> · ${esc(p.method||'')}</span></span></small></span><span class="rr"><span class="amt">${money(s.amt)}</span>${+p.freq>1?`<span class="qty">${esc(PFREQ.find(f=>f[0]==p.freq)?.[1]||'')}</span>`:''}</span>${av(p.payer||'Shared','s')}</button></li>`;
}
function payList(){
 const m=S.pm,quick=`<div class="chips">${QUICK.map((q,i)=>`<button data-a="qadd" data-v="${i}">${q[0]} ${q[1]}</button>`).join('')}</div>`;
 if(!S.pays.length)return empty('No payments yet','Add the bills you pay every month, or start from one of these:',2)+quick;
 const L=S.pays.filter(p=>applies(p,m)).map(p=>({p,s:pst(p,m)})).sort((a,b)=>(+a.p.day||1)-(+b.p.day||1)||a.p.name.localeCompare(b.p.name));
 if(!L.length)return empty('Nothing due this month','No payment repeats in '+ymName(m)+'.');
 const tot=L.reduce((a,x)=>a+x.s.amt,0),paid=L.filter(x=>x.s.k==='paid'||x.s.k==='auto').reduce((a,x)=>a+x.s.amt,0),by={Or:0,Kobi:0,Shared:0};
 L.forEach(x=>by[x.p.payer||'Shared']=(by[x.p.payer||'Shared']||0)+x.s.amt);
 const open=L.filter(x=>!['paid','auto'].includes(x.s.k)),done=L.filter(x=>['paid','auto'].includes(x.s.k));
 return `<div class="sum"><div class="sums"><div><span>This month</span><b>${money(tot)}</b></div><div><span>Paid</span><b class="g">${money(paid)}</b></div><div><span>Left</span><b>${money(tot-paid)}</b></div></div><div class="bar" role="img" aria-label="${tot?Math.round(paid/tot*100):0}% paid"><i style="width:${tot?paid/tot*100:0}%"></i></div><div class="who2">${['Or','Kobi','Shared'].map(u=>`<span>${av(u,'s')}${u} <b>${money(by[u])}</b></span>`).join('')}</div></div>
 ${open.length?`<div class="sh"><b>To pay</b><small>${open.length} left</small></div><ul class="grp">${open.map(prow).join('')}</ul>`:''}
 ${done.length?`<div class="sh"><b>Paid</b><small>${done.length} done</small></div><ul class="grp">${done.map(prow).join('')}</ul>`:''}`;
}
const pownSeg=o=>['Or','Kobi','Shared'].map(v=>`<button data-a="pown" data-v="${v}" class="${o===v?'on':''}" aria-pressed="${o===v}">${v}</button>`).join('');
function pedit(id,q){
 const p=S.pays.find(x=>x.id===id);
 P=p?clone(p):{id:'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),emoji:q?q[0]:'',name:q?q[1]:'',amount:'',day:1,freq:q?q[3]:1,start:S.pm,category:q?q[2]:S.cfg.payCats[0],payer:'Shared',method:S.cfg.methods[0],auto:false,notes:'',paid:{}};
 const d=P,hist=Object.entries(d.paid||{}).sort((a,b)=>b[0].localeCompare(a[0])).slice(0,12);
 sheet(`<div class="sbar"><button class="lnk" data-a="close">Cancel</button><h2>${p?'Payment':'New Payment'}</h2><button class="lnk r" data-a="psave" id="psaveb" ${d.name?'':'disabled'}>${p?'Save':'Add'}</button></div>
 <div class="fg"><div class="f l"><input class="emo" id="p-emoji" value="${esc(d.emoji)}" placeholder="💳" aria-label="Emoji" maxlength="4"><input id="p-name" dir="auto" value="${esc(d.name)}" placeholder="Payment name (any language)" aria-label="Payment name" autocomplete="off"></div></div>
 <div class="fl">Amount</div><div class="fg">
  <div class="f"><label for="p-amt">Amount (₪)</label><input id="p-amt" type="number" inputmode="decimal" min="0" value="${esc(d.amount)}" placeholder="0"></div>
  <div class="f"><span>Due on day</span><div class="step"><button data-a="step" data-v="p-day:-1" aria-label="Earlier">−</button><input id="p-day" type="number" inputmode="numeric" min="1" max="31" value="${+d.day||1}" aria-label="Day of month"><button data-a="step" data-v="p-day:1" aria-label="Later">+</button></div></div>
  <div class="f"><label for="p-freq">Repeats</label><select id="p-freq">${PFREQ.map(f=>`<option value="${f[0]}" ${f[0]==d.freq?'selected':''}>${f[1]}</option>`).join('')}</select></div>
  <div class="f" id="p-startrow" ${+d.freq>1?'':'hidden'}><label for="p-start">First month it's due</label><input id="p-start" type="month" value="${esc(d.start||S.pm)}"></div>
  <div class="f"><label for="p-auto">Paid automatically</label><input id="p-auto" class="sw" type="checkbox" ${d.auto?'checked':''}></div></div>
 <p class="foot">Automatic payments count as paid once their day arrives. Bi-monthly bills like electricity, water and arnona only show in the months they're due.</p>
 <div class="fl">Details</div><div class="fg">
  <div class="f"><label for="p-cat">Category</label><select id="p-cat">${opts(S.cfg.payCats,d.category)}</select></div>
  <div class="f"><label for="p-method">Paid by</label><select id="p-method">${opts(S.cfg.methods,d.method)}</select></div>
  <div class="f"><span>Who pays</span><div class="seg" id="pown">${pownSeg(d.payer)}</div></div></div>
 <div class="fl">Notes</div><div class="fg"><div class="f"><textarea id="p-notes" dir="auto" placeholder="Account number, provider, anything to remember" aria-label="Notes">${esc(d.notes)}</textarea></div></div>
 ${hist.length?`<div class="fl">History</div><div class="fg">${hist.map(([m,r])=>`<div class="f hist">${ymName(m)} · ${esc(r.by)}<span>${money(r.amt)}</span></div>`).join('')}</div>`:''}
 ${p?'<div class="fg"><button class="act red" data-a="pdel">Delete payment</button></div>':''}`);
}
function pcollect(){
 const g=id=>$('#'+id),d=P;
 d.emoji=g('p-emoji').value.trim();d.name=g('p-name').value.trim();d.amount=Math.max(0,+g('p-amt').value||0);
 d.day=Math.max(1,Math.min(31,+g('p-day').value||1));d.freq=+g('p-freq').value||1;d.start=d.freq>1?(g('p-start').value||S.pm):(d.start||S.pm);
 d.auto=g('p-auto').checked;d.category=g('p-cat').value;d.method=g('p-method').value;d.notes=g('p-notes').value.trim();
 return d;
}
function paySheet(id){
 const p=S.pays.find(x=>x.id===id);if(!p)return;
 sheet(`<div class="sbar"><button class="lnk" data-a="close">Cancel</button><h2>Paid</h2><button class="lnk r" data-a="pdone" data-v="${esc(id)}">Done</button></div>
 <div class="big"><div class="e" aria-hidden="true">${esc(p.emoji||'💳')}</div><b><bdi>${esc(p.name)}</bdi></b><p>How much was paid for ${ymName(S.pm)}?</p></div>
 <input type="hidden" id="pay-m" value="${S.pm}">
 <div class="bstep"><span style="font-size:32px;color:var(--ink2)">₪</span><input id="pay-amt" type="number" inputmode="decimal" min="0" value="${+p.amount||0}" aria-label="Amount paid" style="width:170px"></div>`);
}

function peopleList(){
 if(S.mode==='loading')return '';
 const w=S.who||S.me,own=w==='Shared'?'':w,only=S.only.people,m=ym(today()),none=t=>`<div class="grp" style="padding:14px 16px;color:var(--ink2);font-size:15px">${t}</div>`;
 let I=S.items.filter(i=>(i.owner||'')===own);const iDue=I.filter(needs).length;if(only)I=I.filter(needs);
 let Pp=S.pays.filter(p=>(p.payer||'Shared')===w&&applies(p,m)).map(p=>({p,s:pst(p,m)})).sort((a,b)=>(+a.p.day||1)-(+b.p.day||1));
 const left=Pp.filter(x=>!['paid','auto'].includes(x.s.k)),leftAmt=left.reduce((a,x)=>a+x.s.amt,0);if(only)Pp=left;
 return `<div class="sh">${av(w)}<b>${w==='Shared'?'Shared & unassigned':esc(w)}</b></div>
 <div class="sh" style="padding-top:6px"><b style="font-size:17px">Stock</b><small>${iDue?iDue+' to buy':'All set'}</small></div>${I.length?`<ul class="grp">${I.sort(byUrg).map(row).join('')}</ul>`:none(only?'Nothing to buy right now.':'No items yet.')}
 <div class="sh"><b style="font-size:17px">Payments · ${ymName(m)}</b><small>${left.length?money(leftAmt)+' left':'All paid'}</small></div>${Pp.length?`<ul class="grp">${Pp.map(prow).join('')}</ul>`:none(only?'Nothing left to pay this month.':'No payments this month.')}`;
}
const POLL_MS=15000;
async function load(){
 if(pending)return;
 try{
  const[items,pays,cfg]=await Promise.all([API.list('items'),API.list('payments'),API.config()]);
  if(pending)return;
  const snap=JSON.stringify([items,pays,cfg]);
  if(snap===lastSnap&&S.mode==='db')return;
  lastSnap=snap;S.items=items;S.pays=pays;S.cfg={...DEF,...cfg};S.mode='db';render();
 }catch(x){
  if(S.mode!=='err'){S.mode='err';S.err=S.items.length?"Can't reach the server. Showing the last saved list.":"Couldn't load your home.";render()}
 }
}
function connect(){
 load();setInterval(load,POLL_MS);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});
}
const fav=document.createElement('link');fav.rel='icon';fav.href='data:image/svg+xml,'+encodeURIComponent(icon(64).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '));document.head.appendChild(fav);
render();connect();
}
