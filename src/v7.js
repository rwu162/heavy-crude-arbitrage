/* ===================== v7 TRADE MODULE =====================
   Sits on top of the v5 dashboard (src/base_v5.html).
   Model (team slide "Model Approach"): buy WCS at Hardisty + midstream = delivered cost,
   x (1 + markup) = our price; refinery check = 3-2-1 product value - our price vs WTI crack.
   Flow: right panel -> pick supplier -> pick refinery -> pick + confirm a midstream route
   -> Economics with that route and EMPTY inputs -> Calculate (only when complete).
   Money is stored in US$ and shown in US$ or C$ (header switch, planning FX rate). */
(function(){
const ORIGIN='Hardisty',HUB='har';
const SEL={co:null,buyer:null,corr:null};
const V={cur:'USD'};
const CALC={v:{},legs:{},done:false};
window.V7=()=>({SEL,CALC});

/* ---------- helpers ---------- */
const K=()=>V.cur==='CAD'?(+FX||1.4):1, CUR=()=>V.cur==='CAD'?'C$':'US$';
const toD=v=>v==null?'':+(v*K()).toFixed(4), fromD=v=>v/K();
const fm=v=>(v<-0.004?'−':'')+CUR()+Math.abs(v*K()).toFixed(2);
const fs=v=>(v<-0.004?'−':v>0.004?'+':'')+Math.abs(v*K()).toFixed(2);
const fmon=v=>{const a=Math.abs(v*K()),s=v<0?'−':'';return s+CUR()+(a>=1e6?(a/1e6).toFixed(2)+'M':a>=1e3?(a/1e3).toFixed(0)+'k':a.toFixed(0))};
const buyerOf=id=>buyers.find(b=>b.id===id),corrOf=id=>corridors.find(k=>k.id===id);
const optsFor=bid=>corridors.filter(k=>k.buyers.includes(bid));
const coName=co=>coNames[co]||(data.find(c=>c.id===co)||{}).name||co;
const caseFor=co=>cases.find(c=>c.co===co)||null;
const PRIORITY=['str','bay','ipc'];
const supplierIds=()=>{const all=Object.keys(coNames);return [...PRIORITY.filter(x=>all.includes(x)),...all.filter(x=>!PRIORITY.includes(x))]};
/* midstream legs from Hardisty; the two Minnesota Pipe Line segments are one tariff */
function legsFor(cid,bid){const out=[];corridorLegs(cid,ORIGIN,bid).forEach(l=>{if(l.mpl){if(!out.some(x=>x.mpl))out.push({name:'Minnesota Pipe Line: Clearbrook → Pine Bend',mpl:1})}else out.push({name:l.name})});return out}
const routePath=(cid,bid)=>ORIGIN+' → '+legsFor(cid,bid).map(l=>l.name.split(':')[0]).join(' → ')+' → '+buyerOf(bid).short;
function tripCtx(){return{caseId:(caseFor(SEL.co)||{}).id||null,origin:ORIGIN,buyer:SEL.buyer,corr:SEL.corr}}
function changed(){CALC.done=false}

/* ---------- CSS ---------- */
const css=document.createElement('style');css.textContent=`
#explore .layout{grid-template-columns:minmax(300px,1fr) 340px;min-height:0!important;margin-bottom:0!important}
#explore .vhead{margin-top:10px!important;margin-bottom:8px!important;padding:0!important}#explore .vhead h2{font-size:20px;margin:0 0 2px}#explore .vhead p{margin:0;font-size:12.5px}
#explore .mapnote{position:absolute!important;left:10px!important;bottom:24px!important;top:auto!important;right:auto!important;z-index:500;width:auto!important;max-width:calc(100% - 20px)!important;padding:8px 11px!important;font-size:11px!important;line-height:1.35!important;white-space:normal!important;background:rgba(255,255,255,.95)!important;border:1px solid var(--line);border-radius:8px;box-shadow:0 1px 4px rgba(0,0,0,.08)}
#explore .mapnote .krow{display:flex;align-items:center;gap:7px;margin:3px 0;color:#2f4644}#explore .mapnote .kl{display:inline-block;width:20px;border-top:3px solid #228eae;flex:none}#explore .mapnote .kd{width:9px;height:9px;flex:none;display:inline-block}
#explore .maptools{display:none!important}#explore .layout .sidebar,#togL,#togR{display:none!important}
#detail.v7p{padding:18px 18px 24px}
.v7p .psec{margin:0 0 18px}.v7p .phead{display:flex;justify-content:space-between;align-items:baseline;font-size:10.5px;letter-spacing:.09em;color:var(--teal);font-weight:bold;margin:0 0 6px}
.v7p .phead button{border:0;background:none;color:#47605d;font-size:11px;letter-spacing:0;font-weight:normal;text-decoration:underline;cursor:pointer;padding:0}
.v7p .pgrp{font-size:10px;color:#7d918d;letter-spacing:.06em;margin:8px 0 2px}
.v7p .pitem{display:flex;align-items:center;gap:8px;width:100%;text-align:left;border:0;border-radius:6px;background:none;padding:5px 8px;font-size:13px;color:var(--ink);cursor:pointer}
.v7p .pitem:hover{background:#f1f6f4}.v7p .pitem i{width:9px;height:9px;border-radius:50%;flex:none}.v7p .pitem.dia i{border-radius:2px;transform:rotate(45deg);width:8px;height:8px}
.v7p .pitem.on{background:#e6f3ef;font-weight:600}.v7p .pitem.on:after{content:'✓';margin-left:auto;color:var(--teal)}
.v7p .pnote{font-size:11.5px;color:#6d7f7e;margin:0 0 14px;line-height:1.5}
.ropt{display:block;width:100%;text-align:left;background:#fff;border:1px solid var(--line);border-left:4px solid #c9dbd4;border-radius:6px;padding:10px 12px;margin:0 0 8px;color:var(--ink);cursor:pointer;font-size:12.5px}
.ropt:hover{background:#f7faf8}.ropt.on{border-left-color:#008c82;background:#eef7f4;box-shadow:0 0 0 1px #008c82 inset}.ropt small{display:block;color:#6d7f7e;font-size:11px;margin-top:4px;line-height:1.45}
.tconfirm{width:100%;margin-top:4px;background:#0b4f4a;color:#fff;border:0;border-radius:6px;font-weight:bold;padding:12px;font-size:13px;cursor:pointer}.tconfirm:disabled{opacity:.35;cursor:not-allowed}
#chaindetail .bigresult,#chaindetail .bigresult+p,#chaindetail #ccecon,#chaindetail #cdecon{display:none!important}
.curtog{display:inline-flex;border:1px solid var(--line);border-radius:16px;overflow:hidden;margin-left:10px;vertical-align:middle}.curtog button{border:0;background:#fff;padding:6px 11px;font-size:11px;color:var(--ink);cursor:pointer}.curtog button.on{background:var(--ink);color:#fff}
#calc .cgrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;align-items:stretch}
#calc .ccard{border:1px solid var(--line);border-radius:8px;padding:14px;background:#fff}#calc .ccard h4{font-size:10.5px;letter-spacing:.09em;color:var(--teal);margin:0 0 10px}
#calc .ccard label{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;color:var(--ink);margin:0 0 9px}#calc .ccard label span{flex:1;line-height:1.3}#calc .ccard label small{display:block;font-size:10px;color:#7d918d}
#calc .ccard input{width:92px;border:1px solid #c9dbd4;border-radius:5px;padding:7px;font-size:12px;text-align:right}#calc .ccard input:placeholder-shown.rq{border-color:#e4b9a8}
#calc .ccard select{width:100%;padding:7px;border:1px solid #c9dbd4;border-radius:5px;background:#fff;font-size:12px;margin:2px 0 9px}#calc .ccard .sl{font-size:11px;color:#47605d}
#calc input[type=number]{-moz-appearance:textfield;appearance:textfield}#calc input[type=number]::-webkit-inner-spin-button,#calc input[type=number]::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
.leaflet-tooltip .vtipx{white-space:normal;width:300px;font-size:11px;line-height:1.45;color:#2f4644}.leaflet-tooltip .vtipx hr{border:0;border-top:1px solid #e3ebe8;margin:5px 0}
#chain .scope .team{display:none!important}
#chaindetail .chsel{grid-column:1/-1;background:#f3f7f4;border:1px solid #dbe7e4;border-radius:10px;padding:14px 16px}
.chsel .crow{display:grid;grid-template-columns:1fr auto 1fr auto 1fr auto 1fr auto 1fr;gap:8px;align-items:stretch}.chsel .car{align-self:center;color:#9db1ac;font-size:16px}
.chsel .cbox{position:relative;background:#fff;border:1px dashed #c9dbd4;border-radius:8px;padding:9px 12px;min-height:58px}.chsel .cbox.imp{border:1px solid #c9dbd4;background:#f9fbfa}.chsel .cbox.imp .cv{color:#2f4644!important;font-weight:500!important}.chsel .cbox.on{border:1px solid #008c82;box-shadow:inset 3px 0 0 #008c82}
.chsel .cl{font-size:10px;letter-spacing:.08em;color:#6d7f7e;text-transform:uppercase;font-weight:bold}.chsel .cv{font-size:13px;color:var(--ink);margin-top:4px;font-weight:600}.chsel .cbox:not(.on) .cv{color:#b5c3bf;font-weight:normal}.chsel .cs{font-size:10.5px;color:#7d918d;margin-top:2px}
.chsel .cbox button{position:absolute;top:6px;right:6px;border:0;background:#eef3f1;border-radius:50%;width:18px;height:18px;line-height:16px;font-size:12px;color:#47605d;cursor:pointer;padding:0}
.chsel .crow2{display:flex;gap:16px;align-items:flex-end;margin-top:12px}.chsel .ropts{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:8px}.chsel .ropt{margin:0}.chsel .cgo{width:260px;flex:none}.chsel .cgo .tconfirm{margin:0}
@media(max-width:1000px){.chsel .crow{grid-template-columns:1fr 1fr}.chsel .car{display:none}.chsel .crow2{flex-direction:column;align-items:stretch}.chsel .cgo{width:auto}}
#chain .fullpanel{position:relative}#chreset{position:absolute;top:22px;right:28px;background:#eef1f0;color:#47605d;border:1px solid #d3dcd9;border-radius:6px;padding:7px 16px;font-size:12px;cursor:pointer}#chreset:hover{background:#e2e7e5}#chainchips [data-cc=""]{display:none}
#econ .fullpanel{padding-top:16px!important;padding-bottom:16px!important;min-height:0!important;margin-bottom:10px!important}#calc .vhead{margin-bottom:10px!important}#calc .vhead h2{font-size:20px;margin:0 0 2px}#calc .vhead p{margin:0;font-size:12.5px}
#calc .ccard{padding:12px 14px}#calc .ccard label{margin:0 0 6px}#calc .ccard input{padding:6px 7px}#calc .ccard select{padding:6px;margin:2px 0 6px}#calc .gobar{margin:12px 0 0}
#ccSheet{position:fixed;left:18px;right:18px;bottom:0;z-index:2000;background:#f7faf9;border:1px solid var(--line);border-bottom:0;border-radius:14px 14px 0 0;box-shadow:0 -10px 40px rgba(25,60,62,.22);display:flex;flex-direction:column;padding:14px 22px 16px;transform:translateY(110%);visibility:hidden;transition:transform .28s ease,visibility 0s .28s;overflow:auto}
#ccSheet.open{transform:none;visibility:visible;transition:transform .28s ease}#ccSheet .shead{display:flex;align-items:center;gap:14px;margin-bottom:8px}#ccSheet .shead .eyebrow{flex:1;margin:0}
#ccSheet .back{background:#fff;border:1px solid #c9dbd4;border-radius:6px;padding:7px 14px;font-size:12px;cursor:pointer;color:var(--ink)}#ccSheet .back:hover{background:#eef3f1}
#ccSheet .eq{margin:0 0 10px}#ccSheet .eq .bx{padding:9px}#ccSheet .eq .bx b{font-size:21px}
#ccSheet .chartcard{padding:12px 14px!important;margin:0!important}#ccSheet .chartcard h3{font-size:13px;margin:0 0 4px}#ccSheet .rt td{padding:4px 2px!important;font-size:11.5px}
#ccSheet .rgrid{margin-bottom:10px}#ccSheet .wfcard{flex:1;min-height:170px;display:flex;flex-direction:column}#ccSheet #ccWF{flex:1;min-height:130px}
body.sheetopen{overflow:hidden}
#calc .req{color:#c0392b}#calc .ctot{display:flex;justify-content:space-between;border-top:1px solid var(--line);padding-top:8px;margin-top:4px;font-size:12px;font-weight:bold}
#calc .gobar{display:flex;align-items:center;gap:16px;margin:16px 0 4px}
#calc .calcbtn{background:#c0392b;color:#fff;border:0;border-radius:6px;padding:13px 46px;font-size:15px;font-weight:bold;cursor:pointer}#calc .calcbtn:hover:not(:disabled){background:#a93226}#calc .calcbtn:disabled{background:#e3a59d;cursor:not-allowed}
#calc .gomsg{font-size:12px;color:#a93226}#calc .gomsg.ok{color:#2f7a5a}
#ccSheet .eq{display:grid;grid-template-columns:1fr auto 1fr auto 1fr auto 1fr;gap:10px;align-items:center;margin:6px 0 16px}
#ccSheet .eq .bx{border:1px solid var(--line);border-radius:8px;padding:14px;text-align:center;background:#fff}#ccSheet .eq .bx b{display:block;font-size:24px;font-weight:600;color:var(--ink);margin-top:4px}#ccSheet .eq .bx span{font-size:11px;color:#59706c}
#ccSheet .eq .bx.dark{background:#0b4f4a;border-color:#0b4f4a}#ccSheet .eq .bx.dark b,#ccSheet .eq .bx.dark span{color:#fff}#ccSheet .eq .op{font-size:20px;color:#59706c;font-weight:600}
#ccSheet .rgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
#ccSheet .rt{width:100%;border-collapse:collapse}#ccSheet .rt td{font-size:12px;padding:7px 2px;border-bottom:1px dashed var(--line)}#ccSheet .rt td:last-child{text-align:right;font-variant-numeric:tabular-nums}#ccSheet .rt tr.tot td{font-weight:bold;border-bottom:0;border-top:1px solid var(--line)}
#ccSheet .placeholder{border:1px dashed #c9dbd4;border-radius:8px;padding:26px;text-align:center;color:#7d918d;font-size:13px}
@media(max-width:1100px){#calc .cgrid{grid-template-columns:1fr 1fr}#ccSheet .rgrid{grid-template-columns:1fr}}`;document.head.append(css);

/* ---------- navigation ---------- */
const nav=document.querySelector('nav.tabs');
nav.innerHTML='<button data-view="explore">Map</button><button data-view="chain">Value chain</button><button data-view="econ">Economics</button>';
const _view=view;view=function(v){if(v!=='econ'&&typeof closeSheet==='function')closeSheet();if(!['explore','chain','econ'].includes(v))v='explore';_view(v);document.querySelectorAll('nav.tabs [data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===v));
 if(v==='econ')renderCalc();if(v==='explore'){fitMap();renderPanel();renderMap(false)}if(v==='chain')setTimeout(chainTrade,30)};
nav.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>view(b.dataset.view));

/* ---------- header: USD / CAD ---------- */
(function(){const fx=document.getElementById('fxGlobal'),lab=fx&&fx.closest('label');const html=`<span class="curtog" id="curtog" title="Show figures in US$ or C$ (at the planning rate)"><button data-cur="USD" class="on">USD</button><button data-cur="CAD">CAD</button></span>`;
 if(lab)lab.insertAdjacentHTML('afterend',html);else nav.insertAdjacentHTML('afterend',html);
 document.querySelectorAll('#curtog [data-cur]').forEach(b=>b.onclick=()=>{V.cur=b.dataset.cur;document.querySelectorAll('#curtog [data-cur]').forEach(x=>x.classList.toggle('on',x.dataset.cur===V.cur));if(document.getElementById('econ').classList.contains('active'))renderCalc()})})();
const _sfx=setFX;setFX=function(...a){const r=_sfx.apply(this,a);if(document.getElementById('econ').classList.contains('active'))renderCalc();return r};

/* ---------- trade state ---------- */
function pickSupplier(co){choose('co',co)}
function pickBuyer(id){choose('buyer',id)}
function pickCorr(cid){choose('corr',cid)}
function refreshAll(fit){const act=(document.querySelector('.view.active')||{}).id;if(act==='chain'){chainTrade();return}if(act==='econ'){renderCalc();return}renderPanel();renderMap(fit)}

/* ---------- MAP: right panel (the only list) ---------- */
const lay=document.querySelector('#explore .layout');
function renderPanel(){const d=document.getElementById('detail');if(!d)return;d.classList.add('v7p');
 const sup=SEL.co,buy=SEL.buyer&&buyerOf(SEL.buyer),both=sup&&buy;
 const supRows=sup?`<button class="pitem on" data-sup="${sup}"><i style="background:${(data.find(c=>c.id===sup)||{}).color||'#9b6bb3'}"></i>${esc(coName(sup))}</button>`
  :`<div class="pgrp">PRIORITY</div>${supplierIds().map((co,i)=>`${i===PRIORITY.length?'<div class="pgrp">OTHER SELLERS</div>':''}<button class="pitem" data-sup="${co}"><i style="background:${(data.find(c=>c.id===co)||{}).color||'#9b6bb3'}"></i>${esc(coName(co))}</button>`).join('')}`;
 const buyRows=buy?`<button class="pitem dia on" data-buy="${buy.id}"><i style="background:${PCOL[buy.padd]}"></i>${esc(buy.name)}</button>`
  :[2,3].map(p=>`<div class="pgrp">${p===2?'MIDWEST · PADD 2':'GULF COAST · PADD 3'}</div>${buyers.filter(b=>b.padd===p).map(b=>`<button class="pitem dia" data-buy="${b.id}"><i style="background:${PCOL[b.padd]}"></i>${esc(b.name)}</button>`).join('')}`).join('');
 const opts=both?optsFor(buy.id):[];
 d.innerHTML=`<div class="eyebrow" style="margin-bottom:4px">BUILD A TRADE</div><p class="pnote">Choose a supplier and a refinery, here or on the map. Hover the map for details. Purchase is at ${ORIGIN}.</p>
 <div class="psec"><div class="phead">1 · SUPPLIER${sup?'<button data-chg="sup">Change</button>':''}</div>${supRows}</div>
 <div class="psec"><div class="phead">2 · REFINERY${buy?'<button data-chg="buy">Change</button>':''}</div>${buyRows}</div>
 ${both?`<div class="psec" id="pmid"><div class="phead">3 · MIDSTREAM ROUTE</div><p class="pnote" style="margin-bottom:8px">${opts.length} option${opts.length>1?'s':''} from ${ORIGIN} to ${esc(buy.short)}. Choose one.</p>
  ${opts.map(k=>`<button class="ropt ${k.id===SEL.corr?'on':''}" data-corr="${k.id}"><b>${esc(k.name)}</b><small>${esc(routePath(k.id,buy.id))}<br>≈ ${k.days} days in transit</small></button>`).join('')}
  <button class="tconfirm" id="pconfirm" ${SEL.corr?'':'disabled'}>Confirm route → enter numbers</button></div>`:''}`;
 d.querySelectorAll('[data-sup]').forEach(x=>x.onclick=()=>pickSupplier(x.dataset.sup));
 d.querySelectorAll('[data-buy]').forEach(x=>x.onclick=()=>pickBuyer(x.dataset.buy));
 d.querySelectorAll('[data-chg]').forEach(x=>x.onclick=()=>{if(x.dataset.chg==='sup')pickSupplier(SEL.co);else pickBuyer(SEL.buyer)});
 d.querySelectorAll('[data-corr]').forEach(x=>x.onclick=()=>pickCorr(x.dataset.corr));
 const pc=d.querySelector('#pconfirm');if(pc)pc.onclick=()=>{changed();view('econ')};
 if(both&&!SEL.corr){const m=d.querySelector('#pmid');if(m)setTimeout(()=>m.scrollIntoView({behavior:'smooth',block:'nearest'}),50)}}

/* ---------- MAP: drawing and hover details ---------- */
const tl=L.layerGroup().addTo(map);
function supTip(a){const c=data.find(x=>x.id===a.co)||{};return `<b>${esc(coName(a.co))}</b>${c.kind?' · '+esc(c.kind):''}<br>${esc((c.grades||[]).join(', '))}${c.volume?' · '+esc(c.volume)+' '+esc(c.unit||''):''}`}
function buyTip(b){const f=FIT[b.fit],k=corrOf(b.corridor);return `<div class="vtipx"><b style="font-size:12.5px">${esc(b.name)}</b> · PADD ${b.padd}${f?' · <b>'+esc(f[1])+'</b>':''}<br>${esc(b.loc)} · ${esc(b.owner)}<br>${b.coking?b.coking+' kb/sd coking capacity':esc(b.heavy||'')}<hr>${esc(b.merits||'')}<br><b>Competes with:</b> ${esc(b.competition||'—')}<hr><b>Route:</b> ${esc(b.access||'')}${k?'<br>'+k.steps.map(x=>'· '+esc(x)).join('<br>'):''}</div>`}
function enrichTips(){drawn.eachLayer(l=>{if(l instanceof L.Polyline&&!(l instanceof L.CircleMarker)){const t=l.getTooltip&&l.getTooltip(),c=t&&t.getContent();if(typeof c==='string'&&c.includes(' · '))t.setContent(c.split(' · ')[0]);return}if(!(l instanceof L.CircleMarker))return;const ll=l.getLatLng(),a=cases.find(c=>Math.abs(c.loc[0]-ll.lat)<1e-6&&Math.abs(c.loc[1]-ll.lng)<1e-6);if(a){l.unbindTooltip();l.bindTooltip(supTip(a),{className:'assettooltip',direction:'top'});l.off('click');l.on('click',()=>pickSupplier(a.co))}});
 demandLayer.eachLayer(l=>{if(!l.getLatLng)return;const ll=l.getLatLng(),b=buyers.find(b=>b.sites.some(s=>Math.abs(s[1]-ll.lat)<1e-6&&Math.abs(s[2]-ll.lng)<1e-6));if(b){l.unbindTooltip();l.bindTooltip(buyTip(b),{className:'assettooltip',direction:'top'});l.off('click');l.on('click',()=>pickBuyer(b.id))}})}
const _draw=draw;draw=function(...a){const r=_draw.apply(this,a);enrichTips();return r};
const _dd=drawDemand;drawDemand=function(...a){const r=_dd.apply(this,a);enrichTips();return r};
function renderMap(fit){if(!document.getElementById('explore').classList.contains('active'))return;tl.clearLayers();buyerSel=null;corrSel=null;pipeFocus=null;regionalFocus=false;
 const a=SEL.co&&caseFor(SEL.co),b=SEL.buyer&&buyerOf(SEL.buyer),pts=[];
 if(a&&b&&SEL.corr){selected=null;routeFocusCase=tripCtx();if(map.hasLayer(demandLayer))map.removeLayer(demandLayer);if(map.hasLayer(paddGroup))map.removeLayer(paddGroup);draw();pts.push(...lastTripPts)}
 else{routeFocusCase=null;if($('#buyerslayer').checked&&!map.hasLayer(demandLayer))demandLayer.addTo(map);if($('#paddlayer').checked&&!map.hasLayer(paddGroup))paddGroup.addTo(map);
  if(SEL.co&&priorityOnly&&!PRIORITY_IDS.has(SEL.co)){priorityOnly=false;const p=document.getElementById('priorityOnly');if(p)p.checked=false}
  selected=null;draw();drawDemand();
  if(a){cases.filter(c=>c.co===SEL.co).forEach(c=>{L.circleMarker(c.loc,{radius:12,color:'#193c3e',weight:2,fill:false}).addTo(tl);pts.push(c.loc)});L.polyline([a.loc,hubs[ORIGIN]],{color:'#9b8b60',dashArray:'3 7',weight:2.5}).addTo(tl).bindTooltip('To '+ORIGIN+' (purchase point)');}
  if(b){b.sites.forEach(s=>{L.circleMarker([s[1],s[2]],{radius:13,color:'#193c3e',weight:2,fill:false}).addTo(tl);pts.push([s[1],s[2]])})}
  if(a&&b)optsFor(b.id).forEach(k=>corridorLegs(k.id,ORIGIN,b.id).forEach(l=>{L.polyline(l.path,{color:'#7d918d',weight:3,opacity:.75,dashArray:'6 6'}).addTo(tl).bindTooltip(k.name+' · click to choose',{sticky:true}).on('click',()=>pickCorr(k.id));pts.push(...l.path)}));
  if(pts.length)pts.push(hubs[ORIGIN])}
 L.circleMarker(hubs[ORIGIN],{radius:7,color:'#fff',weight:2,fillColor:'#e3a23b',fillOpacity:1}).addTo(tl).bindTooltip(ORIGIN+' · purchase point');
 map.invalidateSize(false);if(fit&&pts.length){/* general view: always keep Western Canada and the U.S. refining regions in sight */const bb=L.latLngBounds([[28,-122],[57,-84]]);pts.forEach(x=>bb.extend(x));map.fitBounds(bb,{padding:[20,20],maxZoom:5,animate:false})}}
/* map clicks and any v5 entry points feed the same trade */
select=function(id){if(coNames[id]||data.find(c=>c.id===id))pickSupplier(id)};
locateAsset=function(id){const a=cases.find(c=>c.id===id);if(a)pickSupplier(a.co)};
selectBuyer=function(id,zoom){if(zoom===false)return;pickBuyer(id)};
const _ov=overview;overview=function(){if(document.getElementById('explore').classList.contains('active')){renderPanel();renderMap(false)}else _ov()};

/* ---------- VALUE CHAIN ----------
   v3-style tracing. Every click is a toggle and is remembered until Reset:
   seller, refinery, pipeline, U.S. delivery hub and route each hold one choice.
   The chart lights every Hardisty path that fits all current choices. */
const _cr=chainReset,_cn=chainNode;
['s_bay','s_tam','s_pla'].forEach(s=>{if(NODES[s]&&!EDGES.some(e=>e.a===s&&e.b===HUB))EDGES.push({a:s,b:HUB,via:'Delivery to Hardisty to confirm',pot:true})});
SEL.pipe=null;SEL.dh=null;let lastNode=null;
function paths(){const out=[],sellers=Object.keys(NODES).filter(id=>NODES[id].kind==='seller'&&EDGES.some(e=>e.a===id&&e.b===HUB));
 corridors.forEach(k=>{const lg=corridorLegs(k.id,ORIGIN,k.buyers[0]).map(l=>l.name).join(' | '),ps=k.pipes.filter(p=>lg.includes(NODES[p].label.split(' /')[0]));
  (ps.length?ps:k.pipes).filter(p=>EDGES.some(e=>e.a===HUB&&e.b===p)).forEach(p=>k.dh.filter(d=>EDGES.some(e=>e.a===p&&e.b===d)).forEach(d=>k.buyers.filter(b=>EDGES.some(e=>e.a===d&&e.b===b)).forEach(b=>sellers.forEach(s=>out.push({s,p,d,b,k:k.id})))))});
 return out}
const ALL=paths();
const fits=(x,c)=>(!c.co||x.s==='s_'+c.co)&&(!c.buyer||x.b===c.buyer)&&(!c.corr||x.k===c.corr)&&(!c.pipe||x.p===c.pipe)&&(!c.dh||x.d===c.dh);
const live=()=>ALL.filter(x=>fits(x,SEL));
/* toggle one choice; if it rules out every path, drop older choices that conflict */
function choose(key,val){SEL[key]=SEL[key]===val?null:val;
 if(SEL[key])for(const k of ['corr','dh','pipe','buyer','co']){if(live().length)break;if(k!==key)SEL[k]=null}
 changed();refreshAll(true)}
chainNode=function(id){const n=NODES[id];if(!n)return;lastNode=id;
 if(n.kind==='seller')return choose('co',id.slice(2));
 if(n.kind==='buyer')return choose('buyer',id);
 if(['main','key','exp','rail','tm'].includes(id))return choose('pipe',id);
 if(['clb','chi','cus','stj','hou','ned','pac'].includes(id))return choose('dh',id);
 /* purchase hubs: Hardisty is fixed; Edmonton / Kerrobert are not used */};
chainCorridor=function(cid){choose('corr',cid)};
chainReset=function(){Object.keys(SEL).forEach(k=>SEL[k]=null);lastNode=null;changed();refreshAll(false)};
/* proposed case, starred like Hardisty: Strathcona and Baytex supply, Pine Bend buyer */
const PROPOSED={s_str:'Proposed supplier',s_bay:'Proposed supplier',pinebend:'Proposed buyer'};
function starChain(){Object.entries(PROPOSED).forEach(([id,t])=>{const n=NODES[id],el=document.querySelector(`#chaingrid [data-node="${id}"]`);if(!n||!el||el.querySelector('.star'))return;n.star=1;
 const sub=n.kind==='buyer'?t+' · '+n.sub:t;el.innerHTML=`${esc(n.label)}<span class="star">★</span><small>${esc(sub)}</small>`})}
function chainTrade(){const dt=document.getElementById('chaindetail');if(!dt)return;starChain();
 if(!document.getElementById('chreset')){const fp=document.querySelector('#chain .fullpanel');if(fp){fp.insertAdjacentHTML('afterbegin','<button id="chreset" title="Clear every choice">Reset</button>');fp.querySelector('#chreset').onclick=()=>chainReset()}}
 const any=['co','buyer','corr','pipe','dh'].some(k=>SEL[k]);
 if(!any){_cr();chainLinks();dt.innerHTML=`<div><p>Click any box to see what connects to it. Each click stays chosen until you click it again or press Reset. Purchase is at ${ORIGIN}.</p></div><div></div>`;return}
 const L=live(),on=new Set(),eon=new Set(),hit=(a,b)=>EDGES.forEach((e,i)=>{if(e.a===a&&e.b===b)eon.add(i)});
 L.forEach(x=>{[x.s,HUB,x.p,x.d,x.b].forEach(n=>on.add(n));hit(x.s,HUB);hit(HUB,x.p);hit(x.p,x.d);hit(x.d,x.b)});
 /* v3 panel for the last box clicked, if it is still chosen */
 const keep=lastNode&&((NODES[lastNode].kind==='seller'&&SEL.co===lastNode.slice(2))||lastNode===SEL.buyer||lastNode===SEL.pipe||lastNode===SEL.dh);
 if(keep)_cn(lastNode);else dt.innerHTML='<div></div><div></div>';
 chainSel=SEL.corr||'#trade';chainOn=on;edgeOn=eon;chainLinks();
 const b=SEL.buyer&&buyerOf(SEL.buyer),ks=[...new Set(L.map(x=>x.k))].map(corrOf);
 const only=f=>{const v=[...new Set(L.map(f))];return v.length===1?v[0]:null},impP=!SEL.pipe&&only(x=>x.p),impD=!SEL.dh&&only(x=>x.d),impB=!SEL.buyer&&only(x=>x.b);
 const ibox=(lbl,v)=>`<div class="cbox imp"><div class="cl">${lbl}</div><div class="cv">${esc(v)}</div><div class="cs">set by your choices</div></div>`;
 const box=(lbl,val,key,sub)=>`<div class="cbox${val?' on':''}"><div class="cl">${lbl}</div><div class="cv">${val?esc(val):'—'}</div>${sub?`<div class="cs">${sub}</div>`:''}${val&&key?`<button data-un="${key}" title="Cancel">×</button>`:''}</div>`;
 const sel=`<div class="chsel">
  <div class="eyebrow" style="margin-bottom:8px">YOUR CHOICES</div>
  <div class="crow">${box('1 · Seller',SEL.co&&coName(SEL.co),'co')}<span class="car">→</span>${box('2 · Purchase hub',ORIGIN,null,'fixed')}<span class="car">→</span>${impP?ibox('3 · Export pipeline',NODES[impP].label):box('3 · Export pipeline',SEL.pipe&&NODES[SEL.pipe].label,'pipe')}<span class="car">→</span>${impD?ibox('4 · U.S. hub',NODES[impD].label):box('4 · U.S. hub',SEL.dh&&NODES[SEL.dh].label,'dh')}<span class="car">→</span>${impB?ibox('5 · Refinery',buyerOf(impB).name):box('5 · Refinery',b&&b.name,'buyer')}</div>
  <div class="crow2"><div style="flex:1;min-width:0"><div class="cl" style="margin:0 0 6px">ROUTE · ${L.length?ks.length+' possible'+(b?'':' · pick a refinery to narrow it down'):'none fits these choices'}</div>
   <div class="ropts">${ks.map(k=>`<button class="ropt ${k.id===SEL.corr?'on':''}" data-corr="${k.id}"><b>${esc(k.name)}</b><small>${b?esc(routePath(k.id,b.id))+' · ':''}≈ ${k.days} days</small></button>`).join('')}</div></div>
   <div class="cgo">${SEL.co&&b?`<button class="tconfirm" id="ctConfirm" ${SEL.corr?'':'disabled'}>${SEL.corr?'Confirm route → enter numbers':'Pick a route to continue'}</button>`:`<p class="cs" style="margin:0">Choose a seller and a refinery to continue.</p>`}</div></div></div>`;
 dt.querySelectorAll('p').forEach(x=>{if(/Contribution at current inputs|illustrative/i.test(x.textContent))x.remove()});
 dt.insertAdjacentHTML('afterbegin',sel);
 dt.querySelectorAll('[data-un]').forEach(x=>x.onclick=()=>{SEL[x.dataset.un]=null;changed();refreshAll(true)});
 dt.querySelectorAll('[data-corr]').forEach(x=>x.onclick=()=>choose('corr',x.dataset.corr));
 const c=dt.querySelector('#ctConfirm');if(c)c.onclick=()=>{changed();view('econ')}}

/* ---------- ECONOMICS: the team's model, blank inputs ---------- */
const econ=document.querySelector('#econ .fullpanel');
const old=document.createElement('div');old.style.display='none';while(econ.firstChild)old.append(econ.firstChild);econ.append(old);
const calcEl=document.createElement('div');calcEl.id='calc';econ.prepend(calcEl);
/* key: [label, note, unit: 'bbl'|'gal'|'pct'|'bd', required] */
const F={wcs:['WCS at Hardisty','purchase price','bbl',1],vol:['Volume','barrels per day · optional','bd',0],markup:['Markup','% on delivered cost','pct',1],
 superfund:['Superfund tax','','bbl',1],lossTank:['Loss allowance & tankage','','bbl',1],duties:['Duties','$0 under USMCA · blank = 0','bbl',0],other:['Other midstream','blank = 0','bbl',0],
 rbob:['RBOB gasoline','NYMEX','gal',0],ulsd:['ULSD diesel','NYMEX','gal',0],wti:['WTI','NYMEX','bbl',0]};
const unitTxt=u=>u==='bbl'?CUR()+'/bbl':u==='gal'?CUR()+'/gal':u==='pct'?'%':'b/d';
const money=u=>u==='bbl'||u==='gal';
function inp(key,label,note,unit,req,val,leg){return `<label><span>${label}${req?' <b class="req">*</b>':''}<small>${[unitTxt(unit),note].filter(Boolean).join(' · ')}</small></span><input type="number" step="any" class="${req?'rq':''}" ${leg?`data-leg="${esc(leg)}"`:`data-k="${key}"`} data-u="${unit}" value="${val==null?'':money(unit)?toD(val):val}" placeholder="${req?'required':'—'}"></label>`}
const row=k=>{const [l,n,u,r]=F[k];return inp(k,l,n,u,r,CALC.v[k])};
const legs=()=>SEL.corr&&SEL.buyer?legsFor(SEL.corr,SEL.buyer):[];
function missing(){const m=[];if(!SEL.co)m.push('supplier');if(!SEL.buyer)m.push('refinery');if(!SEL.corr)m.push('midstream route');
 ['wcs','markup','superfund','lossTank'].forEach(k=>{if(CALC.v[k]==null)m.push(F[k][0])});legs().forEach(l=>{if(CALC.legs[l.name]==null)m.push(l.name.split(':')[0])});return m}
function renderCalc(){const b=SEL.buyer&&buyerOf(SEL.buyer),ready=!!(SEL.co&&b&&SEL.corr);
 const trip=`<div class="ccard"><h4>TRIP</h4>
  <div class="sl">Supplier</div><select id="ccSup"><option value="">Choose…</option>${supplierIds().map(co=>`<option value="${co}" ${co===SEL.co?'selected':''}>${esc(coName(co))}</option>`).join('')}</select>
  <div class="sl">Refinery</div><select id="ccBuyer"><option value="">Choose…</option>${[2,3].map(p=>`<optgroup label="PADD ${p}">${buyers.filter(x=>x.padd===p).map(x=>`<option value="${x.id}" ${x.id===SEL.buyer?'selected':''}>${esc(x.name)}</option>`).join('')}</optgroup>`).join('')}</select>
  <div class="sl">Midstream route from ${ORIGIN}</div><select id="ccCorr" ${b?'':'disabled'}><option value="">${b?'Choose…':'Choose a refinery first'}</option>${b?optsFor(b.id).map(x=>`<option value="${x.id}" ${x.id===SEL.corr?'selected':''}>${esc(x.name)}</option>`).join(''):''}</select>
  ${ready?`<p style="font-size:11px;color:#59706c;line-height:1.5;margin:2px 0 8px">${esc(routePath(SEL.corr,SEL.buyer))}</p><button class="linkbtn" id="ccMap" style="margin:0">Show on map →</button>`:''}</div>`;
 const lg=legs(),mid=ready?lg.map(l=>inp('',l.name.replace(':',','),'','bbl',1,CALC.legs[l.name],l.name)).join(''):'<p style="font-size:12px;color:#7d918d">Choose a route to see its pipelines.</p>';
 calcEl.innerHTML=`<div class="vhead"><h2>Trip calculator</h2><p>Buy at ${ORIGIN}, add midstream, apply a markup. Enter the numbers for this trip, then press Calculate.</p></div>
 <div class="cgrid">${trip}
  <div class="ccard"><h4>1 · PURCHASE & PRICE</h4>${row('wcs')}${row('markup')}${row('vol')}</div>
  <div class="ccard"><h4>2 · MIDSTREAM</h4>${mid}${ready?row('superfund')+row('lossTank')+row('duties')+row('other')+`<div class="ctot"><span>Midstream total</span><span id="ccMidTot">—</span></div>`:''}</div>
  <div class="ccard"><h4>3 · REFINERY CHECK · OPTIONAL</h4>${row('rbob')}${row('ulsd')}${row('wti')}<p style="font-size:10.5px;color:#7d918d;margin:4px 0 0">3-2-1 crack: 2 gasoline + 1 diesel. Fill all three to see it.</p></div></div>
 <div class="gobar"><button class="calcbtn" id="ccGo">Calculate</button><span class="gomsg" id="ccMsg"></span><button class="linkbtn" id="ccClear" style="margin:0 0 0 auto">Clear all numbers</button></div>
 `;
 const q=s=>calcEl.querySelector(s);if(CALC.done&&!missing().length)openSheet();else closeSheet();
 q('#ccSup').onchange=e=>{SEL.co=e.target.value||null;changed();renderCalc()};
 q('#ccBuyer').onchange=e=>{SEL.buyer=e.target.value||null;SEL.corr=null;changed();renderCalc()};
 q('#ccCorr').onchange=e=>{SEL.corr=e.target.value||null;changed();renderCalc()};
 if(q('#ccMap'))q('#ccMap').onclick=()=>view('explore');
 calcEl.querySelectorAll('.ccard input').forEach(i=>i.oninput=()=>{const t=i.value.trim();let v=t===''?null:parseFloat(t);if(v!=null&&isNaN(v))return;if(v!=null&&money(i.dataset.u))v=fromD(v);if(i.dataset.leg)CALC.legs[i.dataset.leg]=v;else CALC.v[i.dataset.k]=v;gate()});
 q('#ccGo').onclick=()=>{if(missing().length)return;CALC.done=true;openSheet()};
 q('#ccClear').onclick=()=>{if(!confirm('Clear every number on this page?'))return;CALC.v={};CALC.legs={};CALC.done=false;renderCalc()};
 gate()}
const sheet=document.createElement('div');sheet.id='ccSheet';document.body.append(sheet);
function openSheet(){const hd=document.querySelector('header');sheet.style.top=((hd?hd.getBoundingClientRect().bottom:70)+8)+'px';sheet.innerHTML=resultsHTML();
 sheet.querySelector('#ccBack').onclick=()=>{CALC.done=false;closeSheet()};document.body.classList.add('sheetopen');requestAnimationFrame(()=>{sheet.classList.add('open');requestAnimationFrame(drawWF)})}
function closeSheet(){sheet.classList.remove('open');document.body.classList.remove('sheetopen')}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sheet.classList.contains('open')){CALC.done=false;closeSheet()}});
function gate(){const m=missing(),btn=calcEl.querySelector('#ccGo'),msg=calcEl.querySelector('#ccMsg');btn.disabled=!!m.length;
 msg.className='gomsg'+(m.length?'':' ok');msg.textContent=m.length?'Still needed: '+m.join(', '):'Ready to calculate';
 const t=calcEl.querySelector('#ccMidTot');if(t){const e=compute();t.textContent=e.midKnown?fm(e.mid):'—'}}
function compute(){const g=k=>CALC.v[k]==null?0:CALC.v[k],items=[...legs().map(l=>({n:l.name.split(':')[0],full:l.name,v:CALC.legs[l.name]})),{n:'Superfund tax',v:CALC.v.superfund},{n:'Loss allowance & tankage',v:CALC.v.lossTank},{n:'Duties',v:CALC.v.duties,opt:1},{n:'Other midstream',v:CALC.v.other,opt:1}];
 const midKnown=items.some(i=>i.v!=null),mid=items.reduce((s,i)=>s+(i.v||0),0),delivered=g('wcs')+mid,price=delivered*(1+g('markup')/100),margin=price-delivered;
 const crack=['rbob','ulsd','wti'].every(k=>CALC.v[k]!=null)?(()=>{const pv=(2*g('rbob')+g('ulsd'))/3*42;return{pv,ours:pv-price,wtiC:pv-g('wti')}})():null;
 return{items:items.filter(i=>!i.opt||i.v),mid,midKnown,delivered,price,margin,crack,vol:CALC.v.vol}}
function resultsHTML(){const e=compute(),b=buyerOf(SEL.buyer),k=corrOf(SEL.corr),c=e.crack;
 return `<div class="shead"><div class="eyebrow">RESULTS · ${esc(coName(SEL.co)).toUpperCase()} → ${ORIGIN.toUpperCase()} → ${esc(b.name).toUpperCase()} · ${esc(k.name).toUpperCase()}</div><button class="back" id="ccBack">← Edit inputs</button></div>
 <div class="eq"><div class="bx"><span>WCS at ${ORIGIN}</span><b>${fm(CALC.v.wcs)}</b></div><div class="op">+</div><div class="bx"><span>Midstream</span><b>${fm(e.mid)}</b></div><div class="op">=</div><div class="bx"><span>Delivered cost</span><b>${fm(e.delivered)}</b></div><div class="op">× ${(1+CALC.v.markup/100).toFixed(2)} =</div><div class="bx dark"><span>Our price</span><b>${fm(e.price)}</b></div></div>
 <div class="rgrid">
  <div class="chartcard"><h3>Midstream (${CUR()}/bbl)</h3><table class="rt"><tbody>${e.items.map(i=>`<tr><td>${esc(i.full||i.n)}</td><td>${fm(i.v||0)}</td></tr>`).join('')}<tr class="tot"><td>Total</td><td>${fm(e.mid)}</td></tr></tbody></table></div>
  <div class="chartcard"><h3>Our margin</h3><table class="rt"><tbody><tr><td>Our price</td><td>${fm(e.price)}</td></tr><tr><td>Less delivered cost</td><td>(${fm(e.delivered)})</td></tr><tr class="tot"><td>Margin per barrel (${CALC.v.markup}% markup)</td><td>${fm(e.margin)}</td></tr>${e.vol?`<tr><td>Per day at ${e.vol.toLocaleString()} b/d</td><td>${fmon(e.margin*e.vol)}</td></tr><tr><td>Per month</td><td>${fmon(e.margin*e.vol*365/12)}</td></tr>`:'<tr><td colspan="2" style="color:#7d918d;text-align:left">Enter a volume to see per day and per month.</td></tr>'}</tbody></table></div>
  <div class="chartcard"><h3>Refinery check: 3-2-1 crack (${CUR()}/bbl)</h3>${c?`<table class="rt"><tbody><tr><td>Product value (2 gasoline, 1 diesel)</td><td>${fm(c.pv)}</td></tr><tr><td>Less our price</td><td>(${fm(e.price)})</td></tr><tr class="tot"><td>${esc(b.short)} crack on our barrel</td><td>${fm(c.ours)}</td></tr><tr><td>WTI benchmark crack</td><td>${fm(c.wtiC)}</td></tr></tbody></table><p style="font-size:12px;margin:10px 0 0;color:${c.ours>=c.wtiC?'#2f7a5a':'#a93226'}"><b>${c.ours>=c.wtiC?'Refinery earns '+fm(c.ours-c.wtiC)+' more':'Refinery earns '+fm(c.wtiC-c.ours)+' less'}</b> per barrel on our barrel than on WTI.</p>`:'<p class="placeholder" style="padding:16px">Enter RBOB, ULSD and WTI to see the refinery check.</p>'}</div>
 </div>
 <div class="chartcard wfcard"><h3>How the price builds up, per barrel</h3><p class="sub">${CUR()}/bbl · from WCS at ${ORIGIN} to our price at ${esc(b.short)}</p><div id="ccWF" style="position:relative"></div></div>`}
function drawWF(){const host=document.getElementById('ccWF');if(!host)return;const e=compute();
 const steps=[['WCS at '+ORIGIN,CALC.v.wcs,'s'],...e.items.map(i=>[i.n,i.v||0]),['Delivered cost',e.delivered,'t'],['Markup',e.margin],['Our price',e.price,'e']];
 const W=Math.max(host.clientWidth||900,360),H=Math.max(150,Math.min(300,host.clientHeight||260)),m={l:50,r:12,t:24,b:46},iw=W-m.l-m.r,ih=H-m.t-m.b;let run=0;
 const bars=steps.map(([n,v,t])=>{let y0,y1;if(t==='s'){y0=0;y1=v;run=v}else if(t==='t'||t==='e'){y0=0;y1=v}else{y0=run;y1=run+v;run=y1}return{n,v,t,y0,y1}});
 const top=Math.max(...bars.map(x=>Math.max(x.y0,x.y1))),lo=Math.min(CALC.v.wcs*.9,...bars.filter(x=>x.t!=='s'&&x.t!=='t'&&x.t!=='e').map(x=>Math.min(x.y0,x.y1))),base=Math.max(0,Math.floor(lo/5)*5),hi=top*1.06;
 const Y=v=>m.t+ih-(Math.max(v,base)-base)/(hi-base)*ih,bw=iw/bars.length,k=K(),span=(hi-base)*k,st=span>60?20:span>25?10:span>10?5:2;
 let s=`<svg width="${W}" height="${H}">`;for(let d=Math.ceil(base*k/st)*st;d<=hi*k+1e-9;d+=st){const v=d/k;s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="#eef3f1"/><text x="${m.l-6}" y="${Y(v)+3}" font-size="10" text-anchor="end" fill="#6d7f7e">${+d.toFixed(0)}</text>`}
 bars.forEach((x,i)=>{const bx=m.l+i*bw+bw*.15,w=bw*.7,t=Y(Math.max(x.y0,x.y1)),h=Math.max(2,Math.abs(Y(x.y0)-Y(x.y1))),fill=x.t==='s'?'#35605b':x.t==='t'?'#5d7c78':x.t==='e'?'#0b4f4a':x.n==='Markup'?'#008c82':'#d98b67';
  const wd=x.n.split(' '),h1=Math.ceil(wd.length/2);
  s+=`<rect x="${bx}" y="${t}" width="${w}" height="${h}" rx="3" fill="${fill}"/><text x="${bx+w/2}" y="${t-5}" font-size="10.5" font-weight="bold" text-anchor="middle" fill="#193c3e">${x.t?fm(x.v).replace(CUR(),''):fs(x.v)}</text><text x="${bx+w/2}" y="${H-28}" font-size="10" text-anchor="middle" fill="#59706c">${esc(wd.slice(0,h1).join(' '))}</text><text x="${bx+w/2}" y="${H-15}" font-size="10" text-anchor="middle" fill="#59706c">${esc(wd.slice(h1).join(' '))}</text>`});
 host.innerHTML=s+'</svg>'}
window.addEventListener('resize',()=>{if(sheet.classList.contains('open'))drawWF()});

/* ---------- fit the map page to the window (no page scrolling) ---------- */
function fitMap(){if(!lay||!document.getElementById('explore').classList.contains('active'))return;const top=lay.getBoundingClientRect().top+window.scrollY,h=Math.max(360,window.innerHeight-top-14);lay.style.height=h+'px';const m=document.getElementById('map');if(m)m.style.height='100%';map.invalidateSize(false)}
window.addEventListener('resize',()=>{fitMap()});
(function(){const n=document.querySelector('#explore .mapnote');if(n)n.innerHTML=`<div class="krow"><span class="kl"></span>Pipeline</div><div class="krow"><span class="kl" style="border-top:3px dashed #a33da1"></span>Minnesota Pipe Line (access unconfirmed)</div><div class="krow"><span class="kd" style="background:#9b6bb3;border-radius:50%"></span>Supplier<span class="kd" style="background:#e3a23b;border-radius:50%;margin-left:8px"></span>Hardisty (purchase)</div><div class="krow"><span class="kd" style="background:#008c82;transform:rotate(45deg)"></span>Refinery PADD 2<span class="kd" style="background:#5b5fa8;transform:rotate(45deg);margin-left:8px"></span>PADD 3</div>`})();

/* scrolling over a number box must not change its value */
calcEl.addEventListener('wheel',e=>{if(e.target.matches('input[type=number]')&&document.activeElement===e.target)e.target.blur()},{passive:true});

/* ---------- start ---------- */
document.querySelector('header .tag')?.remove();
lay&&lay.classList.add('hl');
(function(){const h=document.querySelector('#explore .vhead p')||document.querySelector('#explore p');if(h)h.textContent='Choose a supplier and a refinery on the right, then pick the midstream route. Hover the map for details.'})();
setTimeout(()=>map.invalidateSize(false),50);
view('explore');
})();
