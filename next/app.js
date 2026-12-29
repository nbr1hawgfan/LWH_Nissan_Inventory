/* Nissan Inventory 4.0, question-first. No AI: Ask matches words it knows and answers from the live data.
   Sign-in, sign-out and people: customer-app-v3. Live units and 90 days of movement: nissan-hub (one array per column).
   Order of this file: helpers, drawings, sign-in and loading, then main() with Ask, the tabs, the lists, tags and people. */
{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),nf=n=>Number(n).toLocaleString('en-US'),sum=(a,f)=>a.reduce((n,x)=>n+f(x),0),pl=n=>nf(n)+(n==1?' unit':' units');
let TODAY='',START='';
const D=s=>new Date(s+'T12:00:00'),iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),plus=(s,n)=>{const d=D(s);d.setDate(d.getDate()+n);return iso(d)};
const fd=(s,o)=>D(s).toLocaleDateString('en-US',o||{month:'long',day:'numeric'}),fw=s=>fd(s,{weekday:'long',month:'long',day:'numeric'}),fy=s=>fd(s,{month:'long',day:'numeric',year:'numeric'}),fs=s=>fd(s,{weekday:'short',month:'short',day:'numeric'});
const up=s=>String(s??'').toUpperCase().trim(),sq=s=>up(s).replace(/[^A-Z0-9]/g,'');
const group=(a,f,v)=>{const m=new Map;for(const x of a){const k=f(x);m.set(k,(m.get(k)||0)+v(x))}return[...m].sort((a,b)=>b[1]-a[1])};

/* drawings: our own simple shapes, light from the upper left */
const bolt=(x,y,r=3)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#22313d"/>`,pul=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#22313d"/><circle cx="${x}" cy="${y}" r="${r-4}" fill="#8fa3b1"/><circle cx="${x}" cy="${y}" r="${r*.3}" fill="#22313d"/>`;
const ART={
 v:`<path d="M62 92h96l-12 50H74z" fill="#6f8494"/><path d="M110 92h48l-12 50h-36z" fill="#566a79"/><path d="M66 142h88l-8 18H74z" fill="#33444f"/>
<g transform="rotate(-32 78 78)"><rect x="50" y="26" width="52" height="66" rx="4" fill="#9fb2bf"/><rect x="46" y="12" width="60" height="20" rx="6" fill="#3CAF96"/><path d="M52 44h48M52 56h48M52 68h48" stroke="#6f8494" stroke-width="3"/></g>
<g transform="rotate(32 142 78)"><rect x="118" y="26" width="52" height="66" rx="4" fill="#86999f"/><rect x="114" y="12" width="60" height="20" rx="6" fill="#2b9079"/><path d="M120 44h48M120 56h48M120 68h48" stroke="#5c7080" stroke-width="3"/></g>
<path d="M84 40q26 -22 52 0l-8 26H92z" fill="#c9d5dc"/><path d="M92 44v20M104 38v28M116 38v28M128 44v20" stroke="#8fa3b1" stroke-width="4"/>
<path d="M110 128L70 100L96 84L132 86L152 104Z" fill="none" stroke="#111c24" stroke-width="5" stroke-linejoin="round"/>${pul(110,126,20)}${pul(72,102,11)}${pul(150,104,11)}${pul(114,88,10)}`,
 i:`<path d="M46 80h124v58H46z" fill="#7b909e"/><path d="M46 80h124v14H46z" fill="#9fb2bf"/><path d="M54 138h108l-10 20H66z" fill="#33444f"/><rect x="42" y="50" width="132" height="32" rx="4" fill="#a9bac5"/><rect x="48" y="30" width="120" height="22" rx="6" fill="#3CAF96"/>${[68,94,120,146].map(x=>`<rect x="${x-7}" y="22" width="14" height="14" rx="3" fill="#22313d"/><path d="M${x} 66q0 26 -14 30" fill="none" stroke="#566a79" stroke-width="9"/>`).join('')}<path d="M40 100h104" stroke="#566a79" stroke-width="13" stroke-linecap="round"/><path d="M180 124L192 62L178 58" fill="none" stroke="#111c24" stroke-width="5"/>${pul(176,124,20)}${pul(184,62,12)}${bolt(56,128)}${bolt(158,104)}`,
 c:`<path d="M34 46q44 -34 84 -8l62 18q18 8 18 36v28q0 20 -22 22H86q-46 6 -58 -30z" fill="#7f94a2"/><path d="M34 46q44 -34 84 -8l62 18q10 4 14 14L40 76z" fill="#a9bac5"/><path d="M46 142h130l-8 18H60z" fill="#33444f"/>
<circle cx="78" cy="90" r="44" fill="#566a79"/><circle cx="78" cy="90" r="36" fill="#22313d"/><circle cx="78" cy="90" r="27" fill="#3CAF96"/><circle cx="78" cy="90" r="17" fill="#2b9079"/><circle cx="78" cy="90" r="7" fill="#dfe8ed"/>${[0,60,120,180,240,300].map(a=>bolt((78+40*Math.cos(a/57.3)).toFixed(1),(90+40*Math.sin(a/57.3)).toFixed(1),3)).join('')}
<rect x="130" y="80" width="52" height="38" rx="6" fill="#566a79"/><path d="M138 90h36M138 99h36M138 108h36" stroke="#8fa3b1" stroke-width="3"/><circle cx="168" cy="132" r="14" fill="#22313d"/><circle cx="168" cy="132" r="7" fill="#8fa3b1"/>`,
 a:`<path d="M12 40l44 14v72L12 142z" fill="#7f94a2"/><path d="M12 40l44 14v12L12 56z" fill="#b6c5ce"/><path d="M56 56l84 8v52l-84 10z" fill="#92a6b3"/><path d="M56 56l84 8v12L56 70z" fill="#b6c5ce"/><path d="M140 70l54 10v22l-54 10z" fill="#6f8494"/><path d="M140 70l54 10v6l-54 -6z" fill="#9fb2bf"/><rect x="194" y="82" width="16" height="18" rx="3" fill="#22313d"/><path d="M62 124h74l-6 20H70z" fill="#3CAF96"/><path d="M74 72v46M90 74v44M106 75v42M122 76v40" stroke="#6f8494" stroke-width="4"/>${bolt(20,58)}${bolt(20,124)}${bolt(48,66)}${bolt(48,116)}`,
 k:'',x:`<path d="M34 64L150 44L196 66L80 90Z" fill="#e2b679"/><path d="M34 64L80 90V152L34 122Z" fill="#a8763a"/><path d="M80 90L196 66V126L80 152Z" fill="#c8955360"/><path d="M80 90L196 66V126L80 152Z" fill="#c89553"/><path d="M80 106L196 82M80 122L196 97M80 138L196 112" stroke="#8a5d2a" stroke-width="3"/><path d="M34 80L80 106M34 94L80 122M34 108L80 138" stroke="#7a5124" stroke-width="3"/><path d="M80 90V152M118 82V144M157 74V135M196 66V126M34 64V122" stroke="#7a5124" stroke-width="6"/><path d="M72 58L118 82M110 51L157 74" stroke="#a8763a" stroke-width="4"/><path d="M34 64L150 44L196 66L80 90Z" fill="none" stroke="#7a5124" stroke-width="4"/>`};
/* an open, empty plastic shell: lid tipped back, molded pocket showing. c1, c2 = its color code */
const CC={blue:'#2f7fd0',yellow:'#f0c419',green:'#2f9e55',orange:'#ec7a1c',pink:'#ee6fa8',purple:'#7d4bb5'};
const shellArt=(c1,c2)=>`<path d="M40 74L56 16q3 -9 13 -9h82q10 0 13 9l16 58z" fill="#3b4852"/><path d="M52 70L66 24q2 -6 8 -6h72q6 0 8 6l14 46z" fill="#232d35"/><path d="M78 62L86 34h48l8 28z" fill="#303c46"/><path d="M86 34h48l2 7H84z" fill="#4a5964"/>
<path d="M22 78h176l-12 66q-2 12 -14 12H48q-12 0 -14 -12z" fill="#4a5964"/><path d="M22 78h176l-5 26H27z" fill="#5f707d"/><path d="M16 70h188q5 0 4 6l-2 9H14l-2 -9q-1 -6 4 -6z" fill="#6f828f"/><path d="M34 74h152l-7 12H41z" fill="#1a2229"/><path d="M62 75h30q16 6 32 0h34l-5 10H67z" fill="#2b3640"/>
<path d="M30 118h160l-3 14H33z" fill="${c1}"/><path d="M110 118h80l-3 14h-77z" fill="${c2}"/><path d="M58 104v14M58 132v24M162 104v14M162 132v24" stroke="#33404a" stroke-width="5"/><rect x="60" y="66" width="16" height="17" rx="3" fill="#aebcc6"/><rect x="144" y="66" width="16" height="17" rx="3" fill="#aebcc6"/>`;
const draw=(k,f)=>{let g=ART[k];if(k=='k'){const c=(String(f||'').toLowerCase().match(/blue|yellow|green|orange|pink|purple/g)||['blue']);g=shellArt(CC[c[0]],CC[c[1]||c[0]])}return `<svg viewBox="0 0 220 168" aria-hidden="true">${g}</svg>`},artOf=(f,t)=>t=='C'?'k':t=='X'?'x':t=='E'?(/^V/.test(f)?'v':'i'):/speed/.test(f)?'a':'c';
const TN={E:'engines',T:'transmissions',C:'empty shells',X:'wooden engine crates',CX:'empty shells and crates'},T1={E:'engine',T:'transmission',C:'empty shell',X:'wooden engine crate'},CAT={E:'Engine',T:'Transmission',C:'Empty shell',X:'Engine crate'};

const TABS={ask:'Ask',list:'Inventory list',stock:'What we have',moved:'What moved',play:'Play 90 days',dealers:'Dealers',bays:'Bays',tools:'Tags',guide:'New here?',people:'People'};
let ready=null;
const show=k=>{if(!TABS[k])k='ask';for(const t in TABS)$(t).hidden=t!=k;for(const b of $('nav').children)b.dataset.go==k?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');if(ready)ready.shown(k)};
const go=k=>{if(location.hash!='#'+k)location.hash=k;else show(k);scrollTo(0,0)};
addEventListener('hashchange',()=>show(location.hash.slice(1)));

/* ---------- sign-in and loading ---------- */
const CFG=window.APP_CONFIG,KEY='nissan4_session',ME={name:'',role:'customer'};let TOKEN='';
const store={get(){try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch{return null}},set(v){try{localStorage.setItem(KEY,JSON.stringify(v))}catch{}},clear(){try{localStorage.removeItem(KEY)}catch{}}};
const leave=m=>{store.clear();try{sessionStorage.setItem('n4msg',m||'')}catch{}location.reload()};
const post=async(url,body,raw)=>{let x;try{x=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:TOKEN,...body})})}catch{throw Error("Can't reach the inventory server. Check your connection and try again.")}
 if(raw&&x.ok)return x;const j=await x.json().catch(()=>({}));if(x.status==401&&j.error=='SESSION_EXPIRED'){leave('Your session ended. Sign in again to continue.');throw Error('SESSION_EXPIRED')}if(!x.ok)throw Error(j.error||'Something went wrong. Please try again.');return j};
const auth=(action,b)=>post(CFG.auth,{action,...b}),hub=(action,b)=>post(CFG.hub,{action,...b}),note=(kind,what)=>{hub('note',{kind,what}).catch(()=>{})};
const big=async action=>{const zip='DecompressionStream' in window,r=await post(CFG.hub,{action,plain:!zip},true);return zip?new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json():r.json()};
let toastT;const toast=m=>{const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{t.hidden=true},4000)};
const closeModal=()=>$('dlg').close(),openModal=(title,html,btns)=>{$('dlgT').textContent=title;$('dlgB').innerHTML=html;$('dlgF').innerHTML='';for(const b of btns){const e=document.createElement('button');e.type='button';e.className='btn'+(b.cls?' xl':'');e.textContent=b.label;e.onclick=b.onClick||closeModal;$('dlgF').appendChild(e)}if(!$('dlg').open)$('dlg').showModal()};

/* what an item, a load and a unit are called here */
const WOOD=(it,ds)=>/^SO47S$/i.test(it)||/wooden crate/i.test(ds||''),SHELL=(it,cat)=>cat=='COCOON'||/cocoon/i.test(it)||/^AT .*\(\d+\)$/i.test(it);
const shellName=it=>{const c=(it.toLowerCase().match(/blue|yellow|green|orange|pink|purple/g)||[]).slice(0,2);return (/^AT /i.test(it)?'AT ':'')+(c.length?c[0][0].toUpperCase()+c.join('-').slice(1):'Other')+(/stripe/i.test(it)?' stripe':'')};
const famOf=ch=>{if(!ch)return 'Chassis not listed';const f=ch.split(/[ _]/)[0],m=f.match(/^(\d)/);if(m&&/SPD|^\dSP/.test(ch))return m[1]+'-speed automatic';if(f=='CVTX')return 'CVT-X';if(/^(14X3B|CVT\d?)$/.test(f))return f;const e=f.match(/^(VK\d+[A-Z]+|VQ\d+[A-Z]+|VR30|QR25|MR16|MR20|MRA8|KR15|KR20|PR25|HR16)/);return e?e[1]:/^(VK|VQ|VR|QR|MR|KR|PR|HR)\d/.test(f)?f:'Other'};
const whoOf=(dir,ref,s,c)=>{s=s||'';c=c||'';if(dir=='I'){if(/cocoon/i.test(ref))return 'Cocoons';if(/crate/i.test(ref))return 'Crates';for(const [k,v] of [['landstar','Landstar'],['dart','Dart'],['abf','ABF'],['south','Southeastern'],['estes','Estes'],['arcbest','ArcBest'],['logistics wh','Logistics Warehouse']])if(s.toLowerCase().includes(k))return v;return /^ABF/i.test(ref)?'ABF':s}
 if(/sc+rap/i.test(ref)||c=='SCRAP OUT')return 'Scrap';if(/GHOST/.test(c))return 'Correction';if(/JATCO/i.test(c))return 'Jatco';if(/^ATC/i.test(c))return 'ATC Drivetrain';if(/ARCBEST/i.test(c))return 'ArcBest';return c.toLowerCase().replace(/\b[a-z]/g,x=>x.toUpperCase())};
const shape=(L,M)=>{TODAY=L.today;START=plus(TODAY,-89);const by=new Map,item=([it,ds,cat,ch])=>{let x=by.get(it);if(!x){const t=WOOD(it,ds)?'X':SHELL(it,cat)?'C':cat=='Engines'?'E':'T',f=t=='X'?'Engine crate':t=='C'?shellName(it):famOf(ch);by.set(it,x={it,ds:ds&&ds!=it?ds:'',ch:ch||'',t,f,n:0,b:0,key:sq((ch||'')+it+' '+f)})}return x};
 const li=L.items.map(item),mi=M.items.map(item),rows=(C,n,ix)=>{const ks=Object.keys(C),a=new Array(n);for(let i=0;i<n;i++){const o={};for(const k of ks)o[k]=C[k][i]??'';o.x=ix[o.it];a[i]=o}return a};
 const units=rows(L.inv,L.inv.id.length,li),bb=new Map,seen=new Set,dl=new Map,deal=d=>{let x=dl.get(d);if(!x)dl.set(d,x={d,e:0,t:0,h:0,i:0});return x};
 for(const u of units){u.x.n++;const k=u.x.it+'|'+u.bay;if(!seen.has(k)){seen.add(k);u.x.b++}let b=bb.get(u.bay);if(!b)bb.set(u.bay,b={b:u.bay,n:0,e:0});b.n++;if(u.x.t=='E')b.e++;if(u.dl&&u.dl!='0000'&&'ET'.includes(u.x.t)){const x=deal(u.dl);x.h++;u.x.t=='E'?x.e++:x.t++}}
 const loads=M.loads.map(([d,dir,ref,rc,s,c,n])=>({d,out:dir=='O',ref:ref||'(no ref)',rc:rc??'',who:whoOf(dir,ref,s,c),n})),txs=rows(M.tx,M.tx.id.length,mi),mm=new Map;txs.in=new Map;
 for(const t of txs){const l=loads[t.l];t.l=l;t.d=l.d;t.out=l.out;t.k=l.out?(l.who=='Scrap'?'S':l.who=='Correction'?'G':'O'):'I';if(!l.out){txs.in.set(t.id,t);const m=t.ra.match(/^([0-9A-Z]+)-T\d/);if(m)deal(m[1]).i++}const k=t.d+t.k+t.x.it;let v=mm.get(k);if(!v)mm.set(k,v={d:t.d,k:t.k,x:t.x,t:t.x.t,f:t.x.f,n:0});v.n++}
 return{all:[...by.values()],units,txs,loads,mv:[...mm.values()].sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0),dealers:[...dl.values()],bays:[...bb.values()],level:[...M.level.filter(x=>x[0]<TODAY).map(x=>[x[0],+x[1]]),[TODAY,units.length]],synced:L.synced_at}};

const load=async()=>{$('gate').hidden=true;$('wait').hidden=false;const t=setInterval(()=>{const w=$('waitT');w.textContent=w.textContent=='Counting engines and transmissions'?'Checking the last 90 days':'Counting engines and transmissions'},1600);
 try{const [L,M]=await Promise.all([big('live'),big('moves')]);clearInterval(t);const R=shape(L,M);$('wait').hidden=true;$('app').hidden=false;main(R)}
 catch(e){clearInterval(t);if(e.message=='SESSION_EXPIRED')return;console.error(e);$('waitT').textContent=/reach the inventory/.test(e.message)?e.message:'The inventory did not load.';$('retry').hidden=false}};
const enter=s=>{TOKEN=s.token;ME.name=s.name;ME.role=s.role;$('me').textContent=s.name;return load()};
const begin=()=>{$('gateArt').innerHTML=draw('v')+draw('c');$('retry').onclick=()=>location.reload();$('logoutBtn').addEventListener('click',async()=>{try{await auth('logout')}catch{}leave('')});
 try{$('perr').textContent=sessionStorage.getItem('n4msg')||'';sessionStorage.removeItem('n4msg')}catch{}
 $('pinf').onsubmit=async e=>{e.preventDefault();const p=$('pin').value.trim();if(!/^\d{6,8}$/.test(p)){$('perr').textContent='Your PIN is 6 to 8 digits.';return}$('pgo').disabled=true;$('perr').textContent='';
  try{const r=await auth('login',{customer:CFG.customer,pin:p}),s={token:r.token,name:r.name,role:r.role};store.set(s);$('pin').value='';await enter(s)}catch(x){$('perr').textContent=x.message}finally{$('pgo').disabled=false}};
 const s=store.get();if(s&&s.token)enter(s);else{$('gate').hidden=false;$('pin').focus()}};

const main=R=>{
const all=R.all,items=all.filter(x=>x.n).sort((a,b)=>b.n-a.n),loads=R.loads,mv=R.mv,dealers=R.dealers,bays=R.bays;
const units=R.units,txs=R.txs,SINCE=fd(START);
$('nav').innerHTML=Object.entries(TABS).filter(([k])=>k!='people'||ME.role=='admin').map(([k,v])=>`<button data-go="${k}">${v}</button>`).join('');
$('art').innerHTML=`<div>${draw('v')}<span><b id="ae"></b>engines</span></div><div>${draw('c')}<span><b id="at"></b>transmissions</span></div>`;
const total=sum(items,x=>x.n),byT=t=>sum(items.filter(x=>t.includes(x.t)),x=>x.n),junk=s=>!s||/^(.)\1+$/.test(s);
$('ae').textContent=nf(byT('E'));$('at').textContent=nf(byT('T'));

const bars=(a,o={})=>{const m=Math.max(1,...a.map(x=>x[1]));return a.map(([k,n,c,q])=>`<${q?`button data-ask="${esc(q)}"`:'div'} class="bar"><span>${esc(k)}</span><span><i class="${c||o.c||''}" style="width:${Math.max(1,n/m*100)}%"></i></span><b>${nf(n)}</b></${q?'button':'div'}>`).join('')};
const whoOut=l=>l.who=='Correction'?'Record correction':l.who||'Destination not recorded',ldHead=l=>l.out?(l.who=='Scrap'?'Scrap out':l.who&&l.who!='Correction'?'Out to '+l.who:whoOut(l)):'In'+(l.who?(l.who=='Cocoons'?': empty shells':l.who=='Crates'?': crates':' from '+l.who):'');
const ldb=l=>`<button class="ld" data-ask="${esc(l.ref)}"><b>${esc(ldHead(l))}</b><b>${nf(l.n)}</b><span>${esc(l.ref)}</span><span>${fs(l.d)}</span></button>`;
const chip=a=>`<div><h3>Keep going</h3><div class="chips">${a.map(x=>`<button data-ask="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>`;

/* dates in a question */
const DAY=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'],MON=['january','february','march','april','may','june','july','august','september','october','november','december'];
const NOW=D(TODAY),recent=m=>NOW.getFullYear()-(m>NOW.getMonth()?1:0),near=(m,d)=>{const s=iso(new Date(NOW.getFullYear(),m,d,12));return s>TODAY?iso(new Date(NOW.getFullYear()-1,m,d,12)):s};
const turkey=()=>{for(const y of [NOW.getFullYear(),NOW.getFullYear()-1]){const s=iso(new Date(y,10,22+(11-new Date(y,10,1).getDay())%7,12));if(s<=TODAY)return s}};
const monP=(y,m)=>{const a=iso(new Date(y,m,1,12)),b=iso(new Date(y,m+1,0,12));return{a,b:b>TODAY?TODAY:b,l:'in '+fd(a,{month:'long'})+(b>TODAY?' so far':''),mon:1}};
const when=q=>{const t=D(TODAY),wk=plus(TODAY,-((t.getDay()+6)%7));let m;
 for(const [w,s] of [['christmas eve',near(11,24)],['christmas',near(11,25)],['new years eve',near(11,31)],['new years',near(0,1)],['thanksgiving',turkey()]])if(q.includes(w))return{a:s,b:s,l:'on '+fw(s)};
 if(/\byesterday\b/.test(q))return{a:plus(TODAY,-1),b:plus(TODAY,-1),l:'yesterday'};if(/\btoday\b/.test(q))return{a:TODAY,b:TODAY,l:'today so far'};
 if(/\blast week\b/.test(q))return{a:plus(wk,-7),b:plus(wk,-1),l:'last week'};if(/\bthis week\b/.test(q))return{a:wk,b:TODAY,l:'this week so far'};
 if(m=q.match(/\b(\d|a|two|three|four|five) weeks? ago\b/)){const n={a:1,two:2,three:3,four:4,five:5}[m[1]]||+m[1],s=plus(wk,-7*n);return{a:s,b:plus(s,6),l:'the week of '+fd(s)}}
 if(/\blast month\b/.test(q))return monP(NOW.getFullYear(),NOW.getMonth()-1);if(/\bthis month\b/.test(q))return monP(NOW.getFullYear(),NOW.getMonth());
 q=q.replace(/\b(two|three|four|five|six)\b/g,w=>({two:2,three:3,four:4,five:5,six:6})[w]);if(m=q.match(/\b(?:last|past) (\d+) (day|week)s?\b/)){const n=m[1]*(m[2]=='week'?7:1);return{a:plus(TODAY,1-n),b:TODAY,l:`in the last ${m[1]} ${m[2]}s`}}
 if(m=q.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? (\d{1,2})(?:st|nd|rd|th)?\b/)||q.match(/\b(\d{1,2})\/(\d{1,2})\b/)){const k=/\d/.test(m[1])?m[1]-1:MON.findIndex(x=>x.startsWith(m[1]));const s=near(k,+m[2]);return{a:s,b:s,l:'on '+fw(s)}}
 for(let i=0;i<12;i++)if(new RegExp(`\\b(${MON[i]}|${MON[i].slice(0,3)})\\b`).test(q)&&!(i==4&&!/\bin may\b/.test(q)))return monP(recent(i),i);
 for(let i=0;i<7;i++)if(q.includes(DAY[i])){const s=plus(TODAY,-(((t.getDay()-i+7)%7)||7));return{a:s,b:s,l:'on '+fw(s)}}
 return null};

/* chassis, item or family named in a question */
const FAM=[...new Set(items.map(x=>x.f))],WORD=/\b(20\d\d|\d+(st|nd|rd|th))\b/;
const pick=q=>{let s=q.replace(/\b(vk|vq|vr|qr|mr|kr|pr|hr|cvt)[\s-]+(\d+)/g,'$1$2'),m;
 if(m=s.match(/\b(5|7|9|five|seven|nine)[ -]?(speed|spd)/)){const n={five:5,seven:7,nine:9}[m[1]]||m[1],f=n+'-speed automatic';return{l:n+'-speed automatic transmissions',f:x=>x.f==f,mf:x=>x.f==f,c:f.replace('-speed automatic',' SPD')}}
 for(const w of s.split(/[^a-z0-9]+/))if(/\d/.test(w)&&/[a-z]/.test(w)&&w.length>=4&&!WORD.test(w)){const W=up(w),a=all.filter(x=>x.key.includes(W)).sort((a,b)=>b.n-a.n);if(a.length){const t=a[0].t;return{l:W+' '+(a.every(x=>t.includes(x.t))?TN[t]:'units'),f:x=>x.key.includes(W),mf:m=>m.x.key.includes(W),c:W,t}}}
 return null};
const typ=q=>/\bengine crates?\b/.test(q)?'X':/\b(engines?|motors?)\b/.test(q)&&!/\b(crates?|shells?|cocoons?)\b/.test(q)?'E':/\b(transmissions?|trannys?|trannies|gearbox(es)?|cvts?)\b/.test(q)?'T':/\bwood(en)?\b|\bengine crates?\b/.test(q)?'X':/\b(cocoons?|shells?)\b/.test(q)?'C':/\b(crates?|empty|empties|containers?)\b/.test(q)?'CX':null;

/* one unit or load */
const ix=new Map,put=(k,v)=>{k=up(k);if(k.length<5||!/\d/.test(k)||junk(k)||/^(NOT|NONE|N\/A)/.test(k))return;const a=ix.get(k);a?a.length<40&&a.push(v):ix.set(k,[v])};
const same=(a,b)=>a&&b&&up(a)==up(b);
/* where a unit stands: here (u), gone (o) or only seen coming in (i) */
const look=k=>{const a=ix.get(up(k));if(!a)return null;const u=a.filter(x=>x.dl!==undefined);if(u.length)return u.map(u=>({u}));const o=a.filter(x=>x.out);if(o.length)return o.map(o=>({o,i:txs&&(txs.in.get(o.mf)||a.find(x=>!x.out))}));return a.map(i=>({i}))};
for(const u of units)for(const k of new Set([u.ra,u.sn,u.id,u.vin,/^[A-Z0-9]{17}$/i.test(u.vin)?u.vin.slice(-6):'']))put(k,u);for(const t of txs)for(const k of new Set([t.ra,t.sn,t.id,t.out&&t.mf||'']))put(k,t);
const lx=new Map;loads.forEach(l=>[l.ref,l.rc].forEach(k=>{k=up(k);lx.has(k)?lx.get(k).push(l):lx.set(k,[l])}));
const bx=new Map(bays.map(b=>[up(b.b),b])),bayN=b=>b=='_STAGE'?'the staging area':b=='Not Assigned'?'no bay yet':'bay '+b;
const facts=a=>`<dl>${a.filter(x=>x[1]).map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
const seeB=(t,o,l)=>`<div><button class="btn" data-see='${esc(JSON.stringify([t,o]))}'>${esc(l)}</button></div>`;
const unitA=h=>{if(h.u){const u=h.u,x=u.x,nm=u.ra?'Return Auth '+u.ra:'Control # '+u.id;return{cls:'',big:'Yes',say:`${nm} is in ${bayN(u.bay)}.`,more:`${x.ch?x.ch+' ':''}${T1[x.t]}, item ${x.it}.`,ev:`<div><h3>This unit's story</h3><ol class="story"><li><h3>Came in ${fy(u.d)}</h3>${facts([['Dealer code',u.dl=='0000'?'':u.dl],['Vendor',u.vd],['Bill-To Ref',u.ref],['INV receipt',u.rc]])}</li><li><h3>${u.bay=='_STAGE'?'In staging':'In bay '+esc(u.bay)} today</h3>${facts([['Control #',u.id],['Serial',junk(u.sn)?'':u.sn],['VIN',junk(u.vin)?'':u.vin],['Mileage',junk(u.mi)||!/^\d+$/.test(u.mi)?'':nf(u.mi)],['Packaging',u.pk]])}</li></ol><p style="margin-top:16px"><button class="btn" data-tag="${u.id}">See its 4x6 tag</button></p></div>`,go:[u.dl&&u.dl!='0000'?`What do we have from dealer ${u.dl}?`:'',x.ch&&/[A-Z0-9]{5}$/.test(x.ch)?`How many ${x.ch.split(' ').pop()} do we have?`:''].filter(Boolean)}}
 const o=h.o,i=h.i,g=o||i,x=g.x,nm=g.ra?'Return Auth '+g.ra:'Control # '+g.id,came=i?`<li><h3>Came in ${fy(i.d)}</h3>${facts([['From',i.l.who],['Bill-To Ref',i.l.ref],['INV receipt',i.l.rc],['Control #',i.id],['Serial',junk(i.sn)?'':i.sn]])}</li>`:`<li><h3>Came in before ${SINCE}</h3>${facts([['FCFS',o.fc],['Serial',junk(o.sn)?'':o.sn]])}</li>`;
 if(!o)return{cls:'none',big:'Came in',l:1,say:`${nm} arrived ${fw(i.d)}, but isn't on hand under that number now.`,more:'It may have been relabeled or combined. Ask us to check.',ev:`<div><h3>This unit's story</h3><ol class="story">${came}</ol></div>`};
 const s=o.k=='S';return{cls:s?'scrap':'out',big:s?'Scrapped':'Shipped',say:`${nm} left ${fw(o.d)}${s?' as scrap':o.l.who&&o.k!='G'?' for '+o.l.who:''}.`,more:`${x.ch?x.ch+', item':'Item'} ${x.it}.${i?` It was here ${pl(Math.round((D(o.d)-D(i.d))/864e5)).replace('unit','day')}.`:''}`,ev:`<div><h3>This unit's story</h3><ol class="story">${came}<li><h3>${s?'Scrapped':'Shipped'} ${fy(o.d)}</h3>${facts([['To',s?'Scrap':o.l.who],['Bill-To Ref',o.l.ref],['INV receipt',o.l.rc],['Control #',o.id]])}</li></ol></div>`,go:[o.l.ref,'What shipped last week?']}};
const manyA=(k,a)=>{const here=a.filter(h=>h.u).length;return{cls:here?'':'out',big:nf(a.length),say:`units share ${up(k)}. ${here?`${nf(here)} on hand.`:'All have left.'}`,more:'Pick one to see its story.',ev:`<div><h3>The units</h3>${a.slice(0,12).map(h=>{const g=h.u||h.o||h.i;return `<button class="ld" data-ask="${g.id}"><b>${esc(g.x.ch||g.x.it)}</b><b>${esc(h.u?h.u.bay:h.o?(h.o.k=='S'?'Scrapped':'Shipped'):'In')}</b><span>Control # ${g.id}</span><span>${fs(g.d)}</span></button>`}).join('')}</div>`}};
const loadA=a=>{const l=a[0],s=l.who=='Scrap';return{cls:l.out?(s?'scrap':'out'):'',big:l.out?(s?'Scrapped':'Shipped'):'Arrived',say:`Load ${l.ref} ${l.out?'left':'came in'} ${fw(l.d)}.`,more:`${pl(sum(a,x=>x.n))}. ${ldHead(l)}.`,ev:seeB('tx',{ref:'='+l.ref},'See the units on it')+`<div><h3>Same day</h3>${loads.filter(x=>x.d==l.d).map(ldb).join('')}</div>`}};

const none={cls:'none',big:'Hmm',say:"I didn't catch that one.",more:'Try a chassis, a Return Auth, a dealer code, a bay, or a question about what came in or went out.',ev:chip(['How many engines do we have?','What came in yesterday?','Which dealers sent the most?','How much went to scrap last month?'])};
const moveA=(k,p,F,t,to)=>{if(p.b<START)return{cls:'none',big:'Not yet',say:'This looks back 90 days, to '+SINCE+'.',more:'Older history can be added later if you need it.',ev:chip(['What shipped last month?'])};
 const kn={I:'came in',O:'shipped',S:'went to scrap',A:'left'}[k],okk=x=>k=='A'?/[OS]/.test(x.k):x.k==k,sel=(a,b)=>mv.filter(x=>x.d>=a&&x.d<=b&&okk(x)&&(!t||t.includes(x.t))&&(!F||F.mf(x)));
 const L=loads.filter(l=>l.d>=p.a&&l.d<=p.b&&l.who!='Correction'&&(k=='I'?!l.out:l.out&&(k=='A'||(k=='S')==(l.who=='Scrap')))&&(!to||l.who==to));
 const r=sel(p.a,p.b),n=to?sum(L,l=>l.n):sum(r,x=>x.n),noun=F?F.l:t?TN[t]:'units',cls=k=='S'?'scrap':k=='I'?'':'out';let more='',ev='';
 if(!n)return{cls:'none',big:'None',say:`No ${noun} ${kn}${to?' to '+to:''} ${p.l}.`,more:/^on |today|yesterday/.test(p.l)?`The last day anything ${kn} was ${fw(mv.filter(x=>okk(x)&&x.d<=p.a).map(x=>x.d).pop()||START)}.`:'',ev:chip(['What came in last week?','What shipped this month?'])};
 const pm=D(p.a);if(p.mon&&iso(new Date(pm.getFullYear(),pm.getMonth()-1,1,12))>=START){const c=monP(pm.getFullYear(),pm.getMonth()-1),same=p.b==TODAY,b0=same?plus(c.a,NOW.getDate()-1):c.b,b=b0>c.b?c.b:b0,o=to?sum(loads.filter(l=>l.out&&l.who==to&&l.d>=c.a&&l.d<=b),l=>l.n):sum(sel(c.a,b),x=>x.n),dd=n-o;more=o?`${dd?nf(Math.abs(dd))+(dd>0?' more':' fewer')+' than':'The same as'} ${same?'the same days in ':''}${fd(c.a,{month:'long'})}.`:''}
 const days=group(to?L:r,x=>x.d,x=>x.n);if(days.length>1&&!more)more=`Busiest day: ${fw(days[0][0])}, with ${nf(days[0][1])}.`;
 if(!to){const ty=group(r,x=>x.t,x=>x.n);if(!t&&!F&&ty.length>1)ev+=`<div><h3>What it was</h3>${bars(ty.map(([a,b])=>[TN[a][0].toUpperCase()+TN[a].slice(1),b,a=='E'?'e':'']))}</div>`;const f=group(r.filter(x=>x.t!='X'&&x.t!='C'),x=>x.f,x=>x.n);if(!F&&f.length>1&&(t||days.length>1))ev+=`<div><h3>By family</h3>${bars(f.slice(0,7),{c:cls})}</div>`}
 if(!F&&!t&&!to&&k!='S'){const w=group(L,l=>k=='I'?(l.who||'Not recorded'):whoOut(l),l=>l.n);if(w.length>1)ev+=`<div><h3>${k=='I'?'How it came in':'Where it went'}</h3>${bars(w.slice(0,7),{c:cls})}</div>`}
 if(days.length>1&&days.length<=23)ev+=`<div><h3>Day by day</h3>${bars(days.sort((a,b)=>a[0]<b[0]?-1:1).map(([d,n])=>[fs(d),n]),{c:cls})}</div>`;
 if(!F&&!t&&days.length==1)ev+=`<div><h3>${L.length==1?'The load':'The loads'}</h3>${L.map(ldb).join('')}</div>`;
 ev=seeB('tx',{k:{I:'In',O:'Shipped',S:'Scrap',A:'Shipped, Scrap'}[k],d:p.a==p.b?mdy(p.a):mdy(p.a)+'-'+mdy(p.b),...(t?{cat:t=='CX'?'shell, crate':CAT[t]}:{}),...(F?{ch:F.c}:{}),...(to?{who:to}:{})},`See these ${nf(n)} units`)+ev;
 return{cls,big:nf(n),say:`${noun} ${kn}${to?' to '+to:''} ${p.l}.`,more,ev}};
const mdy=s=>`${+s.slice(5,7)}/${+s.slice(8)}/${s.slice(0,4)}`;
const stockA=(a,l,t,F)=>{const n=sum(a,x=>x.n),f=group(a,x=>x.f,x=>x.n),one=f.length==1,ch=group(a,x=>x.ch||x.it,x=>x.n);
 if(!n)return{cls:'none',big:'None',say:`No ${l} on hand.`,more:'',ev:chip(['What came in last week?'])};
 return{cls:'',big:nf(n),say:`${l} on hand.`,more:`${nf(a.length)} item ${a.length==1?'number':'numbers'}${one&&ch[0]&&a.length>1?`. Most are ${ch[0][0]}, with ${nf(ch[0][1])}`:''}.`,ev:seeB('inv',{...(t?{cat:t=='CX'?'shell, crate':CAT[t]}:{}),...(F?{ch:F.c}:{})},`See ${l=='units'?'the whole list':'these units'}`)+`<div><h3>${one?'By chassis':t&&t.includes('C')?'By color code':'By family'}</h3>${bars((one?ch:f).slice(0,9).map(([k,v])=>[k,v,t=='E'?'e':'',!one&&/^[A-Z]+\d/.test(k)?`How many ${k} do we have?`:'']))}</div>`,art:artOf(f[0][0],a[0].t),af:f[0][0],go:/^VK56 /.test(l)?['How many VK56 went to scrap this month?','How many VK56 came in last month?']:one&&!/speed|Other|listed|14X/.test(f[0][0])&&/[ET]/.test(a[0].t)?[`How many ${f[0][0]} went to scrap this month?`,`How many ${f[0][0]} came in last month?`]:['How many VK56 engines do we have?','What came in this week?']}};
const dealA=d=>({cls:d.h||d.i?'':'none',big:nf(d.h),say:`${d.h==1?'unit':'units'} on hand from dealer ${d.d}.`,more:`${nf(d.i)} came in from this dealer since ${SINCE}.`,ev:seeB('inv',{dl:'='+d.d},'See these units')+`<div><h3>On hand</h3>${bars([['Engines',d.e,'e'],['Transmissions',d.t]])}</div>${(u=>u.length?`<div><h3>Some of them</h3>${u.map(x=>`<button class="ld" data-ask="${esc(x.ra)}"><b>${esc(x.ra)}</b><b>${esc(x.bay=='_STAGE'?'Staging':x.bay)}</b><span>${esc(x.x.ch)}</span><span>${fd(x.d,{month:'short',day:'numeric',year:'numeric'})}</span></button>`).join('')}</div>`:'')((units||[]).filter(x=>x.dl==d.d&&x.ra).slice(0,6))}`,go:['Which dealers sent the most?']});
const topD=()=>{const a=[...dealers].sort((a,b)=>b.i-a.i).slice(0,10);return{cls:'',big:'Dealer '+a[0].d,l:1,say:`sent the most back since ${SINCE}: ${pl(a[0].i)}.`,more:`${nf(dealers.filter(d=>d.i).length)} dealer codes sent something back.`,ev:`<div><h3>Top 10 since ${SINCE}</h3>${bars(a.map(d=>['Dealer '+d.d,d.i,'',`What do we have from dealer ${d.d}?`]))}</div>`}};
const bayA=b=>({cls:'',big:nf(b.n),say:`units in ${bayN(b.b)}.`,more:`${nf(b.e)} engines and ${nf(b.n-b.e)} other units.`,ev:seeB('inv',{bay:'='+b.b},'See these units')+`<div><h3>What's there</h3>${bars([['Engines',b.e,'e'],['Everything else',b.n-b.e]])}<button class="btn" style="margin-top:14px" data-bay="${esc(b.b)}">Show it with the other bays</button></div>`});

let prev=null;
const CHAT=[[/^ (hi|hello|hey|howdy|good (morning|afternoon|evening))( there)? $/,'Hello',"What can I look up for you?"],[/\b(thanks|thank you)\b/,'Anytime','Ask me another whenever you like.'],[/\bjoke\b/,'Okay',"Why did the transmission get promoted? It handled every shift."],[/\b(who are you|your name)\b/,'Logistics',"I look up engines and transmissions at Logistics Warehouse in Fort Smith."]];
const read=raw=>{const q=' '+raw.toLowerCase().replace(/[?!,]/g,' ').replace(/\s+/g,' ').trim()+' ',Q=up(raw).replace(/[?.!]+$/,'');
 if(lx.has(Q))return loadA(lx.get(Q));
 for(const w of raw.split(/[\s,;?]+/).map(up)){const L=look(w);if(L)return L.length>1?manyA(w,L):unitA(L[0]);if(lx.has(w)&&w.length>5)return loadA(lx.get(w));if(/^[0-9A-Z]{2,6}-T\d{6,}$/.test(w))return{cls:'none',big:'Not here',l:1,say:`${w} isn't on hand, and hasn't come in or shipped since ${SINCE}.`,more:'Check the number, or ask us to look further back.',ev:''}}
 for(const [re,b,s] of CHAT)if(re.test(q))return{cls:'',big:b,l:1,say:s,more:'',ev:chip(['How many engines do we have?','What came in yesterday?','Which dealers sent the most?'])};
 let m=q.match(/\bdealers? (?:code )?#?([0-9a-z]*\d[0-9a-z]*)\b/);if(m){const d=dealers.find(x=>x.d==up(m[1]))||{d:up(m[1]),e:0,t:0,h:0,i:0};return dealA(d)}
 if(/\bdealers?\b/.test(q))return topD();
 if(/\bstag(ing|e|ed)\b/.test(q))return bayA(bx.get('_STAGE'));
 if(m=q.match(/\bbay ([a-z0-9_-]+)/)){const b=bx.get(up(m[1]));if(b)return bayA(b)}
 if(/\b(fullest|biggest|most full)\b.*\bbays?\b|\bbays?\b.*\bmost\b/.test(q)){const a=[...bays].sort((a,b)=>b.n-a.n).slice(0,10);return{cls:'',big:a[0].b=='_STAGE'?'Staging':a[0].b,l:1,say:`holds the most, with ${pl(a[0].n)}.`,more:`${nf(bays.length)} bays and areas are in use.`,ev:`<div><h3>Fullest 10</h3>${bars(a.map(b=>[b.b=='_STAGE'?'Staging':b.b,b.n]))}</div>`}}
 let F=pick(q),t=typ(q),p=when(q);if(F)t=null;
 const cont=/^ (and|what about|how about) /.test(q);
 let k=/\bscrap(s|ped|ping)?\b/.test(q)?'S':/\b(came|come|coming|received?|arrived?|inbound|got in|sent back|in today|returned)\b/.test(q)?'I':/\b(ship|shipped|shipping|sent|outbound|went out|delivered)\b/.test(q)?'O':/\b(left|gone|went)\b/.test(q)?'A':null;
 const to=/\bjatco\b/.test(q)?'Jatco':/\batc\b/.test(q)?'ATC Drivetrain':/\bto arcbest\b/.test(q)?'ArcBest':null;if(to)k='O';
 if(/\b(trend|going (up|down)|compared?|since october|over time)\b/.test(q)&&!k&&!F&&!t){const a=R.level[0][1];return{cls:'',big:nf(Math.abs(a-total)),say:`${a>=total?'fewer':'more'} units on hand than on ${SINCE}.`,more:`${nf(a)} then, ${nf(total)} now.`,ev:`<div><h3>Since ${SINCE}</h3>${bars([['Came in',sum(mv.filter(x=>x.k=='I'),x=>x.n)],['Shipped',sum(mv.filter(x=>x.k=='O'),x=>x.n),'out'],['Scrapped',sum(mv.filter(x=>x.k=='S'),x=>x.n),'scrap']])}</div>`}}
 if(cont&&prev){F=F||(t?null:prev.F);t=t||(F?null:prev.t);p=p||prev.p;k=k||prev.k}
 if(!k&&p)k=null,t=t;
 if(k||p){prev={F,t,p,k};
  const P=p||{a:START,b:TODAY,l:'since '+SINCE};
  if(!k){const s=x=>sum(mv.filter(m=>m.d>=P.a&&m.d<=P.b&&m.k==x&&(!t||t.includes(m.t))&&(!F||F.mf(m))),m=>m.n),i=s('I'),o=s('O'),c=s('S');if(P.b<START)return moveA('I',P);return{cls:'',big:nf(i),say:`${F?F.l:t?TN[t]:'units'} came in ${P.l}. ${nf(o)} shipped and ${nf(c)} went to scrap.`,more:'',ev:`<div><h3>In and out</h3>${bars([['Came in',i],['Shipped',o,'out'],['Scrapped',c,'scrap']])}</div>`+(P.a==P.b?`<div><h3>The loads</h3>${loads.filter(l=>l.d==P.a).map(ldb).join('')||'<p>None.</p>'}</div>`:'')}}
  return moveA(k,P,F,t,to)}
 prev={F,t,p:null,k:null};
 if(F)return stockA(items.filter(F.f),F.l,(all.find(F.f)||{}).t,F);if(t)return stockA(items.filter(x=>t.includes(x.t)),TN[t],t);
 if(/\b(how many|on hand|inventory|in stock|total|what do we have|how much|units)\b/.test(q))return stockA(items,'units','');
 return none};
let said='';
const ask=(raw,spoke)=>{raw=raw.replace(/^\s*(hey|hi|ok|okay|play)?[\s,]*logistics[\s,.!:]*/i,'').trim();if(!raw)return;$('q').value=raw;go('ask');
 const parts=raw.split(/[\n,;\t]+/).map(s=>s.trim()).filter(Boolean),many=parts.length>1&&parts.every(x=>/\d/.test(x)&&!/\s\S+\s/.test(x));let h;
 if(many){const a=parts.slice(0,60).map(x=>[x,read(x)]);h=`<div class="w sec"><h2 style="margin-bottom:16px">Answers for ${parts.length} numbers</h2>${a.map(([x,r])=>`<button class="ld" data-ask="${esc(x)}"><b>${esc(x)}</b><b>${r.cls=='none'?'Not found':esc(r.big)}</b><span>${esc(r.cls=='none'?'Not on hand, and not in or out since '+SINCE:r.say)}</span></button>`).join('')}</div>`;said='';note('ask',parts.length+' numbers')}
 else{const r=read(raw);note(r.big=='Hmm'?'miss':'ask',raw);said=(/^[\d,]+$/.test(r.big)?r.big.replace(/,/g,'')+' ':r.l&&r.cls!='none'?r.big+' ':'')+r.say+' '+(r.more||'');
  h=`<div class="ans"><div class="ver ${r.cls}">${r.art?`<div style="width:150px;margin-bottom:8px">${draw(r.art,r.af)}</div>`:''}<div class="big${r.l||r.big.length>6?' l':''}">${esc(r.big)}</div><div class="s">${esc(r.say)}</div><p>${esc(r.more||'')}</p><button class="btn" data-copy>Copy this answer</button></div><div class="ev">${r.ev||''}${r.go?chip(r.go.filter(x=>up(x)!=up(raw))):''}</div></div>`}
 $('answer').innerHTML=h;$('say').textContent='';said=said.replace(/(\d),(?=\d{3})/g,'$1').trim();
 $('answer').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:innerWidth<820?'start':'nearest'});return said};
window.Hub={ask:async t=>({chat:true,say:ask(t,true)||'Here are your answers.'})};
$('qf').onsubmit=e=>{e.preventDefault();ask($('q').value)};$('q').onkeydown=e=>{if(e.key=='Enter'&&!e.shiftKey){e.preventDefault();ask(e.target.value)}};
const nice=u=>u.ra&&/^\d{4}-T\d{8}$/.test(u.ra)&&!junk(u.sn),sampleRA=(units.find(u=>nice(u)&&u.x.t=='E'&&/^[A-Z]\d/.test(u.bay)&&/^\d{5}$/.test(u.mi))||units[0]||{}).ra||'',goneRA=(txs.find(t=>t.k=='O'&&nice(t)&&t.l.who&&txs.in.get(t.mf))||{}).ra||'',topDealer=([...dealers].sort((a,b)=>b.h-a.h)[0]||{}).d||'';
$('ex').innerHTML=['What shipped in the last 5 weeks?','What came in last week?','How many VK56 engines do we have?','How much went to scrap this month?',`What do we have from dealer ${topDealer}?`,'Where is '+sampleRA+'?','Did '+goneRA+' ship?','How many units went to Jatco this month?','How many empty shells do we have?'].map(x=>`<button data-ask="${esc(x)}">${esc(x)}</button>`).join('');
$('say').textContent='Or tap one of these:';if(innerWidth<820)$('q').placeholder='Type a question';

/* ---------- the day's briefing, on screen and out loud ---------- */
const dayOf=s=>{const q=k=>sum(mv.filter(m=>m.d==s&&m.k==k),m=>m.n);return{i:q('I'),o:q('O'),c:q('S')}},lastDay=mv.filter(m=>m.d<TODAY&&m.k!='G').map(m=>m.d).sort().pop()||TODAY;
const hello=()=>{const h=new Date().getHours(),n=/team|arcbest|nissan/i.test(ME.name)?'':ME.name.split(/\s+/)[0];return `Good ${h<12?'morning':h<17?'afternoon':'evening'}${n?', '+n:''}.`};
const parts2=(x,z)=>{const a=[[x.i,'came in'],[x.o,'shipped'],[x.c,'went to scrap']].filter(y=>y[0]).map(y=>`${nf(y[0])} ${y[1]}`);return a.length?a.join(a.length>2?', ':' and ').replace(/, (?=[^,]*$)/,', and '):z};
const ld=lastDay==plus(TODAY,-1)?'Yesterday':fd(lastDay,{weekday:'long',month:'long',day:'numeric'}),y=dayOf(lastDay),t0=dayOf(TODAY);
$('brief').innerHTML=`${esc(hello())} ${esc(ld)}, <b>${parts2(y,'nothing moved')}</b>.${t0.i+t0.o+t0.c?` Today so far, <b>${parts2(t0,'')}</b>.`:''}`;
const speech=()=>{const w7=mv.filter(m=>m.d>=plus(TODAY,-6)),q=k=>sum(w7.filter(m=>m.k==k),m=>m.n),f=group(w7.filter(m=>m.k=='I'&&'ET'.includes(m.t)),m=>m.f,m=>m.n)[0];
 return `${hello()} Here is Nissan. ${nf(total)} units are on hand: ${nf(byT('E'))} engines, ${nf(byT('T'))} transmissions, and ${nf(byT('CX'))} empty shells and crates. ${ld}, ${parts2(y,'nothing moved')}. ${t0.i+t0.o+t0.c?`Today so far, ${parts2(t0,'')}. `:''}In the last 7 days, ${nf(q('I'))} came in and ${nf(q('O')+q('S'))} left.${f?` The most common arrival was the ${f[0]}, with ${nf(f[1])}.`:''} Ask me anything.`.replace(/(\d),(?=\d{3})/g,'$1')};
window.App={$,S:{name:ME.name},toast,openModal,closeModal};
$('mic').lastElementChild.textContent='Speak';window.startVoice();
$('vRead').hidden=!window.speechSynthesis;if(window.speechSynthesis)$('voiceOpts').hidden=false;$('vRead').onclick=()=>window.Voice.say(speech());

/* level */
const LV=R.level,lvl0=LV[0][1];$('lt').textContent=`${nf(total)} units on hand`;$('ls').textContent=total==lvl0?'Level with 90 days ago.':`${total<lvl0?'Down':'Up'} ${nf(Math.abs(lvl0-total))} in the last 90 days.`;
const level=()=>{const s=$('lv'),W=s.clientWidth;if(!W)return;const H=280,b=28,mx=Math.max(...LV.map(x=>x[1])),X=i=>i*W/(LV.length-1),Y=v=>34+(H-b-34)*(1-v/mx),pk=LV.findIndex(x=>x[1]==mx);s.setAttribute('viewBox',`0 0 ${W} ${H}`);
 s.innerHTML=`<path d="M${LV.map((x,i)=>X(i).toFixed(1)+' '+Y(x[1]).toFixed(1)).join('L')}L${W} ${H-b}L0 ${H-b}Z" fill="#3CAF96"/><g font-family="Oswald,sans-serif" font-size="19" font-weight="600" fill="#0D2E4A"><text x="${X(pk)}" y="${Y(mx)-9}" text-anchor="${X(pk)<90?'start':'middle'}">${nf(mx)} on ${fd(LV[pk][0],{month:'short',day:'numeric'})}</text><text x="${W}" y="${Y(total)-10}" text-anchor="end">${nf(total)} now</text></g><g font-size="14" fill="#50606D">${LV.map((x,i)=>x[0].endsWith('-01')&&X(i)<W-60?`<text x="${X(i)}" y="${H-7}">${fd(x[0],{month:'long'})}</text>`:'').join('')}</g>`};
const ro=new ResizeObserver(level);ro.observe($('lv'));
$('last').innerHTML=[...loads].sort((a,b)=>a.d<b.d?1:a.d>b.d?-1:b.n-a.n).slice(0,6).map(ldb).join('');

/* what we have */
let sk='E',sfam='',sq1='';const stock=()=>{$('sk').innerHTML=['E','T','CX'].map(k=>`<button data-sk="${k}" aria-pressed="${k==sk}">${{E:'Engines',T:'Transmissions',CX:'Empty shells'}[k]}</button>`).join('');const a=items.filter(x=>sk.includes(x.t)),f=group(a,x=>x.f,x=>x.n);$('st').textContent=`${nf(sum(a,x=>x.n))} ${TN[sk]} on hand`;
 $('fams').innerHTML=sq1?'':f.map(([k,n])=>`<button class="fam" data-fam="${esc(k)}" aria-pressed="${k==sfam}">${draw(artOf(k,k=='Engine crate'?'X':sk[0]),k)}<b>${esc(k)}</b><strong>${nf(n)}</strong></button>`).join('');
 const L=sq1?items.filter(x=>x.key.includes(sq(sq1))):sfam?a.filter(x=>x.f==sfam):[];
 $('fi').innerHTML=L.length?`<h3 style="margin-bottom:8px">${sq1?`${L.length} item numbers match`:esc(sfam)}</h3>${sq1?'':`<p style="margin-bottom:10px"><button class="btn" data-see='${esc(JSON.stringify(['inv',{fam:'='+sfam,cat:sk=='CX'?'shell, crate':CAT[sk]}]))}'>See all ${nf(sum(L,x=>x.n))} units</button></p>`}<div class="scroll"><table><tr><th>Item number</th><th>Chassis</th><th class="n">Units</th><th class="n">Bays</th></tr>${L.slice(0,60).map(x=>`<tr><td>${esc(x.it||'Not listed')}</td><td>${esc(x.ch||x.ds)}</td><td class="n">${nf(x.n)}</td><td class="n">${nf(x.b)}</td></tr>`).join('')}</table></div>${L.length>60?'<p class="note" style="margin-top:8px">Showing the 60 with the most units.</p>':''}`:sq1?'<p>No item number or chassis matches.</p>':''};
$('sf').oninput=e=>{sq1=e.target.value.trim();stock()};sfam=(group(items.filter(x=>x.t=='E'),x=>x.f,x=>x.n)[0]||[''])[0];stock();

/* what moved */
let mk='I',md=(mv.filter(x=>x.d<TODAY).map(x=>x.d).sort().pop())||TODAY;const MK={I:'Arrived',O:'Shipped',S:'Scrapped'},COL={I:[60,175,150],O:[20,20,20],S:[138,42,18]};
const moved=()=>{$('mk').innerHTML=Object.entries(MK).map(([k,v])=>`<button data-mk="${k}" aria-pressed="${k==mk}">${v}</button>`).join('');const m=new Map(group(mv.filter(x=>x.k==mk),x=>x.d,x=>x.n)),mx=Math.max(...m.values()),tot=sum([...m.values()],x=>x);$('mt').textContent=`${nf(tot)} units ${MK[mk].toLowerCase()} in the last 90 days`;
 const ms=[];for(let d=new Date(D(START).getFullYear(),D(START).getMonth(),1,12);iso(d)<=TODAY;d.setMonth(d.getMonth()+1))ms.push([d.getFullYear(),d.getMonth()]);
 $('cal').innerHTML=ms.map(([Y,M])=>{const a=[];for(let d=new Date(Y,M,1,12);d.getMonth()==M;d.setDate(d.getDate()+1)){const w=d.getDay();if(w%6)a.push([iso(d),w])}const n=sum([...m].filter(x=>+x[0].slice(5,7)==M+1),x=>x[1]);
  return `<div><h3>${MON[M][0].toUpperCase()+MON[M].slice(1)}: ${nf(n)}</h3><div class="days">${['Mon','Tue','Wed','Thu','Fri'].map(x=>`<small>${x}</small>`).join('')}${'<i></i>'.repeat(a[0][1]-1)}${a.map(([s])=>{const v=m.get(s)||0,o=v?.15+.85*v/mx:0;return s>TODAY||s<START?`<i style="color:#50606D">${+s.slice(8)}</i>`:`<button data-day="${s}" aria-pressed="${s==md}" aria-label="${fw(s)}: ${v}" style="${v?`background:rgba(${COL[mk]},${o.toFixed(2)});color:${o>.55&&mk!='I'?'#fff':'#06231d'}`:''}">${+s.slice(8)}${v?`<b>${nf(v)}</b>`:''}</button>`}).join('')}</div></div>`}).join('');
 const L=loads.filter(l=>l.d==md);$('day').innerHTML=`<h2 style="font-size:28px;margin-bottom:8px">${fw(md)}</h2>${L.length?`<p style="margin-bottom:8px"><button class="btn" data-see='${esc(JSON.stringify(['tx',{d:mdy(md)}]))}'>See every unit that day</button></p><div class="scroll"><table><tr><th>Load</th><th>Bill-To Ref</th><th class="n">Units</th></tr>${L.map(l=>`<tr><td>${esc(ldHead(l))}</td><td><button class="link" style="overflow-wrap:anywhere" data-see='${esc(JSON.stringify(['tx',{ref:'='+l.ref}]))}'>${esc(l.ref)}</button></td><td class="n">${nf(l.n)}</td></tr>`).join('')}</table></div>`:'<p>No loads that day.</p>'}`};moved();

/* dealers, bays, tag */
$('dt').textContent=`Units on hand from ${nf(dealers.filter(d=>d.h).length)} dealer codes`;
const deal=()=>{const f=up($('df').value),a=dealers.filter(d=>d.d.includes(f)).sort((a,b)=>b.h-a.h),mx=Math.max(1,...a.map(d=>d.h));$('dl').innerHTML=`<tr><th>Dealer</th><th style="width:38%">On hand</th><th class="n">Engines</th><th class="n">Trans.</th><th class="n">In since Oct 1</th></tr>`+a.slice(0,30).map(d=>`<tr><td><button class="link" data-ask="What do we have from dealer ${esc(d.d)}?">${esc(d.d)}</button></td><td><div style="display:flex;gap:8px;align-items:center"><i style="height:18px;background:var(--teal);width:${d.h/mx*75}%"></i><b>${nf(d.h)}</b></div></td><td class="n">${nf(d.e)}</td><td class="n">${nf(d.t)}</td><td class="n">${nf(d.i)}</td></tr>`).join('')};$('df').oninput=deal;deal();
$('bt').textContent=`${nf(bays.length)} bays and areas in use`;const bg=b=>/^Z\d/.test(b.b)?'Z bays':/^[A-J]\d+$/.test(b.b)?'Bays A to J':/^\d/.test(b.b)&&b.e/b.n>.5?'Engine bays by chassis':/^\d/.test(b.b)?'Other numbered bays':b.n>=60?'Large floor areas':'Smaller areas';
const BG=['Large floor areas','Z bays','Engine bays by chassis','Bays A to J','Other numbered bays','Smaller areas'];
$('bg').innerHTML=BG.map(g=>{const a=bays.filter(b=>bg(b)==g).sort((a,b)=>g.startsWith('Large')||g.startsWith('Small')?b.n-a.n:a.b.localeCompare(b.b,'en',{numeric:true}));return a.length?`<h3>${g}: ${pl(sum(a,b=>b.n))}</h3><div class="tiles">${a.map(b=>{const o=Math.min(1,.12+.88*Math.sqrt(b.n/(g.startsWith('Large')?700:110)));return `<button data-b="${esc(b.b)}" style="background:rgba(13,46,74,${o.toFixed(2)});color:${o>.5?'#fff':'#16212B'}"><b>${esc(b.b=='_STAGE'?'Staging':b.b)}</b>${nf(b.n)}</button>`}).join('')}</div>`:''}).join('');
const hit=f=>{let n=0,one=null;f=up(f);for(const b of $('bg').querySelectorAll('button')){const h=f&&up(b.dataset.b).includes(f);b.classList.toggle('hit',!!h);if(h){n++;one=one||b}}$('bs').textContent=f?`${n} ${n==1?'match':'matches'}`:'';return one};$('bf').oninput=e=>hit(e.target.value);
/* ---------- filterable lists ---------- */
const INV=[['ra','Return Auth',u=>u.ra],['item','Item',u=>u.x.it],['cat','Category',u=>CAT[u.x.t]],['ch','Chassis',u=>u.x.ch],['sn','Serial',u=>u.sn],['bay','Bay',u=>u.bay],['dl','Dealer Code',u=>u.dl],['fc','FCFS',u=>u.fc],['d','Date Received',u=>mdy(u.d)],['mi','Mileage',u=>u.mi],['vd','Vendor',u=>u.vd],['id','Control #',u=>u.id],['rc','INV Receipt',u=>u.rc],['ref','Bill-To Ref',u=>u.ref],['vin','VIN',u=>u.vin],['s2','Serial 2',u=>u.s2],['nt','Receipt Note',u=>u.nt],['pk','Packaging',u=>u.pk],['ds','Description',u=>u.x.ds||u.x.it],['wh','Warehouse',u=>u.wh],['fam','Family',u=>u.x.f]];
const KN={I:'In',O:'Shipped',S:'Scrap',G:'Correction'};
const TX=[['d','Date',t=>mdy(t.d)],['k','In or out',t=>KN[t.k]],['ra','Return Auth',t=>t.ra],['item','Item',t=>t.x.it],['cat','Category',t=>CAT[t.x.t]],['ch','Chassis',t=>t.x.ch],['sn','Serial',t=>t.sn],['dl','Dealer Code',t=>(t.ra.match(/^([0-9A-Z]+)-T\d/)||[])[1]||''],['fc','FCFS',t=>t.fc],['id','Control #',t=>t.id],['ref','Bill-To Ref',t=>t.l.ref],['rc','INV Receipt',t=>t.l.rc],['who','From or to',t=>t.l.who=='Cocoons'||t.l.who=='Crates'?'':t.l.who],['fam','Family',t=>t.x.f]];
const day=s=>{const m=String(s).trim().match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/);return !m?'':m[3]?`${m[3].length==2?'20'+m[3]:m[3]}-${m[1].padStart(2,'0')}-${m[2].padStart(2,'0')}`:near(m[1]-1,+m[2])};
/* one heading's filter: any of a,b,c / =exact / wild*card / >n <n / 12/1-12/15 / blank */
const test=(k,get,s)=>{const P=s.split(',').map(x=>x.trim()).filter(Boolean).map(p=>{let m;
  if(/^\(?blank\)?$/i.test(p))return o=>String(get(o)??'').trim()=='';
  if(k=='d'){if((m=p.split('-')).length==2&&day(m[0])&&day(m[1])){const a=day(m[0]),b=day(m[1]);return o=>o.d>=a&&o.d<=b}if((m=p.match(/^([<>])\s*(.+)$/))&&day(m[2])){const a=day(m[2]);return m[1]=='>'?o=>o.d>=a:o=>o.d<=a}if(day(p)){const a=day(p);return o=>o.d==a}}
  if(m=p.match(/^([<>])\s*([\d,]+)$/)){const n=+m[2].replace(/,/g,'');return o=>{const v=String(get(o)).replace(/,/g,'');return /^\d+$/.test(v)&&(m[1]=='>'?+v>n:+v<n)}}
  const U=up(p);if(U[0]=='='){const e=U.slice(1).trim();return o=>up(get(o))==e}
  if(U.includes('*')){const re=new RegExp('^'+U.split('*').map(x=>x.replace(/[.+?^${}()|[\]\\]/g,'\\$&')).join('.*')+'$');return o=>re.test(up(get(o)))}
  const S=k=='ch'||k=='item'?sq(U):'';return S?o=>sq(get(o)).includes(S)||sq(o.x.f).includes(S):o=>up(get(o)).includes(U)});return P.length?o=>P.some(f=>f(o)):null};
const G={};
const grid=(id,host,cols,name,start)=>{const g=G[id]={cols,F:{...start},q:'',sort:null,show:60,rows:null,data:null},H=$(host);
 H.innerHTML=`<div class="gt"><textarea id="${id}q" aria-label="Search all columns" placeholder="Search everything, or paste a list of numbers"></textarea><button class="btn xl" data-xl="${id}"></button>${id=='gi'?'<button class="btn" data-ptags>Print tags</button>':''}</div><div class="gt qp"><select id="${id}s" aria-label="Column">${cols.map(c=>`<option value="${c[0]}">${c[1]}</option>`).join('')}</select><input id="${id}v" aria-label="Filter for that column" placeholder="Filter"></div><div class="on" id="${id}o"></div><p id="${id}n" role="status" style="margin-bottom:10px"></p><div class="gw"><table><thead><tr>${cols.map(c=>`<th><button data-sort="${id}|${c[0]}">${c[1]}<span></span></button><input size="9" id="${id}-${c[0]}" data-f="${c[0]}" aria-label="Filter ${c[1]}" placeholder="${c[0]=='d'?'12/1-12/15':'Filter'}"></th>`).join('')}</tr></thead><tbody></tbody></table></div><button class="btn" data-more="${id}" style="margin-top:12px">Show more</button>`;
 g.run=()=>{let a=g.data;const by=Object.fromEntries(cols.map(c=>[c[0],c]));for(const k in g.F){const f=g.F[k]&&test(k,by[k][2],g.F[k]);if(f)a=a.filter(f)}
  let miss=[];const T=g.q.split(/[\n,;\t]+/).map(up).filter(Boolean),W=T.length>1||/\n/.test(g.q)?T:g.q.trim().split(/\s+/).map(up).filter(Boolean),ids=W.length>1&&W.every(x=>/\d/.test(x)&&x.length>3&&!/\s/.test(x));
  if(ids){const S=new Set(W),hit=new Set;a=a.filter(o=>{let y=0;for(const c of cols)if(c[0]!='d'){const v=up(c[2](o));if(S.has(v)){hit.add(v);y=1}}return y});miss=W.filter(x=>!hit.has(x))}
  else if(W.length)a=a.filter(o=>{const s=cols.map(c=>up(c[2](o))).join('\u0001');return W.every(w=>s.includes(w))});
  if(g.sort){const [k,dir]=g.sort,get=k=='d'?o=>o.d:by[k][2],num=/^(mi|id|rc|fc)$/.test(k);a=[...a].sort((x,y)=>{const p=get(x),q=get(y);if(p===''||q==='')return (p==='')-(q==='');return dir*(num?(+p||0)-(+q||0):String(p).localeCompare(String(q),'en',{numeric:true}))})}
  g.rows=a;$(id+'n').textContent=`${nf(a.length)} of ${nf(g.data.length)} units${miss.length?`. Not found: ${miss.slice(0,20).join(', ')}`:''}`;
  const on=Object.entries(g.F).filter(x=>x[1]);$(id+'o').innerHTML=on.map(([k,v])=>`<button data-un="${id}|${k}" aria-label="Remove filter ${esc(by[k][1])}">${esc(by[k][1])}: ${esc(v)} &times;</button>`).join('')+(on.length||g.q?`<button class="btn" data-clear="${id}">Clear all</button>`:'');
  H.querySelector(`[data-xl]`).textContent=`Excel: these ${nf(a.length)} units`;H.querySelector('[data-xl]').disabled=!a.length;
  for(const c of cols){const e=$(id+'-'+c[0]);if(e!==document.activeElement)e.value=g.F[c[0]]||'';e.previousElementSibling.lastElementChild.textContent=g.sort&&g.sort[0]==c[0]?(g.sort[1]>0?' \u25B2':' \u25BC'):''}
  H.querySelector('tbody').innerHTML=a.slice(0,g.show).map(o=>`<tr>${cols.map(([k,,f])=>{const v=f(o);return `<td>${k=='ra'&&v||k=='id'?`<button class="link" data-ask="${esc(v)}">${esc(v)}</button>`:esc(v)}</td>`}).join('')}</tr>`).join('')||`<tr><td colspan="${cols.length}">Nothing matches. Remove a filter to see more.</td></tr>`;
  H.querySelector('[data-more]').hidden=a.length<=g.show};
 let t;const soon=()=>{clearTimeout(t);t=setTimeout(()=>{g.show=60;g.run()},160)};
 H.addEventListener('input',e=>{const x=e.target;if(x.id==id+'q')g.q=x.value;else if(x.dataset.f)g.F[x.dataset.f]=x.value;else if(x.id==id+'v')g.F[$(id+'s').value]=x.value;else if(x.id==id+'s'){$(id+'v').value=g.F[x.value]||'';return}else return;soon()});
 g.name=name;return g};
const see=(t,o)=>{const id=t=='inv'?'gi':'gt',g=G[id];g.F={...o};g.q=$(id+'q').value='';g.show=60;if(g.data)g.run();go(t=='inv'?'list':'moved');if(t=='tx')setTimeout(()=>$('gtx').parentElement.scrollIntoView({block:'start'}),60)};
grid('gi','ginv',INV,'Nissan Inventory',{});grid('gt','gtx',TX,'Nissan Transactions',{d:mdy(plus(TODAY,-34))+'-'+mdy(TODAY)});

/* Excel: the file is built here in the page */
const needX=()=>window.XLSX?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';s.onload=ok;s.onerror=()=>no(Error('x'));document.head.appendChild(s)});
const book=(cols,rows)=>{const N=/^(id|rc)$/,aoa=[cols.map(c=>c[1]),...rows.map(o=>cols.map(([k,,f])=>k=='d'?new Date(Date.UTC(+o.d.slice(0,4),o.d.slice(5,7)-1,+o.d.slice(8))):k=='mi'&&/^\d+$/.test(f(o))||N.test(k)?+f(o):String(f(o)??'')))];
 const di=cols.findIndex(c=>c[0]=='d'),ws=XLSX.utils.aoa_to_sheet(aoa.map((r,i)=>i?r.map((v,j)=>j==di?v.getTime()/864e5+25569:v):r));for(let i=1;i<aoa.length;i++)ws[XLSX.utils.encode_cell({r:i,c:di})].z='mm/dd/yyyy';
 ws['!cols']=cols.map((c,j)=>({wch:Math.min(34,Math.max(c[1].length+2,...aoa.slice(1,300).map(r=>j==di?10:String(r[j]).length+2)))}));ws['!autofilter']={ref:ws['!ref']};const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Nissan');return XLSX.write(wb,{bookType:'xlsx',type:'array',compression:true})};
const excel=async(b,g,rows,what)=>{const old=b.textContent,say=s=>{b.textContent=s;setTimeout(()=>{b.textContent=old;b.disabled=false},3500)};if(!rows)return say('Still loading, try again');b.disabled=true;b.textContent='Building the file...';await new Promise(r=>setTimeout(r,40));
 try{await needX();const buf=book(g.cols.filter(c=>c[0]!='fam'),rows),l=document.createElement('a');l.href=URL.createObjectURL(new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));l.download=`${g.name}${what} ${TODAY}.xlsx`;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(l.href),60000);note('file',`${nf(rows.length)} ${g.name=='Nissan Inventory'?'live units':'transactions'} to Excel`);say('Downloaded')}catch(e){console.error(e);say('That did not work. Check the connection and try again')}};
$('xall').onclick=e=>excel(e.currentTarget,G.gi,units,' - all live');

/* ---------- 4x6 tag: a barcode for every line, no bay ---------- */
const DOT=203;   // label printer dots per inch: bars are whole dots so they scan cleanly
const code=(v,w,ht)=>{const o={};JsBarcode(o,String(v),{format:'CODE128'});const bits=o.encodings.map(e=>e.data).join(''),m=Math.max(1,Math.min(4,Math.floor(w*DOT/(bits.length+20)))),W=bits.length*m/DOT;let p='',i=0;while(i<bits.length){if(bits[i]=='1'){let j=i;while(bits[j]=='1')j++;p+=`M${i} 0h${j-i}v1h-${j-i}z`;i=j}else i++}
 return `<svg data-v="${esc(v)}" style="width:${W.toFixed(4)}in;height:${ht}in;margin-left:${(10*m/DOT).toFixed(3)}in" viewBox="0 0 ${bits.length} 1" preserveAspectRatio="none" shape-rendering="crispEdges"><path d="${p}"/></svg>`};
const line=(l,v,w,ht,c)=>`<div class="${c||''}"><p>${l}<b>${v===''||v==null?'none':esc(v)}</b></p>${v===''||v==null?`<div style="height:${ht}in"></div>`:code(v,w,ht)}</div>`;
const tagH=u=>`<div class="t46"><div class="hd"><span>Logistics Warehouse, Inc.<br>ArcBest account</span><b>NISSAN</b></div>${u.ra?line('Return Auth',u.ra,3.7,.66,'bg'):line('No Return Auth. Control #',u.id,3.7,.66,'bg')}${u.ra?line('Control #',u.id,3.7,.36):''}${line('Serial',u.sn,3.7,.36)}${line('Item',u.x.it,3.7,.36)}${line('Chassis',u.x.ch,3.7,.36)}${line('Category',CAT[u.x.t],3.7,.36)}<div class="rw">${line('Dealer Code',u.dl=='0000'?'':u.dl,1.75,.36)}${line('FCFS',u.fc,1.75,.36)}</div></div>`;
const tagUnits=()=>{const T=$('tq').value.split(/[\s,;]+/).map(up).filter(Boolean),got=[],no=[];for(const t of T){const L=(look(t)||[]).filter(h=>h.u).map(h=>h.u);L.length?got.push(...L):no.push(t)}return{S:[...new Set(got)],no}};
const tags=()=>{const {S,no}=tagUnits();$('tm').textContent=`${S.length} ${S.length==1?'tag':'tags'}${S.length>12?', showing the first 12':''}${no.length?`. Not on hand: ${no.slice(0,12).join(', ')}`:''}`;$('tp').innerHTML=S.slice(0,12).map(tagH).join('');$('tprint').disabled=!S.length};
/* a 4x6 page size only while tags print */
const printTags=(rows,sure)=>{if(!rows.length)return toast('No units to print.');if(rows.length>1000)return toast(`That is ${nf(rows.length)} tags. Filter to 1,000 or fewer first.`);
 if(rows.length>25&&!sure)return openModal('Print these tags?',`<p>This prints <b>${nf(rows.length)}</b> tags, one label each.</p>`,[{label:'Cancel'},{label:`Print ${nf(rows.length)} tags`,cls:1,onClick:()=>{closeModal();printTags(rows,1)}}]);
 const H=$('tagPrint'),st=document.createElement('style');st.textContent='@page{size:4in 6in;margin:0}';document.head.appendChild(st);H.innerHTML=rows.map(tagH).join('');document.body.classList.add('pt');
 const done=()=>{document.body.classList.remove('pt');st.remove();H.innerHTML='';removeEventListener('afterprint',done)};addEventListener('afterprint',done);note('tag',`${nf(rows.length)} 4x6 ${rows.length==1?'tag':'tags'}`);setTimeout(()=>print(),120)};
$('tq').value=sampleRA;$('tb').onclick=tags;$('tprint').onclick=()=>{tags();printTags(tagUnits().S)};$('tq').onkeydown=e=>{if(e.key=='Enter'&&!e.shiftKey){e.preventDefault();tags()}};

G.gi.data=units;G.gi.run();G.gt.data=txs;G.gt.run();$('xall').textContent=`Excel: all ${nf(units.length)} live units`;tags();
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;let k,id;
 if(d.sort){[id,k]=d.sort.split('|');const g=G[id];g.sort=g.sort&&g.sort[0]==k?(g.sort[1]>0?[k,-1]:null):[k,1];if(g.data)g.run()}
 else if(d.un){[id,k]=d.un.split('|');delete G[id].F[k];$(id+'-'+k).value='';G[id].run()}else if(d.clear){const g=G[d.clear];g.F={};g.q=$(d.clear+'q').value='';$(d.clear+'v').value='';g.run()}
 else if('ptags' in d)printTags(G.gi.rows);else if(d.more){G[d.more].show+=100;G[d.more].run()}else if(d.xl)excel(b,G[d.xl],G[d.xl].rows,'')});

document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.see){const [t,o]=JSON.parse(d.see);see(t,o)}else if(d.go)go(d.go);else if(d.ask)ask(d.ask);else if(d.sk){sk=d.sk;sq1=$('sf').value='';sfam=group(items.filter(x=>d.sk.includes(x.t)),x=>x.f,x=>x.n)[0][0];stock()}else if(d.fam){sfam=d.fam;stock();$('fi').scrollIntoView({block:'nearest'})}else if(d.mk){mk=d.mk;moved()}else if(d.day){md=d.day;moved();$('day').scrollIntoView({block:'nearest'})}
 else if(d.b)see('inv',{bay:'='+d.b});else if(d.bay){go('bays');$('bf').value=d.bay;const o=hit(d.bay);setTimeout(()=>o&&o.scrollIntoView({block:'center'}),60)}else if(d.tag){$('tq').value=d.tag;tags();go('tools')}
 else if('copy' in d)navigator.clipboard.writeText(said.trim()+' (As of '+fy(TODAY)+')').then(()=>{b.textContent='Copied'}).catch(()=>{b.textContent='Copy did not work'})});

/* ---------- new to the account ---------- */
{const o=k=>sum(loads.filter(l=>l.out&&l.who==k),l=>l.n),out=group(loads.filter(l=>l.out&&l.who&&l.who!='Correction'),l=>l.who,l=>l.n),ex=units.find(u=>u.ra==sampleRA)||units[0];
 $('gsteps').innerHTML=[['v','It comes back','An engine or transmission is sent back under a Return Auth. The part before the dash is the dealer code.',`${nf(sum(mv.filter(m=>m.k=='I'),m=>m.n))} units in the last 90 days`],['c','We tag it','Each unit gets its own Control #, a received date (FCFS) and a 4x6 tag you can scan.',ex?`Like ${ex.ra}`:''],['k','It waits here','Every unit has a bay. Bays change often as we consolidate, so check here for the latest.',`${nf(total)} on hand in ${nf(bays.length)} bays and areas`],['a','It leaves','It ships out or goes to scrap. Empty shells and engine crates move separately.',out.slice(0,3).map(([k,n])=>`${k} ${nf(n)}`).join(', ')]].map(([d,h,p,s])=>`<div>${draw(d,'blue yellow')}<h3>${h}</h3><p>${p}</p><b>${esc(s)}</b></div>`).join('');
 if(ex)$('gwords').innerHTML=[['Return Auth','The return number for the unit. The big barcode on the tag.',ex.ra],['Control #',"Logistics Warehouse's own number for one unit.",ex.id],['FCFS','The received date, written year, month, day.',ex.fc],['Dealer Code','The dealer the unit came back from.',ex.dl],['Chassis','The engine or transmission model.',ex.x.ch],['Item','The Nissan part number.',ex.x.it],['Serial','The number on the engine or transmission itself.',ex.sn],['Bill-To Ref','The load it came in or went out on.',ex.ref],['INV Receipt','Our receipt number for that load.',ex.rc],['Shell or cocoon','The empty plastic case a transmission, or sometimes an engine, came out of.',nf(byT('C'))+' on hand'],['Engine crate','A wooden crate, almost always for an engine.',nf(byT('X'))+' on hand']].map(([a,b,c])=>`<div><dt>${a}</dt><dd>${b}<span>${esc(c)}</span></dd></div>`).join('');
 const T=[['Find one unit','Where is '+sampleRA+'?'],['See if something shipped','Did '+goneRA+' ship?'],['Count a family','How many VK56 engines do we have?'],['Look back a few weeks','What came in 3 weeks ago?'],['Check a dealer',`What do we have from dealer ${topDealer}?`],['Follow the scrap','How much went to scrap last month?']],K='nissan4_try';let done=[];try{done=JSON.parse(localStorage.getItem(K)||'[]')}catch{}
 const draw2=()=>{const n=T.filter((x,i)=>done.includes(i)).length;$('gtry').innerHTML=T.map(([a,q],i)=>`<button data-try="${i}" data-ask="${esc(q)}" class="${done.includes(i)?'ok':''}"><i aria-hidden="true">${done.includes(i)?'&#10003;':i+1}</i><span><b>${a}</b>${esc(q)}</span></button>`).join('');$('gdone').textContent=n==T.length?"That's all six. You know your way around.":`${n} of ${T.length} tried`};draw2();
 document.addEventListener('click',e=>{const b=e.target.closest('[data-try]');if(b&&!done.includes(+b.dataset.try)){done.push(+b.dataset.try);try{localStorage.setItem(K,JSON.stringify(done))}catch{}draw2()}},true)}

/* ---------- people (admins) ---------- */
const RT={admin:'Admin',lwh:'Logistics Warehouse',customer:'Customer'},stamp=s=>s?new Date(s).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'Never';let PP=[];
const people=async()=>{try{const r=await auth('users');PP=r.users;$('pl').innerHTML='<tr><th>Name</th><th>Access</th><th>Last sign-in</th><th></th></tr>'+PP.map(u=>`<tr${u.active?'':' style="color:var(--mut)"'}><td><b>${esc(u.name)}</b>${u.id==r.me?' (you)':''}</td><td>${u.active?RT[u.role]||esc(u.role):'Turned off'}</td><td>${stamp(u.last_login)}</td><td>${u.active?`<button class="link" data-pin="${u.id}">Change PIN</button> &nbsp; <button class="link" data-role="${u.id}">Access</button> &nbsp; <button class="link" data-off="${u.id}">Turn off</button>`:`<button class="link" data-back="${u.id}">Turn on</button>`}</td></tr>`).join('');
  $('pact').innerHTML='<tr><th>When</th><th>Who</th><th>What</th></tr>'+(r.activity||[]).slice(0,80).map(x=>`<tr><td style="white-space:nowrap">${stamp(x.at)}</td><td>${esc(x.user_name)}</td><td style="overflow-wrap:anywhere">${esc(x.action)}</td></tr>`).join('')}catch(e){if(e.message!='SESSION_EXPIRED')toast(e.message)}};
const roles=s=>`<label>Access<select id="fr">${Object.entries(RT).map(([k,v])=>`<option value="${k}"${k==s?' selected':''}>${v}</option>`).join('')}</select></label>`,pinF='<label>6-digit PIN<input id="fp" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"></label><label>Type it again<input id="fq" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"></label>',errP='<p class="err" id="fe" role="alert"></p>';
const save=(label,act,ok)=>[{label:'Cancel'},{label,cls:1,onClick:async()=>{try{if($('fp')){if(!/^\d{6}$/.test($('fp').value))throw Error('A PIN is exactly 6 digits.');if($('fp').value!=$('fq').value)throw Error("The two PINs don't match.")}const r=await act();closeModal();if(r&&r.signed_out)return leave('Your access changed. Sign in again.');toast(ok);people()}catch(e){if($('fe'))$('fe').textContent=e.message}}}];
const addP=u=>openModal(u?`Turn ${u.name} back on`:'Add a person',`${u?'':'<label>First and last name<input id="fn" maxlength="60" autocomplete="off"></label>'}${roles(u?u.role:'customer')}${pinF}${errP}`,save(u?'Turn on':'Add',()=>auth('user_add',{name:u?u.name:$('fn').value.trim(),role:$('fr').value,pin:$('fp').value}),'Done. Give them their PIN in person.'));
$('padd').onclick=()=>addP();$('pl').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset,u=PP.find(x=>x.id==(d.pin||d.role||d.off||d.back));if(!u)return;
 if(d.back)addP(u);else if(d.pin)openModal(`New PIN for ${u.name}`,pinF+errP,save('Change PIN',()=>auth('user_pin',{id:u.id,pin:$('fp').value}),'PIN changed.'));else if(d.role)openModal(`Access for ${u.name}`,roles(u.role)+errP,save('Save',()=>auth('user_update',{id:u.id,role:$('fr').value}),'Saved.'));else openModal(`Turn ${u.name} off?`,`<p>They are signed out right away and can't sign in. What they did stays in the activity list.</p>${errP}`,save('Turn off',()=>auth('user_update',{id:u.id,active:false}),`${u.name} is turned off.`))};

/* ---------- header, footer, keeping fresh ---------- */
const when2=R.synced?new Date(R.synced):null,old=when2&&Date.now()-when2>2*36e5;$('asof').textContent=when2?`Inventory updated ${when2.toLocaleString('en-US',{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}.${old?' The latest update is running late.':''}`:'';$('ref').onclick=()=>location.reload();
const born=Date.now();document.addEventListener('visibilitychange',()=>{if(document.visibilityState=='visible'&&Date.now()-born>18e5&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||'')&&!$('dlg').open)location.reload()});
let temp='';const clock=()=>{$('wx').textContent=new Date().toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/Chicago'})+(temp?`, ${temp}`:'')+' in Fort Smith'};clock();setInterval(clock,15000);
const sky=()=>fetch(`https://api.open-meteo.com/v1/forecast?latitude=${CFG.weather.lat}&longitude=${CFG.weather.lon}&current=temperature_2m&temperature_unit=fahrenheit&timezone=America%2FChicago`).then(r=>r.json()).then(w=>{temp=Math.round(w.current.temperature_2m)+'\u00b0';clock()}).catch(()=>{});sky();setInterval(sky,18e5);
const pic=window.startPicture({loads,level:LV,nf,fd,esc,el:$,track:()=>note('ask','Play 90 days')});
ready={shown:k=>{if(k=='ask')level();if(k=='people'&&ME.role=='admin')people();pic.shown(k=='play')}};
window.__t={read,see,units,txs,G,R,speech};
show(location.hash.slice(1))};
begin();
}
