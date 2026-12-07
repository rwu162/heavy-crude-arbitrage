/* ===================== v7 TRADE MODULE =====================
   Sits on top of the v5 dashboard (src/base_v5.html).
   Flow: pick a supplier -> pick a refinery -> choose and confirm a pipeline route
   -> Economics opens with that trip and EMPTY inputs -> user enters numbers -> Calculate.
   All money is stored in US$/bbl and shown in US$ or C$ (header switch, planning FX rate). */
(function(){
const RECEIPT_HUB={Edmonton:'edm',Hardisty:'har',Kerrobert:'ker'};
const SEL={co:null,caseId:null,origin:null,buyer:null,corr:null};
const V={cur:'USD'};
window.V7=()=>({SEL,CALC});

/* ---------- helpers ---------- */
const K=()=>V.cur==='CAD'?(+FX||1.4):1, CUR=()=>V.cur==='CAD'?'C$':'US$';
const toD=v=>v==null||v===''?'':+(v*K()).toFixed(4), fromD=v=>v/K();
const fm=v=>(v<-0.004?'−':'')+CUR()+Math.abs(v*K()).toFixed(2);
const fs=v=>(v<-0.004?'−':v>0.004?'+':'')+Math.abs(v*K()).toFixed(2);
const fmon=v=>{const a=Math.abs(v*K()),s=v<0?'−':'';return s+CUR()+(a>=1e6?(a/1e6).toFixed(2)+'M':a>=1e3?(a/1e3).toFixed(0)+'k':a.toFixed(0))};
const caseOf=id=>cases.find(c=>c.id===id),buyerOf=id=>buyers.find(b=>b.id===id),corrOf=id=>corridors.find(k=>k.id===id);
const coOf=id=>data.find(c=>c.id===id);
const optsFor=bid=>corridors.filter(k=>k.buyers.includes(bid));
const isCo=id=>!!coOf(id);
const coName=co=>coNames[co]||(coOf(co)||{}).name||co;
function defaultOrigin(co){const a=cases.find(c=>c.co===co);if(a)return a.origin;const c=coOf(co),h=c&&c.assets[0]&&c.assets[0][3];return RECEIPT_HUB[h]?h:'Hardisty'}
function supName(){const a=SEL.caseId&&caseOf(SEL.caseId);return a?a.name:coName(SEL.co)}
function chooseCorr(){if(!SEL.buyer)return;const o=optsFor(SEL.buyer);if(!o.find(k=>k.id===SEL.corr)){const b=buyerOf(SEL.buyer);SEL.corr=(o.find(k=>k.id===b.corridor)||o[0]||{}).id||null}}
function legsOf(){return SEL.corr&&SEL.buyer?corridorLegs(SEL.corr,SEL.origin||'Hardisty',SEL.buyer):[]}
function setSupplier(co,caseId){SEL.co=co;const a=caseId&&caseOf(caseId);SEL.caseId=a?a.id:((cases.find(c=>c.co===co)||{}).id||null);SEL.origin=SEL.caseId?caseOf(SEL.caseId).origin:defaultOrigin(co);chooseCorr();tradeChanged()}
function clearAll(){Object.keys(SEL).forEach(k=>SEL[k]=null);tradeChanged()}
function tradeChanged(){CALC.done=false}

/* ---------- CSS ---------- */
const css=document.createElement('style');css.textContent=`
.tbar{background:#f3f7f4;border:1px solid #dbe7e4;border-radius:8px;padding:10px 12px;margin:0 0 14px}
.tbar .tsteps{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.tchip{display:inline-flex;align-items:center;gap:6px;border:1px solid #c9dbd4;background:#fff;border-radius:14px;padding:4px 6px 4px 10px;font-size:11px;color:var(--ink)}
.tchip.empty{border-style:dashed;color:#7d918d;padding-right:10px}.tchip b{font-weight:600}.tchip button{border:0;background:#eef3f1;border-radius:50%;width:18px;height:18px;line-height:16px;font-size:12px;color:#47605d;cursor:pointer;padding:0}
.tarrow{color:#9db1ac;font-size:12px}.thint{font-size:11px;color:#47605d;margin:8px 0 0}
.ropt{display:block;width:100%;text-align:left;background:#fff;border:1px solid var(--line);border-left:4px solid #c9dbd4;border-radius:6px;padding:10px 12px;margin:0 0 8px;color:var(--ink);cursor:pointer}
.ropt:hover{background:#f7faf8}.ropt.on{border-left-color:#008c82;background:#eef7f4;box-shadow:0 0 0 1px #008c82 inset}
.ropt b{font-size:12px}.ropt ol{margin:6px 0 0;padding-left:18px;font-size:11px;color:#47605d;line-height:1.55}.ropt .rmeta{font-size:10.5px;color:#7d918d;margin-top:4px}
.tconfirm{width:100%;margin-top:6px;background:#0b4f4a!important;color:#fff!important;border-color:#0b4f4a!important;font-weight:bold;padding:11px!important}
.tconfirm:disabled{opacity:.45}
#detail .pricebox,#detail #goecon,#detail button[onclick^="buildRoute"],#chaindetail .bigresult,#chaindetail .bigresult+p,#chaindetail #ccecon,#chaindetail #cdecon{display:none!important}
.curtog{display:inline-flex;border:1px solid var(--line);border-radius:16px;overflow:hidden;margin-left:10px;vertical-align:middle}.curtog button{border:0;background:#fff;padding:6px 11px;font-size:11px;color:var(--ink);cursor:pointer}.curtog button.on{background:var(--ink);color:#fff}
#calc .econgrid{display:grid;grid-template-columns:minmax(300px,380px) minmax(0,1fr);gap:28px;align-items:start}
#calc .cin label{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:12px;color:var(--ink);margin:0 0 8px}
#calc .cin label span{flex:1}#calc .cin label small{display:block;font-size:10px;color:#7d918d}
#calc .cin input{width:110px;border:1px solid #c9dbd4;border-radius:5px;padding:7px;font-size:12px;text-align:right}
#calc .cin input.miss{border-color:#c0582a;background:#fff3ef}
#calc .cin select{width:100%;padding:7px;border:1px solid #c9dbd4;border-radius:5px;background:#fff;font-size:12px;margin:3px 0 8px}
#calc .req{color:#c0582a}
#calc .calcbtn{width:100%;background:#008c82;color:#fff;border:0;border-radius:6px;padding:13px;font-size:14px;font-weight:bold;cursor:pointer;margin-top:4px}#calc .calcbtn:hover{background:#007a71}
#calc .calcerr{font-size:11.5px;color:#c0582a;margin:8px 0 0}
#calc .placeholder{border:1px dashed #c9dbd4;border-radius:8px;padding:40px 24px;text-align:center;color:#7d918d;font-size:13px;line-height:1.7}
#calc .stale{position:relative}#calc .stale>*{opacity:.35}#calc .stale:after{content:'Inputs changed · press Calculate to update';position:absolute;top:18px;left:50%;transform:translateX(-50%);background:#193c3e;color:#fff;border-radius:14px;padding:6px 14px;font-size:12px;opacity:1}
#calc .rtable td{font-size:12px;padding:7px 4px;border-bottom:1px dashed var(--line)}#calc .rtable td:last-child{text-align:right;font-variant-numeric:tabular-nums}
@media(max-width:1000px){#calc .econgrid{grid-template-columns:1fr}}`;document.head.append(css);

/* ---------- navigation: Map · Value chain · Economics ---------- */
const nav=document.querySelector('nav.tabs');
nav.innerHTML='<button data-view="explore">Map</button><button data-view="chain">Value chain</button><button data-view="econ">Economics</button>';
const _view=view;view=function(v){if(!['explore','chain','econ'].includes(v))v='explore';_view(v);document.querySelectorAll('nav.tabs [data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===v));
 if(v==='econ')renderCalc();if(v==='explore')syncMap(false);if(v==='chain')setTimeout(chainTrade,30)};
nav.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>view(b.dataset.view));

/* ---------- header: USD / CAD switch ---------- */
(function(){const fx=document.getElementById('fxGlobal'),lab=fx&&fx.closest('label');const html=`<span class="curtog" id="curtog" title="Show figures in US$ or C$ (at the planning rate)"><button data-cur="USD" class="on">USD</button><button data-cur="CAD">CAD</button></span>`;
 if(lab)lab.insertAdjacentHTML('afterend',html);else nav.insertAdjacentHTML('afterend',html);
 document.querySelectorAll('#curtog [data-cur]').forEach(b=>b.onclick=()=>{V.cur=b.dataset.cur;document.querySelectorAll('#curtog [data-cur]').forEach(x=>x.classList.toggle('on',x.dataset.cur===V.cur));if(document.getElementById('econ').classList.contains('active'))renderCalc()})})();
const _sfx=setFX;setFX=function(...a){const r=_sfx.apply(this,a);if(document.getElementById('econ').classList.contains('active'))renderCalc();return r};

/* ---------- MAP ---------- */
function tradeBar(){const b=SEL.buyer&&buyerOf(SEL.buyer),k=SEL.corr&&corrOf(SEL.corr);
 const chip=(lbl,val,clr)=>val?`<span class="tchip"${clr?'':' style="padding-right:10px"'}><span>${lbl}: <b>${esc(val)}</b></span>${clr?`<button data-clr="${clr}" title="Clear">×</button>`:''}</span>`:`<span class="tchip empty">${lbl}</span>`;
 const hint=!SEL.co&&!SEL.buyer?'Click a supplier, then a refinery, on the map or in the list.':!SEL.buyer?'Now click a refinery to connect it.':!SEL.co?'Now click a supplier to connect it.':'Choose a pipeline route below, then confirm it.';
 return `<div class="tbar"><div class="eyebrow" style="margin-bottom:6px">BUILD A TRADE</div><div class="tsteps">${chip('Supplier',SEL.co&&supName(),'sup')}<span class="tarrow">→</span>${chip('Refinery',b&&b.short,'buy')}<span class="tarrow">→</span>${chip('Pipeline',SEL.co&&b&&k?k.name:null,'')}</div><p class="thint">${hint} Click a selection again to clear it.</p></div>`}
function bindBar(root){root.querySelectorAll('[data-clr]').forEach(x=>x.onclick=()=>{if(x.dataset.clr==='sup')clearSupplier();else clearBuyer()})}
function decorate(){const d=document.getElementById('detail');if(!d)return;d.querySelector('.tbar')?.remove();d.insertAdjacentHTML('afterbegin',tradeBar());bindBar(d);
 d.querySelectorAll('[data-case]').forEach(x=>x.onclick=()=>locateAsset(x.dataset.case));syncSide()}
function syncSide(){document.querySelectorAll('aside.sidebar [data-id]').forEach(x=>{x.classList.toggle('active',x.dataset.id===SEL.co);x.onclick=()=>select(x.dataset.id)});
 document.querySelectorAll('aside.sidebar [data-buyer]').forEach(x=>{x.classList.toggle('active',x.dataset.buyer===SEL.buyer);x.onclick=()=>selectBuyer(x.dataset.buyer)})}
const _list=list;list=function(...a){const r=_list.apply(this,a);syncSide();return r};

function connectPanel(){const b=buyerOf(SEL.buyer),a=SEL.caseId&&caseOf(SEL.caseId),opts=optsFor(SEL.buyer);
 return `${tradeBar()}<div class="eyebrow">TRADE ROUTE</div><h2>${esc(supName())} → ${esc(b.short)}</h2><p>${esc(coName(SEL.co))}${a?' · '+esc(a.grade):''}</p>
 <div class="tripsel"><label>Receipt point (where PETRONAS buys)<select id="trOrigin">${RECEIPTS.map(o=>`<option ${o===SEL.origin?'selected':''}>${o}</option>`).join('')}</select></label></div>
 <h3 style="margin:14px 0 8px">Pipeline options · ${opts.length}</h3>
 ${opts.map(k=>`<button class="ropt ${k.id===SEL.corr?'on':''}" data-corr="${k.id}"><b>${esc(k.name)}</b><ol>${corridorLegs(k.id,SEL.origin,SEL.buyer).map(l=>`<li>${esc(l.name)}</li>`).join('')}</ol><div class="rmeta">≈ ${k.days} days in transit · deliver to ${esc(b.short)}</div></button>`).join('')}
 <button class="sbutton tconfirm" id="trConfirm" ${SEL.corr?'':'disabled'}>Confirm route → enter numbers</button>
 <p class="source-context-note">Schematic route. Feeder, pipeline space and buyer acceptance are unconfirmed.</p>`}
function syncMap(fit){if(!document.getElementById('detail'))return;
 if(SEL.co&&SEL.buyer){chooseCorr();buyerSel=null;corrSel=null;selected=null;regionalFocus=false;feeders.checked=false;
  routeFocusCase={caseId:SEL.caseId,origin:SEL.origin,buyer:SEL.buyer,corr:SEL.corr};
  if(map.hasLayer(demandLayer))map.removeLayer(demandLayer);if(map.hasLayer(paddGroup))map.removeLayer(paddGroup);
  _list();draw();if(fit&&lastTripPts.length>1)map.fitBounds(lastTripPts,{padding:[40,40]});
  const d=document.getElementById('detail');d.innerHTML=connectPanel();d.scrollTop=0;bindBar(d);
  d.querySelector('#trOrigin').onchange=e=>{SEL.origin=e.target.value;tradeChanged();syncMap(true)};
  d.querySelectorAll('[data-corr]').forEach(x=>x.onclick=()=>{SEL.corr=x.dataset.corr;tradeChanged();syncMap(true)});
  d.querySelector('#trConfirm').onclick=()=>{CALC.done=false;view('econ')};syncSide();return}
 if(!fit)return;
 if(SEL.co){if(SEL.caseId){_loc(SEL.caseId)}else _sel(SEL.co);decorate();return}
 if(SEL.buyer){_sb(SEL.buyer);decorate();return}}

const _sel=select;select=function(id,...rest){if(id==null)return;if(!isCo(id))return _sel(id,...rest);
 if(SEL.co===id&&rest[0]!==false){clearSupplier();return}
 if(SEL.co!==id)setSupplier(id);
 if(SEL.buyer){syncMap(true);return}
 const r=_sel(id,...rest);decorate();return r};
const _loc=locateAsset;locateAsset=function(id,...rest){const a=caseOf(id);if(!a)return _loc(id,...rest);
 if(SEL.caseId===id){clearSupplier();return}
 setSupplier(a.co,id);if(SEL.buyer){syncMap(true);return}
 const r=_loc(id,...rest);decorate();return r};
const _sb=selectBuyer;selectBuyer=function(id,zoom){if(SEL.buyer===id&&zoom!==false){clearBuyer();return}
 if(SEL.buyer!==id){SEL.buyer=id;SEL.corr=null;chooseCorr();tradeChanged()}
 if(SEL.co){syncMap(true);return}
 const r=_sb(id,zoom);decorate();return r};
const _ov=overview;overview=function(){Object.keys(SEL).forEach(k=>SEL[k]=null);tradeChanged();const r=_ov.apply(this,arguments);decorate();return r};
function clearSupplier(){SEL.co=SEL.caseId=SEL.origin=null;tradeChanged();clearTripRoute();
 if(document.getElementById('chain').classList.contains('active')){chainTrade();return}
 if(SEL.buyer){_sb(SEL.buyer,false);decorate()}else overview()}
function clearBuyer(){SEL.buyer=SEL.corr=null;tradeChanged();clearTripRoute();
 if(document.getElementById('chain').classList.contains('active')){chainTrade();return}
 if(SEL.co){if(SEL.caseId)_loc(SEL.caseId);else _sel(SEL.co);decorate()}else overview()}

/* ---------- VALUE CHAIN: supplier and refinery connect ---------- */
const _cn=chainNode;chainNode=function(id){const n=NODES[id];if(!n)return;
 if(n.kind==='seller'){const co=id.slice(2);if(SEL.co===co){clearSupplier();return}setSupplier(co);chainTrade();return}
 if(n.kind==='buyer'){if(SEL.buyer===id){clearBuyer();return}SEL.buyer=id;SEL.corr=null;chooseCorr();tradeChanged();chainTrade();return}
 _cn(id)};
function chainTrade(){if(!document.getElementById('chaindetail'))return;const dt=document.getElementById('chaindetail');
 if(!SEL.co&&!SEL.buyer){chainReset();dt.insertAdjacentHTML('afterbegin',`<div style="grid-column:1/-1">${tradeBar()}</div>`);bindBar(dt);return}
 if(!(SEL.co&&SEL.buyer)){_cn(SEL.co?'s_'+SEL.co:SEL.buyer);dt.insertAdjacentHTML('afterbegin',`<div style="grid-column:1/-1">${tradeBar()}</div>`);bindBar(dt);return}
 chooseCorr();const s='s_'+SEL.co,hub=RECEIPT_HUB[SEL.origin]||'har',ks=SEL.corr?[corrOf(SEL.corr)]:optsFor(SEL.buyer);
 const reach=p=>EDGES.some(e=>e.a===hub&&e.b===p),pp=k=>{const r=k.pipes.filter(reach);return r.length?r:k.pipes};
 const on=new Set([s,hub,SEL.buyer]);ks.forEach(k=>{pp(k).forEach(x=>on.add(x));k.dh.forEach(x=>on.add(x))});
 const eon=new Set();EDGES.forEach((e,i)=>{if((e.a===s&&e.b===hub)||(e.a===hub&&ks.some(k=>pp(k).includes(e.b)))||(ks.some(k=>pp(k).includes(e.a)&&k.dh.includes(e.b)))||(e.b===SEL.buyer&&ks.some(k=>k.dh.includes(e.a))))eon.add(i)});
 chainSel='#trade';chainOn=on;edgeOn=eon;chainPaint();
 const b=buyerOf(SEL.buyer),opts=optsFor(SEL.buyer),k=corrOf(SEL.corr);
 dt.innerHTML=`<div style="grid-column:1/-1">${tradeBar()}</div><div><div class="eyebrow">TRADE ROUTE</div><h3>${esc(supName())} → ${esc(b.short)}</h3>
  <div class="tripsel"><label>Receipt point<select id="ctOrigin">${RECEIPTS.map(o=>`<option ${o===SEL.origin?'selected':''}>${o}</option>`).join('')}</select></label></div>
  <p style="margin:10px 0 6px"><b>Pipeline options · ${opts.length}</b></p>${opts.map(x=>`<button class="ropt ${x.id===SEL.corr?'on':''}" data-corr="${x.id}"><b>${esc(x.name)}</b><div class="rmeta">≈ ${x.days} days</div></button>`).join('')}</div>
  <div><div class="eyebrow">CONFIRMED ROUTE</div>${k?`<h3>${esc(k.name)}</h3><ol class="steps">${tripSteps({caseId:SEL.caseId,origin:SEL.origin,buyer:SEL.buyer,corr:SEL.corr}).map(x=>`<li>${x}</li>`).join('')}</ol>`:'<p>Pick a pipeline route.</p>'}
  <button class="sbutton tconfirm" id="ctConfirm" ${k?'':'disabled'}>Confirm route → enter numbers</button><button class="linkbtn" id="ctMap" style="margin-top:8px">Show on map →</button></div>`;
 bindBar(dt);dt.querySelector('#ctOrigin').onchange=e=>{SEL.origin=e.target.value;tradeChanged();chainTrade()};
 dt.querySelectorAll('[data-corr]').forEach(x=>x.onclick=()=>{SEL.corr=x.dataset.corr;tradeChanged();chainTrade()});
 dt.querySelector('#ctConfirm').onclick=()=>view('econ');dt.querySelector('#ctMap').onclick=()=>{view('explore');syncMap(true)}}
const _cr=chainReset;chainReset=function(){_cr()};

/* ---------- ECONOMICS: blank-input trip calculator ---------- */
const CALC={v:{},legs:{},done:false,stale:false};
const econ=document.querySelector('#econ .fullpanel');
const old=document.createElement('div');old.style.display='none';while(econ.firstChild)old.append(econ.firstChild);econ.append(old);
const calcEl=document.createElement('div');calcEl.id='calc';econ.prepend(calcEl);
const F={vol:['Volume','barrels per day',0],hurdle:['Hurdle','minimum margin you need, per bbl',1],
 wcs:['WCS Hardisty benchmark','per bbl',1,1],padj:['Purchase adjustment vs WCS','supplier / receipt point, per bbl (+ premium, − discount)',1],prem:['Sale price vs WCS at refinery','premium (+) or discount (−), per bbl',1,1],
 feeder:['Feeder / truck to receipt point','per bbl',1],terminal:['Terminal & gathering','per bbl',1],other:['Other variable','per bbl',1],loss:['Line loss','% of cargo value',0],days:['Transit + scheduling','days',0],rate:['Financing rate','% per year',0]};
function inRow(key,lbl,note,money,req,val,legKey){return `<label><span>${lbl}${req?' <b class="req">*</b>':''}<small>${note.replace('per bbl',money?CUR()+'/bbl':'per bbl')}</small></span><input type="number" step="any" ${legKey?`data-leg="${esc(legKey)}"`:`data-k="${key}"`} data-m="${money?1:''}" value="${val==null?'':money?toD(val):val}" placeholder="${req?'required':'blank = 0'}"></label>`}
function row(key){const [l,n,m,r]=F[key];return inRow(key,l,n,m,r,CALC.v[key])}
function renderCalc(){const b=SEL.buyer&&buyerOf(SEL.buyer),k=SEL.corr&&corrOf(SEL.corr),legs=legsOf(),ready=!!(SEL.co&&b&&k);
 const supOpts=`<option value="">Choose a supplier…</option>${Object.keys(coNames).map(co=>`<optgroup label="${esc(coNames[co])}">${cases.filter(c=>c.co===co).map(c=>`<option value="${c.id}" ${c.id===SEL.caseId?'selected':''}>${esc(c.name)} · ${c.origin}</option>`).join('')}</optgroup>`).join('')}`;
 const left=`<div class="tripctx"><div class="eyebrow">THIS TRIP</div>
  <label>Supplier<select id="ccSup">${supOpts}</select></label>
  <label>Receipt point<select id="ccOrigin" ${SEL.co?'':'disabled'}>${RECEIPTS.map(o=>`<option ${o===SEL.origin?'selected':''}>${o}</option>`).join('')}</select></label>
  <label>Refinery<select id="ccBuyer"><option value="">Choose a refinery…</option>${[2,3].map(p=>`<optgroup label="PADD ${p} · ${p===2?'Midwest':'Gulf Coast'}">${buyers.filter(x=>x.padd===p).map(x=>`<option value="${x.id}" ${x.id===SEL.buyer?'selected':''}>${esc(x.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>
  <label>Pipeline route<select id="ccCorr" ${b?'':'disabled'}>${b?optsFor(b.id).map(x=>`<option value="${x.id}" ${x.id===SEL.corr?'selected':''}>${esc(x.name)}</option>`).join(''):'<option>Choose a refinery first</option>'}</select></label>
  ${ready?`<ol class="steps">${tripSteps({caseId:SEL.caseId,origin:SEL.origin,buyer:SEL.buyer,corr:SEL.corr}).map(x=>`<li>${x}</li>`).join('')}</ol><button class="sbutton" id="ccMap">Show this trip on the map →</button>`:''}</div>`;
 const inputs=ready?`<div class="cin">
  <div class="tripstep"><div class="eyebrow">1 · VOLUME & HURDLE</div>${row('vol')}${row('hurdle')}</div>
  <div class="tripstep"><div class="eyebrow">2 · PRICES</div>${row('wcs')}${row('padj')}${row('prem')}</div>
  <div class="tripstep"><div class="eyebrow">3 · PIPELINE TOLLS · THIS ROUTE</div>${SEL.caseId?row('feeder'):''}${legs.map(l=>inRow('',l.name,'per bbl',1,1,CALC.legs[l.name],l.name)).join('')}</div>
  <div class="tripstep"><div class="eyebrow">4 · OTHER COSTS</div>${row('terminal')}${row('other')}${row('loss')}${row('days')}${row('rate')}</div>
  <button class="calcbtn" id="ccGo">Calculate</button><div class="calcerr" id="ccErr"></div>
  <p style="font-size:10.5px;color:var(--muted);margin-top:10px"><b class="req">*</b> required. Other blank boxes count as 0. Money in ${CUR()} (switch in the header).</p>
  <button class="linkbtn" id="ccClear">Clear all numbers</button></div>`:'';
 calcEl.innerHTML=`<div class="vhead"><h2>Trip calculator</h2><p>Pick a supplier, refinery and pipeline route (here, on the map or in the value chain), enter the numbers for that trip, then press Calculate.</p></div>
  <div class="econgrid"><div>${left}${inputs}</div><div style="min-width:0" id="ccOut">${resultsHTML(ready)}</div></div>
  <div class="callout">Scenario analysis only. Figures are user inputs, not bids, offers or reserved transport.</div>`;
 const q=s=>calcEl.querySelector(s);
 q('#ccSup').onchange=e=>{const a=caseOf(e.target.value);if(a)setSupplier(a.co,a.id);else{SEL.co=SEL.caseId=SEL.origin=null;tradeChanged()}renderCalc()};
 q('#ccOrigin').onchange=e=>{SEL.origin=e.target.value;tradeChanged();renderCalc()};
 q('#ccBuyer').onchange=e=>{SEL.buyer=e.target.value||null;SEL.corr=null;chooseCorr();tradeChanged();renderCalc()};
 q('#ccCorr').onchange=e=>{SEL.corr=e.target.value;tradeChanged();renderCalc()};
 if(q('#ccMap'))q('#ccMap').onclick=()=>{view('explore');syncMap(true)};
 if(!ready)return;
 calcEl.querySelectorAll('.cin input').forEach(i=>i.oninput=()=>{const t=i.value.trim();let v=t===''?null:parseFloat(t);if(v!=null&&isNaN(v))return;if(v!=null&&i.dataset.m)v=fromD(v);if(i.dataset.leg)CALC.legs[i.dataset.leg]=v;else CALC.v[i.dataset.k]=v;i.classList.remove('miss');if(CALC.done){CALC.stale=true;q('#ccOut').classList.add('stale')}});
 q('#ccGo').onclick=()=>{const miss=[];calcEl.querySelectorAll('.cin input').forEach(i=>{const req=i.placeholder==='required';const v=i.dataset.leg?CALC.legs[i.dataset.leg]:CALC.v[i.dataset.k];if(req&&v==null){miss.push(i);i.classList.add('miss')}});
  if(miss.length){q('#ccErr').textContent=`Fill in ${miss.length} required box${miss.length>1?'es':''} (marked in red).`;miss[0].focus();return}
  q('#ccErr').textContent='';CALC.done=true;CALC.stale=false;const out=q('#ccOut');out.classList.remove('stale');out.innerHTML=resultsHTML(true);drawWF();out.scrollIntoView({behavior:'smooth',block:'nearest'})};
 q('#ccClear').onclick=()=>{if(!confirm('Clear every number on this page?'))return;CALC.v={};CALC.legs={};CALC.done=false;renderCalc()};
 if(CALC.done)drawWF()}
function compute(){const g=k=>CALC.v[k]==null?0:CALC.v[k],legs=legsOf().map(l=>({n:l.name,v:CALC.legs[l.name]||0}));
 if(SEL.caseId&&CALC.v.feeder)legs.unshift({n:'Feeder / truck to '+SEL.origin,v:g('feeder')});
 const purchase=g('wcs')+g('padj'),sale=g('wcs')+g('prem'),spread=g('prem')-g('padj'),toll=legs.reduce((s,l)=>s+l.v,0),loss=sale*g('loss')/100,fin=purchase*g('rate')/100*g('days')/365,cost=toll+g('terminal')+g('other')+loss+fin,m=spread-cost,h=g('hurdle'),slope=1+g('rate')/100*g('days')/365;
 return{legs,purchase,sale,spread,toll,loss,fin,cost,m,h,vol:CALC.v.vol,day:CALC.v.vol?m*CALC.v.vol:null,month:CALC.v.vol?m*CALC.v.vol*365/12:null,beAdj:g('padj')+(m-h)/slope,maxToll:toll+(m-h),v:m>=h?'go':m>=0?'marginal':'no'}}
function resultsHTML(ready){if(!ready)return `<div class="placeholder"><b>No trip selected yet</b><br>Choose a supplier, refinery and pipeline route on the left,<br>or build the trade on the Map or Value chain and press <b>Confirm route</b>.</div>`;
 if(!CALC.done)return `<div class="placeholder"><b>Enter the numbers for this trip, then press Calculate</b><br>Required: WCS benchmark, sale price vs WCS, and each pipeline toll on this route.</div>`;
 const e=compute(),b=buyerOf(SEL.buyer),k=corrOf(SEL.corr),[vc]=VERD[e.v],ht=e.m>=e.h?fm(e.m-e.h)+' above your hurdle':fm(e.h-e.m)+' below your hurdle';
 return `<div class="chartcard"><div class="eyebrow">${esc(supName()).toUpperCase()} → ${esc(b.name).toUpperCase()} · ${esc(k.name).toUpperCase()}</div><div class="verdictrow"><div class="bigresult${e.m<0?' neg':''}">${fm(e.m)}<span style="font-size:13px;color:var(--muted)"> margin per barrel</span></div><span class="vpill ${vc}">${ht}</span></div>
  <div class="tstats"><div><b>${e.day==null?'—':fmon(e.day)}</b>per day${e.vol?' at '+e.vol.toLocaleString()+' b/d':' (enter a volume)'}</div><div><b>${e.month==null?'—':fmon(e.month)}</b>per month</div><div><b>${fs(e.beAdj)}</b>highest purchase adjustment vs WCS that still clears the hurdle</div><div><b>${fm(Math.max(0,e.maxToll))}</b>highest total pipeline toll that still clears the hurdle (now ${fm(e.toll)})</div></div>
  <table class="rtable" style="width:100%;margin-top:14px;border-collapse:collapse"><tbody><tr><td>Purchase price at ${SEL.origin}</td><td>${fm(e.purchase)}</td></tr><tr><td>Sale price at ${esc(b.short)}</td><td>${fm(e.sale)}</td></tr><tr><td>Location spread (sale − purchase)</td><td>${fm(e.spread)}</td></tr><tr><td>Pipeline tolls (${e.legs.length} leg${e.legs.length>1?'s':''})</td><td>−${fm(e.toll)}</td></tr><tr><td>Terminal, other, line loss & financing</td><td>−${fm(e.cost-e.toll)}</td></tr><tr><td><b>Margin</b></td><td><b>${fm(e.m)}</b></td></tr></tbody></table></div>
  <div class="chartcard" style="margin-top:18px"><h3>Where the money goes, per barrel</h3><p class="sub">${CUR()}/bbl · buy at ${fm(e.purchase)} in ${SEL.origin} → sell at ${fm(e.sale)} at ${esc(b.short)}</p><div id="ccWF" style="position:relative"></div></div>`}
function drawWF(){const host=document.getElementById('ccWF');if(!host)return;const e=compute(),g=k=>CALC.v[k]||0;
 const short=n=>n.replace(/^Enbridge /,'').split(':')[0];
 const steps=[['Location spread',e.spread,'s'],...e.legs.map(l=>[short(l.n),-l.v]),['Terminal',-g('terminal')],['Other',-g('other')],['Line loss',-e.loss],['Financing',-e.fin],['Margin',e.m,'e']];
 const W=Math.max(host.clientWidth||600,320),H=300,m={l:50,r:14,t:26,b:50},iw=W-m.l-m.r,ih=H-m.t-m.b;let run=0;
 const bars=steps.map(([n,v,t])=>{let y0,y1;if(t==='s'){y0=0;y1=v;run=v}else if(t==='e'){y0=0;y1=v}else{y0=run;y1=run+v;run=y1}return{n,v,t,y0,y1}});
 let lo=Math.min(0,...bars.flatMap(x=>[x.y0,x.y1]),e.h),hi=Math.max(0,...bars.flatMap(x=>[x.y0,x.y1]),e.h);const pad=(hi-lo)*.15||1;lo-=pad;hi+=pad;
 const Y=v=>m.t+ih-(v-lo)/(hi-lo)*ih,bw=iw/bars.length,k=K(),span=(hi-lo)*k,st=span>40?10:span>16?4:span>8?2:span>3?1:.5;
 let s=`<svg width="${W}" height="${H}">`;for(let d=Math.ceil(lo*k/st)*st;d<=hi*k+1e-9;d+=st){const v=d/k;s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="${Math.abs(d)<1e-9?'#8ca29c':'#eef3f1'}"/><text x="${m.l-6}" y="${Y(v)+3}" font-size="10" text-anchor="end" fill="#6d7f7e">${+d.toFixed(1)}</text>`}
 if(e.h)s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(e.h)}" y2="${Y(e.h)}" stroke="#d9a441" stroke-dasharray="5 4"/><text x="${m.l+4}" y="${Y(e.h)-4}" font-size="10" text-anchor="start" fill="#a77a22">hurdle ${fm(e.h)}</text>`;
 bars.forEach((x,i)=>{const bx=m.l+i*bw+bw*.14,w=bw*.72,top=Y(Math.max(x.y0,x.y1)),h=Math.max(2,Math.abs(Y(x.y0)-Y(x.y1))),fill=x.t==='s'?'#008c82':x.t==='e'?(x.v>=e.h?'#0b4f4a':x.v>=0?'#d9a441':'#c0582a'):'#d98b67';
  const words=x.n.split(' '),l1=words.slice(0,Math.ceil(words.length/2)).join(' '),l2=words.slice(Math.ceil(words.length/2)).join(' ');
  s+=`<rect x="${bx}" y="${top}" width="${w}" height="${h}" rx="3" fill="${fill}"/><text x="${bx+w/2}" y="${top-5}" font-size="10.5" font-weight="bold" text-anchor="middle" fill="#193c3e">${fs(x.v)}</text><text x="${bx+w/2}" y="${H-30}" font-size="10" text-anchor="middle" fill="#59706c">${esc(l1)}</text><text x="${bx+w/2}" y="${H-17}" font-size="10" text-anchor="middle" fill="#59706c">${esc(l2)}</text>`});
 host.innerHTML=s+'</svg>'}
window.addEventListener('resize',()=>{if(CALC.done&&document.getElementById('econ').classList.contains('active'))drawWF()});

/* ---------- start ---------- */
document.querySelector('header .tag')?.remove();
view('explore');overview();
})();
