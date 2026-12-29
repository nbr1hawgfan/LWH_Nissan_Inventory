/* Scan tab: walk the floor, scan any unit, see if it is in inventory. Nothing here changes inventory.
   Camera: assets/js/scanner.js (same as CFMOTO and Offline Receiving). A handheld scanner or typing works too.
   The list stays on this device until a new one is started. startScan gets its helpers from app.js. */
window.startScan=x=>{
const {el:$,esc,nf,fd,fy,mdy,up,look,junk,bayN,units,all,bx,lx,START,CAT,hub,note,toast,openModal,closeModal,workbook,needX,TODAY,go}=x,KEY='nissan4_walk';
const cam=!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.LWHScanner);
let list=[],on=false,last='',lastAt=0,since=[0,0],hintAt=0;try{list=JSON.parse(localStorage.getItem(KEY)||'[]')}catch{}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(list.slice(0,1000)))}catch{}};
/* what the other barcodes on a tag are, so we can say where to aim */
const kinds=new Map,add=(v,k)=>{v=up(v);if(v&&!kinds.has(v))kinds.set(v,k)};
for(const i of all){add(i.it,'the item number');add(i.ch,'the chassis')}for(const u of units){add(u.dl,'the dealer code');add(u.fc,'the received date');add(u.rc,'the INV receipt');if(String(u.mi).length<7)add(u.mi,'the mileage')}Object.values(CAT).forEach(c=>add(c,'the category'));
const kind=c=>/^20\d{6}$/.test(c)?'the received date':kinds.get(c)||'';
let ac;const beep=ok=>{try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=ok?1250:330;g.gain.value=.12;o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+(ok?.09:.35))}catch{}if(navigator.vibrate)navigator.vibrate(ok?40:[90,60,90])};
const say=t=>{$('scsay').textContent=t};

const LAB={ok:'In inventory',gone:'Already left',odd:'Check this one',no:'Not in inventory'};
/* one answer: r = {s, code, title, text, ra, id, item, ch, cat, bay, dl, sn, d, sc} */
const fromUnit=(u,code,extra)=>({s:'ok',code,title:u.bay=='_STAGE'?'Staging':u.bay=='Not Assigned'?'No bay yet':'Bay '+u.bay,text:extra||'',ra:u.ra,id:u.id,item:u.x.it,ch:u.x.ch,cat:CAT[u.x.t],bay:u.bay,dl:u.dl=='0000'?'':u.dl,sn:junk(u.sn)?'':u.sn,d:u.d,vd:u.vd,sc:u.sc});
const fromMove=(h,code)=>{const g=h.o||h.i,b={code,ra:g.ra,id:g.id,item:g.x.it,ch:g.x.ch,cat:CAT[g.x.t],bay:'',dl:'',sn:junk(g.sn)?'':g.sn,d:h.i?h.i.d:''};
 return h.o?{...b,s:'gone',title:h.o.k=='S'?'Scrapped '+fd(g.d):h.o.k=='G'?'Corrected '+fd(g.d):'Shipped '+fd(g.d),text:`Our records say it left on ${g.l.ref}. If it is in front of you, tell the office.`,ref:g.l.ref}:{...b,s:'odd',title:'Came in '+fd(g.d),text:"It isn't on hand under this number now. It may have been relabeled. Tell the office."}};
const missing=code=>({s:'no',code,title:'Not in inventory',text:`Nothing on hand under this number, and nothing in or out since ${fd(START)}. Tell the office.`,ra:/-T\d/.test(code)?code:'',id:/^\d{7}$/.test(code)?+code:''});

const card=(r,big)=>{const f=[['Return Auth',r.ra],['Chassis',r.ch],['Item',r.item],['Category',r.cat],['Serial',r.sn],['Control #',r.id],['Dealer Code',r.dl],['Received',r.d?fy(r.d):''],['Vendor',r.vd]].filter(y=>y[1]);
 return `<div class="sr ${r.s}"><small>${LAB[r.s]}</small><h3>${esc(r.title)}</h3>${r.text?`<p>${esc(r.text)}</p>`:''}${r.sc?'<p><b>Marked SCRAP</b></p>':''}<dl>${f.map(([a,b])=>`<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')||`<div><dt>Scanned</dt><dd>${esc(r.code)}</dd></div>`}</dl>${big&&r.s!='no'?`<div class="chips"><button class="btn" data-ask="${esc(r.id||r.code)}">Its full story</button>${r.s=='ok'?`<button class="btn" data-tag="${esc(r.id)}">Its 4x6 tag</button>`:''}</div>`:''}</div>`};
const paint=()=>{const n=k=>list.filter(r=>k.includes(r.s)).length,bad=n(['gone','odd','no']);$('sctot').textContent=list.length?`${nf(list.length)} scanned. ${nf(n(['ok']))} in inventory${bad?`, ${nf(bad)} to check`:''}.`:'Nothing scanned yet.';$('scbtns').hidden=!list.length;
 $('sclist').innerHTML=list.slice(0,200).map((r,i)=>`<button class="ld" data-sc="${i}"><b><i class="dot ${r.s}"></i>${esc(r.ra||r.id||r.code)}</b><b>${esc(r.s=='ok'?(r.bay=='_STAGE'?'Staging':r.bay):r.title)}</b><span>${esc(r.ch||r.item||LAB[r.s])}</span><span>${new Date(r.t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}</span></button>`).join('')};
const key=r=>String(r.id||r.ra||r.code);
const record=r=>{r.t=Date.now();list=[r,...list.filter(y=>key(y)!=key(r))];since[0]++;if(r.s!='ok'){since[1]++;note('scan',`${r.code}: ${r.s=='no'?'not in inventory':r.title.toLowerCase()}`)}keep();$('scres').innerHTML=card(r,1);paint();beep(r.s=='ok');say(on?'Ready for the next one.':'')};

/* a Control # can be traced back to August 2023 */
const older=async code=>{say('Checking older records...');let u=null;try{u=(await hub('unit',{n:code})).unit}catch(e){if(e.message=='SESSION_EXPIRED')return;const r=missing(code);r.text=`Nothing on hand under this number, and nothing in or out since ${fd(START)}. Older records could not be checked.`;return record(r)}
 if(!u)return record(missing(code));const now=(look(String(u.now))||[]).find(h=>h.u);if(now)return record(fromUnit(now.u,code,`This tag has an old number. It is now Control # ${u.now}.`));
 const b={code,ra:'',id:+code,item:u.item,ch:'',cat:{E:'Engine',T:'Transmission'}[u.ty]||'',bay:'',sn:'',dl:'',d:u.in};
 record(u.what=='ON HAND'?{...b,s:'odd',title:'Came in '+fy(u.in),text:"It isn't on the live list under this number. It may have just moved. Tell the office."}:{...b,s:'gone',title:(u.what=='SCRAP'?'Scrapped ':u.what=='SHIPPED'?'Shipped ':'Taken off inventory ')+(u.out?fy(u.out):''),text:`Our records say it left${u.ref?' on '+u.ref:''}. If it is in front of you, tell the office.`,ref:u.ref||''})};

/* codes = every barcode read in one look. Returns true when it settled on a unit. */
const take=(codes,typed)=>{codes=[...new Set(codes.map(c=>up(c).replace(/^\*|\*$/g,'')).filter(Boolean))];if(!codes.length)return;
 /* Return Auth and Control # decide. A serial or VIN only counts when neither was read, and never when it is really an item number, date or dealer code typed in the serial field. */
 const strong=(h,c)=>[h.u,h.o,h.i].some(g=>g&&(up(g.ra)==c||String(g.id)==c||String(g.mf||'')==c));
 let hits=codes.map(c=>[c,look(c)]).filter(h=>h[1]);const st=hits.map(([c,a])=>[c,a.filter(h=>strong(h,c))]).filter(h=>h[1].length);hits=st.length?st:hits.filter(([c])=>!kind(c));if(hits.some(h=>h[1].some(y=>y.u)))hits=hits.map(([c,a])=>[c,a.filter(y=>y.u)]).filter(h=>h[1].length);
 const id=h=>String((h.u||h.o||h.i).id),now=Date.now();
 if(hits.length){let set=hits[0][1];for(const [,a] of hits.slice(1)){const s=new Set(a.map(id));set=set.filter(h=>s.has(id(h)))}
  if(!set.length)return say('Two units are in view. Move closer to one tag.');
  const k=set.map(id).join();if(!typed&&k==last&&now-lastAt<3000){lastAt=now;return}last=k;lastAt=now;
  if(set.length>1){say('');beep(true);$('scres').innerHTML=`<div class="sr odd"><small>Shared number</small><h3>${set.length} units use ${esc(hits[0][0])}</h3><p>Scan the Control # to be sure, or pick one:</p>${set.slice(0,8).map(h=>`<button class="ld" data-one="${id(h)}"><b>Control # ${id(h)}</b><b>${esc(h.u?h.u.bay:'Left')}</b><span>${esc((h.u||h.o||h.i).x.ch)}</span></button>`).join('')}</div>`;return true}
  const h=set[0];record(h.u?fromUnit(h.u,hits[0][0]):fromMove(h,hits[0][0]));return true}
 const b=codes.find(c=>bx.has(c));if(b){if(b==last&&now-lastAt<3000&&!typed){lastAt=now;return}last=b;lastAt=now;beep(true);say('');const y=bx.get(b);$('scres').innerHTML=`<div class="sr ok"><small>Bay label</small><h3>${esc(y.b)}</h3><p>${nf(y.n)} units should be here.</p><div class="chips"><button class="btn" data-see='${esc(JSON.stringify(['inv',{bay:'='+y.b}]))}'>See the list</button></div></div>`;return true}
 const other=codes.map(c=>[c,kind(c)]),un=other.filter(o=>!o[1]).map(o=>o[0]),sure=un.find(c=>/^[0-9A-Z]{2,6}-T\d{6,}$/.test(c)||/^\d{7}$/.test(c));
 if(sure){if(!typed&&sure==last&&now-lastAt<3000){lastAt=now;return}last=sure;lastAt=now;/^\d{7}$/.test(sure)?older(sure):record(missing(sure));return true}
 if(now-hintAt<700&&!typed)return;hintAt=now;
 if(un.length){say('');$('scres').innerHTML=`<div class="sr odd"><small>Read, but not matched</small><h3>${esc(un[0])}</h3><p>This isn't a Return Auth, Control # or serial we have on hand. Try another barcode on the tag first.</p><div class="chips"><button class="btn" data-miss="${esc(un[0])}">Save it as not found</button></div></div>`}
 else say(`That is ${other[0][1]}, ${other[0][0]}. Aim at the Return Auth or Control #.`)};

const wrap=()=>{if(since[0])note('scan',`${since[0]} ${since[0]==1?'unit':'units'}, ${since[1]} to check`);since=[0,0]};
const stop=()=>{if(!on)return;on=false;window.LWHScanner.stop();$('scgo').textContent='Start the camera';$('scgo').classList.add('xl');say('');wrap()};
const start=async()=>{if(!cam)return toast("This device can't use the camera here. Type the number or use a scanner.");if(on)return stop();on=true;last='';$('scgo').textContent='Stop the camera';$('scgo').classList.remove('xl');say('Hold the tag inside the box.');beep(true);
 try{await window.LWHScanner.start($('scbox'),c=>take(c),{multi:true});if(!on||$('scan').hidden)window.LWHScanner.stop();else if(innerWidth<820)scrollTo({top:$('scgo').getBoundingClientRect().top+scrollY-62})}
 catch(e){on=false;window.LWHScanner.stop();$('scgo').textContent='Start the camera';$('scgo').classList.add('xl');say(e&&e.name=='NotAllowedError'?'The camera is blocked for this site. Allow it in the browser settings, or type the number.':'The camera is not available. Type the number or use a scanner.')}};
$('scgo').hidden=!cam;$('scgo').onclick=start;$('scf').onsubmit=e=>{e.preventDefault();const v=$('sct').value.trim();if(!v)return;take(v.split(/[\s,;]+/),1);$('sct').value='';$('sct').focus()};
$('scx').onclick=async e=>{const b=e.currentTarget,o=b.textContent;b.disabled=true;try{await needX();workbook(`Nissan Floor Scan ${TODAY}`,[['Scans',['Result','Return Auth','Control #','Chassis','Item','Category','Bay','Serial','Dealer Code','Date Received','Marked scrap','Details','Scanned','Time'],list.map(r=>[LAB[r.s],r.ra||'',r.id||'',r.ch||'',r.item||'',r.cat||'',r.bay||'',r.sn||'',r.dl||'',r.d||'',r.sc||'',r.s=='ok'?r.text:r.title+(r.ref?', '+r.ref:''),r.code,new Date(r.t).toLocaleString('en-US')])]]);note('file',`Floor scan, ${list.length} units`)}catch(y){console.error(y);toast('The file did not build. Check the connection and try again.')}b.textContent=o;b.disabled=false};
$('scnew').onclick=()=>openModal('Start a new list?',`<p>This clears the ${nf(list.length)} scans on this device. Download the Excel file first if you need them.</p>`,[{label:'Keep it'},{label:'Start new',cls:1,onClick:()=>{closeModal();list=[];keep();$('scres').innerHTML='';paint()}}]);
$('scan').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.sc){$('scres').innerHTML=card(list[+d.sc],1);$('scres').scrollIntoView({block:'nearest'})}else if(d.miss)record(missing(d.miss));else if(d.one){const h=look(d.one)[0];record(h.u?fromUnit(h.u,d.one):fromMove(h,d.one))}});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!='visible')stop()});
if(cam){$('qscan').hidden=false;$('qscan').onclick=()=>{go('scan');if(!on)start()}}
paint();return{shown:v=>{if(!v)stop();else if(matchMedia('(pointer:fine)').matches)$('sct').focus({preventScroll:true})},take,get list(){return list}}};
