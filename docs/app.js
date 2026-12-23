{
/* ================= helpers ================= */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{if(v===''||v==null)return NaN;const n=parseFloat(String(v).replace(/[,$%]/g,''));return isFinite(n)?n:NaN};
const has=v=>!(v===undefined||v===null||v===''||(Array.isArray(v)&&!v.length));
const money=n=>isFinite(n)?'$'+n.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2}):'—';
const fx=(n,d=0)=>isFinite(n)?n.toLocaleString(undefined,{maximumFractionDigits:d}):'—';
const pad=n=>String(n).padStart(2,'0');
const today=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const addDays=(s,n)=>{const [y,m,d]=s.split('-').map(Number);const t=new Date(y,m-1,d+n);return t.getFullYear()+'-'+pad(t.getMonth()+1)+'-'+pad(t.getDate())};
const toast=t=>{const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2400)};
const D=window.D;
/* ---- program pricing & codes: built-in defaults, overridden by the program's saved config (admin only) ---- */
const BASE=D.M.map(m=>({...m}));
const DEFCFG=()=>({py:'PY2026',prices:{},added:[],as:{mode:'tier',b1:500,b2:1000,t1:.95,t2:1.9,t3:2.35,m2:2.35},mile:{mode:'step',free:30,step:15,rate:20,max:90,per:true},sav:'aleet',updatedAt:null});
let CFG=(()=>{try{const c=JSON.parse(localStorage.getItem('mhiaudit.cfg')||'null');return c?{...DEFCFG(),...c}:DEFCFG()}catch(e){return DEFCFG()}})();
const MC={};
function applyCfg(){Object.keys(MC).forEach(k=>delete MC[k]);BASE.forEach(m=>{MC[m.code]={...m,...(CFG.prices[m.code]||{})}});(CFG.added||[]).forEach(a=>{if(a&&a.code&&!MC[a.code])MC[a.code]={...a,added:1}})}
applyCfg();
const catalog=()=>Object.values(MC).filter(m=>m.active!==false);
let isAdmin=location.hostname==='localhost';
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);

/* ================= where the app runs ================= */
// host.js may set window.MHIHOST when the app runs outside claude.ai; without it these are the claude.ai defaults.
const HOST={adminNote:"Owner only. Allies and auditors see these prices locked. Saved to the program's shared settings; every device picks them up.",saved:'Pricing saved for every device',shared:'program settings (shared)',nofile:'This view can’t save files — open the page in claude.ai and try again',page:'the audit page',home:()=>'',about:()=>'',admin:()=>'',band:()=>'',...(window.MHIHOST||{})};
const NOTE=D.NOTES||{};
/* ================= storage (prototype: this browser only) ================= */
const LS={get(k,d){try{const v=localStorage.getItem('mhiaudit.'+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem('mhiaudit.'+k,JSON.stringify(v))}catch(e){toast('Storage full — photos may not save')}}};
const mem=new Map();let idb=null;
const idbOpen=()=>new Promise(r=>{try{const q=indexedDB.open('mhiaudit',2);q.onupgradeneeded=()=>{const d=q.result;if(!d.objectStoreNames.contains('ph'))d.createObjectStore('ph');if(!d.objectStoreNames.contains('kv'))d.createObjectStore('kv')};q.onsuccess=()=>{const old=idb;idb=q.result;if(old&&old!==idb)try{old.close()}catch(e){}r()};q.onerror=()=>r();q.onblocked=()=>r()}catch(e){r()}});
const kvPut=(k,v)=>new Promise(r=>{if(!idb)return r(false);try{const t=idb.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=()=>r(true);t.onerror=t.onabort=()=>r(false)}catch(e){r(false)}});
const KVERR=Symbol('read failed');const kvGet=k=>new Promise(r=>{if(!idb)return r(undefined);try{const q=idb.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>r(q.result);q.onerror=()=>r(KVERR)}catch(e){r(KVERR)}});
const phAll=()=>new Promise(r=>{const out=[];if(!idb)return r(out);try{const q=idb.transaction('ph').objectStore('ph').openCursor();q.onsuccess=()=>{const c=q.result;if(c){out.push([c.key,typeof c.value==='string'?c.value.length*.75:0]);c.continue()}else r(out)};q.onerror=()=>r(out)}catch(e){r(out)}});
const phBad=new Set(); // photos still only in memory because this iPad could not store them
const phPut=(id,data)=>new Promise(r=>{mem.set(id,data);const done=ok=>{ok?phBad.delete(id):phBad.add(id);r(ok)};if(!idb)return done(false);try{const t=idb.transaction('ph','readwrite');t.objectStore('ph').put(data,id);t.oncomplete=()=>done(true);t.onerror=t.onabort=()=>done(false)}catch(e){done(false)}});
const phRead=id=>new Promise(r=>{if(mem.has(id))return r(mem.get(id));const s=()=>r(String(id).startsWith('sample:')?samplePhoto(id):null);if(!idb)return s();try{const q=idb.transaction('ph').objectStore('ph').get(id);q.onsuccess=()=>q.result?r(q.result):s();q.onerror=s}catch(e){s()}}); // like phGet, but keeps nothing in memory
const phGet0=id=>new Promise(r=>{if(mem.has(id))return r(mem.get(id));if(!idb)return r(null);try{const q=idb.transaction('ph').objectStore('ph').get(id);q.onsuccess=()=>{if(q.result)mem.set(id,q.result);r(q.result||null)};q.onerror=()=>r(null)}catch(e){r(null)}});
const phGet=async id=>{const d=await phGet0(id);if(d||!String(id).startsWith('sample:'))return d;const g=samplePhoto(id);if(g)mem.set(id,g);return g};
// demo placeholders: sample jobs reference "sample:<field>:<n>" photos that are drawn on demand (no real images ship with the app)
function samplePhoto(id){try{const [,key,n]=id.split(':');const lab=(FIELDS.find(f=>f.id===key)||{}).l||(key.startsWith('eq_')?'Nameplate · '+key.slice(3):key==='p_qi'?'Test instrument readings':key);const c=document.createElement('canvas');c.width=640;c.height=480;const x=c.getContext('2d');
 const g=x.createLinearGradient(0,0,640,480);g.addColorStop(0,'#dfe9dd');g.addColorStop(1,'#b9cdb6');x.fillStyle=g;x.fillRect(0,0,640,480);x.strokeStyle='#2f7d2b';x.lineWidth=8;x.strokeRect(4,4,632,472);
 x.fillStyle='#1f2023';x.font='bold 30px sans-serif';x.textAlign='center';x.fillText('SAMPLE PHOTO',320,190);x.font='24px sans-serif';const w=lab.split(' ');let line='',y=240;w.forEach(t=>{if(x.measureText(line+t).width>560){x.fillText(line,320,y);line='';y+=32}line+=t+' '});x.fillText(line,320,y);x.font='18px sans-serif';x.fillStyle='#58585a';x.fillText('#'+(+n+1)+' · demo only',320,y+40);return c.toDataURL('image/jpeg',.7)}catch(e){return null}}
function sampleSig(name){try{const c=document.createElement('canvas');c.width=600;c.height=150;const x=c.getContext('2d');x.fillStyle='#10223a';x.font='italic 54px "Brush Script MT","Segoe Script",cursive';x.fillText(name,30,100);x.strokeStyle='#10223a';x.lineWidth=2;x.beginPath();x.moveTo(30,115);x.bezierCurveTo(200,125,380,105,560,118);x.stroke();return c.toDataURL('image/png')}catch(e){return ''}}
const phDel=id=>{mem.delete(id);phBad.delete(id);try{idb&&idb.transaction('ph','readwrite').objectStore('ph').delete(id)}catch(e){}};
function shrink(file){return new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,1400/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.72))};im.onerror=rej;im.src=fr.result};fr.onerror=rej;fr.readAsDataURL(file)})}

/* ================= brand ================= */
const DEFBRAND=()=>({logo:'brand/ameren-ee.png',mark:'brand/mhi.png',implLogo:'brand/futee.png',c1:'#2f7d2b',c2:'#419639',org:'Ameren Illinois Energy Efficiency Program',prog:'Mobile Home Initiative',impl:'Implemented by FutEE',...(D.BRAND||{})});
let brand={...DEFBRAND(),...LS.get('brand2',{})};
const dataCache={};const onWhite=s=>window.MHIWHITE?.(s)||s,toData=async src=>{if(!src||src.startsWith('data:'))return window.MHIWHITE?window.MHIWHITE.p(src):src||'';if(dataCache[src])return dataCache[src];try{const b=await (await fetch(src)).blob();return dataCache[src]=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)})}catch(e){return ''}};
const APPB=window.APPB||{name:'Audit Go',owner:'Audit Go',year:2026},appN=()=>brand.title||APPB.name,appC=()=>window.APPC?window.APPC(brand.own):`© ${APPB.year} ${brand.own||APPB.owner}. All rights reserved.`;
const applyBrand=()=>{document.documentElement.style.setProperty('--brand',brand.c1);document.documentElement.style.setProperty('--brand2',brand.c2)};

/* ================= derived values ================= */
const V=j=>j.v;
const hudEra=y=>!isFinite(y)?'':y<1976?'Pre-HUD':'Post-HUD';
const attTarget=j=>j.v.roofvent==='Yes'?49:j.v.era==='Pre-HUD'?30:38;
const wsf=j=>(D.WSF.find(w=>w[0]===j.v.wx)||[])[1];
const outcome=j=>{const v=j.v;
  if(num(v.amb_co)>=70||num(v.lel)>10||v.leak==='Yes')return'stop';
  if((v.walk||[]).length||has(v.walkother)||has(v.walkunsafe))return'walk';return'go'};
// what was finished before a walk-away. The program documents pay for combustion testing with no project, and for infiltration testing only with envelope work
const WTEST=['Combustion safety testing','Infiltration testing (blower door)'];
const wtC=j=>outcome(j)==='walk'&&(j.v.walktest||[]).includes(WTEST[0]),wtB=j=>outcome(j)==='walk'&&(j.v.walktest||[]).includes(WTEST[1]);
const holds=j=>{const v=j.v,h=[];
  if(num(v.amb_co)>=36&&num(v.amb_co)<70)h.push('Ambient CO 36–69 ppm: advise, ventilate, qualified pro before work');
  if(v.mold==='Over 10 sq ft')h.push('Mold over 10 sq ft: professional remediation and written proof before measures');
  if(v.hs_sewage==='Yes')h.push('Sewage / plumbing leaks must be fixed before measures');
  if(v.hs_pest==='Yes')h.push('Pest infestation must be addressed before measures');
  if(v.unvented==='Yes')h.push('Unvented heater (ANSI Z21.11.2) must be removed before BE work');
  if(num(v.oven_co)>225)h.push('Oven CO over 225 ppm: service before BE work');
  if(v.standing==='Yes')h.push('Standing water under the home must be corrected before work starts');
  return h};
const asPay=(r,a=CFG.as)=>{if(!(r>0))return 0;if(a.mode==='marginal')return Math.min(r,a.b1)*a.t1+Math.max(0,r-a.b1)*a.m2;return r<=a.b1?r*a.t1:r<=a.b2?r*a.t2:r*a.t3};
const $2=n=>'$'+Number(n).toFixed(2);const asTier=(r,a=CFG.as)=>{if(!(r>0))return'';if(a.mode==='marginal')return r<=a.b1?`Tier 1 · ${$2(a.t1)} each`:`Tier 2 · first ${a.b1} × ${$2(a.t1)}, the other ${fx(r-a.b1)} × ${$2(a.m2)}`;return r<=a.b1?`Tier 1 · ${$2(a.t1)} each`:r<=a.b2?`Tier 2 · every CFM ${$2(a.t2)}`:`Tier 3 · every CFM ${$2(a.t3)}`};
const lineUnit=l=>{const m=MC[l.code];if(!m)return 0;if(l.ov&&has(l.ov.price))return num(l.ov.price);if(m.custom)return num(l.price)||0;if(has(l.lk))return num(l.lk);return m.price||0};
const lineTotal=(j,l)=>{const m=MC[l.code];if(!m)return 0;const q=num(l.q)||0;if(m.tiered&&!(l.ov&&has(l.ov.price)))return asPay(q,j.asLk||CFG.as);return q*lineUnit(l)};
/* ---- planned (reservation) vs final (as installed) ---- */
const phaseOf=j=>j.phase==='final'?'final':'planned';
const feeLines=j=>{const f=(L,c)=>(L||[]).find(l=>l.code===c);return['FEE-AUD',...(wtC(j)?['FEE-CST']:[])].map(c=>({...(f(j.rr?.[j.rr.length-1]?.scope,c)||{}),...(f(j.scope,c)||{}),code:c,q:1,qf:1}))};
function phaseLines(j,ph){if(ph!=='final'&&outcome(j)!=='go')return feeLines(j);return(j.scope||[]).map(l=>{if(ph!=='final')return l;const o={...l,q:l.qf,qp:l.q};if(l.ni){o.q=0;o._ni=1}else if(l.code==='EE-AS'&&has(j.v.cfm_post)&&has(j.v.cfm_pre))o.q=Math.max(0,num(j.v.cfm_pre)-num(j.v.cfm_post));return o})}
const eqNorm=x=>String(x||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const eqLib=fam=>(D.EQLIB||[]).filter(x=>x.f===fam).sort((a,b)=>(b.n||0)-(a.n||0));
const eqMatch=(fam,model)=>{const m=eqNorm(model);return m.length>=4?eqLib(fam).find(x=>eqNorm(x.model)===m):null};
// a typed model that matches program records but disagrees with them is worth a second look
function eqLibCheck(fam,e,push,step,f,pre){const x=eqMatch(fam,e.model);if(!x)return;['ahri','es','afue','seer','hspf','caph','capc','uef'].forEach(k=>{if(has(x[k])&&has(e[k])&&String(x[k])!==String(e[k])&&!(isFinite(num(x[k]))&&num(x[k])===num(e[k])))push(step,f,'warn',`${pre}${(D.EQF[k]||[k])[0]} ${e[k]} doesn't match program records for ${x.model} (${x[k]}) — check the certificate`)})}
// complete equipment entries from the other audits on this iPad, newest first; program records win when both have the model
const eqFamOf=code=>(D.EQ.find(e=>e[0].test(code))||[])[1];
const eqNeed=E=>E[2].filter(k=>k!=='serial'&&!(k==='es'&&E[1]==='Furnace'));
function eqMem(fam){const M=new Map();[...jobs].filter(j=>!j.sample&&j.id!==S.id).sort((a,b)=>(b.updated||0)-(a.updated||0)).forEach(j=>['eq','eqp'].forEach(rt=>Object.entries(j[rt]||{}).forEach(([code,e])=>{const E=D.EQ.find(x=>x[0].test(code));if(!E||E[1]!==fam||!e||typeof e!=='object')return;const n=eqNorm(e.model);if(n.length<4||M.has(n)||eqMatch(fam,e.model))return;if(eqNeed(E).every(k=>{const [,t,mn,mx]=D.EQF[k],v=num(e[k]);return has(e[k])&&(t!=='num'||(isFinite(v)&&!(v<mn)&&!(v>mx)))}))M.set(n,Object.fromEntries(E[2].filter(k=>k!=='serial').map(k=>[k,e[k]||''])))})));return[...M.values()].slice(0,15)}
const eqKnown=(fam,model)=>{const x=eqMatch(fam,model);if(x)return[x,'program records'];const n=eqNorm(model),y=n.length>=4&&eqMem(fam).find(e=>eqNorm(e.model)===n);return y?[y,'an earlier audit on this iPad']:null};
const EQL=j=>(j.scope||[]).map(l=>[l,D.EQ.find(e=>e[0].test(l.code))]).filter(x=>x[1]);
const hasEqp=(j,code)=>Object.values((j.eqp||{})[code]||{}).some(has);
// what was installed: "same as reservation" reuses the RR model data but never the serial or photo
// installed equipment starts out as what was proposed; an audit where something else was already typed still asks
const eqSt=(j,code)=>(j.eqs||{})[code]||(hasEqp(j,code)&&!has(((j.eq||{})[code]||{}).model)?'same':'');
const eqEff=(j,code)=>{const st=eqSt(j,code),p=(j.eqp||{})[code]||{},e=(j.eq||{})[code]||{};return st==='same'?{...p,serial:e.serial}:e};
const eqOf=(j,re)=>{const L=(j.scope||[]).find(l=>re.test(l.code)&&!l.ni);return L?eqEff(j,L.code):{}};
const eqOfP=(j,re)=>{const L=(j.scope||[]).find(l=>re.test(l.code)&&num(l.q)>0);return L?(j.eqp||{})[L.code]||{}:{}};
function eqRate(v,F,H,W){if(has(F.afue))v.newafue=F.afue;if(has(H.seer))v.hpseer=H.seer;if(has(H.hspf))v.hphspf=H.hspf;if(has(H.caph))v.hpcaph=H.caph;if(has(H.capc))v.hpcapc=H.capc;if(has(W.uef))v.hpwhuef=W.uef}
function PJ(j,ph){if(j._ph)return j;ph=ph||phaseOf(j);const v={...j.v,qi:ph==='final'&&qiOk(j)?'Yes':'No'};
 if(ph==='final')eqRate(v,eqOf(j,/^HVAC-F/),eqOf(j,/^HVAC-HP\d/),eqOf(j,/^HVAC-HPWH/));else eqRate(v,eqOfP(j,/^HVAC-F/),eqOfP(j,/^HVAC-HP\d/),eqOfP(j,/^HVAC-HPWH/));
 return{...j,v,scope:phaseLines(j,ph),_ph:ph}}
/* ---- reservation history (RR revisions) and RR → IR changes ---- */
const snapLine=l=>({code:l.code,q:l.q,desc:l.desc,unit:l.unit,price:l.price,cat:l.cat,al:l.al,lk:l.lk,kwh:l.kwh,thm:l.thm,src:l.src});
function rrSnap(j,why){return{rev:(j.rr||[]).length+1,at:new Date().toISOString(),why:why||'',py:CFG.py,asLk:{...(j.asLk||CFG.as)},cfm_pre:j.v.cfm_pre||'',scope:(outcome(j)!=='go'?phaseLines(j,'planned'):j.scope||[]).filter(l=>!l.add).map(snapLine),eqp:JSON.parse(JSON.stringify(j.eqp||{}))}}
const rrLast=j=>(j.rr||[]).slice(-1)[0];
function snapTot(j,sn){if(sn._t)return sn._t;const jj={...j,asLk:sn.asLk,scope:sn.scope};const tot=sn.scope.reduce((a,l)=>a+lineTotal(jj,l),0);let kwh=0,thm=0;
 try{const v={...j.v,cfm_pre:sn.cfm_pre,cfm_post:'',qi:'No'};eqRate(v,eqOfP({scope:sn.scope,eqp:sn.eqp},/^HVAC-F/),eqOfP({scope:sn.scope,eqp:sn.eqp},/^HVAC-HP\d/),eqOfP({scope:sn.scope,eqp:sn.eqp},/^HVAC-HPWH/));const S=TRM.calc({v,scope:sn.scope},{method:CFG.sav||'aleet'});Object.values(S.lines).forEach(x=>{kwh+=x.kwh;thm+=x.thm})}catch(e){}
 return sn._t={tot,kwh,thm}}
const lkey=(l,i)=>l.code==='CUSTOM'?'CUSTOM:'+(l.desc||i):l.code;
function scopeDiff(a,b){const A=new Map(a.map((l,i)=>[lkey(l,i),l])),B=new Map(b.map((l,i)=>[lkey(l,i),l]));const keys=[...new Set([...A.keys(),...B.keys()])];
 return keys.map(k=>{const x=A.get(k),y=B.get(k),n=lineName(y||x);if(!x)return{k,n,from:'',to:y.q,type:'Added'};if(!y)return{k,n,from:x.q,to:'',type:'Removed'};if(y._ni)return{k,n,from:x.q,to:0,type:'Not installed',why:y.nr};
  const d=num(x.q)>0?(num(y.q)-num(x.q))/num(x.q):0;return{k,n,from:x.q,to:y.q,type:Math.abs(num(y.q)-num(x.q))<1e-9?'Same':'Changed',pct:d,why:y.cr}})}
function eqDiff(p,q){const out=[];new Set([...Object.keys(p||{}),...Object.keys(q||{})]).forEach(code=>{const a=(p||{})[code]||{},b=(q||{})[code]||{};const ch=[...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>k[0]!=='_'&&String(a[k]??'')!==String(b[k]??''));if(ch.length)out.push({code,ch:ch.map(k=>`${(D.EQF[k]||[k])[0]}: ${a[k]||'—'} → ${b[k]||'—'}`)})});return out}
// QA flags: things a reviewer should look at, never blockers
function qaFlags(j){const f=[],sn=rrLast(j);if(!sn||phaseOf(j)!=='final')return f;
 const asP=sn.scope.find(l=>l.code==='EE-AS'),red=num(j.v.cfm_pre)-num(j.v.cfm_post);
 if(asP&&has(j.v.cfm_post)&&Math.abs(red-num(asP.q))<=1)f.push(`Air sealing: tested reduction (${fx(red)} CFM50) is exactly the reservation estimate`);
 if(has(sn.cfm_pre)&&has(j.v.cfm_pre)&&num(sn.cfm_pre)!==num(j.v.cfm_pre))f.push(`Pre-work CFM50 changed after the reservation (${sn.cfm_pre} → ${j.v.cfm_pre})`);
 (j.scope||[]).forEach(l=>{if(l.ov)f.push(`${lineName(l)}: price override ${money(num(l.ov.price))} (${l.ov.reason})`)});
 return f}
/* ---- additional ally ---- */
const ally2On=j=>/Secondary|Sub/.test(j.v.ally2role||'');
const allyName=(j,a)=>a==='S'&&ally2On(j)?(j.v.ally2==='Other'?j.v.ally2name:j.v.ally2)||'Additional ally':j.v.ally||'Prime ally';
// j.who[step]='S' when the second company did that part of the audit. Nothing saved means the prime ally, and with one ally nothing shows.
const WHOS=['ext','int','mech','belly','attic','cst','bd','pp','vent','install'];
const whoOf=(j,sid)=>ally2On(j)&&j.who?.[sid]==='S'?'S':'P';
const whoRole=(j,a)=>a==='P'?'prime':j.v.ally2role==='Subcontractor to prime'?'subcontractor':'secondary';
const whoBtns=(j,on,attr,lab)=>`<span class="whob" role="group" aria-label="${esc(lab)}">${['P','S'].map(x=>`<button type="button" ${attr} data-v="${x}" aria-pressed="${on===x}">${esc(allyName(j,x))}</button>`).join('')}</span>`;
const whoHTML=(j,L)=>{if(!ally2On(j))return'';const o=outcome(j),parts=a=>WHOS.filter(s=>whoOf(j,s)===a&&!(o!=='go'&&skipped(j,s))&&(s!=='install'||phaseOf(j)==='final')).map(s=>STEPS.find(x=>x.id===s).t),work=a=>(L||[]).filter(l=>(l.al||'P')===a&&!l.ni&&num(l.q)>0).map(lineName);
 return`<div class="sec" id="who"><h3>Who does what</h3><p class="muted">The prime ally fills in and submits the whole audit. These labels only record who did each part.</p><div class="sums">${['P','S'].map(a=>`<div class="sum"><h4>${esc(allyName(j,a))} (${whoRole(j,a)})</h4><p class="wl"><b>Audit:</b> ${esc(parts(a).join(', ')||'nothing labeled')}</p><p class="wl"><b>Work:</b> ${esc(work(a).join(', ')||'nothing in the scope')}</p></div>`).join('')}</div></div>`};
const defAlly=(j,code)=>{if(!ally2On(j))return'P';const sc=j.v.ally2scope||'';if(/HVAC/.test(sc)&&/^HVAC-/.test(code))return'S';if(/Insulation/.test(sc)&&/^EE-(BELLY|MEMB|ATT)/.test(code))return'S';return'P'};
/* ---- ALEET (Ameren's tracking system) ---- */
const STAGES=['Draft','Awaiting Reservation Approval','Reservation Request Approved','Awaiting Incentive Approval','Incentive Request Approved','Check Request Process Initiated','Funds Approved for Payment','Check Sent','Project Complete'];
const OLDST={'In progress':'Draft','Work complete':'Draft','Reserved':'Awaiting Reservation Approval','Installing':'Reservation Request Approved','Submitted':'Awaiting Incentive Approval'};
const stIdx=j=>STAGES.indexOf(j.status);
const aleetType=j=>outcome(j)!=='go'?'Walkaway':/gas & electric/i.test(j.v.service||'')?'Dual':/gas only/i.test(j.v.service||'')?'Gas Only':/electric only/i.test(j.v.service||'')?'All Electric':'—';
const aleetFuel=j=>/gas/i.test(j.v.heat||'')&&!/electric only/i.test(j.v.service||'')?'Gas':'Electric';
function aleetProduct(j,l){const c=l.code,F=aleetFuel(j),m=MC[c]||{};
 if(c==='EE-AS'){const r=num(l.q),a=j.asLk||CFG.as;return`Air Sealing Tier ${r<=a.b1?1:a.mode==='marginal'||r<=a.b2?2:3} ${F}`}
 if(c==='EE-BELLY')return'Floor Insulation '+F;if(c==='EE-MEMB')return'Authorized Measure · Sub-floor Membrane';
 if(c==='EE-ATT11'||c==='EE-ATT19')return'Attic Ins R11 to R49 '+F;if(c==='EE-ATT30')return'Attic Ins R20 to R49 '+F;
 if(c==='RCM-DPKG')return'Duct Sealing '+F;if(/^EE-FAN/.test(c))return'HE Exhaust Fan Continuous Usage';
 if(/^HVAC-HP\d/.test(c))return/heat pump/i.test(j.v.heat||'')?'ASHP ER Replaces ASHP':'ASHP ER Replaces Resistance';if(c==='HVAC-REFR')return'ASHP Refrigerant Surcharge';
 if(/^HVAC-F\d/.test(c))return'Furnace ER (+ BPM Motor ER)';if(c==='HVAC-TSTAT')return'SMART TSTAT '+F;if(c==='HVAC-HPWH')return'Heat Pump Water Heater ER';if(c==='HVAC-TANKLESS')return'Gas Tankless Water Heater ER';
 if(c==='FEE-AUD')return'Audit Stipend';if(c==='FEE-INF')return'Authorized Measure · BPI Infiltration Ventilation Test';if(c==='FEE-CST')return'Authorized Measure · Combustion Safety Testing (Non Project)';
 if(m.cat==='HS'||c==='RCM-VB'||c==='RCM-VENT'||c==='RCM-NONHUD')return'Health & Safety · '+(m.custom?'Other - Line Description':lineName(l));
 return'Authorized Measure · '+(m.custom?'Other - Line Description: ':'')+lineName(l)}
/* ---- mileage ---- */
function milePay(miles,c=CFG.mile){miles=num(miles);if(!(miles>c.free))return 0;if(c.mode==='mile')return(Math.min(miles,c.max)-c.free)*c.rate;const maxInc=Math.floor((c.max-c.free)/c.step);return Math.min(maxInc,Math.ceil((miles-c.free)/c.step))*c.rate}
const tripPay=t=>milePay(t.miles)*(CFG.mile.per?(num(t.ppl)||1):1)*(num(t.trips)||1);
const mileTotal=(j,a)=>(j.mi||[]).filter(t=>!a||(t.al||'P')===a).reduce((s,t)=>s+tripPay(t),0);
/* ---- quality install (HVAC Test Form) ---- */
const qiNeeded=j=>phaseOf(j)==='final'&&(j.scope||[]).some(l=>/^HVAC-(F|HP\d)/.test(l.code)&&!l.ni&&num(l.qf)>0);
const qiRows=j=>{const L=(j.scope||[]).filter(l=>!l.ni&&num(l.qf)>0);const r=[];if(L.some(l=>/^HVAC-F/.test(l.code)))r.push(...D.QI.furnace.map(x=>['furnace',...x]));if(L.some(l=>/^HVAC-HP\d/.test(l.code))){r.push(...D.QI.hp.map(x=>['hp',...x]));if((j.qi||{}).strip==='Yes')r.push(...D.QI.strip.map(x=>['strip',...x]))}return r};
function qiSuggest(row,x){const [,id,,,ck]=row;x=x||{};const r=x.r,t=num(x.t);if(!has(x.t)||!has(r))return'';if(ck==='range'){const m=String(r).match(/(\d+(?:\.\d+)?)\s*[-–to]+\s*(\d+(?:\.\d+)?)/);if(!m)return'';return t>=+m[1]&&t<=+m[2]?'Pass':'Fail'}const rv=num(r);if(!isFinite(rv))return'';if(ck==='pm10')return Math.abs(t-rv)<=rv*.1?'Pass':'Fail';if(ck==='le')return t<=rv?'Pass':'Fail';return''}
function qiOk(j){if(!qiNeeded(j))return false;const q=j.qi||{},R=q.rows||{};if(!has(q.tech))return false;return qiRows(j).every(row=>{const x=R[row[1]+'_'+row[0]]||{};return x.pf==='N/A'||(x.pf==='Pass'&&has(x.t))})}
/* ---- generic path setter for nested inputs ---- */
function setPath(o,path,val){const k=path.split('.');let c=o;for(let i=0;i<k.length-1;i++){const n=k[i];if(c[n]==null||typeof c[n]!=='object')c[n]=/^\d+$/.test(k[i+1])?[]:{};c=c[n]}c[k[k.length-1]]=val}
const getPath=(o,path)=>path.split('.').reduce((c,k)=>c==null?undefined:c[k],o);
const lineCat=l=>MC[l.code]?.custom?(l.cat||'HS'):MC[l.code]?.cat;
const lineName=l=>MC[l.code]?.custom?(l.desc||'Custom measure'):MC[l.code]?.name;
const sav=j=>{try{return window.TRM?TRM.calc(PJ(j),{method:CFG.sav||'aleet'}):{lines:{},notes:[],trace:{}}}catch(e){return{lines:{},notes:['Savings could not be calculated: '+e.message],trace:{}}}};
const lineSav=(S,l,i)=>S.lines[l.code==='CUSTOM'?'CUSTOM#'+i:l.code];
const vent=(j,post)=>{const v=j.v;const A=num(v.area),br=num(v.beds),q50=num(post?v.cfm_post:v.cfm_pre),w=wsf(j),S={'1':1,'1.5':1.18,'2':1.32}[v.stories||'1']||1;
  let def=0;(v.fans||[]).forEach(f=>{const req=f.loc==='Kitchen'?100:f.loc==='Half bath'?0:50;const m=num(post?f.post:f.cfm);const mm=isFinite(m)?m:0;let d=Math.max(0,req-mm);if(f.win)d=Math.max(0,d-20);def+=d});
  if(!(A>0)||!isFinite(br)||!(q50>0)||!w)return null;const qt=.03*A+7.5*(br+1),sup=def/4,qi=.052*q50*S*w,qf=qt+sup-qi;return{def,qt,sup,qi,qf,w,S}};
const coAF=(co,o2)=>{co=num(co);o2=num(o2);if(!isFinite(co))return NaN;if(!isFinite(o2))return NaN;return o2>=20.9?9999:co*20.9/(20.9-o2)};
const appRes=a=>{const lim=D.CO_LIMIT[a.type];if(a.sp==='F')return['bad','FAIL spillage'];if(!lim||!has(a.co))return null;const val=lim[1]==='am'?num(a.co):coAF(a.co,a.o2);if(!isFinite(val))return['warn','enter O₂ for air-free CO'];return val>lim[0]?['bad',`FAIL CO ${fx(val)} > ${lim[0]} ppm`]:['ok',`OK ${fx(val)} ppm ${lim[1]==='am'?'as measured':'air-free'} (limit ${lim[0]})`]};
const ppMax=(j,k)=>{const a=Object.values(j.v[k]||{}).map(num).filter(isFinite);return a.length?Math.max(...a):NaN};
const REG=['-8','-7','-6','-5','-4','-3','-2','-1','AH','+1','+2','+3','+4','+5','+6','+7','+8'];
const ductDone=j=>phaseOf(j)==='final'&&(j.scope||[]).some(l=>/^RCM-(DPKG|DRUN|PLEN|XOVER)$/.test(l.code)&&!l.ni);
const gasHome=j=>wtC(j)||[j.v.heat,j.v.whfuel,j.v.range].some(x=>/gas|propane/i.test(x||''));
const cstFail=j=>{const v=j.v;return(v.apps||[]).some(a=>{const r=appRes(a);return r&&r[0]==='bad'})||v.flex==='Yes'||v.clear==='No'||num(v.oven_co)>225};
const sectionsN=j=>({'Single-wide':1,'Double-wide':2,'Triple-wide':3}[j.v.sections]||0);

/* ================= schema ================= */
// field: id,l(label),t(type),req,o(options),min,max,u(unit),h(hint),ph(min photos),show(j),chk(v,j)->[lv,msg],w('wide')
const yn=['Yes','No'];
const F=(id,l,t,x={})=>({id,l,t,...x});
const STEPS=[
 {id:'job',t:'Job & reservation',where:'Before you knock — mostly comes from the reservation',secs:[
  {h:'Reservation',note:'In the production app these come from the approved Reservation Request (Salesforce) and are locked. Auditors only confirm them.',f:[
   F('pid','Project ID / confirmation #','txt',{req:1,h:'AMIL + 10 digits, from the approval email',chk:v=>/^AMIL\d{10}$/i.test(v)?null:['warn','Doesn\'t match AMIL + 10 digits — check the approval email']}),
   F('adate','Assessment date','date',{req:1,chk:v=>v>today()?['err','Date is in the future']:v<addDays(today(),-365)?['warn','More than a year ago — check the date']:null}),
   F('service','Ameren service at this home','sel',{req:1,o:['Ameren gas & electric','Ameren gas only (gas heat)','Ameren electric only (electric resistance heat)','Ameren electric only (propane heat)','Ameren electric only (gas heat)']}),
   F('tier','Customer tier','seg',{req:1,o:['Tier 1','Tier 2','Tier 3']})]},
  {h:'Customer',f:[
   F('cname','Customer name','txt',{req:1}),
   F('phone','Primary phone','txt',{req:1,h:'10 digits',chk:v=>String(v).replace(/\D/g,'').length===10?null:['err','Phone needs 10 digits']}),
   F('email','Email (or leave blank)','txt',{chk:v=>/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(v)?null:['err','Not a valid email']}),
   F('addr','Street address','txt',{req:1}),F('city','City','txt',{req:1}),
   F('zip','ZIP','txt',{req:1,chk:v=>/^\d{5}$/.test(v)?null:['err','ZIP must be 5 digits']}),
   F('county','County','sel',{req:1,o:D.COUNTIES,h:'Sets IL TRM zones for savings'})]},
  {h:'Program Ally',note:'A new audit starts with the ally, auditor and tester last entered on this iPad. Change them if they are different today.',f:[
   F('ally','Program Ally (prime)','sel',{req:1,o:D.ALLIES}),
   F('auditor','Auditor name','txt',{req:1}),
   F('bpi','BPI-certified tester and cert # (optional)','txt',{h:'e.g. J. Doe · 5012345'})]},
  {h:'Additional Program Ally',note:'Use when a second company does part of the work. A secondary Program Ally is paid separately and signs for its own work; a subcontractor works under the prime and is paid through the prime. The prime still fills in this whole audit. Once a company is picked here, each section and each measure can be marked with who did it.',f:[
   F('ally2role','Additional ally on this job','seg',{o:['None','Secondary Program Ally','Subcontractor to prime'],w:'wide'}),
   F('ally2','Company','sel',{req:1,o:D.ALLIES.concat('Other'),show:ally2On}),
   F('ally2name','Company name','txt',{req:1,show:j=>ally2On(j)&&j.v.ally2==='Other'}),
   F('ally2scope','Their scope','seg',{req:1,o:['HVAC','Insulation / BE','Other'],show:ally2On}),
   F('ally2contact','Contact name','txt',{req:1,show:ally2On}),
   F('ally2phone','Phone','txt',{show:ally2On,chk:v=>String(v).replace(/\D/g,'').length===10?null:['err','Phone needs 10 digits']}),
   F('ally2email','Email','txt',{show:ally2On,chk:v=>/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(v)?null:['err','Not a valid email']})]},
  {h:'Project notes',f:[F('jobnote','Unique or unusual circumstances (access, occupants, pets, scheduling)','ta',{w:'wide'})]}]},
 {id:'arrive',t:'Arrival & safety on entry',where:'At the door, before anything else (BPI-1200 7.3)',secs:[
  {h:'Ambient readings on entry',f:[
   F('amb_co','House ambient CO','num',{req:1,u:'ppm',min:0,max:2000,chk:v=>v>=70?['stop','≥ 70 ppm: terminate, evacuate, call emergency services from outside']:v>=36?['warn','36–69 ppm: advise, open doors and windows, turn off sources, qualified pro']:v>=9?['warn','9–35 ppm: advise, recommend ventilation and a source check']:null}),
   F('lel','Ambient combustible gas','num',{req:1,u:'% LEL',min:0,max:100,chk:v=>v>10?['stop','> 10% LEL: stop, leave without switches, call Ameren 800.755.5000 from outside']:v>=.1?['warn','≥ 0.1% LEL: call the Ameren Illinois Call Center to report a possible leak']:null}),
   F('leak','Potential leak at customer gas piping?','seg',{req:j=>gasHome(j)||true,o:yn,h:'Test after the union on the right side of the meter only',chk:v=>v==='Yes'?['stop','Leak found: stop, evacuate, call Ameren from outside']:null}),
   F('leakproc','Ameren gas leak procedure enacted?','seg',{o:yn,show:j=>j.v.leak==='Yes'||num(j.v.lel)>=.1})]},
  {h:'First photos',f:[
   F('p_front','Front of home with address visible','photo',{ph:1,req:1}),
   F('p_plate','HUD data plate / label (or where it should be)','photo',{ph:1,req:1,h:'Confirms year and HUD era'})]}]},
 {id:'walk',t:'Walk-away screen',where:'First walk-through',secs:[
  {h:'Is any walk-away condition present?',custom:'walkok'},
  {h:'Conditions that end the audit',note:'Tap every condition that applies. Any one ends the audit: document it, take a photo, and the customer still signs.',f:[
   F('walk','Walk-away conditions','multi',{o:D.WALK,w:'wide'}),
   F('walkother','Other reason not listed (describe)','ta',{w:'wide',req:j=>(j.v.walk||[]).includes('Other reason (describe below)'),h:'Leave blank if none. Filling this in counts as a walk-away',chk:v=>String(v).trim().length<10?['err','Give the reason in a full sentence (10+ characters)']:null}),
   F('walkunsafe','Felt unsafe or uncomfortable and ended the visit (outside H&S) — explain','ta',{w:'wide',h:'Leave blank if none. Filling this in counts as a walk-away'})]},
  {h:'Walk-away record',show:j=>outcome(j)==='walk',note:'Every walk-away needs a reason the program can act on. These answers go on the Walk-Away form and the summary.',f:[
   F('walknote','What you saw, where, and what you told the customer','ta',{req:1,w:'wide',show:j=>outcome(j)==='walk',chk:v=>String(v).trim().length<25?['err','Too short to explain the walk-away — describe the condition and where it is (25+ characters)']:null}),
   F('walktest','Testing finished before the job stopped','multi',{w:'wide',show:j=>outcome(j)==='walk',o:WTEST,h:'Leave blank if none. Tap a test to open its page for the readings. Combustion testing is paid on a walk-away. Blower door readings stay on record, but the program pays for that test only with envelope work.'}),
   F('walktype','Can the home come back?','seg',{req:1,show:j=>outcome(j)==='walk',o:['Deferred — can return once fixed','Permanent walk-away']}),
   F('walkfix','What has to happen before it can come back','ta',{req:j=>/Deferred/.test(j.v.walktype||''),show:j=>/Deferred/.test(j.v.walktype||''),w:'wide',h:'e.g. sewage leak repaired by landlord; dog contained; gas service restored'}),
   F('walkref','Referred to (agency, landlord, utility, other program)','txt',{show:j=>outcome(j)==='walk'}),
   F('walkinformed','Customer was told why and given next steps?','seg',{req:1,o:yn,show:j=>outcome(j)==='walk'}),
   F('p_walk','Photo of the condition','photo',{ph:1,req:j=>!has(j.v.walkunsafe)||(j.v.walk||[]).length>0,show:j=>outcome(j)==='walk',h:'Not required when the only reason is feeling unsafe'})]}]},
 {id:'ext',t:'Exterior & site',where:'Walk around the outside',secs:[
  {h:'Home',f:[
   F('sections','Sections','seg',{req:1,o:['Single-wide','Double-wide','Triple-wide']}),
   F('year','Year built','num',{req:1,min:1950,max:new Date().getFullYear(),h:'From the data plate if present'}),
   F('era','HUD era','seg',{req:1,o:['Pre-HUD','Post-HUD'],h:'Pre-HUD = before June 15, 1976',chk:(v,j)=>{const e=hudEra(num(j.v.year));return e&&e!==v?['warn',`Year built says ${e} — check the data plate`]:null}}),
   F('found','Foundation','sel',{req:1,o:['Piers, ground (no vapor barrier)','Piers, ground with vapor barrier','Piers on slab (complete)','Piers on slab (partial)','Permanent foundation / crawl']}),
   F('skirt','Skirting damaged','num',{u:'%',min:0,max:100})]},
  {h:'Roof & water',f:[
   F('roof','Roof shape and finish','sel',{req:1,o:['Bowed (metal)','Flat (metal)','Pitched (metal)','Pitched (shingles)','Cathedral (shingles)','Roof-over / added roof']}),
   F('roofcond','Roof condition','seg',{req:1,o:['Good','Fair','Poor']}),
   F('roofvent','Vented attic / roof-over?','seg',{req:1,o:yn,h:'Vented roofs target R-49'}),
   F('extwater','Exterior bulk water problem (gutter, grading, siding)?','seg',{req:1,o:yn}),
   F('p_roof','Roof and sides of home','photo',{ph:2,req:1})]},
  {h:'Terminations',f:[
   F('dryerterm','Dryer vent terminates','sel',{req:1,o:['Outside the skirting','Inside the skirting / crawl','No dryer','Not vented (indoor)']}),
   F('p_dryer','Dryer termination photo','photo',{ph:1,req:1,show:j=>/Inside|Not vented/.test(j.v.dryerterm||'')})]},
  {h:'Notes',f:[F('extnote','Exterior notes (skirting, roof, water, site)','ta',{w:'wide',req:j=>j.v.extwater==='Yes'||j.v.roofcond==='Poor',h:'Required when there is an exterior water problem or a poor roof'})]}]},
 {id:'int',t:'Interior & H&S',where:'Room by room',secs:[
  {h:'Size & occupants',f:[
   F('area','Conditioned floor area','num',{req:1,u:'sq ft',min:300,max:3500,chk:(v,j)=>sectionsN(j)===1&&v>1400?['warn','Large for a single-wide — re-measure']:sectionsN(j)>=2&&v<700?['warn','Small for a multi-section home — re-measure']:null}),
   F('beds','Bedrooms','num',{req:1,min:0,max:6}),
   F('stories','Stories above grade','seg',{req:1,o:['1','1.5','2']}),
   F('wx','Nearest weather station','sel',{req:1,o:D.WSF.map(w=>w[0]),h:'Sets the 62.2 weather & shielding factor'})]},
  {h:'Health & safety checklist',note:'Answer Yes only if the issue is present.',f:D.HS.map(([id,l])=>F(id,l,'seg',{req:1,o:yn}))},
  {h:'H&S details',show:j=>D.HS.some(([id])=>j.v[id]==='Yes'),f:[F('hsnote','Describe each H&S issue found: what, where, how bad','ta',{req:1,w:'wide',show:j=>D.HS.some(([id])=>j.v[id]==='Yes'),chk:v=>String(v).trim().length<20?['err','Describe the issue(s) found (20+ characters)']:null})]},
  {h:'Moisture & mold',f:[
   F('moist','Other moisture concerns (leaks, open sump, dryer)?','seg',{req:1,o:yn}),
   F('mold','Mold-like substance','seg',{req:1,o:['None','10 sq ft or less','Over 10 sq ft']}),
   F('p_mold','Mold photo','photo',{ph:1,req:1,show:j=>j.v.mold&&j.v.mold!=='None'}),
   F('moistnote','Describe moisture or mold: location and size','ta',{w:'wide',req:1,show:j=>j.v.moist==='Yes'||(j.v.mold&&j.v.mold!=='None')})]},
  {h:'Thermostat & bundle',f:[
   F('tstat','Thermostat','seg',{req:1,o:['Manual','Programmable','Smart']}),
   F('wifi','Wi-Fi in home?','seg',{req:1,o:yn}),
   F('kit','Savings bundle (direct install kit) received?','seg',{req:1,o:yn}),
   F('kitwhy','Why not — and was the program told?','ta',{req:1,w:'wide',show:j=>j.v.kit==='No'})]},
  {h:'Direct install kit (DIMs) verification',custom:'dims',show:j=>j.v.kit==='Yes'}]},
 {id:'mech',t:'Mechanicals & closets',where:'Furnace closet, water heater closet',secs:[
  {h:'Heating',f:[
   F('heat','Heating type','sel',{req:1,o:['Natural gas furnace','Propane furnace','Electric furnace','Baseboard electric','Air source heat pump','None']}),
   F('hvent','Furnace venting','seg',{req:j=>/gas|propane/i.test(j.v.heat||''),o:['Direct vent (sealed)','Atmospheric','Power vent'],show:j=>/gas|propane/i.test(j.v.heat||'')}),
   F('hyear','Furnace year','num',{req:1,min:1950,max:new Date().getFullYear(),show:j=>j.v.heat&&j.v.heat!=='None'}),
   F('hinput','Input','num',{u:'Btu/h',min:10000,max:150000,show:j=>/gas|propane/i.test(j.v.heat||'')}),
   F('afue','AFUE','num',{u:'%',min:50,max:99,show:j=>/gas|propane/i.test(j.v.heat||'')}),
   F('hworks','Working?','seg',{req:1,o:yn,show:j=>j.v.heat&&j.v.heat!=='None'}),
   F('p_furn','Furnace nameplate','photo',{ph:1,req:1,show:j=>j.v.heat&&j.v.heat!=='None'})]},
  {h:'Cooling',f:[
   F('cool','Cooling','sel',{req:1,o:['None','Central AC','Heat pump','Window unit(s)']}),
   F('cyear','Cooling year','num',{min:1970,max:new Date().getFullYear(),show:j=>/Central|Heat pump/.test(j.v.cool||'')}),
   F('seer','Rated SEER (nameplate / AHRI)','num',{min:6,max:30,h:'Blank = TRM default 9.2',show:j=>/Central|Heat pump/.test(j.v.cool||'')}),
   F('ccap','Cooling capacity','num',{u:'Btu/h',min:6000,max:60000,h:'Blank = TRM default 24,000',show:j=>/Central|Heat pump/.test(j.v.cool||'')}),
   F('wincount','Number of window units','num',{min:1,max:6,show:j=>/Window/.test(j.v.cool||'')}),
   F('p_cool','Condenser nameplate','photo',{ph:1,req:1,show:j=>/Central|Heat pump/.test(j.v.cool||'')})]},
  {h:'Water heater',f:[
   F('whfuel','Fuel','seg',{req:1,o:['Natural gas','Propane','Electric']}),
   F('whvent','Venting','seg',{req:j=>j.v.whfuel!=='Electric',o:['Direct vent (sealed)','Atmospheric','Power vent'],show:j=>j.v.whfuel&&j.v.whfuel!=='Electric'}),
   F('whhud','HUD / manufactured-home approved?','seg',{req:1,o:yn,h:'Check the label — "for manufactured homes"'}),
   F('whloc','Location','seg',{req:1,o:['Exterior closet','Interior closet','Other']}),
   F('whdoor','Closet door','seg',{req:1,o:['Good, weatherstripped','Damaged / missing','N/A'],show:j=>j.v.whloc==='Exterior closet'}),
   F('whyear','Water heater year','num',{min:1960,max:new Date().getFullYear()}),
   F('whgal','Tank size','num',{u:'gal',min:10,max:100}),
   F('whuef','UEF from label','num',{min:.3,max:5,h:'Blank = federal standard for savings'}),
   F('p_wh','Water heater label','photo',{ph:1,req:1})]},
  {h:'Range',f:[F('range','Range fuel','seg',{req:1,o:['Natural gas','Propane','Electric']}),F('unvented','Unvented space heater present?','seg',{req:1,o:yn})]},
  {h:'Notes',f:[F('mechnote','Equipment notes (condition, safety, missing labels)','ta',{w:'wide',req:j=>j.v.hworks==='No'||j.v.whhud==='No'||j.v.unvented==='Yes',h:'Required when equipment is not working, not HUD-approved, or an unvented heater is present'})]}]},
 {id:'belly',t:'Belly & crawl',where:'Under the home — PPE on',secs:[
  {h:'Belly inspection',f:[
   F('belly','Overall belly condition','seg',{req:1,o:['Excellent','Good','Fair','Poor']}),
   F('bellyR','Existing belly insulation','num',{req:1,u:'R',min:0,max:40,h:'Estimate from depth and type'}),
   F('bellyfall','Insulation falling through holes?','seg',{req:1,o:yn}),
   F('bpest','Evidence of pests?','seg',{req:1,o:yn}),
   F('standing','Standing water under the home?','seg',{req:1,o:yn}),
   F('vb','Ground vapor barrier','seg',{req:1,o:['None','Partial / torn','Complete']}),
   F('p_belly','Belly photos (program requires 3)','photo',{ph:3,req:1,w:'wide'}),
   F('bellynote','Describe belly damage, falling insulation, standing water or pests','ta',{w:'wide',req:j=>j.v.bellyfall==='Yes'||j.v.standing==='Yes'||j.v.bpest==='Yes'||j.v.belly==='Poor',h:'Required when the belly is poor or any problem is marked Yes'})]}]},
 {id:'attic',t:'Attic & roof cavity',where:'Roof edge, gable or access',secs:[
  {h:'Attic',f:[
   F('attacc','Can you see into the attic / roof cavity?','seg',{req:1,o:yn}),
   F('atttype','Existing insulation','sel',{req:1,o:['Fiberglass batts','Blown fiberglass','Cellulose','Spray foam','None'],show:j=>j.v.attacc==='Yes'}),
   F('attin','Depth','num',{u:'in',min:0,max:24,show:j=>j.v.attacc==='Yes'}),
   F('attR','Existing attic R-value','num',{req:1,u:'R',min:0,max:60,chk:(v,j)=>{const d=num(j.v.attin),k={'Fiberglass batts':3.1,'Blown fiberglass':2.5,'Cellulose':3.5,'Spray foam':6}[j.v.atttype];if(!isFinite(d)||!k)return null;const e=d*k;return Math.abs(e-v)>Math.max(4,e*.3)?['warn',`${d} in of ${j.v.atttype.toLowerCase()} ≈ R-${fx(e)} — check`]:null}}),
   F('attcav','Room to add (cavity depth left)','num',{u:'in',min:0,max:24}),
   F('p_attic','Attic / cavity photo','photo',{ph:1,req:1,show:j=>j.v.attacc==='Yes'}),
   F('attwhy','Why no access','ta',{req:1,show:j=>j.v.attacc==='No'}),
   F('att_t','Attic target','calc',{calc:j=>`R-${attTarget(j)} (${j.v.roofvent==='Yes'?'vented roof':j.v.era||'set HUD era'}) · fill to capacity · existing must be ≤ R-30 with room for R-20`}),
   F('attnote','Notes supporting attic insulation (access, roof type, obstructions)','ta',{w:'wide'})]}]},
 {id:'cst',t:'Combustion safety',where:'Every combustion appliance (BPI-1200 §7)',secs:[
  {h:'Fuel system',f:[
   F('cstreq','Combustion testing required?','calc',{calc:j=>gasHome(j)?'Yes — gas or propane appliance in the home':'No combustion appliances recorded'}),
   F('gastest','Gas leak testing completed on all piping and connectors?','seg',{req:j=>gasHome(j),o:yn,show:gasHome,chk:v=>v==='No'?['err','Required before continuing']:null}),
   F('flex','Uncoated brass, worn or pre-1973 flex connectors?','seg',{req:j=>gasHome(j),o:yn,show:gasHome}),
   F('clear','Vent connector clearances OK (B/L-vent 6 in, single-wall 9 in)?','seg',{req:j=>gasHome(j),o:yn,show:gasHome}),
   F('alldv','Are all combustion appliances direct-vent (sealed)?','calc',{show:gasHome,calc:j=>{const a=[j.v.heat&&/gas|propane/i.test(j.v.heat)?j.v.hvent:null,j.v.whfuel!=='Electric'?j.v.whvent:null].filter(Boolean);return a.length&&a.every(x=>/Direct/.test(x))?'Yes — spillage tests not applicable; still check CO':'No — run worst-case CAZ and spillage below'}})]},
  {h:'Worst-case depressurization (CAZ)',show:j=>(j.v.apps||[]).some(a=>a.type&&a.vent&&a.vent!=='Direct vent'),note:'Required for any non-direct-vent appliance (BPI-1200 7.9.1). Pa, CAZ with reference to outside.',f:[
   F('caz_base','Baseline (doors closed except rooms with exhaust or returns)','num',{req:1,u:'Pa',min:-50,max:50}),
   F('caz_exh','With exhaust fans and dryer on','num',{req:1,u:'Pa',min:-50,max:50}),
   F('caz_ah','With air handler on','num',{req:1,u:'Pa',min:-50,max:50}),
   F('caz_door','Air handler on or off, CAZ door open','num',{req:1,u:'Pa',min:-50,max:50}),
   F('caz_wc','Greatest depressurization','calc',{calc:j=>{const a=['caz_exh','caz_ah','caz_door'].map(k=>num(j.v[k])).filter(isFinite);if(!a.length)return'—';const w=Math.min(...a);return`${fx(w,1)} Pa · net of baseline ${fx(w-(num(j.v.caz_base)||0),1)} Pa — test spillage and CO in this condition`}})]},
  {h:'Appliance tests',custom:'apps',show:gasHome},
  {h:'Oven',f:[F('oven_co','Oven CO at 5 min (as measured)','num',{u:'ppm',min:0,max:2000,show:j=>/gas|propane/i.test(j.v.range||''),req:j=>/gas|propane/i.test(j.v.range||''),chk:v=>v>225?['stop','> 225 ppm: service required before BE work']:null})]},
  {h:'Findings & actions',show:gasHome,f:[F('cazvis','Visual inspection of the CAZ revealed','ta',{w:'wide'}),F('cstact','Actions taken for any failed test or item not meeting BPI-1200','ta',{w:'wide',req:j=>cstFail(j),h:'Required when spillage or CO fails, connectors are unsafe, clearances fail, or oven CO is over 225 ppm'})]}]},
 {id:'bd',t:'Blower door',where:'Set up at the main door, winter mode',secs:[
  {h:'Pre-work test',f:[
   F('cfm_pre','Pre CFM50','num',{req:1,u:'CFM50',min:300,max:9000}),
   F('pa_pre','House pressure reached','num',{req:1,u:'Pa',min:0,max:70,chk:v=>v<30?['err','Under 30 Pa — a can\'t-reach-50 factor is not allowed; call the program']:v<45?['info','Under 50 Pa: CRF applied (≥ 30 Pa reached)']:null}),
   F('tout','Outdoor temperature','num',{u:'°F',min:-30,max:115}),
   F('p_bd','Gauge reading photo','photo',{ph:1,req:1}),
   F('ach','ACH50','calc',{calc:j=>{const c=num(j.v.cfm_pre),a=num(j.v.area);return c&&a?fx(c*60/(a*8),1)+' ACH50 (8 ft ceiling assumed)':'Calculated automatically — needs '+[c?'':'Pre CFM50 (above)',a?'':'floor area (Interior & H&S step)'].filter(Boolean).join(' and ')}})]},
  {h:'Notes',f:[F('bdnote','Blower door notes (setup, CRF, wind, rooms closed off)','ta',{w:'wide',req:j=>has(j.v.pa_pre)&&num(j.v.pa_pre)<45,h:'Required when a can\'t-reach-50 factor was used'})]},
  {h:'After the work',custom:'later',show:j=>outcome(j)==='go'}]},
 {id:'pp',t:'Pressure pan',where:'Every register, house at −50 Pa',secs:[{h:'Registers',custom:'pp'},{h:'Notes',f:[F('ppnote','Duct notes: defects found','ta',{w:'wide'})]},{h:'After the work',custom:'later'}]},
 {id:'vent',t:'Ventilation 62.2',where:'Every exhaust fan, flow meter',secs:[{h:'Bath and kitchen fans, before the work',custom:'fans'},{h:'Result',custom:'ventres'},{h:'Notes',f:[F('ventnote','Strategy to correct local exhaust deficits or provide whole-building ventilation','ta',{w:'wide',req:j=>{const r=vent(j);return!!r&&(r.qf>15||r.def>0)}})]},{h:'After the work',custom:'later'}]},
 {id:'scope',t:'Scope & pricing',where:'At the kitchen table',secs:[{h:'Scope',custom:'scope'},{h:'Proposed equipment (goes on the reservation)',custom:'eqprop',show:j=>phaseOf(j)!=='final'&&EQL(j).some(([l])=>num(l.q)>0)},{h:'Notes',f:[F('scopenote','Notes supporting the scope (extra labor, unusual conditions, why a measure was left out)','ta',{w:'wide',req:j=>(j.scope||[]).some(l=>l.code==='HS-LABOR'),h:'Required when hourly repair labor is on the scope'})]}]},
 {id:'install',t:'Test-out & install',where:'After the work — opens when you start the final scope',secs:[
  {h:'Check these first',custom:'early',show:j=>!!j.early},
  {h:'Installed equipment',custom:'equip'},
  {h:'Blower door after the work',f:[
   F('cfm_mid','Intermediate CFM50 (optional)','num',{u:'CFM50',min:300,max:9000}),
   F('cfm_post','Final CFM50','num',{u:'CFM50',min:300,max:9000,chk:(v,j)=>{const r=num(j.v.cfm_pre)-v;return r<0?['err','Final is higher than pre']:r<200?['warn',`${fx(r)} CFM reduction — under 200 needs program permission`]:null}}),
   F('red','Reduction','calc',{calc:j=>{const r=num(j.v.cfm_pre)-num(j.v.cfm_post);return isFinite(r)?`${fx(r)} CFM50 · ${asTier(r)} · ${money(asPay(r))}`:has(j.v.cfm_pre)?`Before the work: ${j.v.cfm_pre} CFM50`:'—'}})]},
  {h:'Pressure pan after the work',custom:'ppfinal'},
  {h:'After duct repair',show:ductDone,f:[F('p_pppost','Duct repairs after work (boots, trunk, crossover)','photo',{ph:1,req:1,h:'Required by RCM-26.4.5'})]},
  {h:'Bath and kitchen fans after the work',custom:'fanspost'},
  {h:'Whole-house fan',note:'Only for a fan that was installed to ventilate the whole house. If none was installed, answer No.',f:[
   F('ventmode','Was a whole-house fan installed?','seg',{w:'wide',o:['No','Yes, it runs all the time','Yes, it runs on a timer']}),
   F('ventcfm','Airflow measured at that fan','num',{req:1,u:'CFM',min:0,max:500,show:j=>/^Yes/.test(j.v.ventmode||''),h:'Your flow meter reading, for example 60'}),
   F('ventmin','Timer setting','num',{req:1,u:'minutes per hour',min:0,max:60,show:j=>/timer/.test(j.v.ventmode||''),h:'How many minutes it runs each hour, for example 30'}),
   F('ventavg','Installed vs required','calc',{show:j=>/^Yes/.test(j.v.ventmode||''),calc:j=>{const c=num(j.v.ventcfm),t=/timer/.test(j.v.ventmode)?num(j.v.ventmin)/60:1,p=vent(j,true);if(!isFinite(c*t))return'Enter the airflow'+(t===1?'':' and the timer setting');return`${fx(c*t,1)} CFM${t===1?'':' averaged over the hour'}${p?` · the home needs ${fx(Math.max(0,p.qf),1)} CFM`:''}`}}),
   F('ventset','Fan setting typed earlier','txt',{show:j=>has(j.v.ventset),h:'Kept from an earlier version of this page'})]},
  {h:'Post-work combustion retest',custom:'postcst',show:gasHome},{h:'Quality install — HVAC Test Form',custom:'qi',show:qiNeeded}]},
 {id:'costs',t:'Mileage & customer costs',where:'Back at the truck',secs:[{h:'High-mileage travel',custom:'mileage'},{h:'Customer-paid (ancillary) costs',custom:'ancillary'}]},
 {id:'review',t:'Review, sign & export',where:'Before you leave',secs:[{h:'Review',custom:'review'},{h:'Notes for the program',f:[F('finalnote','Anything the program reviewer should know before paying this job','ta',{w:'wide'})]}]}
];
const SID=STEPS.map(s=>s.id);
// final readings on an audit whose test-out hasn't started: kept, listed, and checked when test-out opens
function earlyPost(j){const v=j.v,o=[];if(has(v.cfm_mid))o.push(['Intermediate CFM50',v.cfm_mid]);if(has(v.cfm_post))o.push(['Final CFM50',v.cfm_post]);const pf=REG.filter(k=>has((v.ppf||{})[k]));if(pf.length)o.push(['Final pressure pan',pf.map(k=>`${k}: ${v.ppf[k]} Pa`).join(', ')]);const f=(v.fans||[]).filter(x=>has(x.post));if(f.length)o.push(['Fans after the work',f.map(x=>`${x.loc||'Fan'} ${x.post} CFM`).join(', ')]);if(has(v.ventset))o.push(['Fan setting',v.ventset]);return o}
const fields=()=>STEPS.flatMap(s=>s.secs.flatMap(x=>(x.f||[]).map(f=>({...f,step:s.id,show:x.show?(f.show?(j=>x.show(j)&&f.show(j)):x.show):f.show}))));
const FIELDS=fields();
const skipped=(j,sid)=>{if(sid==='install')return outcome(j)!=='go'||phaseOf(j)!=='final';return outcome(j)!=='go'&&!['job','arrive','walk','costs','review'].includes(sid)&&!(sid==='cst'&&wtC(j))&&!(sid==='bd'&&wtB(j))};

/* ================= layout: what the program owner changed in the App editor ================= */
// The built-in steps stay untouched in BSTEPS. A saved layout is checked piece by piece, then STEPS, SID and FIELDS are rebuilt from it.
// Answers are stored by question id, so hiding, moving or renaming a question never touches an audit.
const slug=t=>String(t).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const BSTEPS=STEPS.map(s=>({...s,secs:s.secs.map(x=>({...x,k:s.id+'.'+slug(x.h)}))}));
const BSTEP=id=>BSTEPS.find(s=>s.id===id);
const BSEC=new Map(BSTEPS.flatMap(s=>s.secs.map(x=>[x.k,{...x,step:s.id}])));
const BFLD=new Map(BSTEPS.flatMap(s=>s.secs.flatMap(x=>(x.f||[]).map(f=>[f.id,{f,step:s.id,sec:x.k,show:x.show}]))));
const HEADS=['job','arrive','walk'],TAILS=['scope','install','costs','review'],MIDS=BSTEPS.map(s=>s.id).filter(x=>!HEADS.includes(x)&&!TAILS.includes(x));
// questions nothing else reads: safe to hide
const HIDEOK=new Set(['email','bpi','ally2phone','ally2email','jobnote','leakproc','walkref','skirt','whyear','attin','attnote','cazvis','tout','finalnote','ppnote','att_t','cstreq','alldv','caz_wc','ach','red','ventavg']);
const NOREQ=new Set(['walk','walkother','walkunsafe','ally2role','ventset','ventmode','cfm_mid','cfm_post']);
const layHide=id=>{const b=BFLD.get(id);if(!b||HIDEOK.has(id))return'';return b.f.req?'The program needs this answer, so it always shows.':'Prices, savings or exports read this answer, so it always shows.'};
const layReq=id=>{const b=BFLD.get(id);if(!b)return'';if(b.f.t==='calc')return'The app works this one out by itself.';if(b.f.req)return typeof b.f.req==='function'?'Already required whenever it applies.':'Always required by the program.';return NOREQ.has(id)?'This one has to stay optional, because leaving it blank means something.':''};
const secLock=k=>{const b=BSEC.get(k);if(!b)return'';if(b.custom)return'This part does calculations or signatures, so it always shows.';return(b.f||[]).some(f=>layHide(f.id))?'It holds questions that always have to show.':''};
// why a built-in question can't sit in a place; '' when it can
function noPlace(id,st,sk){const b=BFLD.get(id);if(!b||sk===b.sec)return'';if(BSEC.get(sk)?.show)return'That section only shows some of the time, so a question moved there could be missed.';if(st===b.step)return'';
 if(!MIDS.includes(b.step))return`This question stays on ${BSTEP(b.step).t}, because the app needs it at that point of the visit.`;
 return MIDS.includes(st)||XID.test(st)?'':'Only questions you added yourself can go on that step.'}
const XID=/^x_[a-z0-9]{3,20}$/,BID=/^b_[a-z0-9]{3,20}$/,IMID=/^m_[a-z0-9]{3,20}$/,HEXC=/^#[0-9a-f]{6}$/i;
const OWNT={txt:'Short text',ta:'Long text',num:'Number',date:'Date',seg:'Choice buttons',sel:'Pick from a list',multi:'Tick all that apply',photo:'Photos'};
const CHT={num:'Big number',bar:'Bars',col:'Columns by month',donut:'Donut'},CHM={n:'Number of audits',cost:'Cost',kwh:'kWh saved per year',thm:'Therms saved per year'};
const SCR=['home','dash','help','me'],SCRN={home:'Home',dash:'Dashboard',help:'Help',me:'Settings'};
// what Dashboard shows by itself: type, measure, grouping, stage
const DASHB=[['num','n','','','Audits on this iPad'],['num','n','','wait','Waiting for approval'],['num','cost','','','Cost, all audits'],['num','kwh','',''],['num','thm','',''],['bar','n','stage',''],['col','n','',''],['donut','n','heat','']],DASHAS=b=>DASHB.some(([t,m,g,f])=>b.ty===t&&b.m===m&&(b.fx||'')===f&&(!g||b.g===g));
const PARTS={home:['start','now','need','audits'],dash:['nums','reports'],help:['how','signs','faq','about'],me:['you','look','lock','store','demo','legal','tools','app']},PARTOF=Object.fromEntries(SCR.flatMap(s=>PARTS[s].map(k=>[k,s])));
const HOMEP={start:'Greeting and start button',now:'Pick up where you left off',need:'What’s still missing',audits:'Your audits',nums:'At a glance',reports:'Reports',how:'How a visit works',signs:'What the marks mean',faq:'Common questions',about:'About this app',you:'About you',look:'Light or dark',lock:'App passcode',store:'Backup and storage',demo:'Demo homes',legal:'Terms of use',tools:'Owner tools',app:'This iPad'};
const HOMEHIDE=['demo','now','need','nums','reports','how','signs','faq','about'];
const isMain=()=>!!SCRN[S.view],onFront=()=>isMain()||S.view==='page',partL=k=>LAY?.[PARTOF[k]]?.find(x=>x.k===k);
const FONTS={std:['App standard',''],sys:['iPad standard','system-ui,-apple-system,sans-serif'],round:['Rounded','ui-rounded,"SF Pro Rounded","Arial Rounded MT Bold",system-ui,sans-serif'],avenir:['Avenir','"Avenir Next",Avenir,"Segoe UI",system-ui,sans-serif'],gill:['Gill Sans','"Gill Sans","Gill Sans MT",Calibri,sans-serif'],verdana:['Verdana','Verdana,Geneva,sans-serif'],serif:['Georgia','Georgia,"Times New Roman",serif'],slab:['Rockwell','Rockwell,"Roboto Slab",Georgia,serif'],cond:['Narrow','"Avenir Next Condensed","Arial Narrow",system-ui,sans-serif']};
const tx=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u0009\u000b-\u001f]/g,' ').slice(0,n):'';
const listOf=(a,n)=>Array.isArray(a)?a.slice(0,n).filter(isObj):[];
const SZ=v=>['n','l','w'].includes(v)?v:'';
function cleanOwn(x){if(!OWNT[x.t])return null;const o={f:x.f,own:1,t:x.t,l:tx(x.l,160).trim()||'New question'};if(tx(x.h,240))o.h=tx(x.h,240);
 if(['seg','sel','multi'].includes(x.t)){o.o=[...new Set((Array.isArray(x.o)?x.o:[]).map(v=>tx(v,80).replace(/\n/g,' ').trim()).filter(Boolean))].slice(0,40);if(!o.o.length)o.o=['Yes','No']}
 if(x.t==='num'){if(tx(x.u,14))o.u=tx(x.u,14);['min','max'].forEach(k=>{if(typeof x[k]==='number'&&isFinite(x[k]))o[k]=x[k]})}
 if(x.t==='photo')o.ph=Math.min(12,Math.max(1,Math.round(num(x.ph))||1));if(x.req)o.req=1;if(x.hide)o.hide=1;if(SZ(x.w))o.w=x.w;return o}
function cleanBlock(x,used){if(!BID.test(x.id)||used.has(x.id))return null;const o={b:x.b,id:x.id},p=(k,n)=>{const t=tx(x[k],n);if(t)o[k]=t},pick=(k,L)=>{if(L.includes(x[k]))o[k]=x[k]};if(SZ(x.w))o.w=x.w;if(x.hide)o.hide=1;
 if(x.b==='text'){p('h',160);p('x',4000);pick('a',['c']);pick('z',['s','l','xl'])}
 else if(x.b==='note'){p('x',1500);pick('kd',['info','warn','ok'])}
 else if(x.b==='img'){if(IMID.test(x.m))o.m=x.m;p('alt',200);p('cap',300)}
 else if(x.b==='btn'){p('x',80);pick('act',['link','tel','mail','go','new','msg','track','backup']);pick('st',['a','g']);p('to',500);o.act=o.act||'msg';if(o.act==='link'&&!/^https:\/\/[^\s"'<>]+$/i.test(o.to||''))delete o.to;if(o.act==='tel'&&!/^[+\d][\d\s().-]{2,24}$/.test(o.to||''))delete o.to;if(o.act==='mail'&&!/^[^@\s"'<>?&]+@[^@\s"'<>?&]+\.[a-z]{2,}$/i.test(o.to||''))delete o.to}
 else if(x.b==='div');
 else if(x.b==='flow'){p('h',160);p('x',1500);pick('z',['v'])}
 else if(x.b==='chart'){p('h',160);o.ty=CHT[x.ty]?x.ty:'num';o.m=CHM[x.m]?x.m:'n';o.g=typeof x.g==='string'&&/^[a-z][\w]{0,40}$/i.test(x.g)?x.g:'stage';if(GROUPS.some(g=>g[0]===x.fx))o.fx=x.fx}
 else return null;used.add(x.id);return o}
// any saved layout, however old or odd, comes out complete: every built-in part is there once, in a place it can work
function layNorm(L){L=isObj(L)?L:{};const used=new Set(),steps=[];
 const items=(list,st,sk,cust)=>{const o=[];listOf(list,100).forEach(x=>{if(x.c){if(cust&&!o.some(y=>y.c))o.push({c:1});return}if(x.b){const b=cleanBlock(x,used);if(b)o.push(b);return}
   if(typeof x.f!=='string'||used.has(x.f))return;if(x.own){if(!XID.test(x.f))return;const f=cleanOwn(x);if(f){used.add(x.f);o.push(f)}return}
   if(!BFLD.has(x.f)||noPlace(x.f,st,sk))return;used.add(x.f);const r={f:x.f};if(tx(x.l,160).trim())r.l=tx(x.l,160).trim();if(typeof x.h==='string')r.h=tx(x.h,240);if(SZ(x.w))r.w=x.w;if(x.hide&&!layHide(x.f))r.hide=1;if(x.req&&!layReq(x.f))r.req=1;o.push(r)});
  if(cust&&!o.some(y=>y.c))o.unshift({c:1});return o};
 const got=new Map();listOf(L.steps,40).forEach(s=>{if(typeof s.id==='string'&&!got.has(s.id)&&(BSTEP(s.id)||(s.own&&XID.test(s.id))))got.set(s.id,s)});
 const mid=[...got.keys()].filter(x=>!HEADS.includes(x)&&!TAILS.includes(x)).slice(0,20);MIDS.forEach((m,i)=>{if(!mid.includes(m))mid.splice(i?mid.indexOf(MIDS[i-1])+1:0,0,m)});
 [...HEADS,...mid,...TAILS].forEach(id=>{const s=got.get(id)||{},B=BSTEP(id),o={id,secs:[]},ks=new Set();if(!B){if(used.has(id))return;used.add(id);o.own=1}
  if(tx(s.t,60).trim())o.t=tx(s.t,60).trim();else if(!B)o.t='New step';if(tx(s.w,100).trim())o.w=tx(s.w,100).trim();
  listOf(s.secs,40).forEach(x=>{const b=B&&BSEC.get(x.k);if(b?(b.step!==id||ks.has(x.k)):!(x.own&&XID.test(x.k)&&!used.has(x.k)))return;ks.add(x.k);if(!b)used.add(x.k);
   const r={k:x.k};if(!b)r.own=1;if(tx(x.h,120).trim())r.h=tx(x.h,120).trim();else if(!b)r.h='New section';if(typeof x.n==='string')r.n=tx(x.n,600);if(x.hide&&!secLock(x.k))r.hide=1;r.items=items(x.items,id,x.k,b?.custom);o.secs.push(r)});
  if(B)B.secs.forEach((b,i)=>{if(ks.has(b.k))return;ks.add(b.k);o.secs.splice(i?o.secs.findIndex(x=>x.k===B.secs[i-1].k)+1:0,0,{k:b.k,items:items([],id,b.k,b.custom)})});
  steps.push(o)});
 const secAt=new Map(steps.flatMap(s=>s.secs.map(x=>[x.k,x])));
 BSTEPS.forEach(s=>s.secs.forEach(b=>(b.f||[]).forEach((f,i)=>{if(used.has(f.id))return;used.add(f.id);const L_=secAt.get(b.k).items,p=i?L_.findIndex(y=>y.f===b.f[i-1].id):-1;p<0?L_.unshift({f:f.id}):L_.splice(p+1,0,{f:f.id})})));
 // every part has one screen of its own; a layout saved before there were four screens has them all under home
 const scr=Object.fromEntries(SCR.map(s=>[s,[]])),hk=new Set(),numsOff=SCR.some(s=>listOf(L[s],60).some(x=>x.k==='nums'&&x.hide));SCR.forEach(s=>listOf(L[s],60).forEach(x=>{if(x.b){const b=cleanBlock(x,used);if(b)(s==='home'&&b.b==='chart'&&/^b_tpl/.test(b.id)?DASHAS(b)&&!numsOff?[]:scr.dash:scr[s]).push(b);return}const to=Object.hasOwn(PARTOF,x.k)&&PARTOF[x.k];if(!to||hk.has(x.k))return;hk.add(x.k);const r={k:x.k};if(tx(x.h,80).trim())r.h=tx(x.h,80).trim();if(tx(x.x,40).trim())r.x=tx(x.x,40).trim();if(x.hide&&HOMEHIDE.includes(x.k))r.hide=1;scr[to].push(r)}));
 SCR.forEach(s=>PARTS[s].forEach((k,i)=>{if(!hk.has(k))scr[s].splice(i?scr[s].findIndex(y=>y.k===PARTS[s][i-1])+1:0,0,{k})}));
 const pages=[];listOf(L.pages,8).forEach(p=>{if(!XID.test(p.id)||used.has(p.id))return;used.add(p.id);pages.push({id:p.id,t:tx(p.t,40).trim()||'New tab',items:listOf(p.items,60).map(x=>x.b?cleanBlock(x,used):null).filter(Boolean)});const P=pages[pages.length-1];if(!numsOff&&P.t==='Dashboard'&&P.items.length>5&&P.items.every(b=>b.b==='chart'&&DASHAS(b)))pages.pop()});
 const T=isObj(L.theme)?L.theme:{},theme={};['c1','c2','c3'].forEach(k=>{if(HEXC.test(T[k]||''))theme[k]=T[k].toLowerCase()});['ff','fh'].forEach(k=>{if(FONTS[T[k]]&&T[k]!=='std')theme[k]=T[k]});if(['l','xl'].includes(T.fz))theme.fz=T.fz;if(['s','r'].includes(T.rd))theme.rd=T.rd;if(['c','r'].includes(T.sp))theme.sp=T.sp;if(['light','dark'].includes(T.md))theme.md=T.md;
 const G=isObj(L.brand)?L.brand:{},br={};['org','prog','impl','title','tag','own'].forEach(k=>{if(typeof G[k]==='string')br[k]=tx(G[k],100).trim()});[['wh',80],['wx',240]].forEach(([k,n])=>{if(tx(G[k],n).trim())br[k]=tx(G[k],n).trim()});['logo','mark','implLogo'].forEach(k=>{if(G[k]==='-'||IMID.test(G[k]||''))br[k]=G[k]});
 const gone={};if(isObj(L.gone))Object.keys(L.gone).slice(0,300).forEach(k=>{const g=L.gone[k];if(XID.test(k)&&!used.has(k)&&isObj(g)&&OWNT[g.t])gone[k]={l:tx(g.l,160)||'Removed question',t:g.t}});
 return{v:1,n:Math.max(0,Math.round(num(L.n))||0),at:tx(L.at,40),steps,...scr,pages,theme,brand:br,gone,hist:listOf(L.hist,12).map(h=>({n:Math.round(num(h.n))||0,at:tx(h.at,40),note:tx(h.note,200)})).filter(h=>h.n>0)}}
let LAY=null,FHID=[];const FSTEP={},IMGS={};
const ownField=it=>({id:it.f,own:1,l:it.l,t:it.t,...(it.h?{h:it.h}:{}),...(it.o?{o:it.o}:{}),...(it.u?{u:it.u}:{}),...(it.min!=null?{min:it.min}:{}),...(it.max!=null?{max:it.max}:{}),...(it.ph?{ph:it.ph}:{}),...(it.req?{req:1}:{}),sz:it.w||(it.t==='ta'||it.t==='multi'?'w':'')});
function layField(it,sk){if(it.own)return ownField(it);const b=BFLD.get(it.f),a=b.f.show;return{...b.f,bl:b.f.l,bs:b.step,...(it.l?{l:it.l}:{}),...(it.h!=null?{h:it.h}:{}),sz:it.w||'',...(it.req?{req:1}:{}),show:sk!==b.sec&&b.show?(a?j=>b.show(j)&&a(j):b.show):a}}
// L: a checked layout, or null for the app as it was built. ed: the editor also wants the hidden parts.
function layUse(L,ed){LAY=L;FHID=[];let next=BSTEPS;
 if(L){next=L.steps.map(s=>{const B=BSTEP(s.id);return{id:s.id,t:s.t||B?.t||'Step',where:s.w||B?.where||'',own:!B,secs:s.secs.map(x=>{const b=BSEC.get(x.k),items=[];
   x.items.forEach(it=>{if(it.c)return items.push(it);if(it.b){if(!it.hide&&!x.hide||ed)items.push(it);return}const f=layField(it,x.k);if((it.hide||x.hide)&&!ed){FHID.push({...f,step:s.id});return}items.push({f:it.f,hide:it.hide,fd:f})});
   return{k:x.k,h:x.h||b?.h||'',note:x.n!=null?x.n:b?.note,show:b?.show,custom:b?.custom,own:!b,hide:x.hide,items,f:items.filter(i=>i.fd).map(i=>i.fd)}}).filter(x=>ed||(x.items.length&&!x.hide))}});
  Object.keys(L.gone).forEach(k=>FHID.push({id:k,own:1,gone:1,step:'',...L.gone[k]}))}
 STEPS.splice(0,STEPS.length,...next);SID.splice(0,SID.length,...STEPS.map(s=>s.id));FIELDS.splice(0,FIELDS.length,...fields());
 Object.keys(FSTEP).forEach(k=>delete FSTEP[k]);if(L)FIELDS.forEach(f=>{if(f.bs&&f.bs!==f.step)FSTEP[f.id]=f.step});
 if((S.view==='audit'||S.view==='qci')&&!SID.includes(S.step))S.step='job';brandNow()}
/* ---- look ---- */
const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(x=>x<=.03928?x/12.92:((x+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]};
const ratio=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return(x+.05)/(y+.05)};
const inkOn=h=>HEXC.test(h||'')&&ratio(h,'#ffffff')<4.5&&ratio(h,'#1f2023')>ratio(h,'#ffffff')?'#1f2023':'#ffffff';
function brandNow(){const T=LAY?.theme||{},G=LAY?.brand||{},im=(k,d)=>G[k]==='-'?'':G[k]?IMGS[G[k]]||'':d,b={...DEFBRAND(),...LS.get('brand2',{})};
 brand={...b,...Object.fromEntries(['org','prog','impl'].filter(k=>G[k]).map(k=>[k,G[k]])),title:G.title||'',own:G.own||'',tag:G.tag,wh:G.wh||'',wx:G.wx||'',logo:im('logo',b.logo),mark:im('mark',b.mark),implLogo:im('implLogo',b.implLogo),c1:T.c1||b.c1,c2:T.c2||b.c2};applyBrand();
 const r=document.documentElement,set=(k,v)=>v?r.style.setProperty(k,v):r.style.removeProperty(k);
 set('--acc',T.c3);set('--mhi',T.c3);set('--ameren',T.c2);set('--onb',brand.c1!=='#2f7d2b'?inkOn(brand.c1):'');set('--ona',T.c3?inkOn(T.c3):'');set('--ff',T.ff&&FONTS[T.ff][1]);set('--fh',T.fh&&FONTS[T.fh][1]);
 set('--fk',{l:'1.12',xl:'1.25'}[T.fz]);set('--rk',{s:'.25',r:'1.7'}[T.rd]);set('--sk',{c:'.65',r:'1.4'}[T.sp]);const md=EDT?.on?T.md:LS.get('look','')||T.md;if(md)r.dataset.look=md;else delete r.dataset.look;window.MHIGATE?.brand(brand)}
/* ---- pictures, text, buttons, diagrams ---- */
const layImgs=L=>{const o=new Set();if(!L)return o;['logo','mark','implLogo'].forEach(k=>{if(IMID.test(L.brand[k]||''))o.add(L.brand[k])});[...L.steps.flatMap(s=>s.secs.flatMap(x=>x.items)),...SCR.flatMap(s=>L[s]),...L.pages.flatMap(p=>p.items)].forEach(b=>{if(b.b==='img'&&b.m)o.add(b.m)});return o};
const okImg=d=>typeof d==='string'&&d.length<6e5&&/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(d);
async function imgLoad(){let n=0;if(!idb&&layImgs(LAY).size)await idbOpen();for(const id of layImgs(LAY)){if(IMGS[id])continue;let d=await kvGet('l'+id);if(!okImg(d)&&dbh)try{const s=await dbh.doc('config/'+id).get();d=s.exists?s.data().d:'';if(okImg(d))kvPut('l'+id,d)}catch(e){}if(okImg(d)){IMGS[id]=d;n++}}if(n){brandNow();band();limFill()}}
const limFill=()=>$$('img[data-lim]').forEach(i=>{const d=IMGS[i.dataset.lim];if(d&&i.src!==d){i.src=d;i.hidden=false}});
const rich=t=>String(t||'').split(/\n\s*\n/).map(p=>{const o=[];let li=[];const end=()=>{if(li.length){o.push(`<ul>${li.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`);li=[]}};let ln=[];const fl=()=>{if(ln.length){o.push(`<p>${ln.map(esc).join('<br>')}</p>`);ln=[]}};
 p.split('\n').forEach(x=>{const m=x.match(/^\s*[-•*]\s+(.+)$/);if(m){fl();li.push(m[1])}else if(x.trim()){end();ln.push(x)}});fl();end();return o.join('')}).join('');
const BSZ={text:'w',note:'w',img:'l',btn:'n',div:'w',flow:'w'},CSZ={num:'n',bar:'l',col:'l',donut:'l'};
const blkSize=b=>b.w||(b.b==='chart'?CSZ[b.ty]:BSZ[b.b])||'w';
const fldCls=f=>f.sz?szCls(f.sz):f.w==='wide'||f.t==='multi'?'wide':'';
const szCls=w=>w==='w'?'wide':w==='l'?'lg':'';
function blkHTML(b){let h='';
 if(b.b==='text')h=`<div class="lbt ${b.a?'ce':''} z${b.z||'m'}">${b.h?`<h3>${esc(b.h)}</h3>`:''}${rich(b.x)}</div>`;
 else if(b.b==='note')h=`<div class="banner ${b.kd||'info'} lbn">${rich(b.x)}</div>`;
 else if(b.b==='img')h=`<figure class="lbi">${b.m?`<img data-lim="${b.m}" alt="${esc(b.alt||'')}" hidden>`:'<div class="nopic">No picture chosen</div>'}${b.cap?`<figcaption>${esc(b.cap)}</figcaption>`:''}</figure>`;
 else if(b.b==='btn'){const c=`lbb ${b.st||''}`,t=esc(b.x||'Button'),u=b.act==='link'?b.to:b.act==='tel'?'tel:'+String(b.to||'').replace(/[^\d+]/g,''):b.act==='mail'?'mailto:'+b.to:'';
  h=['link','tel','mail'].includes(b.act)?b.to?`<a class="${c}" href="${esc(u)}" ${b.act==='link'?'target="_blank" rel="noopener noreferrer"':''}>${t}</a>`:`<button type="button" class="${c}" disabled>${t}</button>`:`<button type="button" class="${c}" ${b.act==='new'?'data-new':b.act==='backup'?'data-backup':`data-lact="${b.id}"`}>${t}</button>`}
 else if(b.b==='div')h='<hr class="lbd">';
 else if(b.b==='flow'){const L=String(b.x||'').split('\n').map(x=>x.trim()).filter(Boolean).slice(0,12);h=`${b.h?`<h3>${esc(b.h)}</h3>`:''}<ol class="flow ${b.z||''}">${L.map((x,i)=>`<li><i>${i+1}</i><span>${esc(x)}</span></li>`).join('')}</ol>`}
 else if(b.b==='chart')h=chartHTML(b);
 return`<div class="lb b-${b.b} ${szCls(blkSize(b))}">${h}</div>`}
const allBlocks=()=>LAY?[...SCR.flatMap(s=>LAY[s]),...LAY.pages.flatMap(p=>p.items),...LAY.steps.flatMap(s=>s.secs.flatMap(x=>x.items))].filter(x=>x.b):[];
function layAct(id){const b=allBlocks().find(x=>x.id===id);if(!b)return;
 if(b.act==='msg'){const g=$('#dlg');g.innerHTML=`<div class="dlg ask"><h3>${esc(b.x||'')}</h3>${rich(b.to)||'<p>No message yet.</p>'}<div class="row"><button data-x>OK</button></div></div>`;g.showModal();return}
 if(b.act==='track'){if(partL('reports')?.hide)return toast('Reports is hidden on Dashboard');posSave();HF.track=true;S={view:'dash',id:null,step:'job'};render();$('.trk')?.scrollIntoView({block:'center'});return}
 if(b.act==='go'){const [k,v]=String(b.to||'').split(':');if(k==='p'&&LAY.pages.some(p=>p.id===v)){posSave();S={view:'page',id:v,step:'job'};return render()}if(k==='h'){posSave();S={view:SCRN[v]?v:'home',id:null,step:'job'};return render()}
  if(k==='s'&&SID.includes(v)){if(S.view==='audit'&&J())return nav(v,'jump');return toast('Open an audit first')}return toast('This button has nowhere to go yet')}}
/* ---- charts, from the audits on this iPad ---- */
const CHG=[['stage','Where it stands'],['month','Month started'],['ally','Ally'],['tier','Customer tier'],['city','City'],['service','Ameren service'],['era','HUD era'],['heat','Heating type'],['cool','Cooling'],['belly','Belly condition']];
const chGroups=()=>[...CHG,...FIELDS.filter(f=>f.own&&['seg','sel','multi'].includes(f.t)).map(f=>[f.id,f.l])];
let CHR=null;const chRows=()=>{if(!CHR){const real=jobs.some(j=>!j.sample),L=trackRows().filter(r=>!real||!r.j.sample);CHR={L,sample:!real&&L.length>0};setTimeout(()=>{CHR=null},0)}return CHR};
const MON=d=>new Date(d).toLocaleDateString([],{month:'short',year:'2-digit'});
function chData(b){const {L,sample}=chRows(),R=L.filter(r=>!b.fx||jobGroup(r.j)===b.fx),val=r=>b.m==='n'?1:b.m==='cost'?r.c:b.m==='kwh'?r.k:r.t,g=b.ty==='col'?'month':b.g,M=new Map(),fd=FIELDS.find(f=>f.id===g)||BFLD.get(g)?.f;
 const keys=r=>{if(g==='stage')return[GROUPS.find(x=>x[0]===jobGroup(r.j))[1]];if(g==='month'){const d=new Date(r.j.created||0);return[r.j.created?d.getFullYear()+'-'+pad(d.getMonth()+1):'Not set']}const v=r.j.v[g];return Array.isArray(v)?v.length?v.map(String):['Not set']:[has(v)?String(v):'Not set']};
 let tot=0;R.forEach(r=>{const x=val(r);if(!isFinite(x))return;tot+=x;keys(r).forEach(k=>M.set(k,(M.get(k)||0)+x))});let out;
 if(g==='month'){const k=[...M.keys()].filter(x=>x!=='Not set').sort();out=[];if(k.length){let [y,m]=k[k.length-1].split('-').map(Number);const first=k[0];for(let i=0;i<12;i++){const q=y+'-'+pad(m);if(q<first&&i>=6)break;out.unshift([MON(new Date(y,m-1,15)),M.get(q)||0]);if(--m<1){m=12;y--}}}}
 else{const ord=g==='stage'?GROUPS.map(x=>x[1]):fd?.o;out=[...M];const at=k=>{const i=ord?ord.indexOf(k):-1;return i<0?999:i};out.sort((p,q)=>ord&&g!=='ally'?at(p[0])-at(q[0])||q[1]-p[1]:q[1]-p[1]||(p[0]<q[0]?-1:1))}
 return{rows:out.filter(x=>g==='month'||x[1]>0),tot,sample,n:R.length,ord:g==='stage'?GROUPS.map(x=>x[1]):fd?.o}}
const chFmt=(b,v)=>b.m==='cost'?'$'+Math.round(v).toLocaleString():fx(v,b.m==='thm'&&v<100?1:0);
const foldTo=(R,n)=>{if(R.length<=n)return R;const T=R.slice().sort((a,b)=>b[1]-a[1]);return[...T.slice(0,n-1),['Other',T.slice(n-1).reduce((s,x)=>s+x[1],0)]]};
function chartHTML(b){const D_=chData(b),what=CHM[b.m],by=b.ty==='col'?'month started':(chGroups().find(g=>g[0]===b.g)||['','group'])[1].toLowerCase(),title=b.h||(b.ty==='num'?what:`${what} by ${by}`),scope=b.fx?GROUPS.find(g=>g[0]===b.fx)[1]:'All audits',tag=D_.sample?'<span class="chip">Sample data</span>':'';
 const tip=(k,v)=>`tabindex="0" data-tipv="${esc(chFmt(b,v))}" data-tipk="${esc(k)}" aria-label="${esc(k)}: ${esc(chFmt(b,v))}"`;
 if(b.ty==='num')return`<div class="ch tile"><h4>${esc(title)}</h4><b class="fig">${esc(chFmt(b,D_.tot))}</b><p class="muted">${esc(scope)}${b.m==='n'?'':` · ${D_.n} audit${D_.n===1?'':'s'}`} ${tag}</p></div>`;
 let body='',R=D_.rows;if(!R.length)body='<p class="muted">Nothing to show yet. This fills in as audits are added on this iPad.</p>';
 else if(b.ty==='bar'){R=foldTo(R,8);const mx=Math.max(...R.map(x=>x[1]),0)||1;body=`<div class="cbar">${R.map(([k,v])=>`<div class="cr" ${tip(k,v)}><span class="ck">${esc(k)}</span><span class="ct"><i style="width:${Math.max(1,v/mx*100).toFixed(1)}%"></i></span><b>${esc(chFmt(b,v))}</b></div>`).join('')}</div>`}
 else if(b.ty==='col'){const mx=Math.max(...R.map(x=>x[1]),0)||1,hi=R.findIndex(x=>x[1]===mx);body=`<div class="ccol" style="--k:${R.length}">${R.map(([k,v],i)=>`<div class="cc" ${tip(k,v)}><span class="cv">${v>0&&(i===hi||i===R.length-1)?esc(chFmt(b,v)):''}</span><span class="cb"><i style="height:${v>0?Math.max(2,v/mx*100).toFixed(1):0}%"></i></span><span class="ck">${esc(k.split(' ')[0])}</span></div>`).join('')}</div>`}
 else{const names=D_.ord&&D_.ord.length<8?[...D_.ord,'Not set']:foldTo(R,6).map(x=>x[0]);R=foldTo(R,6);const s=R.reduce((q,x)=>q+x[1],0)||1,C=2*Math.PI*42;let at=0;const col=k=>k==='Other'?'var(--soft)':`var(--v${names.indexOf(k)+1})`;
  body=`<div class="cdon"><svg viewBox="0 0 120 120" role="img" aria-label="${esc(title)}">${R.map(([k,v])=>{const f=v/s,len=Math.max(.6,f*C-(R.length>1?2:0)),x=`<circle cx="60" cy="60" r="42" fill="none" stroke="${col(k)}" stroke-width="17" stroke-dasharray="${len.toFixed(2)} ${(C-len).toFixed(2)}" stroke-dashoffset="${(-at).toFixed(2)}" transform="rotate(-90 60 60)" ${tip(k,v)}/>`;at+=f*C;return x}).join('')}<text x="60" y="65" text-anchor="middle" class="ctot">${esc(chFmt(b,D_.rows.reduce((q,x)=>q+x[1],0)))}</text></svg><ul>${R.map(([k,v])=>`<li><i style="background:${col(k)}"></i><span>${esc(k)}</span><b>${esc(chFmt(b,v))}</b><small>${Math.round(v/s*100)}%</small></li>`).join('')}</ul></div>`}
 return`<div class="ch"><div class="chh"><h4>${esc(title)}</h4>${tag}</div><p class="muted">${esc(scope)}</p>${body}${D_.rows.length?`<details class="more cht"><summary>Show the numbers</summary><table><thead><tr><th>${esc(by[0].toUpperCase()+by.slice(1))}</th><th>${esc(what)}</th></tr></thead><tbody>${D_.rows.map(([k,v])=>`<tr><td>${esc(k)}</td><td>${esc(chFmt(b,v))}</td></tr>`).join('')}</tbody></table></details>`:''}</div>`}
function chTip(e){const m=e?.target?.closest?.('[data-tipk]');let t=$('#ltip');if(!m){if(t)t.hidden=true;return}if(!t){t=document.createElement('div');t.id='ltip';document.body.appendChild(t)}t.textContent='';const v=document.createElement('b');v.textContent=m.dataset.tipv;t.append(v,document.createTextNode(' '+m.dataset.tipk));t.hidden=false;const r=m.getBoundingClientRect();t.style.left=Math.max(8,Math.min(innerWidth-t.offsetWidth-8,r.left+r.width/2-t.offsetWidth/2))+'px';t.style.top=Math.max(8,r.top-t.offsetHeight-6)+'px'}
['pointerover','focusin'].forEach(t=>document.addEventListener(t,chTip));document.addEventListener('focusout',()=>chTip());addEventListener('scroll',()=>chTip(),{passive:true});
/* ---- putting a section, the home page and your own tabs together ---- */
function secBody(x,j,all,sIss){if(!x.items)return x.custom?CUSTOM[x.custom](j,all):`<div class="grid">${x.f.map(f=>fieldHTML(f,j,sIss)).join('')}</div>`;
 let o='',g='';const put=()=>{if(g)o+=`<div class="grid">${g}</div>`;g=''};x.items.forEach(it=>{if(it.c){put();o+=CUSTOM[x.custom](j,all)}else g+=it.b?blkHTML(it):fieldHTML(it.fd,j,sIss)});put();return o||(x.items.some(i=>i.c)?'':'<div class="grid"></div>')}
const tabsHTML=()=>LAY?.pages.length?`<nav class="ptabs" aria-label="Home tabs"><button type="button" data-ptab="" aria-current="${S.view==='page'?'false':'page'}">Home</button>${LAY.pages.map(p=>`<button type="button" data-ptab="${p.id}" aria-current="${S.view==='page'&&S.id===p.id?'page':'false'}">${esc(p.t)}</button>`).join('')}</nav>`:'';
const flowHTML=(L,PC)=>{let o='',g='';const put=()=>{if(g)o+=`<div class="grid hg">${g}</div>`;g=''};L.forEach(x=>{if(x.hide)return;if(x.b)g+=blkHTML(x);else{put();o+=PC[x.k]||''}});put();return o};
const homeT=(k,d)=>partT(k,d);
function pageView(){const p=LAY?.pages.find(x=>x.id===S.id);if(!p){S={view:'home',id:null,step:'job'};return home()}$('#app').innerHTML=`${tabsHTML()}<h1 class="pgh">${esc(p.t)}</h1>${p.items.length?flowHTML(p.items,{}):'<p class="muted">Nothing on this tab yet.</p>'}`;limFill()}
/* ---- the shared copy, and the editor itself (editor.js, owner only) ---- */
let LIVE=null,EDT=null;
function layIn(d,quiet){const L=d?layNorm(d):null,s=JSON.stringify(L);if(s===JSON.stringify(LIVE))return;LIVE=L;if(L)LS.set('lay',L);else try{localStorage.removeItem('mhiaudit.lay')}catch(e){}
 if(quiet){layUse(L);return}if(EDT?.on){EDT.live();return}clearTimeout(dt);layUse(L);if(onFront())render_();else if(S.view!=='admin')rerender();imgLoad()}
function render_(){const y=window.scrollY;band();tabbar();S.view==='page'?pageView():home();window.scrollTo?.(0,y)}
function editorOpen(tab){if(!isAdmin||!window.MHIEDIT)return brandDlg();EDT=EDT||window.MHIEDIT({$,$$,esc,num,has,toast,uid,isObj,isoDay,dayT,HOST,LS,kvPut,kvGet,okImg,IMGS,imgLoad,limFill,BSTEPS,BSTEP,BSEC,BFLD,HEADS,TAILS,MIDS,XID,IMID,HEXC,OWNT,CHT,CHM,CHG,HOMEP,HOMEHIDE,SCR,SCRN,PARTS,pieces,GROUPS,FONTS,DEFBRAND,ratio,inkOn,layNorm,layUse,layHide,layReq,secLock,noPlace,layImgs,chGroups,blkHTML,blkSize,szCls,fldCls,fieldHTML,CUSTOM,STEPS,seed,hydrateImgs,tabsHTML,migrate,render:()=>render(),band:()=>band(),
 get S(){return S},set S(v){S=v},get jobs(){return jobs},get brand(){return brand},get LIVE(){return LIVE},get db(){return dbh},goLive:L=>{LIVE=L;L?LS.set('lay',L):0}});posSave();EDT.open(tab)}

/* ================= validation ================= */
const isShown=(f,j)=>!f.show||f.show(j);
const isReq=(f,j)=>typeof f.req==='function'?f.req(j):!!f.req;
// an issue as it reads away from its own field: "Customer name: required"
const issText=i=>i.n?`${i.n}: ${/^(Required|Photo required|Not a )/.test(i.m)?i.m[0].toLowerCase()+i.m.slice(1):i.m}`:i.m;
// To fill in: needed and still blank. Error: a wrong value, or a blank on a step that somebody filled in part of and then moved past.
// Looking through a new audit never makes an error, so a step where nothing was entered stays to fill in.
const isBlankMsg=m=>!/^Required before continuing/.test(m)&&/required|^Enter |: enter |: pick a |^Add |^Answer |^List |signature|must accept|mark Pass|confirm what was installed|say what|say why|give the reason|explain|describe the work|pick a category|add a note for|needs floor area|pre-work photos|add a dryer vent kit|must be replaced$/i.test(m);
const STEPX={int:j=>Object.values(j.v.dims||{}).some(x=>Object.values(x||{}).some(has)),cst:j=>(j.v.apps||[]).length,pp:j=>Object.values(j.v.ppi||{}).some(has)||(j.p?.p_pp||[]).length,vent:j=>(j.v.fans||[]).length,scope:j=>(j.scope||[]).length,
 install:j=>(j.v.fans||[]).some(f=>has(f.post))||Object.values(j.v.ppf||{}).some(has)||Object.keys(j.eqs||{}).length||Object.values(j.eq||{}).some(e=>has(e?.serial))||has(j.qi?.tech)||has(j.v.post_co)||has(j.v.post_gas),
 costs:j=>(j.mi||[]).length||(j.anc||[]).length||has(j.v.anc),review:j=>Object.values(j.sig||{}).some(has)||Object.values(j.terms||{}).some(Boolean)||has(j.v.done)};
// something was entered on this step, beyond what the app fills in by itself
const worked=(j,sid)=>!!(STEPX[sid]?.(j)||(STEPS.find(s=>s.id===sid)?.secs||[]).some(x=>(x.f||[]).some(f=>f.t!=='calc'&&f.id!=='adate'&&!KEEP.includes(f.id)&&(f.t==='photo'?(j.p?.[f.id]||[]).length:has(j.v[f.id])))));
const opened=(j,sid)=>!!(j.touched?.[sid]||j.seen?.[sid]||j.step===sid);
function issues(j,opt={}){const out=issues0(j,opt),W={};out.forEach(i=>{if(i.f&&FSTEP[i.f])i.s=FSTEP[i.f];if(i.lv!=='err')return;i.b=isBlankMsg(i.m);i.k=!opened(j,i.s)?'left':i.b?(j.touched?.[i.s]&&(W[i.s]??=worked(j,i.s))?'error':'left'):'error'});return out}
const lowFirst=m=>/^(Required|Photo|Enter|Add|Answer|List|Customer|Program)/.test(m)?m[0].toLowerCase()+m.slice(1):m;
// how an issue reads beside its own field
const msgOf=i=>i.k==='error'&&i.b?`Skipped: ${lowFirst(i.m)}`:i.m;
const msgDiv=i=>`<div class="msg ${i.k==='left'?'left':i.lv}" data-m="${esc(i.m)}">${esc(msgOf(i))}</div>`;
// under a section: errors in full, what's only left folded away
const msgs=L=>{const a=L.filter(i=>i.k!=='left'),b=L.filter(i=>i.k==='left');return a.map(msgDiv).join('')+(b.length>2?`<details class="lefts"><summary>${b.length} to fill in here</summary>${b.map(msgDiv).join('')}</details>`:b.map(msgDiv).join(''))};
const nLeft=L=>L.filter(i=>i.k==='left').length,nErr=L=>L.filter(i=>i.k==='error').length;
const errsW=n=>`${n} error${n===1?'':'s'}`;
const countChips=(L,at='')=>{const l=nLeft(L),e=nErr(L);return`${e?`<button type="button" class="pill er" data-jump="error${at}">${errsW(e)}</button>`:''}${l?`<button type="button" class="pill lf" data-jump="left${at}">${l} to fill in</button>`:''}`};
function issues0(j,opt={}){const out=[];const push=(s,f,lv,m)=>out.push({s,f,lv,m});
 FIELDS.forEach(f=>{const push=(s,k,lv,m)=>out.push({s,f:k,lv,m,n:f.l});if(skipped(j,f.step)||!isShown(f,j)||f.t==='calc')return;const v=j.v[f.id];
  if(f.t==='photo'){const n=(j.p[f.id]||[]).length;if(isReq(f,j)&&n<(f.ph||1))push(f.step,f.id,'err',`Photo required (${n}/${f.ph||1})`);return}
  if(f.t==='multi'){if(f.own&&f.req&&!has(v))push(f.step,f.id,'err','Required');return}
  if(!has(v)){if(isReq(f,j))push(f.step,f.id,'err','Required');return}
  if(f.t==='num'){const n=num(v);if(!isFinite(n)){push(f.step,f.id,'err','Not a number');return}if((f.min!=null&&n<f.min)||(f.max!=null&&n>f.max)){push(f.step,f.id,'err',`Outside expected range ${f.min}–${f.max}${f.u?' '+f.u:''} — re-check the reading`);return}}
  if(f.chk){const r=f.chk(f.t==='num'?num(v):v,j);if(r)push(f.step,f.id,r[0],r[1])}});
 const v=j.v,o=outcome(j);
 if(o==='stop')push('arrive','','stop','Audit terminated for safety. Document, notify, and have the customer sign. No measures can be scoped.');
 if(o==='walk')push('walk','','stop',`Walk-away: measures are skipped. The customer still signs; the audit/walk-away fee applies${wtC(j)?', and combustion testing is paid':''}.`);
 if(o==='go'||wtC(j)){
  // CST appliances
  if(gasHome(j)){const apps=v.apps||[];if(!apps.length)push('cst','apps','err','Add each combustion appliance (furnace, water heater, others) with its CO reading');
   apps.forEach((a,i)=>{if(!a.type)push('cst','apps','err',`Appliance ${i+1}: pick a type`);else{const r=appRes(a);if(!has(a.co))push('cst','apps','err',`${a.type}: CO reading required`);else if(r&&r[0]==='bad')push('cst','apps','stop',`${a.type}: ${r[1]} — advise service by a qualified professional before work`);else if(r&&r[0]==='warn')push('cst','apps','err',`${a.type}: ${r[1]}`);if(a.vent!=='Direct vent'&&!a.sp)push('cst','apps','err',`${a.type}: spillage pass/fail required for non-direct-vent appliances`)}})}}
 if(o==='walk'){if(!wtC(j)&&(v.apps||[]).some(a=>has(a.co)))push('walk','walktest','info','Combustion readings are on this audit. If that testing was finished, tap it here so it is paid.');if(!wtB(j)&&has(v.cfm_pre))push('walk','walktest','info','A blower door reading is on this audit. Tap it here to keep it with the walk-away.')}
 if(o==='go'){
  if(/Atmospheric/.test(v.whvent||'')&&v.whloc!=='Other')push('mech','whvent','warn','Atmospheric water heater: prioritize removal in the scope (measures guide)');
  if(/Atmospheric/.test(v.hvent||''))push('mech','hvent','warn','Atmospheric furnace: prioritize removal in the scope');
  // pressure pan
  const pi=Object.values(v.ppi||{}).filter(has);if(!pi.length)push('pp','ppi','err','Enter at least the registers you tested (blank = no register at that position)');
  if(ppMax(j,'ppi')>=3&&!(j.p.p_pp||[]).length)push('pp','p_pp','err','Photo of test setup required when any register is ≥ 3 Pa (RCM-26.4.5)');
  Object.entries(v.ppi||{}).forEach(([k,x])=>{const n=num(x);if(has(x)&&(!isFinite(n)||n<0||n>50))push('pp','ppi',`err`,`Register ${k}: ${x} isn't a plausible pan reading (0–50 Pa)`)});
  // ventilation
  if(!(v.fans||[]).length)push('vent','fans','err','Add every bath and kitchen fan (or the room with none, measured 0)');
  (v.fans||[]).forEach((f,i)=>{if(!has(f.cfm))push('vent','fans','err',`${f.loc||'Fan '+(i+1)}: enter measured CFM (0 if none or not measurable)`)});
  if(!vent(j))push('vent','','err','62.2 result needs floor area, bedrooms, weather station and pre CFM50');
  scopeRules(PJ(j),push);
  extraRules(j,push);
 }
 costRules(j,push);
 // signatures: at completion (final phase) and for walk-aways / safety stops
 if(phaseOf(j)==='final'||o!=='go'){const t=j.terms||{};
  if(!j.sig?.cust)push('review','sig','err','Customer signature');else if(!t.cust)push('review','sig','err','Customer must accept the Terms & Conditions');
  if(!j.sig?.ally)push('review','sig','err','Program Ally signature');else if(!t.ally)push('review','sig','err','Program Ally must accept the Program Ally Agreement');
  if(/Secondary/.test(j.v.ally2role||'')&&o==='go'){if(!j.sig?.ally2)push('review','sig','err','Secondary Program Ally signature');else if(!t.ally2)push('review','sig','err','Secondary Program Ally must accept the Program Ally Agreement')}}
 return out}
function extraRules(j,push){const v=j.v,fin=phaseOf(j)==='final';
 // DIMs kit
 if(v.kit==='Yes')D.DIMS.forEach(([k,l,b0])=>{const x=(v.dims||{})[k]||{};const b=has(x.b)?num(x.b):b0,i=num(x.i);if(!(b>0))return;if(!has(x.i))push('int','dims','err',`${l}: enter how many were installed`);else if(i>b)push('int','dims','err',`${l}: installed (${i}) is more than in the bundle (${b})`);else if(i<b&&!x.r)push('int','dims','err',`${l}: pick a reason ${b-i} weren't installed`);else if(x.r==='Other (note)'&&!has(x.n))push('int','dims','err',`${l}: add a note for "Other"`)});
 // proposed equipment on the reservation
 if(!fin&&(!j.resAt||j.revising))EQL(j).forEach(([l,E])=>{if(!(num(l.q)>0))return;const e=(j.eqp||{})[l.code]||{};E[2].filter(k=>k!=='serial'&&!(k==='es'&&E[1]==='Furnace')).forEach(k=>{const [lab,t,mn]=D.EQF[k];if(!has(e[k]))push('scope','eqp','err',`Proposed ${E[1].toLowerCase()}: ${lab} required`);else if(t==='num'&&num(e[k])<mn)push('scope','eqp','err',`Proposed ${E[1].toLowerCase()}: ${lab} ${e[k]} is below the program minimum ${mn}`)});eqLibCheck(E[1],e,push,'scope','eqp',`Proposed ${E[1].toLowerCase()}: `)});
 // QA flags (warnings for reviewers)
 qaFlags(j).forEach(m=>push('review','qa','warn','QA flag: '+m));
 // non-direct-vent appliance needs worst-case CAZ (fields handle required); final-phase test-out
 if(!fin)return;
 if(!has(v.cfm_post))push('install','cfm_post','err','Final CFM50 is required at test-out');
 const pi=Object.entries(v.ppi||{}).filter(([,x])=>has(x));pi.forEach(([k,x])=>{if(num(x)>=3&&!has((v.ppf||{})[k]))push('install','ppf','err',`Register ${k}: final reading required (initial was ${x} Pa)`)});
 if(ppMax(j,'ppf')>=3&&!has(v.ppfnote)&&!(has(v.ppnote)&&stIdx(j)>=3))push('install','ppfnote','err','A final reading is still 3 Pa or more: say why');
 if(j.early)push('install','early','warn','Final readings were typed before the work: check each one at test-out');
 (v.fans||[]).forEach((f,i)=>{if(!has(f.post))push('install','fanpost','err',`${f.loc||'Fan'} ${i+1}: airflow after the work is required (0 if it can't be measured)`)});
 // equipment: confirm against the reservation
 EQL(j).forEach(([l,E])=>{const code=l.code,hp=hasEqp(j,code),st=eqSt(j,code);
  if(hp&&!l.ni&&!st){push('install','eq','err',`${E[1]}: confirm what was installed — same as reservation, different, or not installed`);return}
  if(l.ni||!(num(l.qf)>0))return;const e=eqEff(j,code),p=(j.eqp||{})[code]||{};
  E[2].forEach(k=>{const [lab,t,mn,mx]=D.EQF[k];const optional=(k==='serial'&&st!=='same')||(k==='es'&&E[1]==='Furnace');if(!has(e[k])){if(!optional)push('install','eq','err',`${E[1]}: ${lab} required${k==='serial'&&st==='same'?' (proves the reserved unit was installed)':''}`);return}if(t==='num'){const n=num(e[k]);if(!isFinite(n))push('install','eq','err',`${E[1]}: ${lab} must be a number`);else if(n<mn)push('install','eq','err',`${E[1]}: ${lab} ${n} is below the program minimum ${mn}`);else if(mx&&n>mx)push('install','eq','err',`${E[1]}: ${lab} ${n} looks wrong — re-check`)}});
  if(hp&&st==='diff'){if(!has(((j.eq||{})[code]||{})._why))push('install','eq','err',`${E[1]}: say what's different from the reservation and why`);if(E[2].filter(k=>k!=='serial').every(k=>String(e[k]??'')===String(p[k]??'')))push('install','eq','err',`${E[1]}: nothing differs from the reservation — choose "Installed as proposed"`)}
  if(st!=='same')eqLibCheck(E[1],e,push,'install','eq',`${E[1]}: `);
  if(!(j.p['eq_'+code]||[]).length)push('install','eq','err',`${E[1]}: nameplate / label photo of the installed unit required`)});
 // post-work combustion retest (RCM-26.4.2)
 if(gasHome(j)){if(!has(v.post_co))push('install','post_co','err','Post-work ambient CO is required');else if(num(v.post_co)>=70)push('install','post_co','stop','Post-work ambient CO ≥ 70 ppm: terminate, evacuate, call emergency services');else if(num(v.post_co)>=9)push('install','post_co','warn','Post-work ambient CO is elevated — advise and investigate');
  if(!has(v.post_gas))push('install','post_gas','err','Post-work gas leak check is required');else if(v.post_gas==='Leak found')push('install','post_gas','stop','Gas leak found at test-out: stop, evacuate, call Ameren from outside');
  (v.apps||[]).forEach(a=>{if(!a.type)return;if(!has(a.pco))push('install','postcst','err',`${a.type}: post-work CO required`);else{const r=appRes({type:a.type,vent:a.vent,sp:a.psp,co:a.pco,o2:a.po2});if(r&&r[0]==='bad')push('install','postcst','stop',`${a.type} after work: ${r[1]} — must be corrected before the job closes`);else if(r&&r[0]==='warn')push('install','postcst','err',`${a.type}: ${r[1]}`)}if(a.vent!=='Direct vent'&&!a.psp)push('install','postcst','err',`${a.type}: post-work spillage pass/fail required`)});
  if((v.apps||[]).some(a=>a.vent&&a.vent!=='Direct vent')&&!has(v.caz_post))push('install','caz_post','err','Post-work worst-case CAZ depressurization (Pa) is required')}
 // quality install
 if(qiNeeded(j)){const q=j.qi||{},R=q.rows||{};if(!has(q.tech))push('install','qi','err','HVAC test technician name is required');
  qiRows(j).forEach(row=>{const k=row[1]+'_'+row[0],x=R[k]||{};const lab=row[2];if(!x.pf)push('install','qi','err',`${lab}: mark Pass, Fail or N/A`);else if(x.pf==='Pass'&&!has(x.t))push('install','qi','err',`${lab}: enter the test reading`);else if(x.pf==='Fail')push('install','qi','err',`${lab} failed — correct and retest before submitting`)});
  if(!(j.p.p_qi||[]).length)push('install','qi','err','Photo of test instrument readings required')}
}
function costRules(j,push){const v=j.v;
 (j.mi||[]).forEach((t,i)=>{const n=`Trip ${i+1}`;if(!has(t.date))push('costs','mi','err',`${n}: date required`);if(!(num(t.miles)>0))push('costs','mi','err',`${n}: one-way miles required`);else if(num(t.miles)>400)push('costs','mi','warn',`${n}: ${t.miles} miles one way — check`);if(!(num(t.ppl)>=1))push('costs','mi','err',`${n}: number of people required`);if(!(num(t.trips)>=1))push('costs','mi','err',`${n}: number of trips required`);if(!has(t.note))push('costs','mi','err',`${n}: from / to or purpose required`)});
 if(phaseOf(j)==='final'||outcome(j)!=='go'){if(!has(v.anc))push('costs','anc','err','Answer whether the customer is paying for anything outside the program');
  else if(v.anc==='Yes'){const A=(j.anc||[]).filter(a=>has(a.desc)||has(a.cost));if(!A.length)push('costs','anc','err','List each customer-paid item and its cost');A.forEach((a,i)=>{if(!has(a.desc))push('costs','anc','err',`Item ${i+1}: description required`);if(!(num(a.cost)>=0)||!has(a.cost))push('costs','anc','err',`Item ${i+1}: cost required`)});if(!j.sig?.anc)push('costs','anc','err','Customer signature acknowledging ancillary costs')}}
}
function scopeRules(j,push){const v=j.v,L=j.scope||[],has_=c=>L.some(l=>l.code===c&&num(l.q)>0),any=re=>L.some(l=>re.test(l.code)&&num(l.q)>0);
 const ppHi=ppMax(j,'ppi')>=3;
 if(!has_('EE-AS'))push('scope','EE-AS','err','Air sealing is required on every MHI house');
 const as=L.find(l=>l.code==='EE-AS');if(as&&num(as.q)>0&&num(as.q)<200)push('scope','EE-AS','warn','Estimated reduction under 200 CFM50 needs program permission');
 if(as&&num(as.q)>num(v.cfm_pre)*.7)push('scope','EE-AS','warn','Estimated reduction is over 70% of pre CFM50 — check');
 if(any(/^RCM-(DPKG|DRUN|PLEN|XOVER)$/)&&!ppHi)push('scope','RCM-DPKG','err','Duct sealing needs a register ≥ 3 Pa on the pressure pan');
 if(any(/^RCM-(DPKG|DRUN|PLEN|XOVER)$/)&&!has_('EE-AS'))push('scope','RCM-DPKG','err','Duct sealing must be paired with air sealing');
 if(ppHi&&!any(/^RCM-(DPKG|DRUN|PLEN|XOVER)$/))push('scope','RCM-DPKG','warn','A register is ≥ 3 Pa but no duct sealing is scoped');
 if(has_('RCM-XOVER')&&sectionsN(j)<2)push('scope','RCM-XOVER','err','Crossover ducts are for double-wide or larger homes only');
 const att=L.find(l=>/^EE-ATT/.test(l.code)&&num(l.q)>0);
 if(att){const R=num(v.attR);if(R>30)push('scope',att.code,'err',`Existing attic R-${R} is above R-30 — not eligible`);
  const want=R<=11?'EE-ATT11':R<=19?'EE-ATT19':'EE-ATT30';if(isFinite(R)&&att.code!==want)push('scope',att.code,'err',`Existing R-${R} prices as ${MC[want].name.replace('Attic insulation, ','')} — pick that line`);
  if(num(att.q)>num(v.area)*1.15)push('scope',att.code,'warn','Attic sq ft is more than 115% of floor area')}
 const b=L.find(l=>l.code==='EE-BELLY'&&num(l.q)>0);
 if(b){if(num(v.bellyR)>=30&&/Excellent|Good/.test(v.belly||''))push('scope','EE-BELLY','err','Belly is ≥ R-30 and in good condition — not eligible');if(num(b.q)>num(v.area)*1.15)push('scope','EE-BELLY','warn','Belly sq ft is more than 115% of floor area')}
 if(any(/^EE-FAN/)&&!vent(j))push('scope','EE-FAN','err','Exhaust fans need the 62.2 calculation first');
 const vr=vent(j);if(vr&&vr.qf>15&&!any(/^EE-FAN|^RCM-VENT/))push('scope','EE-FAN','warn',`62.2 needs ${fx(vr.qf)} CFM mechanical ventilation — no fan scoped`);
 if(any(/^HVAC-(F|HP)/)&&!any(/^(EE|RCM)-/))push('scope','HVAC','err','No HVAC-only projects: scope building-envelope measures first');
 if(any(/^HVAC-F/)){const age=new Date().getFullYear()-num(v.hyear);if(!(age>=18)&&v.hworks!=='No')push('scope','HVAC-F','err',`Furnace is ${fx(age)} years old and working — needs ≥ 18 years (or inoperable with repair > $1,000)`)}
 if(has_('HVAC-HPWH')&&v.whfuel!=='Electric'&&!/propane/i.test(v.service||''))push('scope','HVAC-HPWH','err','HPWH must replace an electric water heater (or propane in electrification)');
 if(has_('HVAC-TSTAT')&&v.tstat==='Smart')push('scope','HVAC-TSTAT','err','Home already has a smart thermostat');
 if(has_('HVAC-TSTAT')&&v.wifi!=='Yes')push('scope','HVAC-TSTAT','warn','No Wi-Fi in the home — smart thermostat may not qualify');
 if(v.whhud==='No'&&v.whfuel&&!has_('RCM-NONHUD'))push('scope','RCM-NONHUD','err','Non-HUD water heater must be replaced');
 if((v.hs_co==='Yes'||v.hs_smoke==='Yes')&&!has_('HS-COMBO'))push('scope','HS-COMBO','warn','Missing alarm — add a smoke/CO combo (2027 goal: every project)');
 if(/Inside|Not vented/.test(v.dryerterm||'')&&!has_('HS-DRYER'))push('scope','HS-DRYER','err','Dryer vents into the skirting — add a dryer vent kit');
 if(v.whdoor==='Damaged / missing'&&!has_('RCM-WHDOOR'))push('scope','RCM-WHDOOR','warn','Closet door is damaged — consider the water heater closet door');
 if(/no vapor|Partial/i.test((v.found||'')+(v.vb||''))&&v.vb!=='Complete'&&!has_('RCM-VB'))push('scope','RCM-VB','warn','Open soil under the home — ground vapor barrier expected');
 const pl=L.find(l=>l.code==='HS-PLUMB');if(pl&&num(pl.q)>500)push('scope','HS-PLUMB','err','Emergency plumbing is capped at $500');
 if(has_('HS-LABOR')&&!(j.p.p_labor||[]).length)push('scope','HS-LABOR','err','Hourly belly/duct repair needs pre-work photos');
 L.forEach(l=>{if(!MC[l.code]?.custom)return;if(String(l.desc||'').trim().length<10)push('scope','CUSTOM','err','Custom measure: describe the work (10+ characters)');if(!l.cat)push('scope','CUSTOM','err','Custom measure: pick a category');if(!(num(l.price)>0))push('scope','CUSTOM','err','Custom measure: enter a unit price');if((num(l.kwh)||num(l.thm))&&String(l.src||'').trim().length<3)push('scope','CUSTOM','warn','Custom measure: savings entered without a source (TRM section, calc or model)');push('scope','CUSTOM','info','Custom measures go to program review before payment and get a program code if approved')});
 const fin=j._ph==='final';
 L.forEach(l=>{if(l._ni){if(!has(l.nr))push('scope',l.code,'err',`${lineName(l)}: give the reason it wasn't installed`);return}
  if(!(num(l.q)>0)){push('scope',l.code,'err',fin?`${lineName(l)}: enter the installed quantity, or mark it not installed`:`${lineName(l)}: enter a quantity`);return}
  if(fin&&!l.add&&l.code!=='EE-AS'&&num(l.qp)>0&&!MC[l.code]?.max){const d=(num(l.q)-num(l.qp))/num(l.qp);if(Math.abs(d)>.1&&!has(l.cr))push('scope',l.code,'err',`${lineName(l)}: installed ${l.q} vs planned ${l.qp} (${d>0?'+':''}${fx(d*100,0)}%) — explain the change`)}
  if(fin&&l.add&&!has(l.cr))push('scope',l.code,'err',`${lineName(l)}: added at install — explain why it wasn't on the reservation`)});
}
const stepIssues=(j,sid,all)=>(all||issues(j)).filter(i=>i.s===sid);
const secsOf=L=>{const b=new Set(L.filter(i=>i.k==='error').map(i=>i.s)),o=new Set(L.filter(i=>i.k==='left'&&!b.has(i.s)).map(i=>i.s));return{sfix:b.size,sopen:o.size}};
const secN=n=>`${n} section${n===1?'':'s'}`;
const secFix=p=>`${secN(p.sfix)} to fix`,secOpen=p=>`${secN(p.sopen)} incomplete`;
const secAll=p=>[p.sfix?secFix(p):'',p.sopen?(p.sfix?`${p.sopen} incomplete`:secOpen(p)):''].filter(Boolean).join(', ');
const secDo=p=>[p.sfix?`fix ${secN(p.sfix)}`:'',p.sopen?`finish ${p.sfix?`${p.sopen} more`:secN(p.sopen)}`:''].filter(Boolean).join(' and ');
const secPills=(id,p)=>`${p.sfix?`<button type="button" class="pill er" data-open="${esc(id)}" data-at="error">${secFix(p)}</button>`:''}${p.sopen?`<button type="button" class="pill lf" data-open="${esc(id)}" data-at="left">${secOpen(p)}</button>`:''}`;
const boxN=n=>`${n} box${n===1?'':'es'}`;
// for one section that was opened for detail
const boxW=L=>{const e=nErr(L),l=nLeft(L);return[e?`${boxN(e)} to fix`:'',l?`${e?l:boxN(l)} to fill in`:''].filter(Boolean).join(', ')};
const progress=j=>{const all=issues(j);const req=SID.filter(s=>!skipped(j,s));const vis=!j.sample&&!j.resAt&&j.seen;const done=req.filter(s=>(!vis||opened(j,s))&&!all.some(i=>i.s===s&&(i.lv==='err')));return{all,pct:Math.round(done.length/req.length*100),left:nLeft(all),wrong:nErr(all),...secsOf(all),errs:all.filter(i=>i.lv==='err').length,warns:all.filter(i=>i.lv==='warn').length}};

/* ================= sample data ================= */
function seed(){const y=new Date().getFullYear();
 const a={id:'sample-a',sample:1,status:'Draft',created:Date.now()-864e5,step:'pp',v:{pid:'AMIL0001234567',adate:today(),service:'Ameren gas & electric',tier:'Tier 1',cname:'Sample Customer A',phone:'217-555-0142',addr:'14 Maple Ct, Lot 22',city:'Quincy',zip:'62301',county:'Adams',ally:D.ALLIES[8]||D.ALLIES[0],auditor:'Sample Auditor',bpi:'S. Auditor · 5000001',amb_co:'2',lel:'0',leak:'No',walk:[],sections:'Single-wide',year:'1978',era:'Post-HUD',found:'Piers, ground (no vapor barrier)',skirt:'20',roof:'Bowed (metal)',roofcond:'Fair',roofvent:'No',extwater:'No',dryerterm:'Inside the skirting / crawl',area:'980',beds:'2',stories:'1',wx:'Quincy',hs_ext:'Yes',hs_co:'Yes',hs_smoke:'No',hs_pest:'No',hs_sewage:'No',hs_ceiling:'No',hs_window:'No',hs_exhaust:'Yes',hs_asb:'No',moist:'No',mold:'None',tstat:'Manual',wifi:'Yes',kit:'Yes',heat:'Natural gas furnace',hvent:'Direct vent (sealed)',hyear:'2001',hinput:'70000',afue:'80',hworks:'Yes',cool:'Central AC',cyear:'2004',seer:'10',ccap:'24000',whfuel:'Natural gas',whvent:'Direct vent (sealed)',whhud:'Yes',whloc:'Exterior closet',whdoor:'Damaged / missing',whyear:'2009',range:'Electric',unvented:'No',belly:'Poor',bellyR:'6',bellyfall:'Yes',bpest:'No',standing:'No',vb:'None',attacc:'Yes',atttype:'Blown fiberglass',attin:'3',attR:'8',attcav:'6',gastest:'Yes',flex:'No',clear:'Yes',apps:[{type:'Central furnace',vent:'Direct vent',sp:'',co:'18',o2:'8.5'},{type:'Water heater',vent:'Direct vent',sp:'',co:'40',o2:'11'}],cfm_pre:'2650',pa_pre:'50',tout:'34',ppi:{'-3':'1.5','-2':'2','-1':'4.5','+1':'2.2','+2':'3.4','+3':'1'},ppf:{},fans:[{loc:'Bath',cfm:'0',win:true},{loc:'Kitchen',cfm:'45',win:false}]},p:{},sig:{},
  scope:[{code:'FEE-CST',q:1},{code:'FEE-INF',q:1},{code:'EE-AS',q:850},{code:'EE-BELLY',q:980},{code:'RCM-DPKG',q:1},{code:'RCM-VB',q:980},{code:'HS-DRYER',q:1},{code:'CUSTOM',q:16,desc:'Replace rotted subfloor at tub drain before belly blow',cat:'HS',unit:'sq ft',price:'12',kwh:'',thm:'',src:''}]};
 const b={id:'sample-b',sample:1,asLk:{mode:'tier',b1:500,b2:1000,t1:.95,t2:1.9,t3:2.35,m2:2.35},status:'Reservation Request Approved',resOkAt:addDays(today(),-17),phase:'final',resAt:addDays(today(),-18),resPy:'PY2026',created:Date.now()-20*864e5,step:'review',v:{pid:'AMIL0007654321',adate:addDays(today(),-20),service:'Ameren electric only (electric resistance heat)',tier:'Tier 2',cname:'Sample Customer B',phone:'217-555-0188',addr:'301 Prairie Ln',city:'Decatur',zip:'62521',county:'Macon',ally:D.ALLIES[7]||D.ALLIES[0],auditor:'Sample Auditor',bpi:'S. Auditor · 5000001',amb_co:'0',lel:'0',leak:'No',walk:[],sections:'Double-wide',year:'1994',era:'Post-HUD',found:'Piers on slab (complete)',skirt:'5',roof:'Pitched (shingles)',roofcond:'Good',roofvent:'Yes',extwater:'No',dryerterm:'Outside the skirting',area:'1450',beds:'3',stories:'1',wx:'Decatur',hs_ext:'No',hs_co:'No',hs_smoke:'No',hs_pest:'No',hs_sewage:'No',hs_ceiling:'No',hs_window:'No',hs_exhaust:'No',hs_asb:'No',moist:'No',mold:'None',tstat:'Programmable',wifi:'Yes',kit:'Yes',heat:'Electric furnace',hyear:'1994',hworks:'Yes',cool:'Central AC',cyear:'2006',seer:'10',ccap:'30000',whfuel:'Electric',whhud:'Yes',whloc:'Interior closet',whyear:'2012',range:'Electric',unvented:'No',belly:'Fair',bellyR:'11',bellyfall:'No',bpest:'No',standing:'No',vb:'Complete',attacc:'Yes',atttype:'Blown fiberglass',attin:'5',attR:'13',attcav:'8',cfm_pre:'3400',pa_pre:'50',tout:'48',cfm_mid:'2700',cfm_post:'2280',ppi:{'-2':'2.4','-1':'3.6','+1':'2','+2':'3.1','+3':'2.6','+4':'1.5'},ppf:{'-2':'0.6','-1':'1.1','+1':'0.5','+2':'0.9','+3':'0.7','+4':'0.4'},fans:[{loc:'Bath',cfm:'20',win:false,post:'62'},{loc:'Bath',cfm:'0',win:true,post:'55'},{loc:'Kitchen',cfm:'60',win:false,post:'60'}],anc:'No',dims:{led:{b:12,i:12},kaer:{b:1,i:1},baer:{b:1,i:1},tsv:{b:1,i:0,r:'Customer did not need it'},shower:{b:1,i:1},aps:{b:1,i:1}}},p:{},sig:{cust:'',ally:''},
  scope:[{code:'FEE-INF',q:1,qf:1},{code:'EE-AS',q:1120,qf:1120},{code:'EE-BELLY',q:1450,qf:1380},{code:'EE-ATT19',q:1450,qf:1450},{code:'RCM-DPKG',q:1,qf:1},{code:'RCM-XOVER',q:1,qf:1},{code:'EE-FANL',q:1,qf:1},{code:'HVAC-HP25',q:1,qf:1},{code:'HVAC-REFR',q:1,qf:1},{code:'HVAC-HPWH',q:1,qf:0,ni:1,nr:'Customer declined'}],
  eq:{'HVAC-HP25':{mfr:'Sample HVAC Co',model:'SHP-24',ahri:'000000001',es:'ES-0001',serial:'',seer:'15.2',hspf:'8.1',caph:'23400',capc:'24000'},'EE-FANL':{mfr:'Sample Fans',model:'SF-80',es:'ES-0002'}},
  qi:{tech:'Sample Technician',strip:'No',rows:{}},mi:[{al:'P',date:addDays(today(),-3),miles:'62',ppl:'2',trips:'1',note:'Shop to Decatur, install day'}],
  qci:{date:today(),inspector:'Sample QC Inspector',type:'Final',present:'Yes',cfm:'2390',ppq:{'-1':'1.4','+2':'1.0'},amb:'0',m:{'EE-AS':{res:'Pass',vq:'1120'},'EE-BELLY':{res:'Fail',vq:'1450',note:'Two access cuts at the hitch end not taped'},'RCM-XOVER':{res:'Pass',vq:'1'}},docs:{},sat:'5'}};
 b.eqp={'HVAC-HP25':{mfr:'Sample HVAC Co',model:'SHP-24',ahri:'000000001',es:'ES-0001',seer:'15.2',hspf:'8.1',caph:'23400',capc:'24000'},'EE-FANL':{mfr:'Sample Fans',model:'SF-80L',es:'ES-0002'},'HVAC-HPWH':{mfr:'Sample WH Co',model:'HP-50',es:'ES-0003',uef:'3.75'}};
 b.eqs={'HVAC-HP25':'same','EE-FANL':'diff','HVAC-HPWH':'ni'};b.eq['HVAC-HP25'].serial='SN-0000123';b.eq['EE-FANL']={mfr:'Sample Fans',model:'SF-80',es:'ES-0004',_why:'SF-80L back-ordered; supplier sent the SF-80 (ENERGY STAR)'};
 const r1=b.scope.map(l=>({code:l.code,q:l.code==='EE-BELLY'?1500:l.q}));b.rr=[{rev:1,at:addDays(today(),-22)+'T15:00:00Z',why:'',py:'PY2026',asLk:{...b.asLk},cfm_pre:'3400',scope:r1.filter(l=>l.code!=='HVAC-HPWH'),eqp:{'HVAC-HP25':{...b.eqp['HVAC-HP25'],model:'SHP-30',caph:'28800',capc:'30000'},'EE-FANL':{...b.eqp['EE-FANL']}}},
  {rev:2,at:addDays(today(),-18)+'T14:00:00Z',why:'Customer added the heat pump water heater; heat pump model changed after load check; belly area re-measured',py:'PY2026',asLk:{...b.asLk},cfm_pre:'3400',scope:b.scope.map(l=>({code:l.code,q:l.q})),eqp:JSON.parse(JSON.stringify(b.eqp))}];
 D.QI.hp.forEach(([id,,u,ck])=>{const r={cv:'230',ca:'12',fv:'230',fa:'1.2',ahv:'230',aha:'4',ccfm:'800',ctesp:'0.5',hcfm:'800',htesp:'0.5'}[id];const t={cv:'228',ca:'10.8',fv:'229',fa:'1.1',ahv:'231',aha:'3.6',ccfm:'770',ctesp:'0.42',hcfm:'780',htesp:'0.44'}[id];b.qi.rows[id+'_hp']={r,t,pf:'Pass'}});
 // Sample C: a finished job, ready to submit the incentive request (0 errors) — for demos
 const c=JSON.parse(JSON.stringify(b));Object.assign(c,{id:'sample-c',status:'Reservation Request Approved',created:Date.now()-25*864e5,step:'review',resAt:addDays(today(),-21),resOkAt:addDays(today(),-19)});
 Object.assign(c.v,{pid:'AMIL0000000003',cname:'Sample Customer C',phone:'217-555-0123',addr:'88 Willow Bend',city:'Springfield',zip:'62707',county:'Sangamon',wx:'Springfield',adate:addDays(today(),-25),cfm_post:'2240',done:addDays(today(),-1),
  ventnote:'Installed an ENERGY STAR continuous exhaust fan in the hall bath (measured 62 CFM) to cover the 62.2 whole-house requirement; kitchen and second bath fans measured and left in place.',finalnote:'Smooth job. Customer shown the new thermostat and heat pump controls.'});
 c.scope=c.scope.filter(l=>l.code!=='HVAC-HPWH');c.scope.forEach(l=>{if(l.code==='EE-BELLY'){l.q=1450;l.qf=1420}});
 c.eqp={'HVAC-HP25':{...b.eqp['HVAC-HP25']},'EE-FANL':{mfr:'Sample Fans',model:'SF-80L',es:'ES-0002'}};c.eqs={'HVAC-HP25':'same','EE-FANL':'same'};
 c.eq={'HVAC-HP25':{serial:'SN-0000456'},'EE-FANL':{}};
 c.rr=[{rev:1,at:addDays(today(),-21)+'T15:00:00Z',why:'',py:'PY2026',asLk:{...b.asLk},cfm_pre:c.v.cfm_pre,scope:c.scope.map(l=>({code:l.code,q:l.q,al:l.al})),eqp:JSON.parse(JSON.stringify(c.eqp))}];
 c.mi=[{al:'P',date:addDays(today(),-2),miles:'48',ppl:'2',trips:'2',note:'Shop to Springfield — install day and test-out'}];c.anc=[];
 const at=addDays(today(),-1)+'T16:30:00Z';c.terms={cust:{v:(window.TERMS||{}).version||'',at},ally:{v:(window.TERMS||{}).version||'',at}};c.sig={cust:sampleSig('Sample Customer C'),ally:sampleSig('J. Sample (Ally)')};
 const ph={p_front:1,p_plate:1,p_roof:2,p_furn:1,p_cool:1,p_wh:1,p_belly:3,p_attic:1,p_bd:1,p_pp:1,p_pppost:1,p_qi:1,'eq_HVAC-HP25':1,'eq_EE-FANL':1};c.p={};Object.entries(ph).forEach(([k,n])=>{c.p[k]=[...Array(n)].map((_,i)=>`sample:${k}:${i}`)});
 delete c.qci;
 return [a,b,c]}

/* ================= demo homes: made-up audits that open at any stage, away from everyone's own ================= */
// Each home is one audit on Home. Opening a checkpoint puts a fresh copy of that audit at that stage, and touches nothing else.
const DMN=['Finish the audit','Reservation request sent','Approved, work can start','Work done, final numbers','Incentive request sent','Paid and closed'];
const DMW=['Record the walk-away','First submission sent','Approved, ready to send again','Second submission sent','Paid and closed'];
const DEMO={
 p:{t:'A gas home that goes ahead',s:'Envelope work and a new furnace.',cps:DMN},
 e:{t:'An all-electric home that goes ahead',s:'Envelope work, a heat pump and a heat pump water heater.',cps:DMN},
 w:{t:'A walk-away that can come back',s:'The gas is off, so nothing can be tested today.',cps:DMW},
 x:{t:'A walk-away after testing',s:'The combustion and blower door tests were done, then the job had to stop.',cps:DMW}};
const DMV=2,dmGo=k=>k==='p'||k==='e'; // DMV goes up when the made-up homes change, so an older one already open says so
const dmId=k=>'demo-'+k,dmOf=j=>j&&j.demo&&DEMO[j.demo]?j.demo:'';
// the stage a demo home is at now, also after it was moved along by hand
const dmAt=j=>{const i=stIdx(j);if(outcome(j)!=='go')return i>=8?4:i>=3?3:i;return i>=8?5:i>=3?4:phaseOf(j)==='final'?3:i};
const dmTot=j=>PJ(j).scope.reduce((s,l)=>s+lineTotal(j,l),0),dmFee=j=>`${wtC(j)?'The audit fee and the combustion testing':'The audit fee only'}, ${money(dmTot(j))}.`;
// four plain answers for each checkpoint: filled in, sent, what happens next, paid
const DMF={
 p:[['Almost all of the audit. A few boxes are left to finish here.','Nothing yet.','The ally finishes the audit and sends the reservation request.','Nothing yet.'],
  ['The whole audit and the plan: measures, planned amounts, prices and proposed equipment.','The reservation request. It is the first of two submissions.','The program reviews the plan. The ally waits and does not start the work.','Nothing yet.'],
  ['Nothing new.','Nothing new.','The plan is approved and the money is set aside. The ally does the work.','Nothing yet.'],
  ['What was really installed, the readings after the work, serial numbers and photos.','Nothing new until the customer signs.','The ally sends the incentive request. The app shows every change from the reservation.','Nothing yet. The amount now follows what was installed.'],
  ['Nothing. The audit is locked.','The incentive request. It is the second and last submission.','The program checks the finished work and the paperwork.','Nothing yet.'],
  ['Nothing. The audit is locked.','Nothing new.','The job is closed. The finished report is ready.','work']],
 w:[['Arrival readings, the reason, a photo and who was told. Every measure section is skipped.','Nothing until the customer signs.','The ally sends the walk-away.','Nothing yet.'],
  ['Nothing new.','The walk-away, with its reason. It has no measures.','The program reviews it. There is no work to wait for.','Nothing yet.'],
  ['Nothing new.','The same walk-away goes in once more.','The ally sends the second submission.','Nothing yet.'],
  ['Nothing. The audit is locked.','The second and last submission.','The program checks the paperwork.','Nothing yet.'],
  ['Nothing. The audit is locked.','Nothing new.','The job is closed.','fee']],
 x:[['Arrival readings, the combustion and blower door tests, the reason, a photo and who was told.','Nothing until the customer signs.','The ally sends the walk-away with the test readings.','Nothing yet.'],
  ['Nothing new.','The walk-away, with its reason and the combustion testing. It has no measures.','The program reviews it. There is no work to wait for.','Nothing yet.'],
  ['Nothing new.','The same walk-away goes in once more.','The ally sends the second submission.','Nothing yet.'],
  ['Nothing. The audit is locked.','The second and last submission.','The program checks the paperwork.','Nothing yet.'],
  ['Nothing. The audit is locked.','Nothing new.','The job is closed. The blower door readings stay on record, with no payment for them.','fee']]};
let dmShow=true; // the four answers stay folded once someone folds them
const DMQ=['Filled in','Sent in','What happens next','Paid'];
const dmFacts=(k,n,j)=>(DMF[dmGo(k)?'p':k][n]||[]).map(x=>x==='fee'?dmFee(j||dmBuild(k,n)):x==='work'?`The ally, for what was installed: ${money(dmTot(j||dmBuild(k,n)))}.`:x);
function dmBase(k,day){const n={p:'1',e:'2',w:'3',x:'4'}[k],spots={p:['Springfield','62701','Sangamon','101 Demo Court'],e:['Decatur','62521','Macon','102 Demo Court'],w:['Quincy','62301','Adams','103 Demo Court'],x:['Peoria','61602','Peoria','104 Demo Court']}[k],S_=(key,c=1)=>[...Array(c)].map((_,i)=>`sample:${key}:${i}`);
 const j={id:dmId(k),sample:1,demo:k,dv:DMV,status:'Draft',created:+new Date(day+'T14:00:00'),step:'review',p:{p_front:S_('p_front'),p_plate:S_('p_plate')},sig:{},terms:{},scope:[],seen:{},touched:{},
  v:{pid:'AMIL000000010'+n,adate:day,service:'Ameren gas & electric',tier:'Tier 1',cname:'Demo Customer '+n,phone:'217-555-010'+n,addr:spots[3],city:spots[0],zip:spots[1],county:spots[2],ally:'Demo Program Ally',auditor:'Demo Auditor',bpi:'',amb_co:'1',lel:'0',leak:'No',walk:[],apps:[],fans:[],ppi:{},ppf:{}}};
 return j}
function dmHome(j,k){const S_=(key,c=1)=>[...Array(c)].map((_,i)=>`sample:${key}:${i}`),yr=new Date().getFullYear();
 Object.assign(j.v,{sections:'Single-wide',year:'1998',era:'Post-HUD',found:'Piers, ground with vapor barrier',skirt:'10',roof:'Pitched (metal)',roofcond:'Good',roofvent:'No',extwater:'No',dryerterm:'Inside the skirting / crawl',
  area:'1064',beds:'3',stories:'1',wx:'Springfield',hs_ext:'No',hs_co:'Yes',hs_smoke:'Yes',hs_pest:'No',hs_sewage:'No',hs_ceiling:'No',hs_window:'No',hs_exhaust:'No',hs_asb:'No',hsnote:'The hall smoke alarm does not sound, and there is no working CO alarm near the bedrooms.',moist:'No',mold:'None',tstat:'Manual',wifi:'Yes',kit:'Yes',
  dims:{led:{b:12,i:12},kaer:{b:1,i:1},baer:{b:1,i:1},tsv:{b:1,i:1},shower:{b:1,i:1},aps:{b:1,i:1}},
  heat:'Natural gas furnace',hvent:'Direct vent (sealed)',hyear:String(yr-26),hinput:'60000',afue:'80',hworks:'Yes',cool:'Central AC',cyear:String(yr-15),seer:'10',ccap:'24000',whfuel:'Electric',whhud:'Yes',whloc:'Interior closet',whyear:String(yr-8),whgal:'40',range:'Electric',unvented:'No',
  belly:'Fair',bellyR:'11',bellyfall:'No',bpest:'No',standing:'No',vb:'Complete',attacc:'Yes',atttype:'Fiberglass batts',attin:'6',attR:'19',attcav:'2',attnote:'Only 2 inches of room above the batts, so no attic insulation is planned.',
  gastest:'Yes',flex:'No',clear:'Yes',apps:[{type:'Central furnace',vent:'Direct vent',sp:'',co:'22',o2:'9'}],cfm_pre:'2160',pa_pre:'50',tout:'34',ppi:{'-3':'1.2','-2':'3.8','-1':'2.1','+1':'4.6','+2':'1.4','+3':'0.9'},ppnote:'Loose boots at the two registers that read over 3 Pa.',
  fans:[{loc:'Bath',cfm:'22',win:false},{loc:'Kitchen',cfm:'104',win:true}],ventnote:'The bath fan is weak, so a new one that runs all the time goes in. The kitchen fan moves enough air, but it has to be vented outside.'});
 Object.assign(j.p,{p_roof:S_('p_roof',2),p_furn:S_('p_furn'),p_cool:S_('p_cool'),p_wh:S_('p_wh'),p_belly:S_('p_belly',3),p_attic:S_('p_attic'),p_bd:S_('p_bd'),p_pp:S_('p_pp'),p_dryer:S_('p_dryer')});
 const fan={mfr:'Sample Fans',model:'SF-80',es:'ES-0012'},stat={mfr:'Sample Controls',model:'ST-1',es:'ES-0011'},
  own={'FEE-AUD':1,'FEE-INF':1,'RCM-DPKG':1,'EE-FAN':1,'RCM-VENT':1,'HVAC-TSTAT':1,'HS-COMBO':1,'HS-DRYER':1,...(k==='e'?{'EE-AS':1300,'EE-BELLY':1216,'EE-MEMB':200,'RCM-DRUN':3,'RCM-PLEN':1,'HVAC-HP25':1,'HVAC-REFR':1,'HVAC-HPWH':1}:{'FEE-CST':1,'EE-AS':820,'EE-BELLY':1064,'RCM-DRUN':2,'HVAC-F60':1,'HVAC-COILN':1})};
 j.scope=D.M.filter(m=>own[m.code]).map(m=>({code:m.code,q:own[m.code]}));
 if(k==='e'){Object.assign(j.v,{service:'Ameren electric only (electric resistance heat)',year:'1995',area:'1216',wx:'Decatur',heat:'Electric furnace',hyear:String(yr-31),cyear:String(yr-18),ccap:'30000',belly:'Poor',bellyfall:'Yes',bellynote:'Insulation hangs from two torn spots under the hall, each about 3 feet long. The road barrier is open there.',
   apps:[],cfm_pre:'2880',ppi:{'-3':'3.4','-2':'5.1','-1':'2.6','+1':'6.2','+2':'3.8','+3':'1.7'},ppnote:'Three runs are crushed or loose, and the supply plenum leaks at the furnace.'});['hvent','hinput','afue','gastest','flex','clear'].forEach(x=>delete j.v[x]);
  j.eqp={'EE-FAN':fan,'HVAC-HP25':{mfr:'Sample HVAC Co',model:'SHP-30',ahri:'000000003',es:'ES-0013',seer:'15.2',hspf:'8.1',caph:'28000',capc:'29000'},'HVAC-HPWH':{mfr:'Sample WH Co',model:'HP-50',es:'ES-0014',uef:'3.75'},'HVAC-TSTAT':stat}}
 else j.eqp={'EE-FAN':fan,'HVAC-F60':{mfr:'Sample HVAC Co',model:'SGF-60',ahri:'000000002',es:'ES-0010',afue:'96'},'HVAC-TSTAT':stat};return j}
function dmWalk(j,k){Object.assign(j.v,k==='w'?{walk:['Gas off and cannot be tested'],walknote:'The gas meter is locked off, so the furnace could not be run or tested. I told the customer we can come back once the gas is on.',walktype:'Deferred — can return once fixed',walkfix:'The customer has the gas turned back on and calls to set a new visit.',walkref:'Gas utility',walkinformed:'Yes',anc:'No'}
  :{walk:['Structure or mechanicals beyond cost-effective repair'],walktest:[...WTEST],walknote:'The combustion and blower door tests were finished first. Then, under the home, I found the main support beams rusted through near both ends. I told the customer that the work cannot go ahead on this frame.',walktype:'Permanent walk-away',walkref:'',walkinformed:'Yes',anc:'No',
   sections:'Single-wide',year:'1984',era:'Post-HUD',area:'980',beds:'2',stories:'1',wx:'Peoria',heat:'Natural gas furnace',hvent:'Direct vent (sealed)',whfuel:'Natural gas',whvent:'Atmospheric',whhud:'Yes',range:'Electric',
   gastest:'Yes',flex:'No',clear:'Yes',caz_base:'-0.4',caz_exh:'-2.1',caz_ah:'-1.6',caz_door:'-1.2',cazvis:'Clean burner, no soot or rust at the draft hood.',apps:[{type:'Central furnace',vent:'Direct vent',sp:'',co:'31',o2:'9'},{type:'Water heater',vent:'Atmospheric',sp:'P',co:'18',o2:'8'}],cfm_pre:'2680',pa_pre:'50',tout:'36'});
 if(k==='x')j.p.p_bd=['sample:p_bd:0']; j.p.p_walk=['sample:p_walk:0'];return j}
// after the work: most of it went in as planned, one amount came in lower and one item was turned down
function dmDone(j,k,done){const S_=(key,c=1)=>[...Array(c)].map((_,i)=>`sample:${key}:${i}`),L=c=>j.scope.find(l=>l.code===c),e=k==='e';j.phase='final';j.scope.forEach(l=>{l.qf=l.q});
 if(e)Object.assign(L('RCM-DRUN'),{qf:2,cr:'One run was sound once the belly was open, so it was only sealed.'});
 else{Object.assign(L('EE-BELLY'),{qf:1020,cr:'The hitch end was already insulated, so less was needed.'});Object.assign(L('HVAC-TSTAT'),{qf:0,ni:1,nr:'Customer declined'})}
 j.eqs={};j.eq={};EQL(j).forEach(([l,E],i)=>{j.eqs[l.code]=l.ni?'ni':'same';if(l.ni)return;if(E[2].includes('serial'))j.eq[l.code]={serial:'DEMO-000'+(i+1)};j.p['eq_'+l.code]=S_('eq_'+l.code)});
 Object.assign(j.v,{cfm_post:e?'1640':'1400',done,anc:'No',ppf:e?{'-3':'1.1','-2':'1.4','+1':'1.6','+2':'0.9'}:{'-2':'0.8','+1':'1.1'},ventmode:'Yes, it runs all the time',ventcfm:'82',finalnote:e?'Smooth job. The customer was shown how the heat pump runs in cold weather.':'Smooth job. The customer was shown how to change the furnace filter.'});
 if(!e)Object.assign(j.v,{post_co:'0',post_gas:'No leak found'});j.v.apps.forEach(a=>Object.assign(a,{pco:'12',po2:'9',psp:''}));j.v.fans.forEach((f,i)=>{f.post=i?'103':'82'});
 const R={in:['60000','58900'],gip:['7','6.8'],gmp:['3.5','3.5'],rise:['35-65','48'],esp:['0.5','0.42'],v:['120','119'],a:['7','5.6'],cv:['240','238'],ca:['14','11.8'],fv:['240','238'],fa:['1','0.8'],ahv:['240','237'],aha:['4','3.4'],ccfm:['1000','960'],ctesp:['0.5','0.44'],hcfm:['1000','970'],htesp:['0.5','0.45'],skw:['10','9.8'],sa:['42','40.5']};
 j.qi={tech:'Demo Technician',strip:e?'Yes':'No',rows:{}};qiRows(j).forEach(([f,id])=>{j.qi.rows[id+'_'+f]={r:R[id]?.[0]||'1',t:R[id]?.[1]||'1',pf:'Pass'}});
 Object.assign(j.p,{p_pppost:S_('p_pppost'),p_qi:S_('p_qi')})}
function dmBuild(k,n){const T=today(),d=x=>addDays(T,-x),go=dmGo(k),end=go?5:4;n=Math.max(0,Math.min(end,n|0));
 // how long ago each date was, at each checkpoint: audit, reserved, approved, finished, sent
 const A=go?[[0],[1,1],[8,8,3],[24,24,19,1],[25,25,20,2,0],[62,62,57,42,41]][n]:[[0],[1,1],[6,6,1],[7,7,2,0,0],[40,40,35,33,33]][n];
 const j=dmBase(k,d(A[0])),sign=(who,day)=>{j.sig[who]=sampleSig(who==='cust'?j.v.cname:'Demo Program Ally');j.terms[who]={v:(window.TERMS||{}).version||'',at:day+'T14:00:00Z'}};
 if(go)dmHome(j,k);else{dmWalk(j,k);sign('ally',d(A[0]));if(n)sign('cust',d(A[0]))}
 SID.forEach(s=>{if(go?s!=='install'&&(n||SID.indexOf(s)<=SID.indexOf('vent')):!skipped(j,s))j.seen[s]=1});
 if(go&&!n){delete j.v.hs_co;delete j.v.fans[1].cfm;j.touched={int:1};j.scope=j.scope.filter(l=>l.code!=='HS-COMBO');j.step='vent'}
 if(n>=1){j.scope.forEach(l=>{const m=MC[l.code];if(m&&!m.tiered)l.lk=m.price});if(!go)j.scope=feeLines(j).map(l=>({code:l.code,q:1,lk:MC[l.code].price}));
  j.asLk={...CFG.as};j.rr=[{...rrSnap(j,''),at:d(A[1])+'T20:00:00Z'}];j.resAt=d(A[1]);j.resPy=CFG.py;j.status=STAGES[1];snapTot(j,j.rr[0])}
 if(n>=2){j.status=STAGES[2];j.resOkAt=d(A[2])}
 if(go&&n>=3){const y=T.slice(0,4),f=d(A[3]);dmDone(j,k,T>y+'-12-15'&&f>y+'-12-15'?y+'-12-14':f);j.seen.install=1;sign('ally',d(A[3]));if(n>3)sign('cust',d(A[3]))}
 if(go?n>=4:n>=3){j.status=STAGES[go?n===5?8:3:n===4?8:3];j.subAt=d(A[4])}
 // the file that a real submission saves counts as saved, so nothing asks for it
 if(n&&!(go?n===3:0))j.sync={at:(j.subAt||j.resAt)+'T20:05:00Z',kind:j.subAt?'IR':'RR',rev:1,fp:fpOf(j),file:'demo',bytes:0};
 return j}
// photos taken in a demo go when that demo is replaced, and only if no audit still uses them
async function dmSwap(ids,add){fxStop();snackOff();const old=jobs.filter(x=>x.demo&&ids.includes(x.id)),ph=old.flatMap(x=>Object.values(x.p||{}).flat()).filter(p=>!p.startsWith('sample:'));
 jobs=add.concat(jobs.filter(x=>!old.includes(x)));const at=LS.get('at',null);if(at?.pos){ids.forEach(i=>delete at.pos[i]);LS.set('at',at)}Object.keys(POS).forEach(p=>{if(ids.some(i=>p.includes('|'+i+'|')))delete POS[p]});
 const ok=await flush();if(ok){const used=phUsed();ph.forEach(p=>{if(!used.has(p))phDel(p)})}return ok}
async function dmOpen(k,n){if(!DEMO[k])return;if(S.view!=='audit')posSave();const j=dmBuild(k,+n);j.opened=Date.now();if(await dmSwap([dmId(k)],[j])===false)toast('This iPad could not save the demo home');$('#dlg').close();S={view:'audit',id:j.id,step:j.step};save();render();window.scrollTo(0,0)}
const dmN=()=>['no','one','two','three','four','five','six'][Object.keys(DEMO).length];
async function dmAll(){const ks=Object.keys(DEMO);await dmSwap(ks.map(dmId),ks.map((k,i)=>({...dmBuild(k,0),opened:Date.now()-i*1000})));$('#dlg').close();S={view:'home',id:null,step:'job'};render();window.scrollTo(0,0);toast(`All ${dmN()} demo homes are back at the start`)}
async function dmAway(){const was=dmOf(jobs.find(x=>x.id===S.id));await dmSwap(Object.keys(DEMO).map(dmId),[]);$('#dlg').close();if(was)S={view:'home',id:null,step:'job'};render();toast('Demo homes put away')}
function dmDlg(){bkDlg(`<h3>Demo homes</h3><p class="muted">Tap a checkpoint to open that home there, ready to show. It starts fresh each time.</p>${Object.entries(DEMO).map(([k,x])=>{const j=jobs.find(y=>y.id===dmId(k)&&y.demo),at=j?dmAt(j):-1;return`<div class="dmh"><h4>${esc(x.t)}</h4><p class="muted">${esc(x.s)}${dmGo(k)?` Planned at ${money(dmTot(dmBuild(k,1)))}.`:''}</p><ol>${x.cps.map((c,n)=>`<li><button type="button" class="g" data-dm="${k}|${n}" ${n===at?'aria-current="step"':''}><i>${n+1}</i><span>${esc(c)}</span></button></li>`).join('')}</ol></div>`}).join('')}<div class="row"><button type="button" data-dmall>Reset all ${dmN()}</button>${jobs.some(x=>x.demo)?'<button type="button" class="g" data-dmaway>Put them away</button>':''}<button class="g" data-x>Close</button></div><p class="muted" style="margin:12px 0 0">Your own audits are never touched. Changes you make in a demo home are lost when you reset it.</p>`)}
function dmBar(j){const k=dmOf(j);if(!k)return'';const x=DEMO[k],n=dmAt(j),N=x.cps.length,fill=dmGo(k)&&n===3&&!has(j.v.cfm_post);
 const old=j.dv===DMV?'':`<div class="banner warn">This demo home is from before the last update. Tap Start this one over to see the new one.</div>`;
 return`<div class="dmbar" role="region" aria-label="Demo checkpoint"><div class="dmh1"><div class="dmt"><span class="chip">Demo</span><b>Checkpoint ${n+1} of ${N}: ${esc(x.cps[n])}</b></div><div class="row">${n?`<button type="button" class="g" data-dm="${k}|${n-1}" aria-label="Go back to checkpoint ${n}">Back</button>`:''}<button type="button" class="g" data-dm="${k}|${n}">${fill?'Fill in the final numbers':'Start this one over'}</button>${n<N-1?`<button type="button" data-dm="${k}|${n+1}" aria-label="Go to checkpoint ${n+2}">Next checkpoint</button>`:''}<button type="button" class="g" data-demos>All demos</button></div></div>
 ${old}<details class="dmf" ${dmShow?'open':''}><summary>What this checkpoint shows</summary><dl>${dmFacts(k,n,j).map((t,i)=>`<div><dt>${DMQ[i]}</dt><dd>${esc(t)}</dd></div>`).join('')}</dl></details></div>`}

/* ================= state ================= */
let jobs=LS.get('jobs',null);const lsHad=Array.isArray(jobs)&&jobs.length>0;if(!lsHad)jobs=seed();
function migrate(list=jobs){list.forEach(j=>{if(j.resAt&&!j.rr)j.rr=[{...rrSnap(j,'(recorded before revision history existed)'),at:j.resAt}];if(j.resAt&&!j.asLk)j.asLk={mode:'tier',b1:500,b2:1000,t1:.95,t2:1.9,t3:2.35,m2:2.35};if(OLDST[j.status])j.status=OLDST[j.status];if(!STAGES.includes(j.status))j.status='Draft'});
list.forEach(j=>(j.scope||[]).forEach(l=>{if(l.code==='OTHER'){l.code='CUSTOM';l.price=l.price||1;l.unit=l.unit||'$';l.cat=l.cat||'HS'}}))}migrate();
// Saves go to IndexedDB (room for hundreds of audits); localStorage keeps a copy only while it's small.
let saveT=null,saveFail=false,readFail=false,dbOk=false,retryT=null;const save=()=>{if(EDT?.on)return;jobs.forEach(j=>j.updated=j.updated||Date.now());clearTimeout(saveT);saveT=setTimeout(flush,300)};
const lsFlag=(k,on)=>{try{on?localStorage.setItem('mhiaudit.'+k,'1'):localStorage.removeItem('mhiaudit.'+k)}catch(e){}};
// dbOk: the audits in the database were read (or there were none). Until then nothing is written there, so a failed read can never replace saved audits.
// "ahead" marks a localStorage copy that is newer than the database; "big" marks audits too large for a localStorage copy.
/* ---- deleted audits: moved here, photos and all, until somebody puts them back or removes them for good ---- */
let bin=[];const binPut=async()=>{let ok=await kvPut('bin',bin);if(!ok){await idbOpen();ok=await kvPut('bin',bin)}return ok};
const phUsed=()=>new Set([...jobs,...bin.map(x=>x.j)].flatMap(j=>Object.values(j.p||{}).flat()));
const jName=j=>j.v.cname||(j.v.addr?`the audit at ${j.v.addr}`:'New audit');
async function delJob(id){const j=jobs.find(x=>x.id===id);if(!j||!dbOk)return false;const was=bin;bin=[{at:Date.now(),j:JSON.parse(JSON.stringify(j))},...bin];
 if(!await binPut()){bin=was;return false}
 if(FX.on)fxStop();jobs=jobs.filter(x=>x.id!==id);if(S.id===id)S={view:'home',id:null,step:'job'};await flush();return true}
async function putBack(id,at){const x=bin.find(b=>b.j.id===id&&b.at===at);if(!x)return;const j=x.j;if(j.demo)jobs=jobs.filter(k=>k.id!==j.id);if(jobs.some(k=>k.id===j.id)){j.id=uid();delete j.sample}jobs=[j,...jobs];if(!await flush()){jobs=jobs.filter(k=>k!==j);toast('This iPad could not save it. Nothing was changed');return}bin=bin.filter(b=>b!==x);await binPut();toast(`${jName(j)} is back`);if(onFront())render_()}
async function binGone(id,at){const x=bin.find(b=>b.j.id===id&&b.at===at);if(!x)return;const was=bin;bin=bin.filter(b=>b!==x);if(!await binPut()){bin=was;toast('Could not remove it. Nothing was changed');return}const used=phUsed();Object.values(x.j.p||{}).flat().forEach(p=>{if(!used.has(p))phDel(p)});toast('Removed for good');render()}
const binHTML=()=>bin.length?`<details class="cat" id="bin"><summary>Deleted audits <span class="muted">(${bin.length})</span></summary><p class="muted">Kept on this iPad, with their photos, until you remove them for good. They are not in backups.</p>${bin.map(({at,j})=>`<div class="binr"><div><b>${esc(jName(j))}</b><div class="muted">${[j.v.pid,j.status,`deleted ${dayT(at,1)}`].filter(Boolean).map(esc).join(' · ')}</div></div><div class="row"><button data-binback="${esc(j.id)}" data-at0="${at}">Put back</button><button class="g" data-binask="${esc(j.id)}" data-at0="${at}">Remove for good</button></div></div>`).join('')}</details>`:'';
function delAsk(id){const k=jobs.find(x=>x.id===id);if(!k)return;const sub=stIdx(k)>=3,res=!!k.resAt||stIdx(k)>=1,n=Object.values(k.p||{}).flat().length,g=$('#dlg'),nm=esc(jName(k));
 const L=[`${n?`Its answers and ${n} photo${n===1?'':'s'} leave`:'Its answers leave'} your audits on this iPad.`,'You can put it back from Deleted audits, in Settings.'];
 if(res)L.push(`${sub?'The incentive request was submitted':'The reservation was submitted'}${(sub?k.subAt:k.resAt)?' '+esc(sub?k.subAt:k.resAt):''}. Deleting it here changes nothing in ALEET.`);
 if(res&&syncState(k)!=='ok')L.push('<b>Its latest upload package has not been saved.</b> Save that first if the program still needs it.');
 g.innerHTML=`<div class="dlg ask"><h3>Delete ${nm}?</h3>${sub?'<div class="banner stop">This audit was already submitted. It may be the only full copy with its photos and signatures.</div>':''}<ul>${L.map(x=>`<li>${x}</li>`).join('')}</ul>${sub?'<label class="chk"><input type="checkbox" id="delchk"> <span>I understand, delete this submitted audit</span></label>':''}<div class="row"><button class="danger" data-delok="${esc(k.id)}" ${sub?'disabled':''}>Delete ${nm}</button><button class="g" data-x>Keep it</button></div></div>`;
 const c=$('#delchk');if(c)c.onchange=()=>{$('#dlg [data-delok]').disabled=!c.checked};if(!g.open)g.showModal()}
async function flush(){clearTimeout(saveT);saveT=null;clearTimeout(retryT);let ok=false,ls=false;
 if(dbOk){ok=await kvPut('jobs',jobs);if(!ok){await idbOpen();ok=await kvPut('jobs',jobs)}}
 try{const s=JSON.stringify(jobs);if(s.length<2e6){localStorage.setItem('mhiaudit.jobs',s);ls=true;if(ok)lsFlag('big',false)}else if(ok){localStorage.removeItem('mhiaudit.jobs');lsFlag('big',true)}}catch(e){if(ok){lsFlag('jobs',false);lsFlag('big',true)}}
 if(ok)lsFlag('ahead',false);else if(ls&&(dbOk||lsHad))lsFlag('ahead',true);
 for(const id of [...phBad])if(mem.has(id))await phPut(id,mem.get(id));
 const was=$('#savebar')?.hidden===false;saveFail=!(ok||ls);const bad=saveFail||phBad.size>0;if(bad)retryT=setTimeout(flush,15000);
 if(was&&!bad)toast('Saved — everything is stored on this iPad again');saveBar();return ok||ls}
// Stays on every screen until a save works again.
function saveBar(){const el=$('#savebar');if(!el)return;const n=phBad.size;
 const t=readFail?['The audits saved on this iPad could not be opened.','Nothing was deleted, but this list may be missing some. Try again before you enter anything.']
  :saveFail?['Not saved.',`Your latest changes${n?` and ${n} photo${n===1?'':'s'}`:''} are only on this screen, because this iPad could not store them. Keep this page open, back up now, then free up space.`]
  :n?[`${n} photo${n===1?' is':'s are'} not saved.`,`This iPad could not store ${n===1?'it':'them'}. Keep this page open, back up now, then free up space.`]:null;
 const key=t?t.join(' '):'';if(el.dataset.k!==key){el.dataset.k=key;el.innerHTML=t?`<div class="in"><span class="t"><b>${esc(t[0])}</b> ${esc(t[1])}</span><button type="button" data-saveretry>Try again</button>${readFail?'':'<button type="button" data-backup>Back up all audits</button>'}</div>`:''}
 el.hidden=!t;document.documentElement.style.setProperty('--sbh',t?el.offsetHeight+'px':'0px')}
addEventListener('resize',()=>{if(saveFail||readFail||phBad.size)saveBar()});
addEventListener('pagehide',()=>{posSave();atSave();if(saveT)flush()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&saveT)flush()});
let S={view:'home',id:null,step:'job'};
const J=()=>EDT?.on&&S.id==='~ed'?EDT.job:jobs.find(j=>j.id===S.id);
const snap=()=>{try{window.claude?.hot?.snapshot(()=>({view:S.view,id:S.id,step:S.step,y:window.scrollY||0}))}catch(e){}};
let dl=null;window.claude?.use?.('downloads')?.then(x=>{dl=x}).catch(()=>{});
async function download(name,data){if(!dl){try{const b=data instanceof Blob?data:new Blob([data]);const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);toast('Saved '+name);return true}catch(e){toast('Downloads unavailable in this view');return false}}
 try{await dl.save({filename:name,data});toast('Saved '+name);return true}catch(e){toast(e&&e.code==='declined'?'Save cancelled':'Could not save the file');return false}}

/* ================= rendering: fields ================= */
const SRE='<span class="sr">, empty, to fill in</span>';
function fieldHTML(f,j,iss){if(!isShown(f,j))return'';const v=j.v[f.id];if(f.own&&f.o&&has(v)){const x=[].concat(v).filter(y=>!f.o.includes(y));if(x.length)f={...f,o:f.o.concat(x)}}const fi=iss.filter(i=>i.f===f.id);const worst=fi.find(i=>i.lv==='stop')||fi.find(i=>i.lv==='err')||fi.find(i=>i.lv==='warn')||fi.find(i=>i.lv==='info');
 const typing=has(v)&&f.t==='num'&&document.activeElement?.id==='f-'+f.id&&!FX.on;const showErr=worst&&(worst.lv!=='err'||(worst.k==='error'&&!typing));const isLeft=worst?.k==='left';
 const lab=`<label class="l" for="f-${f.id}">${esc(f.l)}${f.u?` <span class="muted">(${esc(f.u)})</span>`:''}${isReq(f,j)?' <span class="req">*</span>':''}${isLeft?SRE:''}</label>`;
 let inp='';
 if(f.t==='txt'||f.t==='num'||f.t==='date')inp=`<input id="f-${f.id}" data-f="${f.id}" type="${f.t==='date'?'date':'text'}" ${f.t==='num'?'inputmode="decimal"':''} value="${esc(v)}" autocomplete="off">`;
 else if(f.t==='sel')inp=`<select id="f-${f.id}" data-f="${f.id}"><option value="">Choose…</option>${(j.demo&&has(v)&&!f.o.includes(v)?[v,...f.o]:f.o).map(o=>`<option ${o===v?'selected':''}>${esc(o)}</option>`).join('')}</select>`;
 else if(f.t==='seg')inp=`<div class="seg ${f.o.join()==='Yes,No'?'yn':''}" role="group" aria-label="${esc(f.l)}" id="f-${f.id}">${f.o.map(o=>`<button type="button" data-seg="${f.id}" data-v="${esc(o)}" aria-pressed="${o===v}">${esc(o)}</button>`).join('')}</div>`;
 else if(f.t==='multi')inp=`<div class="seg" role="group" id="f-${f.id}" style="gap:8px">${f.o.map(o=>`<button type="button" data-multi="${f.id}" data-v="${esc(o)}" aria-pressed="${(v||[]).includes(o)}" style="flex:1 1 280px;text-align:left">${esc(o)}</button>`).join('')}</div>`;
 else if(f.t==='ta')inp=`<textarea id="f-${f.id}" data-f="${f.id}">${esc(v)}</textarea>`;
 else if(f.t==='calc')inp=`<div class="calc" id="f-${f.id}">${esc(f.calc(j))}</div>`;
 else if(f.t==='photo')inp=photoHTML(f.id,j,f.ph||1);
 return`<div class="f ${fldCls(f)} ${showErr&&worst.lv!=='info'&&worst.lv!=='warn'?'e':isLeft?'lf':''}">${f.t==='photo'?`<span class="l">${esc(f.l)}${isReq(f,j)?' <span class="req">*</span>':''}${isLeft?SRE:''}</span>`:lab}${inp}${f.h?`<div class="hint">${esc(f.h)}</div>`:''}${showErr?msgDiv(worst):''}</div>`}
function photoHTML(key,j,min){const ids=j.p[key]||[];return`<div class="ph" data-phk="${key}">${ids.map(id=>`<span class="pin"><img data-img="${id}" alt="Photo" tabindex="0"><button type="button" class="x" data-rm="${key}|${id}" aria-label="Remove photo">×</button></span>`).join('')}<label class="add">Take photo${ids.length<min?`<br>${ids.length}/${min}`:''}<input type="file" accept="image/*" capture="environment" data-cap="${key}"></label><label class="add">Choose photos<input type="file" accept="image/*" multiple data-cap="${key}"></label></div>`}
async function doExp(j,k){const name=(j.v.pid||'audit')+'-'+(j.v.cname||'').replace(/\W+/g,'-');
 if(k==='snap')return download(name+'-snapshot.html',await snapshotDoc(j));if(k==='sum')return download(name+'-summary.html',await summary(j));if(k==='rec')return download(name+'-record.csv',recordCsv(j));if(k==='csv')return download(name+'-lines.csv',csv(j));if(k==='chg')return download(name+'-changes.csv',changesCsv(j));
 const rec=JSON.stringify({...j,photos:Object.fromEntries(Object.entries(j.p).map(([k,a])=>[k,a.length]))},null,2);
 if(k==='json')return download(name+'.json',rec);try{await navigator.clipboard.writeText(rec);toast('Record copied')}catch(x){toast('Copy blocked')}}
async function hydrateImgs(){for(const im of $$('img[data-img]')){if(im.src)continue;const d=await phGet(im.dataset.img);if(d)im.src=d;else im.alt='Photo not on this device'}}

/* ================= custom sections ================= */
const CUSTOM={
 apps(j,iss){const a=j.v.apps||[];return`<p class="muted">Under worst-case depressurization for non-direct-vent appliances. CO air-free = CO × 20.9 ÷ (20.9 − O₂).</p>${a.map((x,i)=>{const r=appRes(x);return`<div class="card"><div class="grid">
  <div><label class="l" for="ap${i}t">Appliance</label><select id="ap${i}t" data-app="${i}|type"><option value="">Choose…</option>${Object.keys(D.CO_LIMIT).map(o=>`<option ${o===x.type?'selected':''}>${esc(o)}</option>`).join('')}</select></div>
  <div><span class="l">Venting</span><div class="seg">${['Direct vent','Atmospheric','Power vent'].map(o=>`<button type="button" data-appseg="${i}|vent" data-v="${o}" aria-pressed="${x.vent===o}">${o}</button>`).join('')}</div></div>
  ${x.vent==='Direct vent'?'':`<div><span class="l">Spillage</span><div class="seg">${['P','F'].map(o=>`<button type="button" data-appseg="${i}|sp" data-v="${o}" aria-pressed="${x.sp===o}">${o==='P'?'Pass':'Fail'}</button>`).join('')}</div><div class="hint">Warm vent / DHW at 2 min; cold vent at 5 min</div></div>`}
  <div><label class="l" for="ap${i}c">CO at 5 min (ppm)</label><input id="ap${i}c" inputmode="decimal" data-app="${i}|co" value="${esc(x.co)}"></div>
  <div><label class="l" for="ap${i}o">O₂ (%)</label><input id="ap${i}o" inputmode="decimal" data-app="${i}|o2" value="${esc(x.o2)}"></div>
  <div><span class="l">Result</span><div class="calc" style="color:${r?.[0]==='bad'?'var(--bad)':r?.[0]==='ok'?'var(--ok)':'inherit'}">${r?esc(r[1]):'—'}</div></div></div>
  <div class="row" style="margin-top:8px"><button class="g" data-apprm="${i}">Remove</button></div></div>`}).join('')}<button class="g" data-appadd>+ Add appliance</button>`},
 // the home from above: back on the left, front on the right, registers on the trunk either side of the air handler
 ppHome(rows){const L=REG.slice(0,8),R=REG.slice(9),n=rows.length;return`<div class="scroll"><div class="mhome"><div class="ends"><span>← Back of home</span><span>Front of home →</span></div><div class="ppg"><div class="ah" style="grid-area:1/10/${n+2}/11"><span>Air handler</span></div>${L.concat(R).map((k,i)=>`<div class="no" style="grid-area:1/${i<8?i+2:i+3}">${k}</div>`).join('')}${rows.map(([key,o,lab,ro,ref],y)=>`<i class="duct" style="grid-area:${y+2}/2/${y+3}/-1"></i><div class="rl" style="grid-area:${y+2}/1">${lab}</div>`+L.concat(R).map((k,i)=>{const at=`grid-area:${y+2}/${i<8?i+2:i+3}`,hi=num(o[k])>=3;return ro?`<div class="rd ${hi?'hi':''} ${has(o[k])?'':'none'}" style="${at}" ${has(o[k])?`aria-label="${lab} register ${k}: ${esc(o[k])} Pa"`:'aria-hidden="true"'}>${has(o[k])?esc(o[k]):''}</div>`:`<input id="pp-${key}-${k}" style="${at}" aria-label="${lab} register ${k}" inputmode="decimal" autocomplete="off" data-pp="${key}|${k}" value="${esc(o[k])}" class="${hi?'hi':''}${ref&&!has(ref[k])&&!has(o[k])?' none':''}">`}).join('')).join('')}</div></div></div>`},
 pp(j,iss){const pi=j.v.ppi||{};const hi=Object.entries(pi).filter(([,x])=>num(x)>=3).map(([k])=>k);
  return`<p class="muted">Start at the air handler: + toward the front, − toward the back (double-wide: wrap around). Leave a spot blank when there's no register there. 3 Pa or more qualifies duct sealing.</p>
  ${CUSTOM.ppHome([['ppi',pi,'Initial']])}
  ${hi.length?`<div class="banner warn">Registers ≥ 3 Pa: ${hi.map(esc).join(', ')} → duct sealing qualifies. Photo of test setup and defects required.</div>`:Object.keys(pi).length?'<div class="banner ok">All tested registers under 3 Pa — duct sealing does not qualify.</div>':''}
  <div class="grid"><div class="f"><span class="l">Test setup & duct defects${hi.length?' <span class="req">*</span>':''}</span>${photoHTML('p_pp',j,hi.length?1:0)}</div><div class="f"><span class="l">Did you have to tape over a register to read it?</span><div class="seg">${yn.concat('N/A').map(o=>`<button type="button" data-seg="ppmask" data-v="${o}" aria-pressed="${j.v.ppmask===o}">${o}</button>`).join('')}</div><div class="hint">Yes if the pan couldn't cover one (grille too big, or under a cabinet), so you sealed it with duct mask tape and read through the tape. No if the pan fit every register.</div></div></div>
  ${msgs(iss.filter(i=>i.s==='pp'))}`},
 ppfinal(j,iss){const v=j.v,pi=v.ppi||{},pf=v.ppf||{};const hi=Object.entries(pf).filter(([,x])=>num(x)>=3).map(([k])=>k),old=has(v.ppnote)?`<div class="hint">Duct notes from the audit: ${esc(v.ppnote)}</div>`:'';
  return`<p class="muted">Same registers, same numbers. The initial readings are shown for reference and can't be changed here. Every register that started at 3 Pa or more needs a final reading, and finals should be under 3 Pa.</p>
  ${CUSTOM.ppHome([['ppi',pi,'Initial',1],['ppf',pf,'Final',0,pi]])}
  ${hi.length?`<div class="banner warn">Still 3 Pa or more: ${hi.map(esc).join(', ')}</div>`:''}
  ${hi.length||has(v.ppfnote)?`<div class="f wide"><label class="l" for="f-ppfnote">Why a final reading is still 3 Pa or more ${hi.length?'<span class="req">*</span>':''}</label><textarea id="f-ppfnote" data-f="ppfnote">${esc(v.ppfnote)}</textarea>${old}</div>`:''}
  ${msgs(iss.filter(i=>i.s==='install'&&/^ppf/.test(i.f)))}`},
 walkok(j){if(outcome(j)==='walk')return'<div class="banner warn">Walk-away marked. Fill in the walk-away record at the bottom of this page, then press Next.</div>';if(outcome(j)==='stop')return'';
  return`<div class="banner ok nextbar"><span><b>None of these? Press Next.</b><br>Leave everything on this page blank and keep going.</span><button type="button" data-next="${SID.slice(SID.indexOf('walk')+1).find(x=>!skipped(j,x))}">None apply, next →</button></div>`},
 later(j){const n=earlyPost(j).length;return phaseOf(j)==='final'?'<div class="banner info nextbar"><span>Readings taken after the work go on the Test-out page.</span><button type="button" class="g" data-go="install">Open Test-out</button></div>'
  :`<div class="banner info">Readings taken after the work go on the Test-out page. It stays locked until the reservation is approved and you start the final scope.${n?' Final readings already typed on this audit are kept there.':''}</div>`},
 early(j){const E=earlyPost(j);return`<div class="banner warn"><b>These were typed before the work was done.</b> Make sure each one is a reading from after the work. Change any that isn't.${E.length?`<ul>${E.map(([a,b])=>`<li>${esc(a)}: ${esc(b)}</li>`).join('')}</ul>`:''}<div style="margin-top:8px"><button type="button" data-earlyok>These are right</button></div></div>`},
 fans(j){const fs=j.v.fans||[];return`<p class="muted">The program needs each bath and kitchen fan measured before the work and again after it. Enter the before reading here. The after reading goes on the Test-out page. Enter 0 if there's no fan or it can't be measured. A window that opens gives a 20 CFM credit.</p>
  <table class="stack"><thead><tr><th>Room</th><th>Airflow before the work (CFM)</th><th>Window that opens?</th><th></th></tr></thead><tbody>${fs.map((f,i)=>`<tr><td><select data-fan="${i}|loc" aria-label="Room">${['Bath','Half bath','Kitchen'].map(o=>`<option ${o===f.loc?'selected':''}>${o}</option>`).join('')}</select></td><td><input id="fan-${i}-cfm" inputmode="decimal" data-fan="${i}|cfm" value="${esc(f.cfm)}" aria-label="Airflow before the work"></td><td><div class="seg">${['Yes','No'].map(o=>`<button type="button" data-fanw="${i}" data-v="${o}" aria-pressed="${(o==='Yes')===!!f.win}">${o}</button>`).join('')}</div></td><td><button class="g" data-fanrm="${i}">Remove</button></td></tr>`).join('')}</tbody></table>
  <div class="row" style="margin-top:10px"><button class="g" data-fanadd="Bath">+ Bath</button><button class="g" data-fanadd="Kitchen">+ Kitchen</button><button class="g" data-fanadd="Half bath">+ Half bath</button></div>`},
 fanspost(j,iss){const fs=j.v.fans||[],p=vent(j,true);return`<p class="muted">Measure every bath and kitchen fan again after the work, even one nobody touched. Enter 0 if there's no fan or it can't be measured.</p>
  ${fs.length?`<table class="stack"><thead><tr><th>Room</th><th>Before (CFM)</th><th>After the work (CFM)</th></tr></thead><tbody>${fs.map((f,i)=>`<tr><td><b>${esc(f.loc||'Fan')} ${i+1}</b>${f.win?'<div class="muted" style="font-size:13px">window credit</div>':''}</td><td>${esc(has(f.cfm)?f.cfm:'—')}</td><td><input id="fan-${i}-post" inputmode="decimal" autocomplete="off" data-fan="${i}|post" value="${esc(f.post)}" aria-label="${esc(f.loc||'Fan')} ${i+1}, airflow after the work"></td></tr>`).join('')}</tbody></table>`:'<p class="muted">No fans are listed on the Ventilation step yet.</p>'}
  ${msgs(iss.filter(i=>i.s==='install'&&i.f==='fanpost'))}
  ${p?`<div class="cols" style="margin-top:12px">${CUSTOM.ventblk(p,'62.2 result after the work')}</div>`:'<p class="muted">The 62.2 result after the work shows once Final CFM50 is entered.</p>'}`},
 ventblk:(x,t)=>x?`<div><b>${t}</b><table class="stack"><tbody><tr><td>Local exhaust deficit</td><td>${fx(x.def,1)} CFM</td></tr><tr><td>Qtot = 0.03 × area + 7.5 × (beds + 1)</td><td>${fx(x.qt,1)} CFM</td></tr><tr><td>Supplement (deficit ÷ 4)</td><td>${fx(x.sup,1)} CFM</td></tr><tr><td>Qinf = 0.052 × Q50 × S × wsf (${x.w})</td><td>${fx(x.qi,1)} CFM</td></tr><tr><td><b>Required Qfan</b></td><td><b>${fx(Math.max(0,x.qf),1)} CFM</b> ${x.qf<=15?'<span class="chip ok">≤ 15 — none needed</span>':'<span class="chip warn">fan required</span>'}</td></tr></tbody></table></div>`:'',
 ventres(j){const r=vent(j);return r?`<div class="cols">${CUSTOM.ventblk(r,'Before the work')}</div>`:'<p class="muted">Needs floor area, bedrooms, weather station (Interior) and pre CFM50 (Blower door).</p>'},
 dims(j,iss){const X=j.v.dims||{};const ms=iss.filter(i=>i.s==='int'&&i.f==='dims');
  return`<p class="muted">Count what was left in the home from the kit. Bundle quantities default to the standard kit; change them if this kit was different.</p><div class="scroll"><table class="lines"><thead><tr><th>Item</th><th>In bundle</th><th>Installed</th><th>Not installed because</th><th>Note</th></tr></thead><tbody>
  ${D.DIMS.map(([k,l,b0])=>{const x=X[k]||{};const b=has(x.b)?num(x.b):b0,n=num(x.i);const short=isFinite(n)&&n<b;return`<tr><td>${esc(l)}</td><td><input id="p-v.dims.${k}.b" data-path="v.dims.${k}.b" inputmode="numeric" value="${esc(has(x.b)?x.b:b0)}" style="max-width:80px" aria-label="${esc(l)} in bundle"></td><td><input id="p-v.dims.${k}.i" data-path="v.dims.${k}.i" inputmode="numeric" value="${esc(x.i)}" style="max-width:80px" aria-label="${esc(l)} installed" ${b>0?'':'placeholder="—"'}></td>
   <td>${short?`<select id="p-v.dims.${k}.r" data-path="v.dims.${k}.r" aria-label="Reason"><option value="">Reason…</option>${D.DIR.map(o=>`<option ${x.r===o?'selected':''}>${esc(o)}</option>`).join('')}</select>`:'<span class="muted">—</span>'}</td><td><input id="p-v.dims.${k}.n" data-path="v.dims.${k}.n" value="${esc(x.n)}" aria-label="${esc(l)} note"></td></tr>`}).join('')}</tbody></table></div>
  ${msgs(ms)}`},
 eqdl(fam){const L=eqLib(fam);if(!L.length)return'';const key=fam.replace(/\W/g,'');return`<datalist id="dl-mfr-${key}">${[...new Set(L.map(x=>x.mfr))].map(m=>`<option value="${esc(m)}"></option>`).join('')}</datalist><datalist id="dl-model-${key}">${L.map(x=>`<option value="${esc(x.model)}">${esc(x.mfr)}</option>`).join('')}</datalist>`},
 eqpick(rt,code,fam){const L=eqLib(fam),M=eqMem(fam);if(!L.length&&!M.length)return'';const op=(t,x)=>`<option value="${esc(t+'|'+x.model)}">${esc([x.mfr,x.model].filter(Boolean).join(' '))}${esc([x.seer?'SEER2 '+x.seer:'',x.capc?fx(num(x.capc))+' Btu/h':'',x.afue?'AFUE '+x.afue:'',x.uef?'UEF '+x.uef:''].filter(Boolean).map(z=>' · '+z).join(''))}</option>`;
  return`<div class="eqpick"><label class="l" for="ep-${rt}-${code}">Pick a model used before</label><select id="ep-${rt}-${code}" data-eqpick="${rt}|${code}"><option value="">Choose one to fill in everything below…</option>${M.length?`<optgroup label="Entered on this iPad">${M.map(x=>op('m',x)).join('')}</optgroup>`:''}${L.length?`<optgroup label="Used on MHI jobs">${L.map(x=>op('l',x)).join('')}</optgroup>`:''}</select><div class="hint">Not listed? Type the details below. This iPad remembers them for the next audit.</div></div>`},
 eqattr(fam,k){const L=eqLib(fam),ex=L[0]||{},key=fam.replace(/\W/g,'');return`${k==='mfr'||k==='model'?`list="dl-${k}-${key}"`:''} ${has(ex[k])?`placeholder="e.g. ${esc(ex[k])}"`:''}`},
 eqprop(j,iss){const lock=!!j.resAt&&!j.revising;const ms=iss.filter(i=>i.s==='scope'&&i.f==='eqp');
  return`<p class="muted">Model and ratings from the quote or AHRI / ENERGY STAR certificate. At test-out this is filled in as what was installed, so it only needs a check.${lock?' Locked with the reservation. Tap Revise the reservation at the top of this page to change it.':''}</p>${EQL(j).filter(([l])=>num(l.q)>0).map(([l,E])=>{const e=(j.eqp||{})[l.code]||{};return`<div class="card"><h4 style="margin:0 0 6px">${esc(E[1])} · <span class="muted">${esc(lineName(l))}</span></h4>${ally2On(j)?`<div class="whoby"><span>Installed by</span>${whoBtns(j,l.al||'P',`data-whoc="${esc(l.code)}" data-whol`,'Who installs the '+E[1].toLowerCase())}</div>`:''}${lock?'':CUSTOM.eqdl(E[1])+CUSTOM.eqpick('eqp',l.code,E[1])}<div class="grid">${E[2].filter(k=>k!=='serial').map(k=>{const [lab,t,mn]=D.EQF[k];const p=`eqp.${l.code}.${k}`;return`<div class="f"><label class="l" for="p-${p}">${esc(lab)} ${k==='es'&&E[1]==='Furnace'?'':'<span class="req">*</span>'}</label><input id="p-${p}" data-path="${p}" ${t==='num'?'inputmode="decimal"':''} value="${esc(e[k])}" autocomplete="off" ${lock?'disabled':CUSTOM.eqattr(E[1],k)}>${t==='num'&&mn?`<div class="hint">Program minimum ${mn}</div>`:''}</div>`}).join('')}</div></div>`}).join('')}${msgs(ms)}`},
 equip(j,iss){const L=EQL(j).filter(([l])=>l.ni||num(l.qf)>0);const ms=iss.filter(i=>i.s==='install'&&i.f==='eq');const sn=rrLast(j);
  if(!L.length)return'<p class="muted">No installed equipment measures need nameplate data.</p>';
  const flds=(l,E,e,dis)=>`<div class="grid">${E[2].map(k=>{const [lab,t,mn]=D.EQF[k];const p=`eq.${l.code}.${k}`;const ro=dis&&k!=='serial';return`<div class="f"><label class="l" for="p-${p}">${esc(lab)}${k==='serial'&&!dis?'':' <span class="req">*</span>'}</label>${ro?`<div class="calc">${esc(e[k]||'—')}</div>`:`<input id="p-${p}" data-path="${p}" ${t==='num'?'inputmode="decimal"':''} value="${esc(((j.eq||{})[l.code]||{})[k])}" autocomplete="off" ${k==='serial'?'':CUSTOM.eqattr(E[1],k)}>`}${t==='num'&&mn&&!ro?`<div class="hint">Program minimum ${mn}</div>`:''}</div>`}).join('')}</div>`;
  return`<p class="muted">Already filled in from what was proposed on the reservation${sn?` (rev ${sn.rev})`:''}. Check it against the unit, then add the serial number and a nameplate photo. If another model went in, tap Different.</p>${L.map(([l,E])=>{const i=j.scope.indexOf(l),code=l.code,p=(j.eqp||{})[code]||{},hp=hasEqp(j,code),st=l.ni?'ni':eqSt(j,code);
   const seg=hp?`<div class="seg" role="group" aria-label="${esc(E[1])} installed as reserved?" style="margin:6px 0 10px">${[['same','Installed as proposed'],['diff','Different'],['ni','Not installed']].map(([k,t])=>`<button type="button" data-eqs="${esc(code)}" data-v="${k}" aria-pressed="${st===k}">${t}</button>`).join('')}</div>`:'<div class="muted" style="margin-bottom:8px">Not on the reservation — enter everything from the nameplate.</div>';
   const rrLine=hp?`<div class="muted" style="font-size:13px">Reservation: ${esc([p.mfr,p.model,p.ahri?'AHRI '+p.ahri:'',p.seer?'SEER2 '+p.seer:'',p.hspf?'HSPF2 '+p.hspf:'',p.afue?'AFUE '+p.afue:'',p.uef?'UEF '+p.uef:''].filter(Boolean).join(' · '))}</div>`:'';
   let body='';
   if(st==='ni')body=`<div class="f"><label class="l" for="nr-${i}">Why it wasn't installed <span class="req">*</span></label><select id="nr-${i}" data-ln="${i}|nr"><option value="">Reason…</option>${['Customer declined','Not needed after other work','Site condition prevented it','Moved to another program/ally','Program did not approve','Other (see notes)'].map(o=>`<option ${l.nr===o?'selected':''}>${o}</option>`).join('')}</select></div>`;
   else if(st==='same')body=`${flds(l,E,p,true)}`;
   else if(st==='diff'||!hp){const e=(j.eq||{})[code]||{};const ch=hp?E[2].filter(k=>k!=='serial'&&String(e[k]??'')!==String(p[k]??'')):[];body=`${CUSTOM.eqdl(E[1])}${CUSTOM.eqpick('eq',code,E[1])}${flds(l,E,e,false)}${hp?`<div class="f wide" style="margin-top:8px"><label class="l" for="p-eq.${code}._why">What's different and why <span class="req">*</span></label><input id="p-eq.${code}._why" data-path="eq.${code}._why" value="${esc(e._why)}"><div class="hint">${ch.length?'Changed from the reservation: '+esc(ch.map(k=>D.EQF[k][0]).join(', ')):'Nothing differs yet — change the fields that are different'}</div></div>`:''}`}
   return`<div class="card"><h4 style="margin:0 0 4px">${esc(E[1])} · <span class="muted">${esc(lineName(l))}</span></h4>${rrLine}${ally2On(j)?`<div class="whoby"><span>Installed by</span>${whoBtns(j,l.al||'P',`data-whoc="${esc(l.code)}" data-whol`,'Who installs the '+E[1].toLowerCase())}</div>`:''}${seg}${st||!hp?body:'<div class="muted">Pick one to continue.</div>'}${st&&st!=='ni'||!hp?`<div class="f" style="margin-top:10px"><span class="l">Nameplate / label photo of the installed unit <span class="req">*</span></span>${photoHTML('eq_'+code,j,1)}</div>`:''}</div>`}).join('')}${msgs(ms)}`},
 postcst(j,iss){const v=j.v,a=v.apps||[];const ms=iss.filter(i=>i.s==='install'&&/^(post_co|post_gas|postcst|caz_post)$/.test(i.f));const ndv=a.some(x=>x.vent&&x.vent!=='Direct vent');
  const ip=(p,l,u)=>`<div class="f"><label class="l" for="p-${p}">${l} <span class="req">*</span>${u?` <span class="muted">(${u})</span>`:''}</label><input id="p-${p}" data-path="${p}" inputmode="decimal" value="${esc(getPath(j,p))}"></div>`;
  return`<p class="muted">Retest after the house is tightened (RCM-26.4.2). Same limits as the pre-work test.</p><div class="grid">${ip('v.post_co','Ambient CO after work','ppm')}<div class="f"><span class="l">Gas leak check after work <span class="req">*</span></span><div class="seg">${['No leak found','Leak found'].map(o=>`<button type="button" data-pseg="v.post_gas" data-v="${o}" aria-pressed="${v.post_gas===o}">${o}</button>`).join('')}</div></div>${ndv?ip('v.caz_post','Worst-case CAZ depressurization after work','Pa'):''}</div>
  ${a.filter(x=>x.type).map((x)=>{const i=a.indexOf(x);const r=appRes({type:x.type,vent:x.vent,sp:x.psp,co:x.pco,o2:x.po2});return`<div class="card"><b>${esc(x.type)}</b> <span class="muted">${esc(x.vent||'')} · before: CO ${esc(x.co||'—')} ppm</span><div class="grid">${ip(`v.apps.${i}.pco`,'CO after work','ppm')}<div class="f"><label class="l" for="p-v.apps.${i}.po2">O₂ (%)</label><input id="p-v.apps.${i}.po2" data-path="v.apps.${i}.po2" inputmode="decimal" value="${esc(x.po2)}"></div>
   ${x.vent==='Direct vent'?'':`<div class="f"><span class="l">Spillage after work <span class="req">*</span></span><div class="seg">${['P','F'].map(o=>`<button type="button" data-pseg="v.apps.${i}.psp" data-v="${o}" aria-pressed="${x.psp===o}">${o==='P'?'Pass':'Fail'}</button>`).join('')}</div></div>`}
   <div class="f"><span class="l">Result</span><div class="calc" style="color:${r?.[0]==='bad'?'var(--bad)':r?.[0]==='ok'?'var(--ok)':'inherit'}">${r?esc(r[1]):'—'}</div></div></div></div>`}).join('')}
  ${msgs(ms)}`},
 qi(j,iss){const q=j.qi||{},R=q.rows||{};const rows=qiRows(j);const ok=qiOk(j);const ms=iss.filter(i=>i.s==='install'&&i.f==='qi');const hp=(j.scope||[]).some(l=>/^HVAC-HP\d/.test(l.code)&&!l.ni);
  return`<div class="banner ${ok?'ok':'info'}">${ok?'Quality install verified — the TRM efficient-equipment derate is removed from the savings.':'Not verified yet — savings carry the TRM derate until every row passes (or is N/A) and the tech is named.'}</div>
  <p class="muted">HVAC Test Form. Rated values come from the install manual / nameplate; the app suggests Pass or Fail (±10% of rated, or at/below the maximum).</p>
  <div class="grid"><div class="f"><label class="l" for="p-qi.tech">Technician <span class="req">*</span></label><input id="p-qi.tech" data-path="qi.tech" value="${esc(q.tech)}"></div><div class="f"><label class="l" for="p-qi.phone">Tech phone</label><input id="p-qi.phone" data-path="qi.phone" value="${esc(q.phone)}"></div>${hp?`<div class="f"><span class="l">Strip / backup heat installed?</span><div class="seg yn">${['Yes','No'].map(o=>`<button type="button" data-pseg="qi.strip" data-v="${o}" aria-pressed="${q.strip===o}">${o}</button>`).join('')}</div></div>`:''}</div>
  <div class="scroll"><table class="lines"><thead><tr><th>Test</th><th>Rated / spec</th><th>Measured</th><th>Suggests</th><th>Result</th></tr></thead><tbody>${rows.map(row=>{const [g,id,lab,u,ck]=row;const k=id+'_'+g,x=R[k]||{};const sg=qiSuggest(row,x);return`<tr><td>${esc(lab)} <span class="muted">(${esc(u)})</span><div class="muted" style="font-size:12px">${g==='furnace'?'Furnace':g==='hp'?'Heat pump':'Strip heat'}${ck==='range'?' · rated range e.g. 35-65':ck==='man'?' · per manufacturer':''}</div></td>
   <td><input id="p-qi.rows.${k}.r" data-path="qi.rows.${k}.r" value="${esc(x.r)}" style="max-width:110px" aria-label="${esc(lab)} rated"></td><td><input id="p-qi.rows.${k}.t" data-path="qi.rows.${k}.t" inputmode="decimal" value="${esc(x.t)}" style="max-width:110px" aria-label="${esc(lab)} measured"></td><td>${sg?`<span class="chip ${sg==='Pass'?'ok':'bad'}">${sg}</span>`:'<span class="muted">—</span>'}</td>
   <td><div class="seg" style="min-width:200px">${['Pass','Fail','N/A'].map(o=>`<button type="button" data-pseg="qi.rows.${k}.pf" data-v="${o}" aria-pressed="${x.pf===o}">${o}</button>`).join('')}</div></td></tr>`}).join('')}</tbody></table></div>
  <div class="f" style="margin-top:10px"><span class="l">Photo of test instrument readings <span class="req">*</span></span>${photoHTML('p_qi',j,1)}</div>${msgs(ms)}`},
 mileage(j,iss){const M=j.mi||[],c=CFG.mile,a2=ally2On(j);const ms=iss.filter(i=>i.s==='costs'&&i.f==='mi');
  const rule=c.mode==='mile'?`$${c.rate}/mile from ${c.free} to ${c.max} miles one way`:`Over ${c.free} miles one way: $${c.rate} per ${c.step} miles (up to ${c.max} miles)`;
  return`<p class="muted">${esc(CFG.py)} rule: ${esc(rule)}${c.per?', per person, per trip':''}. Log one row per trip type.</p>
  ${M.length?`<div class="scroll"><table class="lines"><thead><tr>${a2?'<th>Ally</th>':''}<th>Date</th><th>Miles one way</th><th>People</th><th>Trips</th><th>From / to, purpose</th><th>Pay</th><th></th></tr></thead><tbody>${M.map((t,i)=>`<tr>${a2?`<td><div class="seg" style="min-width:130px">${['P','S'].map(a=>`<button type="button" data-pseg="mi.${i}.al" data-v="${a}" aria-pressed="${(t.al||'P')===a}">${a==='P'?'Prime':'Additional'}</button>`).join('')}</div></td>`:''}
   <td><input id="p-mi.${i}.date" data-path="mi.${i}.date" type="date" value="${esc(t.date)}" aria-label="Date"></td><td><input id="p-mi.${i}.miles" data-path="mi.${i}.miles" inputmode="decimal" value="${esc(t.miles)}" style="max-width:90px" aria-label="Miles"></td><td><input id="p-mi.${i}.ppl" data-path="mi.${i}.ppl" inputmode="numeric" value="${esc(t.ppl)}" style="max-width:70px" aria-label="People"></td><td><input id="p-mi.${i}.trips" data-path="mi.${i}.trips" inputmode="numeric" value="${esc(t.trips)}" style="max-width:70px" aria-label="Trips"></td><td><input id="p-mi.${i}.note" data-path="mi.${i}.note" value="${esc(t.note)}" aria-label="From, to, purpose"></td><td><b>${money(tripPay(t))}</b></td><td><button class="g" data-mirm="${i}" aria-label="Remove trip">×</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="muted">No high-mileage trips logged.</p>'}
  <div class="row" style="margin-top:8px"><button class="g" data-miadd>+ Add trip</button>${M.length?`<span>Total mileage: <b>${money(mileTotal(j))}</b>${a2?` · ${esc(allyName(j,'P'))} ${money(mileTotal(j,'P'))} · ${esc(allyName(j,'S'))} ${money(mileTotal(j,'S'))}`:''}</span>`:''}</div>${msgs(ms)}`},
 ancillary(j,iss){const v=j.v,A=j.anc||[];const ms=iss.filter(i=>i.s==='costs'&&i.f==='anc');const tot=A.reduce((s,a)=>s+(num(a.cost)||0),0);
  return`<p class="muted">Anything the customer pays for that the program doesn't (extra repairs, upgrades they chose). The customer signs to acknowledge it.</p>
  <div class="f" style="max-width:420px"><span class="l">Is the customer paying for anything? <span class="req">*</span></span><div class="seg yn">${['Yes','No'].map(o=>`<button type="button" data-seg="anc" data-v="${o}" aria-pressed="${v.anc===o}">${o}</button>`).join('')}</div></div>
  ${v.anc==='Yes'?`${A.map((a,i)=>`<div class="row" style="margin-top:8px"><input id="p-anc.${i}.desc" data-path="anc.${i}.desc" placeholder="What the customer is paying for" value="${esc(a.desc)}" style="flex:3 1 260px" aria-label="Description"><input id="p-anc.${i}.cost" data-path="anc.${i}.cost" inputmode="decimal" placeholder="$ cost" value="${esc(a.cost)}" style="flex:1 1 100px" aria-label="Cost"><button class="g" data-ancrm="${i}" aria-label="Remove item">×</button></div>`).join('')}
   <div class="row" style="margin-top:8px"><button class="g" data-ancadd>+ Add item</button><span>Customer pays: <b>${money(tot)}</b></span></div>
   <p class="muted" style="margin-top:12px">I understand the items above are not paid by the Ameren Illinois program and are an agreement between me and the contractor.</p>${sigHTML('job','anc','Customer signature (ancillary costs)',1)}`:''}
  ${msgs(ms)}`},
 scope(j,iss){const R=j.scope||(j.scope=[]);const fin=phaseOf(j)==='final',jp=PJ(j),L=jp.scope,res=!!j.resAt;const lockP=res&&!fin&&!j.revising;
  const sug=fin?[]:suggest(j).filter(s=>!R.some(l=>l.code===s.code));const a2=ally2On(j);
  const tot=L.reduce((s,l)=>s+lineTotal(jp,l),0),mt=mileTotal(j);const byCat={};L.forEach(l=>{const c=lineCat(l);byCat[c]=(byCat[c]||0)+lineTotal(jp,l)});const SV=sav(j);
  const byAl={P:0,S:0};L.forEach(l=>{byAl[l.al||'P']+=lineTotal(jp,l)});
  const qCell=(l,i)=>{const m=MC[l.code],src=R[i];
   if(!fin)return`<input id="sq-${i}" inputmode="decimal" data-q="${i}" value="${esc(src.q)}" ${lockP?'disabled':''} aria-label="Planned quantity"> <span class="muted">${esc(m.custom?src.unit||'':m.unit)}</span>`;
   const auto=l.code==='EE-AS'&&has(j.v.cfm_post);
   return`<div class="muted" style="font-size:13px">Planned: ${src.add?'— (added)':esc(src.q)}</div>${src.ni?`<span class="chip bad">Not installed</span>`:auto?`<b>${fx(num(l.q))}</b> <span class="muted">CFM from final blower door</span>`:`<input id="sq-${i}" inputmode="decimal" data-q="${i}" value="${esc(src.qf)}" aria-label="Installed quantity"> <span class="muted">${esc(m.custom?src.unit||'':m.unit)}</span>`}
    <div class="row" style="margin-top:4px"><button type="button" class="g" style="min-height:32px;padding:3px 10px" data-ni="${i}">${src.ni?'Mark installed':'Not installed'}</button></div>
    ${src.ni?`<select id="nr-${i}" data-ln="${i}|nr" aria-label="Reason not installed" style="margin-top:4px"><option value="">Reason…</option>${['Customer declined','Not needed after other work','Site condition prevented it','Moved to another program/ally','Program did not approve','Other (see notes)'].map(o=>`<option ${src.nr===o?'selected':''}>${o}</option>`).join('')}</select>`:''}
    ${(src.add||(!src.ni&&l.code!=='EE-AS'&&num(src.q)>0&&Math.abs((num(src.qf)-num(src.q))/num(src.q))>.1))?`<input id="cr-${i}" data-ln="${i}|cr" placeholder="${src.add?'Why added at install':'Why it changed'}" value="${esc(src.cr)}" style="margin-top:4px" aria-label="Change reason">`:''}`};
  const priceCell=(l,i)=>{const m=MC[l.code],src=R[i];const ov=src.ov&&has(src.ov.price);
   const base=m.custom&&!ov?`<input id="sp-${i}" data-ln="${i}|price" inputmode="decimal" placeholder="$" value="${esc(src.price)}" aria-label="Unit price" ${lockP?'disabled':''}>`:(ov?money(num(src.ov.price)):m.tiered?esc(asTier(num(l.q),j.asLk||CFG.as)):m.money?'actual':money(lineUnit(src)));
   return`${base}${ov?`<div><span class="chip warn" title="${esc(src.ov.reason)}">Program override</span></div><div class="muted" style="font-size:12px">${esc(src.ov.reason)}</div>`:''}${has(src.lk)&&!ov?'<div class="muted" style="font-size:12px">locked at reservation</div>':''}${isAdmin?`<div><button type="button" class="g" style="min-height:30px;padding:2px 8px;font-size:13px" data-ovr="${i}">${ov?'Edit override':'Override'}</button></div>`:''}`};
  const alCell=i=>a2?`<td><select id="al-${i}" data-alsel="${i}" aria-label="Which ally" style="min-width:110px">${['P','S'].map(a=>`<option value="${a}" ${(R[i].al||'P')===a?'selected':''}>${a==='P'?'Prime':j.v.ally2role==='Subcontractor to prime'?'Sub':'Secondary'}</option>`).join('')}</select></td>`:'';
  return`<div class="banner ${fin?'ok':'info'}"><b>${fin?'Final — as installed (incentive request)':res?'Planned — reservation submitted '+esc(j.resAt)+(j.revising?' (open for revision)':' (quantities locked)'):'Planned — reservation request'}</b><br><span class="muted">${fin?'Enter what was actually installed. Planned quantities stay on record for comparison.':j.revising?'Change what you need, then resubmit on Review. The version you submitted stays on record.':res?'Start the final scope from Review once work is done.':'Build the scope you are reserving. Prices lock when the reservation is submitted.'}</span>${canRevise(j)?'<div class="row" style="margin-top:10px"><button class="g" data-revise>Revise the reservation</button><span class="muted">Opens measures, quantities and proposed equipment. It needs approval again after you resubmit.</span></div>':j.revising?'<div class="row" style="margin-top:10px"><b>Revising.</b><button data-go="review">Done, go to Review to resubmit</button><button class="g" data-revcancel>Cancel revision</button></div>':''}</div>
  <p class="muted">Pick from the program list only. Price and category are locked to each code, so the same work can't be coded two ways.</p>
  ${sug.length&&!lockP?`<div class="banner info"><b>Suggested from what you recorded</b><div class="row" style="margin-top:8px">${sug.map(s=>`<button class="a" data-addm="${s.code}" data-q="${s.q}">+ ${esc(MC[s.code].name)} · ${esc(s.why)}</button>`).join('')}</div></div>`:''}
  <div class="scroll"><table class="lines"><thead><tr><th>Code</th><th>Measure</th><th>Category</th>${a2?'<th>Ally</th>':''}<th>${fin?'Installed qty':'Qty'}</th><th>Unit price</th><th>Line total</th><th>kWh/yr</th><th>Therms/yr</th><th></th></tr></thead><tbody>
  ${L.map((l,i)=>{const m=MC[l.code],src=R[i];if(!m)return'';const li=iss.filter(x=>x.s==='scope'&&x.f===l.code);const sv=lineSav(SV,l,i);const sk=sv?fx(sv.kwh):'—',st=sv?fx(sv.thm,1):'—';const dis=lockP?'disabled':'';
   const nameCell=m.custom?`<input id="sd-${i}" data-ln="${i}|desc" placeholder="Describe the work" value="${esc(src.desc)}" aria-label="Custom measure description" ${dis}><div class="row" style="margin-top:6px"><select id="sc-${i}" data-ln="${i}|cat" aria-label="Category" style="max-width:220px" ${dis}><option value="">Category…</option>${Object.keys(D.CAT).map(c=>`<option value="${c}" ${src.cat===c?'selected':''}>${esc(D.CAT[c])}</option>`).join('')}</select><input id="su-${i}" data-ln="${i}|unit" placeholder="Unit (each, sq ft, hour)" value="${esc(src.unit)}" aria-label="Unit" style="max-width:170px" ${dis}></div><div class="row" style="margin-top:6px"><input id="sk-${i}" data-ln="${i}|kwh" inputmode="decimal" placeholder="kWh/yr (optional)" value="${esc(src.kwh)}" aria-label="Custom kWh savings" style="max-width:150px"><input id="st-${i}" data-ln="${i}|thm" inputmode="decimal" placeholder="Therms/yr (optional)" value="${esc(src.thm)}" aria-label="Custom therm savings" style="max-width:150px"><input id="ss-${i}" data-ln="${i}|src" placeholder="Savings source" value="${esc(src.src)}" aria-label="Savings source" style="max-width:220px"></div>`:esc(m.name)+(m.active===false?' <span class="chip">retired code</span>':'');
   return`<tr><td>${esc(l.code)}<div class="muted" style="font-size:11.5px" title="ALEET product">${esc(aleetProduct(jp,l))}</div>${src.add?'<div><span class="chip warn">added at install</span></div>':''}</td><td>${nameCell}${li.map(msgDiv).join('')}</td><td><span class="chip ${m.custom?'warn':''}">${m.custom?'Custom · ':''}${esc(D.CAT[lineCat(src)]||'pick')}</span></td>${alCell(i)}<td style="min-width:150px">${qCell(l,i)}</td><td style="min-width:110px">${priceCell(l,i)}</td><td><b>${money(lineTotal(jp,l))}</b></td><td>${sk}</td><td>${st}</td><td>${(!fin&&!lockP)||(fin&&src.add)?`<button class="g" data-rml="${i}" aria-label="Remove line">×</button>`:''}</td></tr>`}).join('')||'<tr><td colspan="10" class="muted">No measures yet.</td></tr>'}
  </tbody></table></div>
  <div class="sec"><h3>Project summary</h3><div class="sums">${sumCard(fin?'Final project cost':'Planned project cost',money(tot+mt),Object.entries(byCat).map(([c,v])=>[D.CAT[c],money(v)]).concat(mt?[['Mileage',money(mt)]]:[]),fin&&res?`Planned at reservation: ${money(PJ(j,'planned').scope.reduce((s,l)=>s+lineTotal(j,l),0))}, before mileage`:'')}${savCard(j,SV,fin)}${a2?sumCard('Paid to','',[[`${allyName(j,'P')} (prime)`,money(byAl.P+mileTotal(j,'P'))],[`${allyName(j,'S')} (${j.v.ally2role==='Subcontractor to prime'?'sub, paid through prime':'secondary'})`,money(byAl.S+mileTotal(j,'S'))]]):''}</div>${savingsHTML(jp,SV)}</div>
  ${whoHTML(j,L)}
  ${msgs(iss.filter(i=>i.s==='scope'&&!L.some(l=>l.code===i.f)))}
  ${R.some(l=>l.code==='HS-LABOR')?`<div class="f"><span class="l">Pre-work repair photos <span class="req">*</span></span>${photoHTML('p_labor',j,1)}</div>`:''}
  ${lockP?'':`<div class="sec row" style="justify-content:space-between"><h3>${fin?'Add work done at install':'Add a measure'}</h3><button class="a" data-addm="CUSTOM">+ Custom / non-standard measure</button></div><p class="muted">${fin?'Anything added now is flagged as a change from the reservation and needs a reason.':'Not on the list? Add a custom line: describe it, pick its category, price it, and enter savings with a source if you have them. It goes to program review.'}</p><input id="msearch" type="search" placeholder="Search measures" aria-label="Search measures" style="max-width:420px;margin:8px 0">
  ${Object.keys(D.CAT).map((c,ci)=>{const ms=catalog().filter(m=>m.cat===c&&!m.custom);return ms.length?`<details class="cat" ${ci<2?'open':''}><summary>${esc(D.CAT[c])} <span class="muted">(${ms.length})</span></summary>${ms.map(m=>`<div class="mi" data-ms="${esc((m.code+' '+m.name).toLowerCase())}"><span>${esc(m.name)}<small>${esc(m.code)} · ${m.tiered?'tiered per CFM':m.money?'actual cost':money(m.price)+' / '+esc(m.unit)}${m.ref?' · '+esc(m.ref):''}</small></span><button class="g" data-addm="${m.code}" ${(m.max&&R.some(l=>l.code===m.code))?'disabled':''}>Add</button></div>`).join('')}</details>`:''}).join('')}`}`},
 review(j,iss){const o=outcome(j),pr=progress(j),hd=holds(j),fin=phaseOf(j)==='final',jp=PJ(j);const due=j.v.done?[addDays(j.v.done,3),j.v.done.slice(0,4)+'-12-15'].sort()[0]:'';
  const ro=readOnly(j),NI=iss.filter(i=>i.lv!=='info'),ix=new Map(NI.map((i,n)=>[i,n]));
  const tot=jp.scope.reduce((s,l)=>s+lineTotal(jp,l),0)+mileTotal(j);const T=window.TERMS||{customer:[],ally:[],version:'',cert:''};const tm=j.terms||{};
  const sigsNow=fin||o!=='go';const sec2=/Secondary/.test(j.v.ally2role||'')&&o==='go';
  const tbox=(k,who,doc)=>`<button type="button" class="${tm[k]?'':'g'}" data-terms="${k}" aria-pressed="${!!tm[k]}">${tm[k]?'✓ ':''}${esc(who)} accepts the ${esc(doc)}</button>${tm[k]?`<div class="muted" style="font-size:12px">${esc(tm[k].v)} · ${esc(String(tm[k].at).slice(0,16).replace('T',' '))}</div>`:''}`;
  const si=stIdx(j);
  const wait=`<span class="chip b">Awaiting Reservation Approval</span><span class="muted">Submitted ${esc(j.resAt)}. Ameren / Leidos review it in ALEET; ${o!=='go'?'the incentive request opens':'start work'} once the stage shows Reservation Request Approved.</span>${si===1&&!j.revising?`<div style="flex:1 1 100%"><button class="g" data-testok>Approve for testing</button> <span class="muted">Testing only. It lets this audit carry on without waiting for ALEET, and is marked as a test approval.</span></div>`:''}`;
  const done=`<span class="chip ok">${esc(j.status)}</span><span class="muted">Incentive request submitted ${esc(j.subAt||'')}. Ameren / Leidos move it through review in ALEET.</span>`;
  const canRev=canRevise(j);const sn=rrLast(j);
  const life=j.revising?`<div class="f wide" style="flex:1 1 100%"><label class="l" for="p-revWhy">What changed in this revision <span class="req">*</span></label><input id="p-revWhy" data-path="revWhy" value="${esc(j.revWhy)}" placeholder="e.g. customer added HPWH; belly re-measured"></div><button class="a" data-reserve>Submit revised reservation (rev ${(j.rr||[]).length+1})</button><span class="muted">The stage goes back to Awaiting Reservation Approval.</span>`
   :!j.resAt?`<button class="a" data-reserve>Submit reservation request${o!=='go'?' (walk-away)':''}</button><span class="muted">${o!=='go'?`Walk-aways follow the same two submissions; ${wtC(j)?'the audit stipend and the combustion testing are the only lines':'the audit stipend is the only line'}.`:'Locks prices and planned quantities.'}</span>`
   :si<2?wait:si>=3?done
   :o!=='go'?`<button class="a" data-incent>Submit incentive request (walk-away)</button>`
   :!fin?`<button class="a" data-final>Start final scope (as installed)</button><span class="muted">Reservation approved${j.resOkAt?' '+esc(j.resOkAt):''}${j.testOk?' (test approval)':''}. Opens test-out and the installed quantities.</span>`
   :`<button class="a" data-incent>Submit incentive request</button><span class="muted">The ally's second and last submission.</span>`;
  const reo=isAdmin&&si>=3&&!j.reopen?'<button class="g" data-reopen>Reopen for corrections</button>':'';const resub=j.reopen?`<button class="a" data-resubmit>Resubmit corrected incentive request</button><span class="muted">Reopened for corrections ${esc(String(j.reopen).slice(0,10))}.</span>`:'';
  const stageSel=isAdmin?`<div class="f" style="max-width:360px;margin-top:12px"><label class="l" for="stage-sel">Override ALEET stage (FutEE admin)</label><select id="stage-sel" data-stage>${STAGES.map(x=>`<option ${x===j.status?'selected':''}>${esc(x)}</option>`).join('')}</select><div class="hint">Normally Ameren / Leidos change stages in ALEET as they review. Use this only to mirror or correct it.</div></div>`:'';
  const cmp=changesHTML(j);
  return`${o==='stop'?'<div class="banner stop">Terminated for safety — no measures. Customer signs; report to the program.</div>':o==='walk'?`<div class="banner stop">Walk-away — measures skipped. Customer still signs.${wtC(j)?' The combustion testing is paid with the audit fee.':''}</div>`:''}
  ${hd.map(h=>`<div class="banner warn">Hold: ${esc(h)}</div>`).join('')}
  ${(()=>{const at=o!=='go'?(si>=3?2:j.resAt?1:0):si>=3?3:fin?2:j.resAt&&si>=2&&!j.revising?2:j.resAt?1:0;const T3=o!=='go'?['Sign and submit the walk-away','Incentive request']:['Reservation request','Approval','Final scope and incentive request'];const W=o!=='go'?['Now','Second submission']:[j.revising?'Being revised':j.resAt?`Submitted ${j.resAt}`:'Planned scope and prices',j.resOkAt?`Approved ${j.resOkAt}`:'Ameren / Leidos, in ALEET',si>=3?`Submitted ${j.subAt||''}`:'Test-out and what was installed'];return`<ol class="track" aria-label="Where this job stands">${T3.map((t,i)=>`<li class="${i<at?'done':i===at?'now':''}" ${i===at?'aria-current="step"':''}><i>${i<at?'✓':i+1}</i><span><b>${esc(t)}</b><small>${esc(W[i])}</small></span></li>`).join('')}</ol>`})()}
  <div class="row stage"><span class="muted">ALEET stage</span><span class="chip b">${esc(j.status)}</span><span class="muted">Type</span><span class="chip">${esc(aleetType(j))}</span>${j.testOk?'<span class="chip warn">Test approval</span>':''}</div>
  ${nextBox(j,pr)}
  <div class="sums">${ro?'':sumCard('Ready to submit?',pr.errs?[pr.sfix?`<span class="bad">${secFix(pr)}</span>`:'',pr.sopen?`<span class="lft">${pr.sfix?pr.sopen+' incomplete':secOpen(pr)}</span>`:''].filter(Boolean).join(' · '):'<span class="ok">Ready</span>',[['Warnings to explain',String(pr.warns),pr.warns?'warn':''],['Photos taken',String(Object.values(j.p).flat().length)]],'',`${pr.wrong?`<button class="a" data-fxstart="error" style="margin-top:12px;width:100%">Go to the first thing to fix</button>`:''}${pr.left?`<button class="${pr.wrong?'g':'a'}" data-fxstart="left" style="margin-top:10px;width:100%">Go to the next empty box</button>`:''}`)}
   ${sumCard(fin?'Final project cost':'Planned project cost',money(tot),[['Measures',money(tot-mileTotal(j))],['Mileage',money(mileTotal(j))]])}${o==='go'&&jp.scope.length?savCard(j,sav(j),fin):''}</div>
  ${ro?'':NI.length?`<div class="sec" id="whatsleft"><h3>What's still open</h3>${(()=>{const li=i=>`<li class="msg ${i.k==='left'?'left':i.lv}"><button type="button" class="lnk" data-goto="${ix.get(i)}">${esc(issText(i))}</button></li>`;const nmOf=s=>esc(STEPS.find(x=>x.id===s)?.t||s),grp=L=>SID.map(s=>[s,L.filter(i=>i.s===s)]).filter(([,x])=>x.length);const block=(t,sub,L)=>L.length?`<h4 class="grp">${t}</h4><p class="muted">${sub}</p><ul class="iss">${grp(L).map(([s,x])=>`<li><b>${nmOf(s)}</b><ul>${x.map(li).join('')}</ul></li>`).join('')}</ul>`:'';

   const need=NI.filter(i=>i.k==='error'||i.k==='left'),bad=new Set(need.filter(i=>i.k==='error').map(i=>i.s)),secs=(t,sub,L)=>L.length?`<h4 class="grp">${t}</h4><p class="muted">${sub}</p><ul class="iss">${grp(L).map(([s,x])=>`<li><details><summary><b>${nmOf(s)}</b></summary><p class="muted">${boxW(x)}</p><ul>${x.filter(i=>i.k==='error').concat(x.filter(i=>i.k==='left')).map(li).join('')}</ul></details></li>`).join('')}</ul>`:'';
   return secs(`<span class="pill er">${pr.sfix}</span> Section${pr.sfix===1?'':'s'} to fix`,'A box was skipped, or a value is wrong. Open a section to see which.',need.filter(i=>bad.has(i.s)))+secs(`<span class="pill lf">${pr.sopen}</span> Section${pr.sopen===1?'':'s'} incomplete`,'Still has empty boxes. Open a section to see which.',need.filter(i=>!bad.has(i.s)))+block('Safety stops','Deal with these before work goes on.',NI.filter(i=>i.lv==='stop'),1)+block('Warnings','These don\'t stop you from submitting. Check each one.',NI.filter(i=>i.lv==='warn'),1)})()}</div>`:'<div class="banner ok">Every section is complete.</div>'}
  ${cmp}
  ${whoHTML(j,jp.scope)}
  <div class="sec"><h3>Terms and signatures</h3>${sigsNow?`<p class="muted">${esc(T.cert)}</p>
   <details class="cat"><summary>Customer Terms & Conditions <span class="muted">(${esc(T.version)})</span></summary><div style="max-height:320px;overflow:auto;font-size:14px">${T.customer.map(p=>`<p>${esc(p)}</p>`).join('')}</div></details>
   <details class="cat"><summary>Program Ally Agreement <span class="muted">(${esc(T.version)})</span></summary><div style="max-height:320px;overflow:auto;font-size:14px">${T.ally.map(p=>`<p>${esc(p)}</p>`).join('')}</div></details>
   <div class="cols" style="margin-top:12px"><div>${tbox('cust','Customer','Terms & Conditions')}<div style="margin-top:8px">${sigHTML('job','cust','Customer signature',1)}</div></div><div>${tbox('ally',j.v.ally||'Program Ally','Program Ally Agreement')}<div style="margin-top:8px">${sigHTML('job','ally','Program Ally signature',1)}</div></div>${sec2?`<div>${tbox('ally2',allyName(j,'S'),'Program Ally Agreement')}<div style="margin-top:8px">${sigHTML('job','ally2','Secondary Program Ally signature',1)}</div></div>`:''}</div>
   <p class="muted" style="margin-top:10px">${esc(T.contact)}</p>`:`<p class="muted">Collected at completion — the certification says not to sign before the project is complete. They unlock when you start the final scope.</p>`}
  <div class="grid"><div class="f"><label class="l" for="f-done">Project completion date</label><input id="f-done" type="date" data-f="done" value="${esc(j.v.done)}"><div class="hint">${due?'Paperwork due by '+esc(due)+' (3 days or Dec 15)':'Sets the paperwork deadline'}</div></div></div></div>
  <div class="sec"><h3>Submit</h3><div class="row">${j.reopen?resub:life}${reo}${isAdmin&&j.resAt?'<button class="g" data-unlock>Admin: reopen as planned</button>':''}</div>${stageSel}${pr.errs&&si<3&&!j.reopen&&(j.revising||!j.resAt||fin||o!=='go'&&si===2)?`<p class="muted">Before you can submit: ${secDo(pr)}.</p>`:''}</div>
  ${reviseHTML(j)}
  ${uploadHTML(j)}
  <div class="sec"><h3>Export</h3><p class="muted">One record, clean line items. In production these post straight to Salesforce; here they download.</p>
  <div class="row"><button data-exp="snap">Project snapshot</button><button data-exp="sum">Summary report</button><button class="g" data-exp="csv">Line items (CSV)</button><button class="g" data-exp="rec">Full record (CSV)</button>${(j.rr||[]).length?'<button class="g" data-exp="chg">Changes (CSV)</button>':''}<button class="g" data-exp="json">Full record (JSON)</button><button class="g" data-exp="copy">Copy JSON</button><button class="g" data-qci>Open QC inspection</button></div></div>
  <div class="sec"><h3>Delete</h3><div class="row"><button class="g del" data-del="${esc(j.id)}">Delete this audit</button><span class="muted">Asks first, and you can put it back from Home.</span></div></div>`}
};

// what can be changed after the reservation is submitted, in the words of the person doing it
const REVRULES=j=>[['Who','Anyone working on this audit.'],['When','After the reservation is submitted, approved or not, until you start the final scope.'],['What opens','Planned measures, quantities and proposed equipment. Measures already reserved keep their price. A measure you add gets the current price.'],['Stage',j.status==='Awaiting Reservation Approval'?'Stays Awaiting Reservation Approval. After you resubmit, the new revision is the one to approve.':`Stays ${j.status} until you resubmit. Then it goes back to Awaiting Reservation Approval and needs approval again.`],['Signatures','None are cleared.'],['Record',`Revision ${rrLast(j)?.rev||1} stays on record. Cancel puts its scope back.`]];
const revDl=j=>`<dl class="rules">${REVRULES(j).map(([k,t])=>`<dt>${k}</dt><dd>${esc(t)}</dd>`).join('')}</dl>`;
function reviseHTML(j){if(j.reopen)return'';const fin=phaseOf(j)==='final',go=outcome(j)==='go',box=x=>`<div class="sec" id="revise"><h3>Change the reservation</h3>${x}</div>`;
 if(readOnly(j))return box(`<p class="muted">The incentive request was submitted, so nothing can be changed. If Ameren or Leidos send it back, a FutEE admin reopens it for corrections.</p>`);
 if(j.revising)return box(`<p>You are revising now. Make your changes on Scope &amp; pricing, then come back here, say what changed and resubmit.</p>${revDl(j)}<div class="row"><button data-go="scope">Go to Scope &amp; pricing</button><button class="g" data-revcancel>Cancel revision</button></div>`);
 if(canRevise(j))return box(`<div class="row"><button class="a" data-revise>Revise the reservation</button></div>${revDl(j)}`);
 if(fin&&go)return box(`<p class="muted">The final scope has started, so the reservation can't be revised. Enter what was really installed on Test-out and in the scope, and give the reason. It shows as a change from the reservation.</p>`);
 return j.resAt?'':box(`<p class="muted">Nothing is locked yet, so just change it. Once you submit the reservation, planned measures, quantities and prices lock, and this is where you revise them.</p>`)}
// one look for every summary: a headline figure, then plain rows
const sumCard=(t,big,rows,foot,x='')=>`<div class="sum"><h4>${esc(t)}</h4>${big?`<b class="big">${big}</b>`:''}${rows.map(([a,b,c])=>`<div class="r"><span>${esc(a)}</span><b class="${c||''}">${esc(b)}</b></div>`).join('')}${foot?`<p>${esc(foot)}</p>`:''}${x}</div>`;
const savTot=SV=>Object.values(SV.lines).reduce((a,x)=>({kwh:a.kwh+x.kwh,thm:a.thm+x.thm}),{kwh:0,thm:0});
function savCard(j,SV,fin){const t=savTot(SV),z=SV.zones||{};return sumCard('Estimated savings per year',`${fx(t.kwh)} <small>kWh</small>`,[['Gas',fx(t.thm,1)+' therms'],['All energy',fx(t.kwh*3412/1e6+t.thm/10,1)+' MMBtu'],...(z.hz?[['Climate zone',`Heating ${z.hz}, cooling ${z.cz}`]]:[])],`${fin?'As installed':'As planned'}, using IL TRM v15.0 formulas`)}
function changesHTML(j){const H=j.rr||[];if(!H.length)return'';const fin=phaseOf(j)==='final',sn=H[H.length-1],jp=PJ(j);
 const hist=H.map((r,ix)=>{const prev=H[ix-1];const d=prev?scopeDiff(prev.scope,r.scope).filter(x=>x.type!=='Same'):[];const e=prev?eqDiff(prev.eqp,r.eqp):[];const t=snapTot(j,r);
  return`<li><b>Rev ${r.rev}</b> · ${esc(String(r.at).slice(0,10))} · ${money(t.tot)} · ${fx(t.kwh)} kWh · ${fx(t.thm,1)} therms${r.why?`<div>${esc(r.why)}</div>`:''}${d.length||e.length?`<ul>${d.map(x=>`<li>${esc(x.n)}: ${x.type==='Added'?'added ('+esc(x.to)+')':x.type==='Removed'?'removed (was '+esc(x.from)+')':esc(x.from)+' → '+esc(x.to)}</li>`).join('')}${e.map(x=>`<li>${esc(D.EQ.find(q=>q[0].test(x.code))?.[1]||x.code)}: ${esc(x.ch.join('; '))}</li>`).join('')}</ul>`:''}</li>`}).join('');
 let ir='';if(fin){const D2=scopeDiff(sn.scope,jp.scope.map(l=>({...l})));const t0=snapTot(j,sn),SV=sav(j),k1=Object.values(SV.lines).reduce((a,x)=>a+x.kwh,0),th1=Object.values(SV.lines).reduce((a,x)=>a+x.thm,0),t1=jp.scope.reduce((a,l)=>a+lineTotal(jp,l),0);
  const n=D2.filter(x=>x.type!=='Same').length;const eq=EQL(j).filter(([l])=>hasEqp(j,l.code)||num(l.qf)>0||l.ni);
  ir=`<h4 style="margin:16px 0 6px">Reservation (rev ${sn.rev}) → incentive request · ${n} line change${n===1?'':'s'}</h4><div class="figs"><div><b>${money(t0.tot)} → ${money(t1)}</b><span>Measure cost, before mileage (${t1-t0.tot>=0?'+':'−'}${money(Math.abs(t1-t0.tot))})</span></div><div><b>${fx(t0.kwh)} → ${fx(k1)}</b><span>kWh / year</span></div><div><b>${fx(t0.thm,1)} → ${fx(th1,1)}</b><span>therms / year</span></div></div>
  <div class="scroll"><table><thead><tr><th>Measure</th><th>Reserved</th><th>Installed</th><th>Change</th><th>Reason</th></tr></thead><tbody>${D2.map(x=>`<tr><td>${esc(x.n)}</td><td>${esc(x.from===''?'—':x.from)}</td><td>${x.type==='Not installed'?'<span class="chip bad">Not installed</span>':esc(x.to===''?'—':fx(num(x.to),1))}</td><td>${x.type==='Same'?'<span class="muted">same</span>':x.type==='Changed'?`<span class="chip warn">${x.pct>0?'+':''}${fx(x.pct*100,0)}%</span>`:`<span class="chip ${x.type==='Added'?'warn':'bad'}">${esc(x.type)}</span>`}</td><td class="muted">${esc(x.why||'')}</td></tr>`).join('')}</tbody></table></div>
  ${eq.length?`<div class="scroll"><table style="margin-top:10px"><thead><tr><th>Equipment</th><th>Reserved</th><th>Installed</th><th>Status</th></tr></thead><tbody>${eq.map(([l,E])=>{const p=(sn.eqp||{})[l.code]||{},e=eqEff(j,l.code),st=l.ni?'ni':eqSt(j,l.code)||(hasEqp(j,l.code)?'':'new');return`<tr><td>${esc(E[1])}</td><td>${esc([p.mfr,p.model].filter(Boolean).join(' ')||'—')}</td><td>${l.ni?'—':esc([e.mfr,e.model].filter(Boolean).join(' ')||'—')}${e.serial?`<div class="muted" style="font-size:12px">S/N ${esc(e.serial)}</div>`:''}</td><td>${st==='same'?'<span class="chip ok">Same as reservation</span>':st==='diff'?`<span class="chip warn">Different</span><div class="muted" style="font-size:12px">${esc(((j.eq||{})[l.code]||{})._why||'')}</div>`:st==='ni'?'<span class="chip bad">Not installed</span>':st==='new'?'<span class="chip warn">Not on reservation</span>':'<span class="muted">not confirmed yet</span>'}</td></tr>`}).join('')}</tbody></table></div>`:''}`}
 const qa=qaFlags(j);
 return`<div class="sec"><h3>Changes from the reservation</h3><p class="muted">Every reservation revision is kept as submitted, so you can see what changed and when. Nothing here can be edited.</p><ul class="hist">${hist}</ul>${ir}${qa.length?`<div class="banner warn" style="margin-top:12px"><b>QA flags</b><ul style="margin:6px 0 0">${qa.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:''}</div>`}
function changesCsv(j){const q=s=>'"'+String(s??'').replace(/"/g,'""')+'"';const R=[['Project','Type','Item','From','To','Change','Reason / note','When']];const H=j.rr||[];
 H.forEach((r,ix)=>{const prev=H[ix-1];R.push([j.v.pid,'Reservation rev '+r.rev,'Submitted','','',money(snapTot(j,r).tot),r.why,r.at]);if(prev){scopeDiff(prev.scope,r.scope).filter(x=>x.type!=='Same').forEach(x=>R.push([j.v.pid,`Rev ${prev.rev} → ${r.rev}`,x.n,x.from,x.to,x.type,r.why,r.at]));eqDiff(prev.eqp,r.eqp).forEach(x=>R.push([j.v.pid,`Rev ${prev.rev} → ${r.rev}`,x.code,'','',x.ch.join('; '),r.why,r.at]))}});
 const sn=H[H.length-1];if(sn&&phaseOf(j)==='final'){const jp=PJ(j);scopeDiff(sn.scope,jp.scope).forEach(x=>R.push([j.v.pid,`RR rev ${sn.rev} → IR`,x.n,x.from,x.to,x.type==='Changed'?`${x.pct>0?'+':''}${fx(x.pct*100,0)}%`:x.type,x.why||'',j.subAt||'']));
  EQL(j).forEach(([l,E])=>{const p=(sn.eqp||{})[l.code]||{},e=eqEff(j,l.code),st=l.ni?'Not installed':{same:'Same as reservation',diff:'Different'}[eqSt(j,l.code)]||'Not confirmed';R.push([j.v.pid,`RR rev ${sn.rev} → IR (equipment)`,E[1],[p.mfr,p.model].join(' '),[e.mfr,e.model,e.serial?'S/N '+e.serial:''].join(' '),st,((j.eq||{})[l.code]||{})._why||l.nr||'',''])});
  qaFlags(j).forEach(m=>R.push([j.v.pid,'QA flag',m,'','','','','']))}
 return R.map(r=>r.map(q).join(',')).join('\n')}
function savingsHTML(j,SV){const L=j.scope||[];if(!L.length)return'';const rows=L.map((l,i)=>[l,i,lineSav(SV,l,i)]);const got=rows.filter(r=>r[2]);const none=rows.filter(r=>!r[2]);
 const fmt=v=>typeof v==='number'?fx(v,v<10&&v!==0?2:0):esc(v);
 const hv=L.some(l=>/^HVAC-(F|HP)/.test(l.code));
 const warn=SV.notes.map(n=>`<div class="banner warn">${esc(n)}</div>`).join('');
 return`${warn}<details class="cat"><summary>Savings by measure <span class="muted">(${got.length} of ${rows.length} lines)</span></summary><p class="muted">${SV.method==='workbook'?'Shell measures are calculated first; HVAC then works on the reduced load (workbook method).':'Calculated the way ALEET credits MHI projects: each measure on its own, belly deemed R-0 to R-30, no duct sealing savings.'+(NOTE.chk||'')}</p>
 ${SV.reduction&&(SV.reduction.heat||SV.reduction.cool)?`<p class="muted">Envelope reduces the heating load ${fx(SV.reduction.heat*100,1)}% and cooling load ${fx(SV.reduction.cool*100,1)}% (each capped at 50%) before HVAC savings are figured.</p>`:''}
 ${hv?`<div class="banner info">HVAC quality install: ${j._ph==='final'?(j.v.qi==='Yes'?'<b>verified</b> on the HVAC Test Form — no derate':'<b>not yet verified</b> — the TRM derate applies until the HVAC Test Form passes (Test-out step)'):'planned savings assume QI is <b>not yet verified</b>; it is verified on the HVAC Test Form at test-out'}</div>`:''}
 ${L.some(l=>/^HVAC-/.test(l.code))?`<p class="muted">Equipment ratings come from the ${j._ph==='final'?'installed equipment (Test-out step)':'proposed equipment below'}; blanks use the program defaults.</p>`:''}
 ${got.length?`<div class="scroll"><table><thead><tr><th>Measure</th><th>TRM</th><th>kWh/yr</th><th>Therms/yr</th></tr></thead><tbody>${got.map(([l,i,sv])=>{const t=SV.trace[l.code];return`<tr><td>${esc(lineName(l))}${t?`<details><summary class="muted" style="cursor:pointer">Show the math</summary><table class="stack">${t.map(([a,b])=>`<tr><td>${esc(a)}</td><td>${fmt(b)}</td></tr>`).join('')}</table></details>`:''}</td><td>${esc(sv.ref)}</td><td><b>${fx(sv.kwh)}</b></td><td><b>${fx(sv.thm,1)}</b></td></tr>`}).join('')}</tbody></table></div>`:''}
 ${none.length?`<p class="muted">No TRM savings claimed: ${none.map(([l])=>esc(lineName(l))).join(' · ')}. Fees, H&S, collateral work and surcharges carry no deemed savings in the workbook.</p>`:''}</details>`}
function suggest(j){const v=j.v,o=[];if(outcome(j)!=='go')return o;const r=vent(j);
 if(gasHome(j))o.push({code:'FEE-CST',q:1,why:'gas appliances'});o.push({code:'FEE-INF',q:1,why:'every BE job'});
 o.push({code:'EE-AS',q:Math.round(num(v.cfm_pre)*.25)||'',why:'required, ~25% est.'});
 if(num(v.bellyR)<30||/Fair|Poor/.test(v.belly||''))o.push({code:'EE-BELLY',q:v.area||'',why:`belly R-${v.bellyR||'?'}`});
 const R=num(v.attR);if(isFinite(R)&&R<=30&&num(v.attcav)*2.5>=20)o.push({code:R<=11?'EE-ATT11':R<=19?'EE-ATT19':'EE-ATT30',q:v.area||'',why:`attic R-${R}`});
 if(ppMax(j,'ppi')>=3)o.push({code:'RCM-DPKG',q:1,why:'register ≥ 3 Pa'});
 if(v.vb!=='Complete'&&/ground/i.test(v.found||''))o.push({code:'RCM-VB',q:v.area||'',why:'open soil'});
 if(r&&r.qf>15)o.push({code:'EE-FAN',q:1,why:`62.2 needs ${fx(r.qf)} CFM`});
 if(v.hs_co==='Yes'||v.hs_smoke==='Yes')o.push({code:'HS-COMBO',q:1,why:'missing alarm'});
 if(/Inside|Not vented/.test(v.dryerterm||''))o.push({code:'HS-DRYER',q:1,why:'dryer into skirting'});
 if(v.whdoor==='Damaged / missing')o.push({code:'RCM-WHDOOR',q:1,why:'closet door'});
 if(v.whhud==='No'&&v.whfuel)o.push({code:'RCM-NONHUD',q:1,why:'non-HUD water heater'});
 if(v.tstat!=='Smart'&&v.wifi==='Yes')o.push({code:'HVAC-TSTAT',q:1,why:'Wi-Fi, no smart tstat'});
 return o}

/* ================= views ================= */
function band(){const j=!onFront()&&S.view!=='edit'?J():null;document.title=appN();$('#band').innerHTML=`${onFront()?'':S.view==='admin'||S.view==='edit'?'<button type="button" data-tab="me">← Settings</button>':'<button data-home="1">← Home</button>'}<span class="bm">${window.MHIART?.('mark')||''}</span><span class="bn"><b>${window.MHIGATE?.word()||esc(appN())}</b></span>${j?`<span class="tag cn">${esc(j.v.cname||'New audit')}</span>`:''}${HOST.band()}${window.MHIGATE?.plate(brand)||''}`;const ft=$('#foot');if(ft)ft.innerHTML=window.MHIGATE?.foot()||''}
let HF={q:'',f:'all',secs:new Set()};
/* ---- where a job stands, and what happens next ---- */
const GROUPS=[['audit','Audit','At the home. Finish the sections, then submit the reservation request.'],['wait','Waiting for approval','Reservation submitted. Ameren and Leidos review it in ALEET.'],['test','Work and test-out','Approved. Do the work, then record what was installed.'],['sub','Submitted','Both submissions are in. Ameren and Leidos take it from here.']];
const jobGroup=j=>{const s=stIdx(j);return s>=3&&!j.reopen?'sub':j.revising?'audit':j.reopen||s===2?'test':s===1?'wait':'audit'};
// who has the next move, and what it is
function nextStep(j,p){p=p||progress(j);const g=jobGroup(j),o=outcome(j),fin=phaseOf(j)==='final',open=secDo(p),cap=t=>t[0].toUpperCase()+t.slice(1),pk=(j.resAt||stIdx(j)>=1)&&syncState(j)!=='ok'&&!j.revising&&(g==='sub'||g==='wait')?' The upload package still needs saving.':'';
 if(g==='sub')return['wait',`Nothing to do here. The stage in ALEET shows when it is approved and paid.${pk}`];
 if(g==='wait')return['wait',`Wait for approval in ALEET before starting work. Approval does not reach this page by itself.${pk}`];
 if(j.reopen)return['you',p.errs?`${cap(open)}, then resubmit.`:'Resubmit the corrected incentive request.'];
 if(g==='test'&&o==='go'&&!fin)return['you','Do the work, then start the final scope on Review.'];
 if(g==='test')return['you',p.errs?`${cap(open)}, then submit the incentive request.`:'Submit the incentive request.'];
 if(j.revising)return['you',p.errs?`${cap(open)}, then resubmit the reservation.`:'Say what changed, then resubmit the reservation.'];
 return['you',p.errs?`${cap(open)}, then submit the ${o==='go'?'reservation request':'walk-away'}.`:`Submit the ${o==='go'?'reservation request':'walk-away'}.`]}
const nextBox=(j,p)=>{const [w,t]=nextStep(j,p);return`<div class="nextline ${w}"><b>${w==='you'?'Next':'Waiting'}</b><span>${esc(t)}</span></div>`};
const dayT=(t,clock)=>{if(!t||!isFinite(t))return'';const d=new Date(t),n=new Date(),same=d.toDateString()===n.toDateString(),yd=new Date(n.getFullYear(),n.getMonth(),n.getDate()-1).toDateString()===d.toDateString();const day=same?'Today':yd?'Yesterday':d.toLocaleDateString([],{month:'short',day:'numeric',...(d.getFullYear()!==n.getFullYear()?{year:'numeric'}:{})});return clock?`${day}, ${d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}`:day};
const datesHTML=j=>{const a=dayT(j.created),b=dayT(j.opened,1);return a||b?`<div class="dates">${a?`<span>Started <b>${esc(a)}</b></span>`:''}${b?`<span>Last opened <b>${esc(b)}</b></span>`:''}</div>`:''};
const jobWhere=j=>esc([j.v.addr,j.v.city].filter(Boolean).join(', ')||'No address yet');
const notUp=j=>(j.resAt||stIdx(j)>=1)&&syncState(j)!=='ok';
const canRevise=j=>!!(j.resAt&&phaseOf(j)!=='final'&&stIdx(j)<3&&!j.revising);
function jobMore(j,p){const o=outcome(j),g=jobGroup(j),ro=readOnly(j),n=phaseOf(j)==='final'&&rrLast(j)?scopeDiff(rrLast(j).scope,PJ(j).scope).filter(x=>x.type!=='Same').length+EQL(j).filter(([l])=>(j.eqs||{})[l.code]==='diff').length:0;return`<details class="more"><summary>Details and more</summary><dl><dt>Ally</dt><dd>${esc(j.v.ally||'Not set')}</dd><dt>Project ID</dt><dd>${esc(j.v.pid||'Not set')}</dd><dt>ALEET stage</dt><dd>${esc(j.status)}</dd><dt>Type</dt><dd>${esc(aleetType(j))}</dd>${o==='walk'?`<dt>Walk-away</dt><dd>${esc([...(j.v.walk||[]).filter(x=>!/^Other reason/.test(x)),j.v.walkother,j.v.walkunsafe?'felt unsafe':''].filter(Boolean).join('; ')||'reason missing')}</dd>`:''}${j.resAt?`<dt>Reserved</dt><dd>${esc(j.resAt)}${(j.rr||[]).length>1?` (rev ${j.rr.length})`:''}</dd>`:''}${ro?`<dt>Submitted</dt><dd>${esc(j.subAt||'')}</dd>`:''}</dl>
 <div class="row">${syncChip(j)}${n?`<span class="chip warn">${n} change${n===1?'':'s'} from the reservation</span>`:''}${qaFlags(j).length?'<span class="chip warn">QA flag</span>':''}${j.testOk?'<span class="chip warn">Test approval</span>':''}${p.warns&&!ro?`<span class="chip warn">${p.warns} warning${p.warns===1?'':'s'}</span>`:''}</div>
 <div class="row"><button class="g" data-openqci="${esc(j.id)}">QC inspection</button></div></details>`}
function jobCard(j,p){const o=outcome(j),g=jobGroup(j),ro=readOnly(j),n=phaseOf(j)==='final'&&rrLast(j)?scopeDiff(rrLast(j).scope,PJ(j).scope).filter(x=>x.type!=='Same').length+EQL(j).filter(([l])=>(j.eqs||{})[l.code]==='diff').length:0,st=STEPS[Math.max(0,SID.indexOf(j.step))];
 return`<div class="job"><div class="jh"><div><h3>${esc(j.v.cname||'New audit')}</h3><div class="muted">${jobWhere(j)}</div></div><div class="row tags">${o!=='go'?`<span class="chip bad">${o==='stop'?'Safety stop':'Walk-away'}</span>`:''}${j.bk?.copy?'<span class="chip warn">Copy from backup</span>':''}${j.sample?`<span class="chip">${j.demo?'Demo':'Sample'}</span>`:''}</div></div>
 ${datesHTML(j)}
 ${ro?'':`<div class="meter" role="img" aria-label="${p.pct}% of sections complete"><i style="width:${p.pct}%"></i></div><div class="row cts2"><span class="muted">${p.pct}% of sections done</span>${secPills(j.id,p)}${p.errs?'':'<span class="chip ok">Ready</span>'}</div>`}
 ${nextBox(j,p)}
 <div class="row act"><button data-open="${esc(j.id)}">${ro?'View':g==='wait'?'Open':'Continue'}</button>${ro?'':`<span class="muted">Opens at ${esc(st.t)}</span>`}<span class="sp"></span>${canRevise(j)?`<button class="g" data-revopen="${esc(j.id)}">Revise</button>`:''}<button class="g del" data-del="${esc(j.id)}" aria-label="Delete ${esc(jName(j))}">Delete</button></div>
 ${jobMore(j,p)}</div>`}
// one row per job, from what the audits hold
function trackRows(){return jobs.slice().sort((a,b)=>(b.created||0)-(a.created||0)).map(j=>{let c=NaN,k=NaN,t=NaN;try{const p=PJ(j);c=p.scope.reduce((s,l)=>s+lineTotal(p,l),0)+mileTotal(j);const v=savTot(sav(j));k=v.kwh;t=v.thm}catch(e){}return{j,c,k,t,p:progress(j)}})}
const isoDay=t=>{if(!t||!isFinite(t))return'';const d=new Date(t);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
function trackCsv(){const q=s=>'"'+String(s??'').replace(/"/g,'""')+'"';return[['Customer','Project ID','Address','City','Ally','Where it stands','ALEET stage','Type','Started','Last opened','Reserved','Approved','Submitted','Sections incomplete','Sections to fix','Cost','kWh per year','Therms per year','Final or planned','Sample']].concat(trackRows().map(({j,c,k,t,p})=>[j.v.cname,j.v.pid,j.v.addr,j.v.city,j.v.ally,GROUPS.find(g=>g[0]===jobGroup(j))[1],j.status,aleetType(j),isoDay(j.created),isoDay(j.opened),j.resAt,j.resOkAt,j.subAt,readOnly(j)?'':p.sopen,readOnly(j)?'':p.sfix,isFinite(c)?c.toFixed(2):'',isFinite(k)?Math.round(k):'',isFinite(t)?t.toFixed(1):'',phaseOf(j)==='final'?'Final':'Planned',j.sample?'Yes':''])).map(r=>r.map(q).join(',')).join('\r\n')}
/* ================= Home: what to do next. Every total and chart lives on Dashboard ================= */
const NICON={photo:['Photo','<path d="M4 8h3l1.500-2.500h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.300"/>'],num:['Reading','<path d="M4 16a8 8 0 1 1 16 0"/><path d="M12 16l4-5"/><path d="M4 19.500h16"/>'],sig:['Signature','<path d="M4 16c3-9 6-11 7-8s-4 9-1 8 3-4 5-4 1 3 5 2"/><path d="M4 20h16"/>'],ans:['Answer','<rect x="4" y="5" width="16" height="14" rx="3"/><path d="M8 10h8M8 14h5"/>'],bad:['Check this','<path d="M12 4 21 19.500H3z"/><path d="M12 10v4.500M12 17v.1"/>']};
const needKind=i=>{const f=BFLD.get(i.f)?.f||FIELDS.find(x=>x.id===i.f);return f?.t==='photo'||/^p_/.test(i.f||'')||/^Photo/.test(i.m)?'photo':i.f==='sig'||/signature/i.test(i.m)?'sig':f?.t==='num'||/^(apps|fans|ppi|ppf|fanpost|cfm)/.test(i.f||'')||/reading|CFM|airflow/i.test(i.m)?'num':'ans'};
const needKey=i=>[i.s,i.f,i.m].join('|');
// what an audit still lacks on the steps reached so far, wrong values first, and the steps still ahead. Going back to an early step to fix something doesn't shorten it
function needs(j,all){const ix=s=>SID.indexOf(s),at=Math.max(ix(j.step),...SID.filter(s=>s!=='review'&&(j.seen?.[s]||j.touched?.[s])&&worked(j,s)).map(ix)),got=s=>opened(j,s)||ix(s)<=at,L=all.filter(i=>i.lv==='err'&&!skipped(j,i.s)),r=i=>(i.k==='error'?0:100)+ix(i.s);
 return{now:L.filter(i=>i.k==='error'||got(i.s)).sort((a,b)=>r(a)-r(b)),ahead:SID.filter(s=>!skipped(j,s)&&!got(s))}}
function needHTML(j,p){const {now,ahead}=needs(j,p.all),st=s=>STEPS.find(x=>x.id===s)?.t||'',id=esc(j.id),fin=phaseOf(j)==='final'||jobGroup(j)==='test',wait=jobGroup(j)==='test'&&outcome(j)==='go'&&phaseOf(j)!=='final',open=HF.need===j.id,by=[...new Set(now.map(i=>i.s))].map(s=>[s,now.filter(i=>i.s===s)]),show=open?by:by.slice(0,6),
  row=i=>{const bad=i.k==='error'&&!i.b,k=needKind(i),t=i.n||i.m,sub=bad?(i.n?i.m:NICON.bad[0]):i.k==='error'?'Skipped':NICON[k][0];return`<li><button type="button" class="nrow${i.k==='error'?' er':''}" data-open="${id}" data-ix="${esc(needKey(i))}"><svg viewBox="0 0 24 24" aria-hidden="true">${NICON[bad?'bad':k][1]}</svg><span class="nt"><b>${esc(t)}</b><span>${esc(sub)}</span></span><i aria-hidden="true"></i></button></li>`},
  // a section says what kind of thing it needs. How many, and which, show once it is opened
  kinds=L=>{const w=[['photo','photos'],['num','readings'],['ans','answers'],['sig','a signature']].filter(([k])=>L.some(i=>needKind(i)===k)).map(x=>x[1]);return w.length>1?w.slice(0,-1).join(', ')+' and '+w[w.length-1]:w[0]},
  sec=([s,L])=>{const er=L.some(i=>i.k==='error'),k=j.id+'|'+s;return`<li><details class="nsec${er?' er':''}" data-nsec="${esc(k)}" ${HF.secs.has(k)?'open':''}><summary><span class="pill ${er?'er':'lf'} mk" aria-hidden="true">${er?'!':''}</span><span class="nt"><b>${esc(st(s))}</b><span>${er?'To fix':'Incomplete'}: needs ${kinds(L)}</span></span><i aria-hidden="true"></i></summary><div class="nin"><p class="muted">${boxW(L)}. Tap one to go straight to it.</p><ul>${L.map(row).join('')}</ul><button type="button" class="g" data-sec="${esc(s)}" data-id2="${id}">Open this section</button></div></details></li>`},
  rev=(t,b)=>`<div class="ndone"><p><b>${t}</b></p><button type="button" data-open="${id}" data-ix="review">${b}</button></div>`;
 return`<section class="need" aria-label="${partT('need',fin?'Before you submit':'Before you leave the home')}"><div class="hsec"><h2>${partT('need',fin?'Before you submit':'Before you leave the home')}</h2><span class="muted">${now.length&&!wait?'Tap a section to see what it needs.':''}</span></div>${wait?rev('Do the work first. Then start the final scope on Review.','Open Review')
  :now.length?`<ul class="nsecs">${show.map(sec).join('')}</ul>${by.length>6?`<button type="button" class="g" data-needall="${id}" aria-expanded="${open}">${open?'Show fewer':`Show all ${by.length} sections`}</button>`:''}`
  :ahead.length?`<div class="ndone"><p><b>Nothing is missing so far.</b></p></div>`:rev(`Nothing is missing. ${esc(nextStep(j,p)[1])}`,'Go to Review')}
  ${ahead.length&&!wait?`<p class="muted nah">${ahead.length===1?`One section to go: ${esc(st(ahead[0]))}.`:`Next up after that: ${esc(st(ahead[0]))}.`}</p>`:''}</section>`}
function homePieces(){const P=new Map(jobs.map(j=>[j.id,progress(j)])),q=HF.q.trim().toLowerCase(),all=!q&&HF.f==='all',up=jobs.filter(notUp).length,last=j=>j.opened||j.updated||j.created||0;
 // the job in hand: the one opened last that still has something to do
 const cur=jobs.filter(j=>j.opened&&!readOnly(j)&&jobGroup(j)!=='wait').sort((a,b)=>b.opened-a.opened)[0]||null,cp=cur&&P.get(cur.id),cs=cur?Math.max(0,SID.indexOf(cur.step)):0,hero=cur&&!partL('now')?.hide,lst=cur&&!partL('need')?.hide;
 const list=jobs.filter(j=>{if(hero&&all&&j===cur)return false;if(HF.f==='up'?!notUp(j):HF.f!=='all'&&jobGroup(j)!==HF.f)return false;if(!q)return true;return[j.v.cname,j.v.pid,j.v.addr,j.v.city,j.v.ally,j.status].join(' ').toLowerCase().includes(q)}).sort((a,b)=>last(b)-last(a));
 // yours to do comes first, then what waits on somebody else
 const groups=['audit','test','wait','sub'].map(k=>GROUPS.find(g=>g[0]===k)).map(([k,t,w])=>[k,t,w,list.filter(j=>jobGroup(j)===k)]).filter(g=>g[3].length);
 const nm=String(ME().auditor||lastUsed().auditor||'').trim(),hr=new Date().getHours(),hi=(hr<12?'Good morning':hr<17?'Good afternoon':'Good evening')+(nm?', '+nm.split(/\s+/)[0]:''),ini=nm.split(/\s+/).filter(Boolean).map(x=>x[0]).filter((x,i,A)=>!i||i===A.length-1).join('').toUpperCase(),go=`<button class="a big" data-new>${esc(partL('start')?.x||'+ Start a new audit')}</button>`,art=window.MHIART?.('scene')||'';
 return{start:`<div class="homehead"><div><p class="day">${esc(new Date().toLocaleDateString([],{weekday:'long',month:'long',day:'numeric'}))}${brand.tag===''?'':`<span class="tag proto">${esc(brand.tag||'Prototype · sample data')}</span>`}</p><h1>${esc(partL('start')?.h||hi)}</h1></div><div class="hr">${hero?go:''}<button type="button" class="who" data-tab="me" aria-label="Your details and settings">${ini?esc(ini):icon('me')}</button></div></div>${hero?'':`<section class="hero first" aria-label="Start"><div class="hart">${art}</div><div class="hbox"><h2>Ready for the next home?</h2><p>The app walks you through it and saves as you go.</p>${go}</div></section>`}${HOST.home()}`,
 now:cur?`<section class="job nowjob hero" aria-label="Current job"><div class="hart">${art}</div><div class="nj"><div class="lab">${homeT('now')}</div><h2>${esc(cur.v.cname||'New audit')}</h2><div>${jobWhere(cur)}</div><div class="stp">Section ${cs+1} of ${SID.length}: <b>${esc(STEPS[cs].t)}</b></div><div class="hmeter" role="img" aria-label="${cp.pct}% of sections complete"><i style="width:${cp.pct}%"></i></div><p class="hnext"><b>Next</b> ${esc(nextStep(cur,cp)[1])}</p>${datesHTML(cur)}</div><div class="nr"><button class="big" data-open="${esc(cur.id)}">Continue</button>${lst?'':`<div class="row">${secPills(cur.id,cp)}</div>`}</div><div class="hfoot">${jobMore(cur,cp)}<button class="g del" data-del="${esc(cur.id)}" aria-label="Delete ${esc(jName(cur))}">Delete</button></div></section>`:'',
 need:cur?needHTML(cur,cp):'',
 audits:jobs.length&&!list.length&&all?'':`<section class="alist" aria-label="${homeT('audits')}"><div class="hsec"><h2>${homeT('audits',hero&&all?'Other audits':'Your audits')}</h2></div>
 ${jobs.length>3||!all?`<div class="filters"><input id="hsearch" type="search" placeholder="Search customer, project ID, address, ally" aria-label="Search audits" value="${esc(HF.q)}"><div class="chipsf" role="group" aria-label="Show by stage">${[['all','All'],...GROUPS].map(([k,t])=>`<button type="button" class="g" data-hf="${k}" aria-pressed="${HF.f===k}">${t}</button>`).join('')}${up?`<button type="button" class="g" data-hf="up" aria-pressed="${HF.f==='up'}">Package not saved</button>`:''}</div></div>`:''}
 ${jobs.length?list.length?'':'<p class="muted" style="margin:18px 0">No audits match.</p>':'<div class="empty"><h3>No audits on this iPad yet</h3><p>Tap Start a new audit when you arrive at the home. The app walks you through it step by step and saves as you go.</p></div>'}
 ${groups.map(([k,t,w,L])=>`<div class="hgrp"><h3>${t}</h3><p class="muted">${w}</p><div class="jobs">${L.map(j=>jobCard(j,P.get(j.id))).join('')}</div></div>`).join('')}</section>`}}
/* ================= the four main screens and the bar between them ================= */
const ICON={home:'<path d="M3.5 11.5 12 4l8.5 7.5"/><path d="M6 10v9.5h12V10"/><path d="M10 19.5V14h4v5.5"/>',dash:'<path d="M4 20h16"/><path d="M7 16v-4M12 16V6M17 16V9"/>',help:'<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.6a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1.1.8-1.1 1.6"/><path d="M12 16.6v.1"/>',me:'<circle cx="12" cy="8.2" r="3.7"/><path d="M4.8 20c.6-3.8 3.4-5.8 7.2-5.8s6.600 2 7.200 5.800"/>'};
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICON[k]}</svg>`;
const ME=()=>{const m=LS.get('me',null);return isObj(m)?m:{}};
const partT=(k,d)=>esc(partL(k)?.h||d||HOMEP[k]);
const offGrid=()=>!!HOST.lock; // the version that keeps itself on the iPad
let STH='';
function dashPieces(){const last=j=>j.opened||j.updated||j.created||0,repJobs=jobs.slice().sort((a,b)=>last(b)-last(a)),T=HF.track?trackRows():[],c=(ty,m,x={})=>blkHTML({b:'chart',id:'b_front',ty,m,g:'stage',...x});
 return{nums:`<section aria-label="${partT('nums')}"><h2 class="sr">${partT('nums')}</h2><div class="grid hg">${DASHB.map(([ty,m,g,fx,h])=>c(ty,m,{...(g?{g}:{}),...(fx?{fx}:{}),...(h?{h}:{})})).join('')}</div></section>`,
 reports:jobs.length?`<section class="hsub" aria-label="Reports"><div class="hsec"><h2>${partT('reports')}</h2><span class="muted">For tracking and sharing. Nothing here changes an audit.</span></div><div class="cols"><div class="panel"><h3>One audit</h3><label class="l" for="rep-job">Audit</label><select id="rep-job">${repJobs.map(j=>`<option value="${esc(j.id)}" ${HF.rep===j.id?'selected':''}>${esc([j.v.cname||'New audit',j.v.pid].filter(Boolean).join(' · '))}</option>`).join('')}</select><div class="row" style="margin-top:12px"><button data-rexp="snap">Project snapshot</button><button class="g" data-rexp="sum">Summary report</button><button class="g" data-rexp="csv">Line items (CSV)</button></div></div>
  <div class="panel"><h3>All audits</h3><p class="muted">Where each job stands, its dates, cost and estimated savings.</p><div class="row"><button data-track aria-expanded="${!!HF.track}">${HF.track?'Hide the job tracker':'Show the job tracker'}</button><button class="g" data-trackcsv>Save as CSV</button></div></div></div>
  ${HF.track?`<div class="scroll trk"><table><thead><tr><th>Customer</th><th>Where it stands</th><th>Started</th><th>Reserved</th><th>Submitted</th><th>Cost</th><th>kWh / yr</th><th>Therms / yr</th></tr></thead><tbody>${T.map(({j,c,k,t})=>`<tr><td><b>${esc(j.v.cname||'New audit')}</b><div class="muted">${esc(j.v.pid||'')}${j.sample?j.demo?' · demo':' · sample':''}</div></td><td>${GROUPS.find(g=>g[0]===jobGroup(j))[1]}</td><td>${esc(dayT(j.created))}</td><td>${esc(j.resAt||'')}</td><td>${readOnly(j)?esc(j.subAt||''):''}</td><td>${money(c)}</td><td>${fx(k)}</td><td>${fx(t,1)}</td></tr>`).join('')}</tbody></table></div>`:''}</section>`:''}}
function helpPieces(){const ropen=$('#about')?.open,li=(s,t,x)=>`<li><span class="s">${s}</span><span><b>${t}</b><br><span class="muted">${x}</span></span></li>`,q=(t,x)=>`<details><summary>${t}</summary><p>${x}</p></details>`;
 return{how:`<section aria-label="${partT('how')}"><div class="hsec"><h2>${partT('how')}</h2></div><ol class="howl"><li><h3>Audit</h3><p>At the home, go through the sections in order. Each one shows what it still needs when you open it. Every answer is saved as you go.</p></li><li><h3>Reserve</h3><p>On Review, submit the reservation request. Ameren and Leidos check it in ALEET.</p></li><li><h3>Do the work</h3><p>Wait for the approval. Then start the final scope and do the work.</p></li><li><h3>Test out</h3><p>Measure again, record what was installed, and submit the incentive request.</p></li></ol></section>`,
 signs:`<section class="hsub" aria-label="${partT('signs')}"><div class="hsec"><h2>${partT('signs')}</h2></div><ul class="sgn">${li('<i class="bx"></i>','A highlighted box','It’s still empty and needs an answer.')}${li('<i class="pill lf mk"></i>','Incomplete','The section still has empty boxes. Nothing is wrong. Open it to see how many.')}${li('<i class="pill er mk">!</i>','To fix','Something in the section can’t be right, or a box was skipped.')}${li('<span class="chip warn">Warning</span>','A warning','Worth a second look. It won’t stop you.')}${li('<span class="chip ok">Ready</span>','Ready','Nothing is left in that section or audit.')}</ul></section>`,
 faq:`<section class="hsub faq" aria-label="${partT('faq')}"><div class="hsec"><h2>${partT('faq')}</h2></div>${q('What if there’s no signal?',offGrid()?'Keep working. The app opens and saves on this iPad without signal.':'An audit you have open keeps saving on this iPad. The page itself needs signal to open.')}${q('I changed an answer by accident','Tap Undo in the message at the bottom. It stays for a few seconds.')}${q('I deleted an audit by mistake','Open Settings and look under Deleted audits. Tap Put back.')}${q('How do I keep my audits safe?','Open Settings and tap Back up all audits. It saves one file with every audit and photo.')}${q('Something changed after I submitted the reservation','Find the audit on Home and tap Revise. Make the change, then submit it again on Review.')}${q('What does the app use the camera and photos for?','Only the pictures you add to an audit. Choose photos shows the app just the ones you pick. They stay on this iPad until you save or share a file.')}${q('Where are the terms of use?','Open Settings and look under Terms of use.')}${offGrid()?q('I forgot the app passcode','Tap Forgot passcode on the passcode screen. After a 10 minute wait you choose a new one. Your audits stay.'):''}</section>`,
 about:`<details class="cat" id="about" ${ropen?'open':''}><summary>${partT('about')}</summary><p class="muted" style="max-width:70ch">The field app captures only what has to be seen, measured or photographed at the home. Everything else is filled in once, somewhere else, and flows in.</p>
 <div class="scroll"><table><thead><tr><th>Captured</th><th>Where</th><th>Why</th></tr></thead><tbody>
 <tr><td>Customer, tier, address, project ID, service type</td><td>Reservation (Salesforce) → prefilled, locked</td><td>Typed once by intake; no retyping or typos in the field</td></tr>
 <tr><td>Prices, measure codes, H&S vs authorized category</td><td>Program catalog (office) → locked in the app</td><td>Ends free-text "Other" lines and double coding${NOTE.double?` (${esc(NOTE.double)})`:''}</td></tr>
 <tr><td>Readings, conditions, equipment, photos</td><td>Field app at each stop</td><td>Validated on the spot; photos tied to the field that needs them</td></tr>
 <tr><td>kWh / therm estimates (IL TRM)</td><td>Back office calculation from the field data</td><td>Auditors shouldn't maintain TRM tables on an iPad</td></tr>
 <tr><td>Terms & conditions, Ally agreement</td><td>Shown at signing, stored by version</td><td>Legal text doesn't belong in an editable sheet</td></tr>
 <tr><td>QC inspection</td><td>Same record, opened by the FutEE inspector</td><td>Compares ally-reported numbers with retests automatically</td></tr></tbody></table></div>
 <p class="note muted">Prototype: audits and photos are kept on this iPad until their upload package is saved. Sample customers and photos are invented.</p>${window.MHIGATE?.plate(brand)||''}</details>`}}
function mePieces(){const m=ME(),lk=LS.get('look','')||'',L=lastUsed(),v=k=>has(m[k])?m[k]:L[k]||'',set=(k,b,x='')=>`<section class="setc" aria-label="${partT(k)}" ${x}><h2>${partT(k)}</h2>${b}</section>`,tools=isAdmin?`<div class="row">${window.MHIEDIT?'<button type="button" data-edlay="">App editor</button>':''}<button type="button" class="g" data-admin>Program settings</button></div><p class="muted">App editor changes the screens. Program settings changes the prices.</p>`:HOST.owner?.()||'',app=HOST.about();
 return{you:set('you',`<p class="muted">New audits start with these filled in.</p><div class="grid"><div><label class="l" for="me-n">Your name</label><input id="me-n" data-me="auditor" autocomplete="off" value="${esc(v('auditor'))}"></div><div><label class="l" for="me-a">Your company</label><select id="me-a" data-me="ally"><option value="">Choose…</option>${D.ALLIES.map(a=>`<option ${v('ally')===a?'selected':''}>${esc(a)}</option>`).join('')}</select></div><div><label class="l" for="me-b">BPI ID (optional)</label><input id="me-b" data-me="bpi" autocomplete="off" value="${esc(v('bpi'))}"></div></div>`),
 look:set('look',`<div class="seg" role="group" aria-label="${partT('look')}">${[['','Match the iPad'],['light','Light'],['dark','Dark']].map(([k,t])=>`<button type="button" data-look="${k}" aria-pressed="${lk===k}">${t}</button>`).join('')}</div>`),
 lock:window.MHIGATE?set('lock',window.MHIGATE.settings()):'',
 store:set('store',`<div id="storeslot">${STH}</div>${binHTML()}<div class="row" style="margin-top:12px"><button type="button" class="g" data-reset>Reload sample audits</button></div>`),
 demo:set('demo',`<p>Four made-up homes that open at any stage, from the audit to the payment. Use them to show the app or to practice.</p><div class="row"><button type="button" data-demos>Open the demo homes</button></div>`),
 legal:set('legal',`<p>${window.MHIGATE?.agreed()?.at?`You agreed to the terms on ${esc(new Date(window.MHIGATE.agreed().at).toLocaleDateString([],{year:'numeric',month:'long',day:'numeric'}))}.`:'The terms of use for this app.'}</p><div class="row"><button type="button" class="g" data-tou>Read the terms</button></div><p class="muted">Partner names and logos belong to their owners.</p>`),
 tools:tools?set('tools',tools):'',app:app?set('app',app):''}}
const pieces=v=>v==='dash'?dashPieces():v==='help'?helpPieces():v==='me'?mePieces():homePieces();
const mainHTML=v=>{const PC=pieces(v);return(v==='home'?tabsHTML():`<h1 class="pgh">${SCRN[v]}</h1>`)+(LAY?flowHTML(LAY[v],PC):PARTS[v].map(k=>PC[k]).join('\n '))};
function home(){const v=isMain()?S.view:'home',more=new Set([...$$('#app .job details[open]')].map(x=>x.closest('.job').querySelector('[data-open]')?.dataset.open)),bopen=$('#bin')?.open;
 $('#app').innerHTML=mainHTML(v);limFill();
 $$('#app .job').forEach(x=>{if(more.has(x.querySelector('[data-open]')?.dataset.open))x.querySelector('details').open=true});
 if(bopen&&$('#bin'))$('#bin').open=true;if(v==='me')storeNow()}
const storeNow=()=>storageHTML().then(h=>{STH=h;const x=$('#storeslot');if(x&&S.view==='me')x.innerHTML=h}).catch(()=>{});
/* ---- the bar ---- */
const tabAt=()=>Math.max(0,SCR.indexOf(isMain()?S.view:'home'));
function tabbar(){let b=$('#tabbar');const on=onFront();document.body.classList.toggle('front',on);document.body.classList.toggle('inaud',S.view==='audit');if(!b){b=document.createElement('nav');b.id='tabbar';b.setAttribute('aria-label','Main screens');b.innerHTML=`<i></i>${SCR.map(k=>`<button type="button" data-tab="${k}">${icon(k)}<span>${SCRN[k]}</span></button>`).join('')}`;document.body.appendChild(b)}
 b.hidden=!on;b.style.setProperty('--at',tabAt());[...b.querySelectorAll('button')].forEach((x,i)=>x.setAttribute('aria-current',i===tabAt()?'page':'false'))}
// a still copy of a screen, only to be looked at while the real one moves
function ghost(html,x){const A=$('#app'),g=html==null?A.cloneNode(true):document.createElement('main');if(html!=null)g.innerHTML=html;g.removeAttribute('id');g.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));g.classList.add('ghost');g.inert=true;g.setAttribute('aria-hidden','true');
 const r=A.getBoundingClientRect();g.style.cssText=`top:${r.top+scrollY+(x||0)}px;left:${r.left}px;width:${r.width}px`;document.body.appendChild(g);return g}
const canSlide=()=>calm()!=='auto'&&!!$('#app').animate,EASE='cubic-bezier(.3,.9,.3,1)';
let sliding=null;const slideEnd=()=>{const f=sliding;sliding=null;f?.()};
function mainGo(to,quiet){slideEnd();if(!SCRN[to])return;const from=tabAt(),i=SCR.indexOf(to),A=$('#app');if(S.view===to){if(scrollY>0)scrollTo({top:0,behavior:calm()});return}
 if(FX.on)fxStop();document.activeElement?.blur?.();posSave();const sl=!quiet&&onFront()&&from!==i&&canSlide(),y0=scrollY,g=sl?ghost():null;S={view:to,id:null,step:'job'};render();const y=POS[posKey()]||0;if(y)scrollTo(0,y);
 if(g){const d=i>from?1:-1,w=innerWidth,o={duration:320,easing:EASE};g.style.top=parseFloat(g.style.top)-y0+scrollY+'px';g.animate([{transform:'none'},{transform:`translateX(${-d*w}px)`}],{...o,fill:'forwards'});const a=A.animate([{transform:`translateX(${d*w}px)`},{transform:'none'}],o);sliding=()=>{g.remove();try{a.cancel()}catch(e){}};a.onfinish=()=>{if(sliding)slideEnd()}}}
/* ---- sliding with a finger ---- */
function swipeInit(){const A=$('#app');let t=null;
 // not from anything that uses a sideways drag itself, nor from the edge the iPad uses to go back
 const free=e=>{if(!isMain()&&S.view!=='page'||EDT?.on&&!EDT.pv||$('dialog[open]')||drawing||(window.visualViewport?.scale||1)>1.05)return false;const x=e.touches[0].clientX;if(e.touches.length!==1||x<26||x>innerWidth-26)return false;if(document.activeElement?.matches?.('input,select,textarea'))return false;
  for(let n=e.target;n&&n!==A&&n.nodeType===1;n=n.parentElement){if(n.matches('input,select,textarea,canvas,video,[data-h],[contenteditable]'))return false;if(n.scrollWidth>n.clientWidth+4&&/auto|scroll/.test(getComputedStyle(n).overflowX))return false}return true};
 const drop=()=>{if(!t)return;t.g?.remove();A.style.transform='';A.style.willChange='';$('#tabbar')?.classList.remove('drag');t=null};
 A.addEventListener('touchstart',e=>{if(t?.end)return;if(t){if(t.lock)back();else t=null;return}if(!free(e))return;slideEnd();const p=e.touches[0];t={x:p.clientX,y:p.clientY,at:tabAt(),dx:0,T:[[p.clientX,e.timeStamp]]}},{passive:true});
 A.addEventListener('touchmove',e=>{if(!t||t.end)return;if(e.touches.length!==1)return t.lock?back():drop();const p=e.touches[0],dx=p.clientX-t.x,dy=p.clientY-t.y;
  if(!t.lock){if(Math.abs(dy)>10&&Math.abs(dy)*1.6>=Math.abs(dx))return void(t=null);if(Math.abs(dx)<12||Math.abs(dx)<=1.6*Math.abs(dy))return;t.lock=1;t.x+=Math.sign(dx)*12;$('#tabbar')?.classList.add('drag')}
  if(e.cancelable)e.preventDefault();t.T.push([p.clientX,e.timeStamp]);if(t.T.length>6)t.T.shift();let d=p.clientX-t.x;const to=t.at+(d<0?1:-1),w=innerWidth;if(!SCR[to])d*=.25;t.dx=d;
  if(canSlide()){if(SCR[to]&&t.to!==to){t.g?.remove();t.g=null;t.to=to;const v=SCR[to];let y=POS[v+'||']||0;t.g=ghost(mainHTML(v),0);t.g.style.top=parseFloat(t.g.style.top)+scrollY-y+'px';limFill()}else if(!SCR[to]&&t.g){t.g.remove();t.g=null;t.to=null}
   A.style.willChange='transform';A.style.transform=`translateX(${d}px)`;if(t.g)t.g.style.transform=`translateX(${d+(d<0?w:-w)}px)`;$('#tabbar')?.style.setProperty('--at',Math.max(0,Math.min(3,t.at-d/w)))}
 },{passive:false});
 const run=(x,then)=>{const T=t,w=innerWidth,o={duration:Math.max(140,Math.min(280,Math.abs(x-T.dx)*.6)),easing:EASE,fill:'forwards'};T.end=1;$('#tabbar')?.classList.remove('drag');const s=T.dx<0?w:-w;if(!canSlide()||!T.g&&x)return then();
  T.g?.animate([{transform:`translateX(${T.dx+s}px)`},{transform:`translateX(${x+s}px)`}],o);const a=A.animate([{transform:`translateX(${T.dx}px)`},{transform:`translateX(${x}px)`}],o);let done=0;const f=()=>{if(done++)return;try{a.cancel()}catch(e){}then()};sliding=f;a.onfinish=()=>{if(sliding===f)sliding=null;f()}};
 function back(){$('#tabbar')?.style.setProperty('--at',t.at);run(0,drop)}
 A.addEventListener('touchend',()=>{if(!t)return;if(!t.lock)return void(t=null);if(t.end)return;const a=t.T[0],b=t.T[t.T.length-1],v=(b[0]-a[0])/Math.max(1,b[1]-a[1]),to=t.at+(t.dx<0?1:-1),w=innerWidth;
  if(SCR[to]&&(Math.abs(t.dx)>w*.28||Math.abs(t.dx)>40&&Math.abs(v)>.45&&Math.sign(v)===Math.sign(t.dx))){$('#tabbar')?.style.setProperty('--at',to);run(t.dx<0?-w:w,()=>{drop();mainGo(SCR[to],1)})}else back()},{passive:true});
 A.addEventListener('touchcancel',()=>{if(t?.lock&&!t.end)back();else if(!t?.end)t=null},{passive:true});
 // a tap that ends a slide is not a press on what is under it
 A.addEventListener('click',e=>{if(t?.lock){e.preventDefault();e.stopPropagation()}},true);
 // the bar steps aside for the keyboard
 const box=e=>e.target.matches?.('input:not([type=checkbox]):not([type=radio]):not([type=file]),textarea');document.addEventListener('focusin',e=>{if(box(e))document.body.classList.add('typing')});document.addEventListener('focusout',()=>document.body.classList.remove('typing'));
 document.addEventListener('change',e=>{const k=e.target.dataset?.me;if(!k||!KEEP.includes(k))return;LS.set('me',{...ME(),[k]:String(e.target.value).trim().slice(0,120)});toast('Saved')});
 document.addEventListener('click',e=>{const b=e.target.closest?.('button');if(!b)return;if(b.dataset.tab)return mainGo(b.dataset.tab);if(b.dataset.look!==undefined&&b.closest('.setc')){const G=window.MHIGATE,was=G?.eff?.();LS.set('look',b.dataset.look);home();if(G?.flip)G.flip(was,()=>brandNow(),b.dataset.look||LAY?.theme?.md);else brandNow()}})}
const readOnly=j=>stIdx(j)>=3&&!j.reopen;
function audit(){const j=J();if(!j){S.view='home';return render()}if(!SID.includes(S.step))S.step='job';const all=issues(j);const st=STEPS.find(s=>s.id===S.step)||STEPS[0];
const ro=readOnly(j);const rail=STEPS.map((s,i)=>{const si=all.filter(x=>x.s===s.id&&x.lv==='err');const sk=skipped(j,s.id);const vis=j.seen?.[s.id]||s.id===st.id,e=sk||ro?0:nErr(si),l=sk||ro?0:nLeft(si);return`<button data-step="${s.id}" aria-current="${s.id===st.id?'step':'false'}" class="${sk?'skip':e?'err':vis&&!si.length?'done':''}"><span class="n">${sk?'–':vis&&!si.length?'✓':i+1}</span><span>${esc(s.t)}<small>${sk?(s.id==='install'&&outcome(j)==='go'?'locked until the work is done':'skipped'):esc(s.where.split('—')[0])}</small></span><span class="cts">${e?'<span class="pill er mk" role="img" aria-label="To fix">!</span>':l?'<span class="pill lf mk" role="img" aria-label="Incomplete"></span>':''}</span></button>`}).join('');
 const sIss=stepIssues(j,st.id,all);const idx=SID.indexOf(st.id);
 const body=skipped(j,st.id)?(st.id==='install'&&outcome(j)==='go'?`<div class="banner info"><b>Locked until the work is done.</b> This page opens once the reservation is approved and you tap Start final scope on Review. It holds everything measured after the work: final blower door, final pressure pan, fan airflow, installed equipment and the combustion retest.</div>${earlyPost(j).length?`<div class="card"><b>Final readings already typed on this audit</b><p class="muted" style="margin:4px 0 0">They are kept, and you'll be asked to check them when this page opens.</p><ul>${earlyPost(j).map(([a,b])=>`<li>${esc(a)}: ${esc(b)}</li>`).join('')}</ul></div>`:''}`:'<div class="banner info">Skipped because the audit ended (safety stop or walk-away). Go to Review to sign.</div>'):st.secs.filter(x=>!x.show||x.show(j)).map(x=>`<div class="sec"><h3>${esc(x.h)}</h3>${x.note?`<p class="muted">${esc(x.note)}</p>`:''}${secBody(x,j,all,sIss)}</div>`).join('');
 const stops=all.filter(i=>i.lv==='stop'&&i.s===st.id);
 const railKey=ro?'':`<div class="key"><span><i class="pill lf mk"></i> Incomplete</span><span><i class="pill er mk">!</i> To fix: skipped or wrong</span></div>`;
 $('#app').innerHTML=`${dmBar(j)}<div class="shell"><nav class="rail" aria-label="Audit sections">${rail}${railKey}</nav><section><div class="stephead"><div><div class="where">Section ${idx+1} of ${SID.length} · ${esc(st.where)}</div><h2>${esc(st.t)}</h2>${ally2On(j)&&WHOS.includes(st.id)&&!skipped(j,st.id)?`<div class="whoby"><span>Done by</span>${whoBtns(j,whoOf(j,st.id),'data-who','Who did this part')}</div>`:''}</div><div class="row">${ro||skipped(j,st.id)?'':sIss.some(i=>i.lv==='err')?countChips(sIss):st.id==='review'?'':'<span class="chip ok">Section complete</span>'}${sIss.filter(i=>i.lv==='warn').length?`<span class="chip warn">${sIss.filter(i=>i.lv==='warn').length} warning${sIss.filter(i=>i.lv==='warn').length===1?'':'s'}</span>`:''}</div></div>
 ${stops.map(s=>`<div class="banner stop">${esc(s.m)}</div>`).join('')}${st.id!=='review'?holds(j).map(h=>`<div class="banner warn">Hold: ${esc(h)}</div>`).join(''):''}
 ${body}<div class="footer"><button class="g" data-back1 data-step="${SID[idx-1]||SID[0]}" ${idx?'':'disabled'}>← Back</button><span class="at">Section ${idx+1} of ${SID.length}${ro?'':` · ${st.id==='review'?(p=>p.errs?secAll(p):'done')(progress(j)):sIss.some(i=>i.lv==='err')?[nErr(sIss)?errsW(nErr(sIss)):'',nLeft(sIss)?nLeft(sIss)+' to fill in':''].filter(Boolean).join(', '):'done'}`}</span>${(()=>{const nx=SID.slice(idx+1).find(x=>!skipped(j,x));const st2=STEPS.find(x=>x.id===nx);return nx?`<button data-next="${nx}">Next: ${esc(st2?.t||'')} →</button>`:'<span class="muted">Last section</span>'})()}</div></section></div>`;
 if(readOnly(j)){const sec=$('#app section');sec.classList.add('ro');sec.insertAdjacentHTML('afterbegin',`<div class="banner info">Submitted ${esc(j.subAt||'')} · ${esc(j.status)}. This audit is read-only now; Ameren / Leidos review it in ALEET.${isAdmin?' Use “Reopen for corrections” on Review if they send it back.':''}</div>`);sec.querySelectorAll('input,select,textarea,button').forEach(el=>{if(el.closest('.rail,.footer'))return;const d=el.dataset;if(d.step||d.next||d.go||d.goto!==undefined||d.exp||d.upload!==undefined||d.qci!==undefined||d.reopen!==undefined||d.stage!==undefined||d.unlock!==undefined||d.del||el.tagName==='SUMMARY')return;el.disabled=true})}
 $$('#app section input').forEach(x=>x.setAttribute('enterkeyhint','next'));if(!ro)markEmpty(all);hydrateImgs();limFill();initSig();railFollow();fxAfter(j,all)}
// keep the current step visible in the step bar (horizontal on iPad portrait, vertical on wide screens)
let railPos={l:0,t:0};function railFollow(){const r=$('.rail'),c=r&&r.querySelector('[aria-current=step]');if(!c)return;const horiz=getComputedStyle(r).flexDirection==='row';r.scrollLeft=railPos.l;r.scrollTop=railPos.t;const go=()=>{const o=horiz?{left:Math.max(0,c.offsetLeft-(r.clientWidth-c.offsetWidth)/2)}:{top:Math.max(0,c.offsetTop-(r.clientHeight-c.offsetHeight)/2)};try{r.scrollTo({...o,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}catch(e){if(o.left!=null)r.scrollLeft=o.left;else r.scrollTop=o.top}};requestAnimationFrame(go);r.onscroll=()=>{railPos={l:r.scrollLeft,t:r.scrollTop}}}
/* ---- guided error fixing: first error → next → … → back to Review ---- */
const FX={on:false,kind:null,cur:null,fid:null,skip:new Set(),fixed:0};let fxTyping=false,fxT=null;
const fxKey=i=>i.s+'|'+i.f;
function fxList(j,all){all=all||issues(j);const seen=new Set(),out=[];SID.forEach(sid=>{if(skipped(j,sid))return;all.forEach(i=>{if(i.s!==sid||i.lv!=='err')return;const k=fxKey(i);if(seen.has(k)||(FX.on&&FX.kind&&i.k!==FX.kind&&k!==FX.cur))return;seen.add(k);out.push(i)})});return out}
function fxStart(kind){const j=J();FX.on=true;FX.kind=kind||null;FX.skip=new Set();FX.fixed=0;FX.cur=null;fxGo(j)}
function fxStop(msg){FX.on=false;FX.kind=null;FX.cur=null;FX.fid=null;clearTimeout(fxT);$('#fxbar')?.remove();if(msg)toast(msg)}
function fxGo(j){clearTimeout(fxT);const L=fxList(j).filter(i=>!FX.skip.has(fxKey(i)));
 if(!L.length){const sk=FX.skip.size,n=FX.fixed;fxStop();posSave();S.step='review';j.step='review';save();render();toast(sk?`Done. ${sk} passed over, still listed on Review`:`All done${n?` (${n})`:''}. Back to Review`);return}
 const t=L[0];FX.cur=fxKey(t);(j.seen=j.seen||{})[S.step]=1;S.step=t.s;j.step=t.s;save();render();
 setTimeout(()=>fxFocus(t),60)}
function fxLocate(t,quiet){const byId=document.getElementById('f-'+t.f);if(byId)return byId;
 const ph=t.f&&document.querySelector(`[data-phk="${CSS.escape(t.f)}"]`);if(ph)return ph;
 if(t.f==='sig'){const u=[...$$('[data-sigst]')].find(x=>!x.classList.contains('ok'));if(u)return u.closest('div').parentElement;const tb=[...$$('[data-terms]')].find(x=>x.getAttribute('aria-pressed')!=='true');if(tb)return tb}
 const L=[...$$('section .msg.err,section .msg.left,section .msg.stop')].filter(x=>!x.closest('ul.iss'));const m=L.find(x=>x.dataset.m===t.m)||L.find(x=>x.textContent.includes(t.m.slice(0,30)));if(!m)return quiet?null:L[0]||$('section .sec');
 // the blank box the message is about, found by its label inside the same section
 if(t.b){const sec=m.closest('.sec'),lo=t.m.toLowerCase(),who=lo.split(/:| \d/)[0];const E=[...(sec?.querySelectorAll('input:not([type=file]):not([disabled]),select:not([disabled]),textarea:not([disabled])')||[])].filter(x=>!x.value&&x.id!=='msearch'&&!x.closest('.eqpick'));
  const nm=x=>(x.getAttribute('aria-label')||x.id&&sec.querySelector(`label[for="${CSS.escape(x.id)}"]`)?.textContent||'').toLowerCase().replace(/, empty, to fill in$/,'').replace(/\s*[*(].*$/,'').trim();
  const near=E.filter(x=>(x.closest('.card,tr')?.textContent.toLowerCase().includes(who)));const hit=near.find(x=>nm(x)&&lo.includes(nm(x)))||E.find(x=>nm(x)&&lo.includes(nm(x)))||near[0];if(hit)return hit}
 if(quiet)return null;const d=m.closest('details.lefts');if(d)d.open=true;return m}
// boxes in tables and cards get the same color as the fields
function markEmpty(all){all.forEach(i=>{if(i.s!==S.step||i.k!=='left'||!i.b||document.getElementById('f-'+i.f)||i.f==='sig')return;const el=fxLocate(i,1);if(el?.matches('input,select,textarea')&&!el.value)el.classList.add('lfi')})}
// open a step at the first thing left or wrong
function goIssue(j,i,nav_){if(nav_&&S.step!==i.s)nav(i.s,'jump');setTimeout(()=>{const el=fxLocate(i);if(!el)return;try{el.scrollIntoView({block:'center',behavior:'smooth'})}catch(e){}const inp=el.matches('input,select,textarea')?el:el.querySelector('input:not([type=file]),textarea');if(inp)try{inp.focus({preventScroll:true})}catch(e){}const box=el.closest('.f,tr,.card')||el;box.classList.remove('fxhl');void box.offsetWidth;box.classList.add('fxhl')},60)}
function fxFocus(t){const el=fxLocate(t);fxBar();if(!el)return;el.scrollIntoView({block:'center',behavior:'smooth'});
 const inp=el.matches('input,select,textarea')?el:el.querySelector('input:not([type=file]),select,textarea');FX.fid=inp?.id||null;
 if(inp&&inp.id){try{inp.focus({preventScroll:true})}catch(e){}}
 const box=el.closest('.f,tr,.card')||el;box.classList.remove('fxhl');void box.offsetWidth;box.classList.add('fxhl')}
function fxAfter(j,all){if(!FX.on||S.view!=='audit')return;const L=fxList(j,all).filter(i=>!FX.skip.has(fxKey(i)));
 const still=L.some(i=>fxKey(i)===FX.cur);if(still){fxBar(L.length);return}
 if(fxTyping){fxBar(L.length,true);return}
 FX.fixed++;fxBar(L.length,true);clearTimeout(fxT);fxT=setTimeout(()=>{if(FX.on&&!drawing)fxGo(J())},700)}
function fxBar(left,ok){const j=J();if(!j)return;if(left==null)left=fxList(j).filter(i=>!FX.skip.has(fxKey(i))).length;const cur=fxList(j).find(i=>fxKey(i)===FX.cur);
 let b=$('#fxbar');if(!b){b=document.createElement('div');b.id='fxbar';b.setAttribute('role','status');document.body.appendChild(b)}
 b.innerHTML=`<div class="in"><span class="chip ${ok?'ok':cur?.k==='left'?'lfc':'bad'}">${ok?'Done ✓':cur?.k==='left'?'To fill in':'Error'}</span><span class="t">${ok?(left?`Next one coming up · ${left} to go`:'That was the last one'):esc((STEPS.find(x=>x.id===cur?.s)||{}).t||'')+' · '+esc((FIELDS.find(f=>f.id===cur?.f)||{}).l?(FIELDS.find(f=>f.id===cur?.f).l+': '):'')+esc(cur?.m||'')}</span><span class="muted">${ok?'':left+' to go'}</span><span class="sp"></span><button class="g" data-fxexit>Stop</button><button data-fxnext>Next →</button></div>`}
/* ---- keeping the place ---- */
const POS={};let lastKey='',popping=false,navAt=0;
const posKey=()=>S.view+'|'+(S.id||'')+'|'+(S.view==='audit'?S.step:'');
const posSave=()=>{POS[posKey()]=window.scrollY||0};
const goY=y=>{if(y>0)requestAnimationFrame(()=>window.scrollTo(0,y))};
let atT;function atSave(){if(EDT?.on)return;try{const o=LS.get('at',null)||{},p=isObj(o.pos)?o.pos:{};if(S.view==='audit'&&S.id){delete p[S.id];p[S.id]={s:S.step,y:Math.round(window.scrollY||0)};const k=Object.keys(p);if(k.length>40)delete p[k[0]]}
 localStorage.setItem('mhiaudit.at',JSON.stringify({view:S.view,id:S.id,step:S.step,y:Math.round(window.scrollY||0),t:Date.now(),pos:p}))}catch(e){}}
addEventListener('scroll',()=>{clearTimeout(atT);atT=setTimeout(()=>{posSave();atSave()},400)},{passive:true});
try{history.scrollRestoration='manual'}catch(e){}
// each screen is a step in the browser's history, so the back gesture goes to the screen before instead of leaving the page
function hist(){if(EDT?.pv)return;const k=posKey();if(k===lastKey)return;const first=!lastKey;lastKey=k;if(popping)return;try{const st={mhi:1,view:S.view,id:S.id,step:S.step};first?history.replaceState(st,''):history.pushState(st,'')}catch(e){}}
addEventListener('popstate',e=>{const t=e.state;if(!t||t.mhi!==1)return;if(window.MHIGATE?.on){try{history.pushState({mhi:1,view:S.view,id:S.id,step:S.step},'')}catch(x){}return}slideEnd();if(EDT?.pv){EDT.back();try{history.pushState({mhi:1,view:'edit',id:'~ed',step:'job'},'')}catch(x){}return}const g=$('#dlg');if(g?.open){g.close();try{history.pushState({mhi:1,view:S.view,id:S.id,step:S.step},'')}catch(x){}return}
 if(FX.on)fxStop();posSave();clearTimeout(dt);const j=jobs.find(x=>x.id===t.id),ok=!!SCRN[t.view]||(t.view==='page'&&LAY?.pages.some(p=>p.id===t.id))||(t.view==='admin'&&isAdmin&&ADM)||(j&&SID.includes(t.step));S=ok?{view:t.view,id:t.id||null,step:t.step||'job'}:{view:'home',id:null,step:'job'};if(j&&S.view==='audit'){j.step=S.step;save()}popping=true;try{render()}finally{popping=false}goY(POS[posKey()])});
function nav(to,how){const j=J(),from=S.step;if(!j||!SID.includes(to))return;posSave();(j.seen=j.seen||{})[from]=1;let n=0;
 // moving on past a step turns its blanks into errors; going back never does
 if(SID.indexOf(to)>SID.indexOf(from)&&!readOnly(j)&&!skipped(j,from)&&how!=='jump'){const was=j.touched?.[from];(j.touched=j.touched||{})[from]=1;if(!was)n=issues(j).filter(i=>i.s===from&&i.k==='error'&&i.b).length}
 S.step=to;j.step=to;navAt=Date.now();save();render();if(how==='back')goY(POS[posKey()]);
 if(n)snack(`${n} skipped on ${STEPS.find(x=>x.id===from).t}.`,'Go back',()=>nav(from,'back'))}
function openAudit(id){const j=jobs.find(x=>x.id===id);if(!j)return;posSave();S={view:'audit',id,step:SID.includes(j.step)?j.step:'job'};j.opened=Date.now();save();render();const p=(LS.get('at',null)||{}).pos?.[id];if(p&&p.s===S.step)goY(p.y);else atSave()}
/* ---- undo: an answer that was changed, cleared or removed can be put back for a few seconds ---- */
let UN=null,unT;const phLater=new Set();
function snack(text,act,fn){clearTimeout(unT);let b=$('#undo');if(!b){b=document.createElement('div');b.id='undo';b.setAttribute('role','status');document.body.appendChild(b)}b.innerHTML=`<span>${esc(text)}</span><button type="button" data-undo>${esc(act)}</button>`;UN={fn};unT=setTimeout(snackOff,8000)}
function snackOff(){clearTimeout(unT);UN=null;$('#undo')?.remove();const used=phUsed();phLater.forEach(id=>{if(!used.has(id))phDel(id)});phLater.clear()}
const jparse=x=>x===undefined?undefined:JSON.parse(x);
function diffPaths(a,b){const o=[],S_=JSON.stringify;new Set([...Object.keys(a),...Object.keys(b)]).forEach(k=>{if(['updated','opened','step','seen','touched','_ph'].includes(k)||S_(a[k])===S_(b[k]))return;const oa=a[k]??{},ob=b[k]??{};if(isObj(oa)&&isObj(ob)&&k!=='sync'&&(isObj(a[k])||isObj(b[k])))new Set([...Object.keys(oa),...Object.keys(ob)]).forEach(q=>{if(S_(oa[q])!==S_(ob[q]))o.push([k,q,S_(oa[q]),S_(ob[q])])});else o.push([k,null,S_(a[k]),S_(b[k])])});return o}
const pathNow=(j,[k,q])=>JSON.stringify(q===null?j[k]:(j[k]||{})[q]);
function offerUndo(id,before,label){const j=jobs.find(x=>x.id===id);if(!j||readOnly(j))return;const P_=diffPaths(JSON.parse(before),JSON.parse(JSON.stringify(j)));if(!P_.length)return;
 snack(label,'Undo',()=>{const j=jobs.find(x=>x.id===id);if(!j)return;P_.forEach(([k,q,was])=>{const v=jparse(was);if(q===null){if(v===undefined)delete j[k];else j[k]=v}else{j[k]=j[k]||{};if(v===undefined)delete j[k][q];else j[k][q]=v}});j.updated=Date.now();save();phLater.clear();toast('Put back');rerender()});UN.id=id;UN.paths=P_}
// what a tap is about to change, in words; null when there is nothing to put back
function undoWords(d,j,b){const L=id=>(FIELDS.find(f=>f.id===id)||{}).l||'Answer';
 if(d.seg)return has(j.v[d.seg])?`${L(d.seg)}: ${j.v[d.seg]===d.v?'cleared':`changed from ${j.v[d.seg]} to ${d.v}`}`:null;
 if(d.multi)return`${(j.v[d.multi]||[]).includes(d.v)?'Cleared':'Marked'}: ${d.v}`;
 if(d.pseg){const c=getPath(j,d.pseg);return has(c)?`Answer ${c===d.v?'cleared':'changed'}`:null}
 if(d.appseg){const [i,k]=d.appseg.split('|'),c=j.v.apps?.[i]?.[k];return has(c)&&c!==d.v?'Answer changed':null}
 if(d.fanw!==undefined)return'Window answer changed';if(d.rm)return'Photo removed';if(d.apprm!==undefined)return'Appliance removed';if(d.fanrm!==undefined)return'Fan removed';if(d.rml!==undefined)return'Measure removed';if(d.mirm!==undefined)return'Trip removed';if(d.ancrm!==undefined)return'Item removed';
 if(d.sigclear)return has(sigStore(d.sigclear.split('|')[0])[d.sigclear.split('|')[1]])?'Signature cleared':null;
 if(d.terms)return j.terms?.[d.terms]?'Acceptance cleared':null;if(d.ni!==undefined)return j.scope[+d.ni]?.ni?'Marked installed':'Marked not installed';if(d.eqs)return'Installed equipment answer changed';if(d.who!==undefined||d.whol!==undefined)return b.getAttribute('aria-pressed')==='true'?null:`Done by ${b.textContent}`;if(d.revcancel!==undefined)return'Revision cancelled';return null}
let tapK='',tapT=0;
$('#app').addEventListener('click',e=>{const b=e.target.closest?.('button');if(!b||b.disabled)return;const d=b.dataset;
 // a second tap in the same place within half a second is a bounce, not an answer
 if(d.seg||d.multi||d.pseg||d.appseg||d.fanw!==undefined||d.ni!==undefined||d.eqs||d.terms||d.next||d.fanadd||d.appadd!==undefined||d.miadd!==undefined||d.ancadd!==undefined||d.addm||d.rml!==undefined||d.fanrm!==undefined||d.apprm!==undefined||d.mirm!==undefined||d.ancrm!==undefined||d.rm){const k=d.next?'next':JSON.stringify(d),now=Date.now();if(k===tapK&&now-tapT<(d.next?450:350)){e.stopImmediatePropagation();e.preventDefault();return}tapK=k;tapT=now}
 const j=S.view==='audit'?J():null;if(!j)return;const w=undoWords(d,j,b);if(!w)return;const id=j.id,was=JSON.stringify(j);setTimeout(()=>offerUndo(id,was,w),0)},true);
let held=null;$('#app').addEventListener('focusin',e=>{const t=e.target;if(S.view==='audit'&&J()&&t.matches('input:not([type=file]):not([type=search]),select,textarea'))held={id:t.id,v:t.value,was:JSON.stringify(J())}});
$('#app').addEventListener('change',e=>{const t=e.target;if(S.view!=='audit'||!held||held.id!==t.id||!J())return;const h=held,id=S.id,nm=(document.querySelector(`label[for="${CSS.escape(t.id)}"]`)?.textContent||t.getAttribute('aria-label')||'Answer').replace(/, empty, to fill in$/,'').replace(/\s*\*\s*$/,'').trim();
 if(h.v!==''&&h.v!==t.value&&(t.tagName==='SELECT'||t.type==='date'||t.value===''))setTimeout(()=>offerUndo(id,h.was,`${nm}: ${t.value===''?'cleared':'changed'}`),0);else if(t.dataset.eqpick)setTimeout(()=>offerUndo(id,h.was,'Equipment filled in'),0);
 held={id:t.id,v:t.value,was:null};setTimeout(()=>{if(held&&held.id===t.id&&J())held.was=JSON.stringify(J());},50)},true);
// typing over what an undo would put back drops the offer
document.addEventListener('input',()=>{if(UN?.paths)setTimeout(()=>{const j=UN&&jobs.find(x=>x.id===UN.id);if(UN?.paths&&(!j||UN.paths.some(p=>pathNow(j,p)!==p[3])))snackOff()},0)});
function render(){fxTyping=false;SIGOPEN='';if(EDT)EDT.sync(S.view);band();tabbar();hist();if(isMain())home();else if(S.view==='page')pageView();else if(S.view==='edit')return EDT.view();else if(S.view==='admin')adminView();else if(S.view==='qci')qciView();else audit();snap();window.scrollTo?.(0,0);atSave()}
let reFocus=false;function rerender(){if(drawing){clearTimeout(dt);dt=setTimeout(rerender,500);return}const od=S.view==='audit'?[...$$('#app details')].map(x=>x.open):[];const y=window.scrollY;const a=document.activeElement?.id;const pos=document.activeElement?.selectionStart;fxTyping=!!(FX.on&&a&&a===FX.fid&&document.activeElement.matches('input:not([type=file]),textarea'));band();if(S.view==='admin')return;if(S.view==='qci')qciView();else if(S.view==='audit')audit();else return;if(a){const e=document.getElementById(a);if(e){reFocus=true;try{e.focus({preventScroll:true})}finally{reFocus=false}try{if(pos!=null)e.setSelectionRange(pos,pos)}catch(x){}}}if(od.length){const nd=$$('#app details');if(nd.length===od.length)nd.forEach((x,i)=>{x.open=od[i]})}window.scrollTo(0,y)}

/* ---- moving on to the next box, and keeping it in sight above the keyboard ---- */
// everything that can be answered on this step, in reading order
const boxes=()=>[...($('#app section')?.querySelectorAll('input:not([type=file]):not([type=search]):not([type=checkbox]),select,textarea,.seg,.ph')||[])].filter(e=>!(e.disabled||e.closest('[hidden],details:not([open]),.eqpick,.footer,.sigw')||e.id==='stage-sel'||e.matches('.seg')&&!e.querySelector('button:not([disabled])')));
const boxEmpty=e=>e.matches('.seg')?!e.querySelector('[aria-pressed=true]'):e.matches('.ph')?!e.querySelector('img'):!e.value;
const boxKey=e=>e.id||JSON.stringify({...(e.matches('.seg')?e.querySelector('button').dataset:e.dataset),v:0});
const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';
// the part of the screen nothing covers: not the keyboard, not the bars that stay put
function seenArea(){const v=window.visualViewport;let top=v?v.offsetTop:0,bot=top+(v?v.height:innerHeight);const H=bot-top;
 ['#savebar','.band','.rail'].forEach(s=>{const e=$(s);if(!e||e.hidden)return;const r=e.getBoundingClientRect();if(s==='.band'){if(r.height&&r.top<=top+70&&r.bottom>top)top=r.bottom+4;return}if(r.width>innerWidth*.6&&r.height<H*.4&&r.top<=top+4&&r.bottom>top)top=r.bottom});
 ['.footer','#fxbar','#undo'].forEach(s=>{const e=$(s);if(!e)return;const r=e.getBoundingClientRect();if(r.height&&r.top<bot&&r.bottom>=bot-140&&r.top>top+H*.4)bot=r.top});return[top,bot]}
// on: moving to this box, so it also comes up from the bottom third
function keepSeen(el,on){if(!el?.isConnected||(window.visualViewport?.scale||1)>1.05)return;const [top,bot]=seenArea(),w=el.closest('.f,tr'),b=(w&&w.getBoundingClientRect().height<(bot-top)*.7?w:el).getBoundingClientRect(),low=on?bot-(bot-top)*.3:bot-8;if(b.top>=top+8&&b.bottom<=low)return;
 const d=b.top-(top+Math.max(12,(bot-top)*.22));if(Math.abs(d)>2)window.scrollBy({top:d,behavior:calm()})}
let hereT;function goBox(t,any){const k=boxKey(t),typed=t.matches('input,select')||any&&t.matches('textarea');if(typed)t.focus({preventScroll:true});else{const a=document.activeElement;if(a&&a!==document.body)a.blur?.()}
 setTimeout(()=>{const e=boxes().find(x=>boxKey(x)===k);if(!e)return;$$('.here').forEach(x=>x.classList.remove('here'));if(!typed){e.classList.add('here');if(!e.matches('textarea')){e.tabIndex=-1;e.focus({preventScroll:true})}}clearTimeout(hereT);hereT=setTimeout(()=>$$('.here').forEach(x=>x.classList.remove('here')),2500);keepSeen(e,1)},40)}
// from a box that was typed in: the very next one, optional or not. From a choice: the next empty one.
function moveOn(k,any){const L=boxes(),i=L.findIndex(e=>boxKey(e)===k);if(i<0)return;const t=any?L[i+1]:L.slice(i+1).find(boxEmpty);if(t)return goBox(t,any);if(any)document.activeElement?.blur?.();
 const n=$('.footer [data-next]');if(n&&!boxes().some(boxEmpty)){n.classList.remove('fxhl');void n.offsetWidth;n.classList.add('fxhl')}}
function typedOn(t){const k=boxKey(t);t.blur();if(FX.on)return;clearTimeout(dt);rerender();moveOn(k,1)}
// numbers with a fixed length are done when the last digit is in
const FULL={zip:v=>/^\d{5}$/.test(v),pid:v=>/^AMIL\d{10}$/i.test(v.trim()),phone:v=>/^[2-9]\d{9}$/.test(v.replace(/\D/g,''))};
function moveInit(){const A=$('#app');let was=null,pick=null;const on=()=>S.view==='audit'&&J()&&!readOnly(J());
 A.addEventListener('focusin',e=>{const t=e.target;if(t.matches('input,select,textarea'))was={k:boxKey(t),v:t.value};if(reFocus||S.view==='home'||!t.matches('input:not([type=file]):not([type=checkbox]),textarea'))return;const id=t;[80,420].forEach(ms=>setTimeout(()=>{if(document.activeElement===id)keepSeen(id)},ms))});
 window.visualViewport?.addEventListener('resize',()=>{const t=document.activeElement;if(t?.matches?.('#app input,#app textarea')&&S.view!=='home')keepSeen(t)});
 A.addEventListener('keydown',e=>{const t=e.target;if(e.key!=='Enter'||e.isComposing||!on()||!t.matches('input:not([type=file]):not([type=search]):not([type=checkbox])')||!t.closest('section'))return;e.preventDefault();typedOn(t)});
 A.addEventListener('input',e=>{const t=e.target;const f=t.closest('.f.lf');if(f&&t.value)f.classList.remove('lf');if(t.value)t.classList.remove('lfi');
  const k=t.dataset.f,p=was&&was.k===boxKey(t)?was.v:'';was={k:boxKey(t),v:t.value};if(!FULL[k]||!on()||FX.on||e.inputType!=='insertText'||!FULL[k](t.value)||FULL[k](p)||t.selectionEnd!==t.value.length)return;typedOn(t)});
 A.addEventListener('click',e=>{const s=e.target.closest?.('button')?.closest('.seg');pick=s&&on()&&!FX.on&&S.step!=='review'&&!e.target.closest('[data-multi]')&&boxes().includes(s)&&boxEmpty(s)?boxKey(s):null},true);
 A.addEventListener('click',()=>{if(!pick)return;const k=pick;pick=null;const s=boxes().find(x=>boxKey(x)===k);if(s&&!boxEmpty(s))moveOn(k)});
 A.addEventListener('focusin',e=>{if(e.target.matches('select'))sel={k:boxKey(e.target),e:!e.target.value}});let sel=null;
 A.addEventListener('change',e=>{const t=e.target;if(t.tagName!=='SELECT'||!on()||FX.on||S.step==='review'||t.closest('.eqpick')||!t.value)return;const k=boxKey(t),emp=sel&&sel.k===k&&sel.e;sel=null;if(emp)moveOn(k)})}

/* ================= QCI ================= */
const QSPEC={'EE-AS':['Bypasses sealed at floor penetrations, chases, tubs, registers','Photos show sealing before insulation'],'EE-BELLY':['Belly patched and sealed at every access cut','Fill reaches R-30; no voids at probe points','Ducts not crushed, registers not blocked'],'EE-MEMB':['Membrane fastened and taped'],'EE-ATT11':['Depth markers visible; fill to capacity','Target R met (pre-HUD 30 / post-HUD 38 / vented 49)'],'EE-ATT19':['Depth markers visible; fill to capacity','Target R met'],'EE-ATT30':['Depth markers visible; fill to capacity','Target R met'],'RCM-DPKG':['Boots fastened and sealed to floor (UL-181)','Trunk seams and end caps sealed','Final pressure pan < 3 Pa'],'RCM-XOVER':['Supported with straps and saddle, no sag','Collars sealed UL-181; Tyvek hammock'],'RCM-VB':['≤ 0.1 perm, 12 in laps, 6 in up piers, seams taped'],'RCM-VENT':['Exterior dampered cap; R-7 duct; sealed'],'EE-FAN':['ENERGY STAR model; flow measured ≥ required','Ducted outside, R-7, dampered cap'],'EE-FANL':['ENERGY STAR model; flow measured ≥ required','Ducted outside, R-7, dampered cap'],'HS-DRYER':['Metal / semi-rigid duct through skirting, cap installed'],'HS-COMBO':['Combo alarm installed and tested'],'RCM-WHDOOR':['Solid door closes fully, weatherstripped'],'RCM-NONHUD':['HUD-approved unit installed; old vent capped'],'HVAC-HP25':['AHRI matches; ≥ 14 SEER2 / 8.1 HSPF2','Line set, pad, disconnect, condensate OK'],'HVAC-HPWH':['ENERGY STAR unit; clearances and condensate OK'],'HVAC-TSTAT':['Installed, connected to Wi-Fi, customer shown']};
function qciIssues(j){const q=j.qci||{},o=[];const push=(f,lv,m)=>o.push({f,lv,m});
 ['date','inspector','type'].forEach(k=>{if(!has(q[k]))push(k,'err','Required')});
 const ar=num(j.v.cfm_post),qr=num(q.cfm);if(!isFinite(qr))push('cfm','err','QC CFM50 retest required');else if(isFinite(ar)){const d=qr-ar,pct=d/ar*100;if(Math.abs(d)>Math.max(100,ar*.1))push('cfm','bad',`Variance ${d>0?'+':''}${fx(d)} CFM (${fx(pct,1)}%) exceeds ±10% / 100 CFM`)}
 Object.entries(q.ppq||{}).forEach(([k,x])=>{if(num(x)>=3)push('ppq','bad',`Register ${k} reads ${x} Pa (≥ 3)`)});
 if(num(q.amb)>=9)push('amb','bad','Ambient CO ≥ 9 ppm at inspection');
 PJ(j).scope.filter(l=>!l._ni).forEach(l=>{const m=q.m?.[l.code]||{};if(!m.res)push('m-'+l.code,'err',`${lineName(l)}: verify`);if(m.res==='Fail')push('m-'+l.code,'bad',`${lineName(l)}: fails spec`);if(has(m.vq)&&num(m.vq)<num(l.q)*.9)push('m-'+l.code,'bad',`${lineName(l)}: verified ${m.vq} vs reported ${l.q}`)});
 return o}
function qciResult(j){const i=qciIssues(j);const bad=i.filter(x=>x.lv==='bad').length,err=i.filter(x=>x.lv==='err').length;return{i,bad,err,res:err?'Incomplete':bad===0?'Pass':bad<=2?'Pass with corrections':'Fail'}}
function qciView(){const j=J();if(!j){S.view='home';return render()}const q=j.qci||(j.qci={date:today(),m:{},ppq:{},docs:{}});q.m=q.m||{};q.ppq=q.ppq||{};q.docs=q.docs||{};const R=qciResult(j);
 const inp=(k,l,o={})=>`<div class="f"><label class="l" for="q-${k}">${esc(l)}${o.req?' <span class="req">*</span>':''}</label>${o.o?`<div class="seg">${o.o.map(x=>`<button type="button" data-qseg="${k}" data-v="${esc(x)}" aria-pressed="${q[k]===x}">${esc(x)}</button>`).join('')}</div>`:`<input id="q-${k}" data-q="${k}" ${o.date?'type="date"':''} ${o.n?'inputmode="decimal"':''} value="${esc(q[k])}">`}${R.i.filter(x=>x.f===k).map(x=>`<div class="msg ${x.lv==='bad'?'err':'err'}">${esc(x.m)}</div>`).join('')}</div>`;
 const ar=num(j.v.cfm_post),qr=num(q.cfm);
 $('#app').innerHTML=`<div class="qbrand">${brand.logo?`<img src="${esc(onWhite(brand.logo))}" alt="Ameren Illinois Energy Efficiency Program">`:'<div class="logo-slot">Logo slot<br>add under Branding</div>'}${brand.mark?`<img class="mh" src="${esc(onWhite(brand.mark))}" alt="Mobile Home Initiative">`:''}<div><div class="muted" style="font-weight:600">${esc(brand.org)}</div><h2>${esc(brand.prog)} · Quality Control Inspection</h2><div class="muted impl">${brand.implLogo?`<img src="${esc(onWhite(brand.implLogo))}" alt="FutEE">`:''}${esc(brand.impl)} · DRAFT form</div></div><span class="sp" style="flex:1"></span><div style="text-align:right"><span class="chip ${R.res==='Pass'?'ok':R.res==='Fail'?'bad':R.res==='Incomplete'?'':'warn'}" style="font-size:15px">${esc(R.res)}</span></div></div>
 <div class="figs"><div><b>${esc(j.v.pid||'—')}</b><span>Project ID</span></div><div><b>${esc(j.v.cname||'—')}</b><span>${esc([j.v.addr,j.v.city].filter(Boolean).join(', '))}</span></div><div><b>${esc(j.v.ally||'—')}</b><span>Program Ally</span></div><div><b>${R.bad}</b><span>Findings</span></div></div>
 <div class="sec"><h3>Inspection</h3><div class="grid">${inp('date','Inspection date',{date:1,req:1})}${inp('inspector','FutEE inspector',{req:1})}${inp('type','Inspection type',{o:['Final','In-progress','Desk review'],req:1})}${inp('present','Customer present',{o:['Yes','No']})}</div></div>
 <div class="sec"><h3>Test verification</h3><div class="scroll"><table><thead><tr><th>Test</th><th>Ally reported</th><th>QC retest</th><th>Result</th></tr></thead><tbody>
  <tr><td>Final CFM50</td><td>${fx(ar)}</td><td><input id="q-cfm" data-q="cfm" inputmode="decimal" value="${esc(q.cfm)}" aria-label="QC CFM50" style="max-width:140px"></td><td>${isFinite(qr)&&isFinite(ar)?`<span class="var" style="color:${Math.abs(qr-ar)>Math.max(100,ar*.1)?'var(--bad)':'var(--ok)'}">${qr-ar>0?'+':''}${fx(qr-ar)} CFM (${fx((qr-ar)/ar*100,1)}%)</span>`:'—'}</td></tr>
  <tr><td>Ambient CO (ppm)</td><td>${esc(j.v.amb_co)}</td><td><input id="q-amb" data-q="amb" inputmode="decimal" value="${esc(q.amb)}" aria-label="QC ambient CO" style="max-width:140px"></td><td>${num(q.amb)>=9?'<span class="var" style="color:var(--bad)">≥ 9 ppm</span>':has(q.amb)?'OK':'—'}</td></tr>
  ${Object.entries(j.v.ppf||{}).filter(([,x])=>has(x)).map(([k,x])=>`<tr><td>Pressure pan ${esc(k)}</td><td>${esc(x)} Pa</td><td><input id="qp-${esc(k)}" data-ppq="${esc(k)}" inputmode="decimal" value="${esc(q.ppq[k])}" aria-label="QC pan ${esc(k)}" style="max-width:140px"></td><td>${has(q.ppq[k])?(num(q.ppq[k])>=3?'<span class="var" style="color:var(--bad)">≥ 3 Pa</span>':'OK'):'—'}</td></tr>`).join('')}
 </tbody></table></div><p class="muted">Variance tolerance (±10% or 100 CFM, whichever is larger) is a proposed FutEE standard — confirm before use.</p></div>
 <div class="sec"><h3>Measure verification</h3>${PJ(j).scope.filter(l=>!l._ni).map(l=>{const m=MC[l.code],x=q.m[l.code]||{};return`<div class="card"><div class="row" style="justify-content:space-between"><b>${esc(m.name)}</b><span class="chip">${esc(D.CAT[m.cat])}</span></div>
  <div class="grid"><div><span class="l">Reported</span><div class="calc">${esc(l.q)} ${esc(m.unit)}</div></div><div><label class="l" for="vq-${l.code}">Verified qty</label><input id="vq-${l.code}" data-mv="${l.code}|vq" inputmode="decimal" value="${esc(x.vq)}"></div><div><span class="l">Meets spec</span><div class="seg">${['Pass','Fail','N/A'].map(o=>`<button type="button" data-mres="${l.code}" data-v="${o}" aria-pressed="${x.res===o}">${o}</button>`).join('')}</div></div></div>
  ${(QSPEC[l.code]||[]).length?`<ul class="muted" style="margin:8px 0 0">${QSPEC[l.code].map(s=>`<li>${esc(s)}</li>`).join('')}</ul>`:''}
  <div class="grid"><div class="f"><label class="l" for="mn-${l.code}">Finding / note</label><input id="mn-${l.code}" data-mv="${l.code}|note" value="${esc(x.note)}"></div><div class="f"><span class="l">Photo</span>${photoHTML('q_'+l.code,j,1)}</div></div>
  ${R.i.filter(i=>i.f==='m-'+l.code&&i.lv==='bad').map(i=>`<div class="msg err">${esc(i.m)}</div>`).join('')}</div>`}).join('')||'<p class="muted">No scope on this job.</p>'}</div>
 <div class="sec"><h3>Documentation & customer</h3><div class="grid">${[['wb','Workbook complete and matches field'],['ph','Required photos present'],['sig','Signature page signed'],['war','1-year written warranty given'],['alarm','Working smoke/CO alarm present']].map(([k,l])=>`<div class="f"><span class="l">${l}</span><div class="seg">${['Yes','No'].map(o=>`<button type="button" data-qdoc="${k}" data-v="${o}" aria-pressed="${q.docs[k]===o}">${o}</button>`).join('')}</div></div>`).join('')}${inp('sat','Customer satisfaction (1–5)',{o:['1','2','3','4','5']})}</div>
  <div class="f" style="margin-top:12px"><label class="l" for="q-comments">Customer comments</label><input id="q-comments" data-q="comments" value="${esc(q.comments)}"></div></div>
 <div class="sec"><h3>Result & corrective actions</h3><div class="banner ${R.res==='Pass'?'ok':R.res==='Incomplete'?'info':'warn'}">${esc(R.res)}${R.res!=='Pass'&&R.res!=='Incomplete'?` — corrections due by ${esc(addDays(q.date||today(),14))} (14 days, proposed)`:''}</div>
  ${R.i.filter(x=>x.lv==='bad').length?`<table class="stack"><thead><tr><th>Finding</th><th>Required action</th></tr></thead><tbody>${R.i.filter(x=>x.lv==='bad').map((x,i)=>`<tr><td>${esc(x.m)}</td><td><input id="ca-${i}" data-ca="${i}" value="${esc(q.ca?.[i])}" aria-label="Corrective action"></td></tr>`).join('')}</tbody></table>`:''}
  <div class="cols" style="margin-top:12px">${sigHTML('qci','insp','Inspector signature',0)}${sigHTML('qci','ally','Program Ally (acknowledges findings) signature',0)}</div>
  <div class="row" style="margin-top:16px"><button data-qexp>Download QCI report</button><button class="g" data-back>Back to the audit</button></div></div>`;
 hydrateImgs();initSig()}
async function qciDoc(j){const q=j.qci,R=qciResult(j);const ph=async k=>{const ids=j.p[k]||[];const out=[];for(const id of ids){const d=await phGet(id);if(d)out.push(`<img src="${d}" style="width:160px;height:120px;object-fit:cover;margin:4px;border-radius:4px">`)}return out.join('')};
 let meas='';for(const l of PJ(j).scope.filter(l=>!l._ni)){const x=q.m?.[l.code]||{};meas+=`<tr><td>${esc(MC[l.code].name)}<br><small>${esc(D.CAT[MC[l.code].cat])}</small></td><td>${esc(l.q)} ${esc(MC[l.code].unit)}</td><td>${esc(x.vq)}</td><td class="${x.res==='Fail'?'no':x.res==='Pass'?'ok':''}">${esc(x.res||'—')}</td><td>${esc(x.note)}${await ph('q_'+l.code)}</td></tr>`}
 const c=brand.c1,lg=await toData(brand.logo),mk=await toData(brand.mark),fl=await toData(brand.implLogo);return`<!DOCTYPE html><html><head><meta charset="utf-8"><title>QCI ${esc(j.v.pid)}</title><style>body{font:14px/1.45 Arial,sans-serif;color:#111;max-width:900px;margin:24px auto;padding:0 20px}.hd{display:flex;gap:18px;align-items:center;border-bottom:5px solid ${brand.c2};padding-bottom:12px}.hd img{max-height:60px}.hd img.mk{max-height:48px}.ft{display:flex;align-items:center;gap:8px;font-size:12px;color:#555;margin-top:24px;border-top:1px solid #ccc;padding-top:10px}.ft img{height:24px}h1{font-size:22px;margin:0;color:${c}}h2{font-size:16px;background:${c};color:#fff;padding:6px 10px;margin:22px 0 8px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #bbb;padding:6px 8px;text-align:left;vertical-align:top}th{background:#f1f4f8}.ok{color:#1d7a3e;font-weight:700}.no{color:#b3261e;font-weight:700}.res{font-size:20px;font-weight:700}.draft{color:#a35a00;font-weight:700}@media print{h2{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style></head><body>
 <div class="hd">${lg?`<img src="${lg}" alt="Ameren Illinois Energy Efficiency Program">`:''}${mk?`<img class="mk" src="${mk}" alt="Mobile Home Initiative">`:''}<div><div>${esc(brand.org)}</div><h1>${esc(brand.prog)} — Quality Control Inspection</h1><div>${esc(brand.impl)} · <span class="draft">DRAFT FORM</span></div></div></div>
 <h2>Project</h2><table><tr><th>Project ID</th><td>${esc(j.v.pid)}</td><th>Inspection date</th><td>${esc(q.date)}</td></tr><tr><th>Customer</th><td>${esc(j.v.cname)}<br>${esc(j.v.addr)}, ${esc(j.v.city)} ${esc(j.v.zip)}</td><th>Inspector</th><td>${esc(q.inspector)}</td></tr><tr><th>Program Ally</th><td>${esc(j.v.ally)}</td><th>Type · customer present</th><td>${esc(q.type)} · ${esc(q.present||'—')}</td></tr></table>
 <h2>Result</h2><p class="res ${R.res==='Pass'?'ok':'no'}">${esc(R.res)}</p>${R.res!=='Pass'?`<p>Corrections due by ${esc(addDays(q.date||today(),14))}.</p>`:''}
 <h2>Test verification</h2><table><tr><th>Test</th><th>Ally reported</th><th>QC retest</th></tr><tr><td>Final CFM50</td><td>${esc(j.v.cfm_post)}</td><td>${esc(q.cfm)}</td></tr><tr><td>Ambient CO (ppm)</td><td>${esc(j.v.amb_co)}</td><td>${esc(q.amb)}</td></tr>${Object.entries(q.ppq||{}).map(([k,x])=>`<tr><td>Pressure pan ${esc(k)}</td><td>${esc(j.v.ppf?.[k])}</td><td>${esc(x)}</td></tr>`).join('')}</table>
 <h2>Measure verification</h2><table><tr><th>Measure</th><th>Reported</th><th>Verified</th><th>Spec</th><th>Notes / photos</th></tr>${meas}</table>
 <h2>Findings & corrective actions</h2><table><tr><th>Finding</th><th>Required action</th></tr>${R.i.filter(x=>x.lv==='bad').map((x,i)=>`<tr><td>${esc(x.m)}</td><td>${esc(q.ca?.[i])}</td></tr>`).join('')||'<tr><td colspan="2">None</td></tr>'}</table>
 <h2>Documentation & customer</h2><table>${[['wb','Workbook complete'],['ph','Photos present'],['sig','Signature page'],['war','Warranty given'],['alarm','Smoke/CO alarm']].map(([k,l])=>`<tr><th>${l}</th><td>${esc(q.docs?.[k]||'—')}</td></tr>`).join('')}<tr><th>Satisfaction</th><td>${esc(q.sat||'—')} / 5 · ${esc(q.comments)}</td></tr></table>
 <h2>Signatures</h2><table><tr><th>Inspector</th><td>${q.sig?.insp?`<img src="${q.sig.insp}" style="height:60px">`:''}</td><th>Program Ally</th><td>${q.sig?.ally?`<img src="${q.sig.ally}" style="height:60px">`:''}</td></tr></table>
 <div class="ft">${fl?`<img src="${fl}" alt="FutEE">`:''}<span>${esc(brand.impl)} · Made with ${esc(appN())} (prototype) · ${esc(appC())} · Open in a browser and print to PDF.</span></div></body></html>`}

/* ================= admin: program pricing (owner only) ================= */
let ADM=null,dbh=null,cfgSrc='built-in defaults';
function adminView(){if(!isAdmin){S.view='home';return home()}ADM=ADM||JSON.parse(JSON.stringify(CFG));const P=ADM.prices,A=ADM.as,Mi=ADM.mile;
 const rows=BASE.filter(m=>!m.custom).concat(ADM.added||[]).map(m=>{const o={...m,...(P[m.code]||{})};const ad=(ADM.added||[]).includes(m);const k=ad?'add:'+m.code:m.code;
  return`<tr class="${o.active===false?'muted':''}"><td>${esc(m.code)}${ad?' <span class="chip warn">new</span>':''}</td><td><input data-adm="${esc(k)}|name" value="${esc(o.name)}" aria-label="Name"></td><td><select data-adm="${esc(k)}|cat" aria-label="Category">${Object.keys(D.CAT).map(c=>`<option value="${c}" ${o.cat===c?'selected':''}>${esc(D.CAT[c])}</option>`).join('')}</select></td><td><input data-adm="${esc(k)}|unit" value="${esc(o.unit)}" style="max-width:90px" aria-label="Unit"></td><td>${o.tiered?'<span class="muted">tiers below</span>':o.money?'<span class="muted">actual</span>':`<input data-adm="${esc(k)}|price" inputmode="decimal" value="${esc(o.price)}" style="max-width:100px" aria-label="Price">`}${!ad&&P[m.code]&&has(P[m.code].price)&&P[m.code].price!==m.price?`<div class="muted" style="font-size:12px">built-in ${money(m.price)}</div>`:''}</td><td><button type="button" class="g" data-admact="${esc(k)}" aria-pressed="${o.active!==false}">${o.active===false?'Retired':'Active'}</button></td></tr>`}).join('');
 const ni=(id,l,v,w)=>`<div class="f"><label class="l" for="${id}">${l}</label><input id="${id}" data-admx="${id}" value="${esc(v)}" ${w?'':'inputmode="decimal"'}></div>`;
 $('#app').innerHTML=`<section class="sec"><div class="row" style="justify-content:space-between"><div><h2>Program settings</h2><p class="muted">${esc(HOST.adminNote)} Source now: <b>${esc(cfgSrc)}</b>${CFG.updatedAt?` · last saved ${esc(CFG.updatedAt.slice(0,16).replace('T',' '))}`:''}.</p></div><div class="row"><button class="a" data-admsave>Save pricing</button><button class="g" data-brand>Look and logos</button><button class="g" data-admreset>Reset to built-in</button><button class="g" data-home>Done</button></div></div>${HOST.admin()}
 <div class="grid">${ni('a-py','Program year',ADM.py,1)}</div>
 <h3 style="margin-top:20px">Codes</h3><div class="scroll"><table class="lines"><thead><tr><th>Code</th><th>Name</th><th>Category</th><th>Unit</th><th>Price</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table></div>
 <h3 style="margin-top:20px">Add a code</h3><div class="row"><input id="n-code" placeholder="Code (e.g. RCM-NEW)" style="max-width:170px"><input id="n-name" placeholder="Name" style="flex:2 1 220px"><select id="n-cat">${Object.keys(D.CAT).map(c=>`<option value="${c}">${esc(D.CAT[c])}</option>`).join('')}</select><input id="n-unit" placeholder="Unit" style="max-width:110px"><input id="n-price" placeholder="$" inputmode="decimal" style="max-width:100px"><button class="g" data-admadd>Add</button></div>
 <h3 style="margin-top:20px">Air sealing (EE-AS) pay structure</h3><div class="row" style="margin-bottom:8px">${NOTE.py27?`<button class="g" data-admpy27>${esc(NOTE.py27)}</button>`:''}<button class="g" data-admpy26>Back to PY2026 tiers</button></div><div class="seg" style="max-width:420px">${[['tier','3 tiers · every CFM at the tier reached (PY2026)'],['marginal',`2 tiers · first 500, then the rest${NOTE.tag||''}`]].map(([k,l])=>`<button type="button" data-admas="${k}" aria-pressed="${A.mode===k}">${l}</button>`).join('')}</div>
 <div class="grid">${ni('as-b1','Tier 1 up to (CFM)',A.b1)}${ni('as-t1','Tier 1 $/CFM',A.t1)}${A.mode==='tier'?ni('as-b2','Tier 2 up to (CFM)',A.b2)+ni('as-t2','Tier 2 $/CFM',A.t2)+ni('as-t3','Tier 3 $/CFM',A.t3):ni('as-m2','Above tier 1 $/CFM',A.m2)}</div>
 <div class="scroll" style="margin-top:10px"><table><thead><tr><th>CFM50 reduction</th>${[300,500,501,750,1000,1001,1500,2000].map(r=>`<th>${r}</th>`).join('')}</tr></thead><tbody><tr><td>PY2026 3 tiers</td>${[300,500,501,750,1000,1001,1500,2000].map(r=>`<td>${money(asPay(r,DEFCFG().as))}</td>`).join('')}</tr><tr><td><b>As set here</b></td>${[300,500,501,750,1000,1001,1500,2000].map(r=>{const x=asPay(r,A),y=asPay(r,DEFCFG().as);return`<td><b>${money(x)}</b>${Math.abs(x-y)>.005?`<div class="muted" style="font-size:12px">${x>y?'+':'−'}${money(Math.abs(x-y))}</div>`:''}</td>`}).join('')}</tr></tbody></table></div><p class="muted">${esc(NOTE.as||'')}</p>
 <h3 style="margin-top:20px">Savings method</h3><div class="seg" style="max-width:640px">${[['aleet','Match ALEET (each measure on its own)'],['workbook','iPad workbook (envelope first, then HVAC)']].map(([k,l])=>`<button type="button" data-admsav="${k}" aria-pressed="${(ADM.sav||'aleet')===k}">${l}</button>`).join('')}</div><p class="muted">${esc(NOTE.sav||'')}</p>
 <h3 style="margin-top:20px">Mileage</h3><div class="seg" style="max-width:420px">${[['step','Step ($ per band)'],['mile','Per mile']].map(([k,l])=>`<button type="button" data-admmi="${k}" aria-pressed="${Mi.mode===k}">${l}</button>`).join('')}</div>
 <div class="grid">${ni('mi-free','Free miles (one way)',Mi.free)}${Mi.mode==='step'?ni('mi-step','Band size (miles)',Mi.step):''}${ni('mi-rate',Mi.mode==='step'?'$ per band':'$ per mile',Mi.rate)}${ni('mi-max','Paid up to (miles)',Mi.max)}<div class="f"><span class="l">Per person</span><div class="seg yn">${['Yes','No'].map(o=>`<button type="button" data-admper="${o}" aria-pressed="${(Mi.per?'Yes':'No')===o}">${o}</button>`).join('')}</div></div></div>
 <p class="muted" style="margin-top:14px">Prices lock on each job when its reservation is submitted, so changes here never move a reserved job. To change one job's line, use Override on the scope.</p></section>`}
function admGet(k){if(k.startsWith('add:'))return(ADM.added||[]).find(a=>a.code===k.slice(4));return ADM.prices[k]=ADM.prices[k]||{}}
async function admSave(){const X=id=>$('#'+id)?.value;const A=ADM.as,Mi=ADM.mile;ADM.py=X('a-py')||ADM.py;
 [['as-b1','b1'],['as-t1','t1'],['as-b2','b2'],['as-t2','t2'],['as-t3','t3'],['as-m2','m2']].forEach(([i,k])=>{if(X(i)!=null&&isFinite(num(X(i))))A[k]=num(X(i))});
 [['mi-free','free'],['mi-step','step'],['mi-rate','rate'],['mi-max','max']].forEach(([i,k])=>{if(X(i)!=null&&isFinite(num(X(i))))Mi[k]=num(X(i))});
 Object.keys(ADM.prices).forEach(c=>{const b=BASE.find(m=>m.code===c),o=ADM.prices[c];if(!b)return;Object.keys(o).forEach(f=>{if(o[f]===b[f]||(f==='active'&&o[f]!==false))delete o[f]});if(!Object.keys(o).length)delete ADM.prices[c]});
 ADM.updatedAt=new Date().toISOString();const prev=CFG;CFG=JSON.parse(JSON.stringify(ADM));applyCfg();try{localStorage.setItem('mhiaudit.cfg',JSON.stringify(CFG))}catch(e){}
 if(dbh){try{await dbh.doc('config/pricing').set(CFG);await dbh.doc('pricelog/'+Date.now().toString(36)).set({at:CFG.updatedAt,py:CFG.py,changed:Object.keys(CFG.prices).length,added:(CFG.added||[]).length,as:CFG.as,mile:CFG.mile});cfgSrc=HOST.shared;toast(HOST.saved)}catch(e){toast('Saved on this device only — shared save failed')}}else toast('Saved on this device (shared settings unavailable here)');
 ADM=null;render()}

/* ================= upload package + sync status ================= */
// Pilot: "Upload" saves one .zip per submission for the MHI SharePoint upload folder.
// Production: SYNC.send posts the same package to the program record store, and ALEET / Salesforce take it from there.
const CRCT=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc32=u=>{let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=CRCT[(c^u[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0};
function zipper(){const enc=new TextEncoder(),parts=[],cent=[];let off=0,count=0;const d=new Date(),tm=(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1),dt=((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate();
 return{add(f){const nm=enc.encode(f.name),data=typeof f.data==='string'?enc.encode(f.data):f.data,crc=crc32(data);
  const h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(10,tm,true);h.setUint16(12,dt,true);h.setUint32(14,crc,true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,nm.length,true);parts.push(new Uint8Array(h.buffer),nm,new Blob([data]));
  const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(12,tm,true);c.setUint16(14,dt,true);c.setUint32(16,crc,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,nm.length,true);c.setUint32(42,off,true);cent.push(new Uint8Array(c.buffer),nm);off+=30+nm.length+data.length;count++},
 end(){const cs=cent.reduce((a,x)=>a+x.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,count,true);e.setUint16(10,count,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
 return new Blob([...parts,...cent,new Uint8Array(e.buffer)],{type:'application/zip'})}}}
const zipBlob=files=>{const z=zipper();files.forEach(f=>z.add(f));return z.end()};
const durl2u8=u=>{const b=atob(String(u).split(',')[1]||'');const a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a};
const VIEWKEYS=['opened','seen','touched','step','updated','sync','thumbs','_ph','bk'];
const recOf=j=>{const o={};Object.keys(j).forEach(k=>{if(!VIEWKEYS.includes(k))o[k]=j[k]});return o};
const fnv=s=>{let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)}return(h>>>0).toString(16)};
const fpOf=j=>fnv(JSON.stringify(recOf(j)));
const pkgKind=j=>stIdx(j)>=3||(phaseOf(j)==='final'&&j.status!=='Draft')?'IR':'RR';
function syncState(j){if(!j.sync)return'none';return j.sync.fp===fpOf(j)?'ok':'changed'}
const syncChip=j=>{const s=syncState(j);return s==='ok'?`<span class="chip ok" title="Upload package saved ${esc(String(j.sync.at).slice(0,16).replace('T',' '))}">Uploaded ✓</span>`:s==='changed'?'<span class="chip warn">Changed since upload</span>':(j.resAt||stIdx(j)>=1)?'<span class="chip bad">Not uploaded</span>':''};
const safe=s=>String(s||'').replace(/[^A-Za-z0-9._-]+/g,'-').replace(/^-+|-+$/g,'');
async function buildPackage(j){const pid=safe(j.v.pid||'NOPID'),kind=pkgKind(j),rev=(j.rr||[]).length,stamp=today();const base=`${pid}_${kind}${kind==='RR'&&rev?'-rev'+rev:''}_${stamp}`;const files=[];const photos={},sigs={};
 for(const [k,ids] of Object.entries(j.p||{})){photos[k]=[];for(let i=0;i<ids.length;i++){const d=await phGet(ids[i]);if(!d)continue;const nm=`photos/${pid}_${safe(k)}_${i+1}.jpg`;files.push({name:nm,data:durl2u8(d)});photos[k].push(nm)}}
 Object.entries(j.sig||{}).forEach(([k,d])=>{if(d){const nm=`signatures/${pid}_${safe(k)}.png`;files.push({name:nm,data:durl2u8(d)});sigs[k]=nm}});
 const rec={package:{schema:1,kind,reservation_rev:rev||null,generated:new Date().toISOString(),app:appN()+' (prototype)',aleet_stage:j.status,aleet_type:aleetType(j),savings_method:CFG.sav||'aleet',thumbnails_only:!!j.thumbs},...recOf(j),sig:sigs,p:photos};
 const n=Object.values(photos).flat().length;
 files.unshift({name:'README.txt',data:`${appN()} — ${kind==='RR'?'reservation request':'incentive request'} package\r\nProject ${j.v.pid||'(no project ID)'} · ${aleetType(j)} · ALEET stage: ${j.status}\r\nGenerated ${new Date().toLocaleString()}\r\n\r\nrecord.json       complete record (machine-readable), photos and signatures referenced by file name\r\nline-items.csv    scope lines with ALEET product names\r\nfull-record.csv   every answer, reading and check\r\n${(j.rr||[]).length?'changes.csv       reservation revisions and reservation → incentive changes\r\n':''}summary.html      printable project snapshot\r\nphotos/           ${n} photo(s), named <project>_<field>_<n>.jpg\r\nsignatures/       signature images\r\n${j.thumbs?'\r\nNOTE: full-size photos were cleared from the iPad after an earlier upload; photos here are thumbnails.\r\n':''}`},
  {name:'record.json',data:JSON.stringify(rec,null,1)},{name:'line-items.csv',data:csv(j)},{name:'full-record.csv',data:recordCsv(j)});
 if((j.rr||[]).length)files.push({name:'changes.csv',data:changesCsv(j)});
 try{files.push({name:'summary.html',data:await snapshotDoc(j)})}catch(e){}
 return{name:base+'.zip',blob:zipBlob(files),kind,count:files.length,photos:n}}
const SYNC={mode:'package',async send(j){const p=await buildPackage(j);const ok=await download(p.name,p.blob);if(ok){j.sync={at:new Date().toISOString(),kind:p.kind,rev:(j.rr||[]).length,fp:fpOf(j),file:p.name,bytes:p.blob.size};save()}return ok}};
function uploadHTML(j){const s=syncState(j),sz=j.sync?.bytes?` · ${fx(j.sync.bytes/1048576,1)} MB`:'';
 return`<div class="sec"><h3>Upload to program records</h3><div class="row">${syncChip(j)||'<span class="chip">Nothing submitted yet</span>'}<span class="muted">${s==='ok'?`${esc(j.sync.kind)} package ${esc(j.sync.file)} saved ${esc(String(j.sync.at).slice(0,16).replace('T',' '))}${sz}.`:s==='changed'?'The record changed after the last package — save a new one.':'Every submission should leave the iPad as a package.'}</span></div>
 <div class="row" style="margin-top:10px"><button class="${s==='ok'?'g':'a'}" data-upload>${s==='ok'?'Save package again':'Save upload package (.zip)'}</button><span class="muted">Pilot: save it to the MHI upload folder in SharePoint. In production this goes straight to the program record store and on to ALEET.</span></div>
 ${j.thumbs?'<p class="muted">Full-size photos were cleared from this iPad after upload; thumbnails remain.</p>':''}</div>`}
// one file with every audit on this iPad, submitted or not
let backing=false;
// what an audit holds, without the totals the app works out and keeps beside each revision when they are first shown
const bkStr=j=>JSON.stringify(recOf(j),(k,v)=>k==='_t'?undefined:v),bkKey=j=>fnv(bkStr(j));
async function backupAll(){if(backing)return false;backing=true;const lab=t=>$$('[data-backup]').forEach(b=>{b.textContent=t;b.disabled=backing});
 try{if(!dl&&window.claude?.use){try{dl=await Promise.race([window.claude.use('downloads'),new Promise(r=>setTimeout(()=>r(null),6000))])}catch(e){}if(!dl){toast(HOST.nofile);return false}}
  const z=zipper(),map={},missing=[],list=jobs.filter(x=>!x.demo),q=s=>'"'+String(s??'').replace(/"/g,'""')+'"',day=t=>{const d=new Date(t);return t&&isFinite(d)?d.toLocaleString():''};let n=0;
  const rows=[['Folder','Customer','Project ID','Address','City','Ally','Stage','Type','Started','Photos','Photos missing','Sample']];
  for(let i=0;i<list.length;i++){const j=list[i];lab(`Preparing ${i+1} of ${list.length}…`);const dir=`${String(i+1).padStart(3,'0')}_${safe(j.v.pid)||safe(j.v.cname)||'New-audit'}`;let got=0,lost=0;
   for(const [k,ids] of Object.entries(j.p||{}))for(let x=0;x<ids.length;x++){const d=await phRead(ids[x]);if(!d){missing.push({audit:j.id,field:k,photo:ids[x]});lost++;continue}const nm=`audits/${dir}/photos/${safe(k)}_${x+1}.jpg`;z.add({name:nm,data:durl2u8(d)});map[ids[x]]=nm;got++}
   for(const [k,d] of Object.entries(j.sig||{}))if(d)z.add({name:`audits/${dir}/signatures/${safe(k)}.png`,data:durl2u8(d)});
   for(const [nm,f] of [['full-record.csv',recordCsv],['line-items.csv',csv]]){let t=null;try{t=f(j)}catch(e){}if(t)z.add({name:`audits/${dir}/${nm}`,data:'\ufeff'+t})}
   n+=got;rows.push([dir,j.v.cname,j.v.pid,j.v.addr,j.v.city,j.v.ally,j.status,aleetType(j),day(j.created),got,lost||'',j.sample?'Yes':''])}
  const at=new Date();z.add({name:'audits.csv',data:'\ufeff'+rows.map(r=>r.map(q).join(',')).join('\r\n')});
  z.add({name:'backup.json',data:JSON.stringify({backup:{schema:1,app:appN()+' (prototype)',made:at.toISOString(),audits:list.length,photos:n,missing},jobs:list,photos:map})});
  z.add({name:'README.txt',data:`${appN()} — backup of every audit on this iPad\r\nMade ${at.toLocaleString()} · ${list.length} audit(s) · ${n} photo(s)${missing.length?` · ${missing.length} photo(s) were not on this iPad and are listed in backup.json`:''}\r\n\r\naudits.csv     list of the audits, opens in Excel\r\naudits/        one folder per audit: full-record.csv, line-items.csv, photos and signatures\r\nbackup.json    everything the app stores, kept exactly, so the audits can be put back\r\n\r\nTo put them back, or move them to another iPad: open ${HOST.page}, tap Open a backup and choose this .zip. It adds the audits and never replaces one that is already there.\r\n\r\nThis is a safety copy. It does not submit anything or mark an audit as uploaded.\r\n`});
  const p2=x=>String(x).padStart(2,'0'),ok=await download(`${appN().replace(/\W+/g,'-')}-backup_${today()}_${p2(at.getHours())}${p2(at.getMinutes())}.zip`,z.end());
  if(ok){LS.set('backup',{at:at.toISOString(),n:list.length,ph:n,missing:missing.length,fp:Object.fromEntries(list.map(j=>[j.id,bkKey(j)]))});if(missing.length)toast(`Backup saved — ${missing.length} photo${missing.length===1?' was':'s were'} not on this iPad`)}
  return ok}catch(e){toast('Could not make the backup');return false}
 finally{backing=false;lab('Back up all audits');if(S.view==='me')storeNow()}}
function lastBackup(){const b=LS.get('backup',null);if(!b||!b.at)return'No backup yet.';const c=jobs.filter(j=>![bkKey(j),fpOf(j)].includes((b.fp||{})[j.id])).length;return`Last backup ${new Date(b.at).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}, ${b.n} audit${b.n===1?'':'s'}.${c?` ${c} new or changed since.`:''}`}
/* ---- open a backup: adds its audits, never replaces one that is already here. Everything in the file is checked first, because a file can come from anywhere. ---- */
class BkErr extends Error{}
const rdBlob=(b,a,z)=>new Promise((r,x)=>{const f=new FileReader();f.onload=()=>r(new Uint8Array(f.result));f.onerror=()=>x(new BkErr('This iPad could not read the file.'));f.readAsArrayBuffer(b.slice(a,z))});
async function inflate(u,max){if(typeof DecompressionStream==='undefined')throw new BkErr('This backup was zipped again after it was saved. Choose the original .zip.');
 const ds=new DecompressionStream('deflate-raw'),w=ds.writable.getWriter(),rd=ds.readable.getReader(),out=new Uint8Array(max);let n=0;w.write(u).catch(()=>{});w.close().catch(()=>{});
 for(;;){const {done,value}=await rd.read();if(done)break;if(n+value.length>max)throw new Error('size');out.set(value,n);n+=value.length}return out.subarray(0,n)}
async function unzipper(b){const bad=()=>{throw new BkErr('This isn’t an audit backup. Choose the .zip that Back up all audits saved.')};
 const from=Math.max(0,b.size-65557),t=await rdBlob(b,from,b.size),tv=new DataView(t.buffer);let e=-1;for(let i=t.length-22;i>=0;i--)if(tv.getUint32(i,true)===0x06054b50){e=i;break}const cut=()=>{throw new BkErr('This backup is incomplete. It may not have finished saving or downloading.')};if(e<0){const h=await rdBlob(b,0,4);h[0]===0x50&&h[1]===0x4B?cut():bad()}
 const cnt=tv.getUint16(e+10,true),cs=tv.getUint32(e+12,true),co=tv.getUint32(e+16,true);if(co+cs>b.size)cut();
 const c=await rdBlob(b,co,co+cs),v=new DataView(c.buffer),dec=new TextDecoder(),M=new Map();let p=0;
 for(let i=0;i<cnt&&p+46<=c.length;i++){if(v.getUint32(p,true)!==0x02014b50)bad();const nl=v.getUint16(p+28,true),nm=dec.decode(c.subarray(p+46,p+46+nl));M.set(nm,{flag:v.getUint16(p+8,true),how:v.getUint16(p+10,true),crc:v.getUint32(p+16,true),size:v.getUint32(p+20,true),full:v.getUint32(p+24,true),off:v.getUint32(p+42,true)});p+=46+nl+v.getUint16(p+30,true)+v.getUint16(p+32,true)}
 return{names:[...M.keys()],has:n=>M.has(n),async read(n,max){const x=M.get(n);if(!x||x.flag&1||x.full>max)throw new Error('entry');const h=await rdBlob(b,x.off,x.off+30),hv=new DataView(h.buffer);if(h.length<30||hv.getUint32(0,true)!==0x04034b50)throw new Error('entry');
  const a=x.off+30+hv.getUint16(26,true)+hv.getUint16(28,true);let d=await rdBlob(b,a,a+x.size);if(x.how===8)d=await inflate(d,x.full);else if(x.how)throw new Error('method');if(d.length!==x.full||crc32(d)!==x.crc)throw new Error('damaged');return d}}}
const u82b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
const isObj=x=>!!x&&typeof x==='object'&&!Array.isArray(x),IDOK=/^[\w:.+-]{1,120}$/;
// null unless the audit has the shape this app writes; ids, codes, revision numbers and signatures go into the page as they are, so they must match exactly
function cleanJob(x){try{const arr=(a,f)=>a==null||(Array.isArray(a)&&a.every(f)),ob=a=>a==null||isObj(a),prim=a=>a==null||typeof a!=='object',flat=o=>o==null||(isObj(o)&&Object.values(o).every(prim)),sg=o=>o==null||(isObj(o)&&Object.values(o).every(s=>!s||(typeof s==='string'&&/^data:image\/png;base64,[A-Za-z0-9+/=]*$/.test(s))));
  const line=l=>isObj(l)&&typeof l.code==='string'&&(!!MC[l.code]&&Object.hasOwn(MC,l.code)||l.code==='OTHER')&&Object.entries(l).every(([k,y])=>k==='ov'?flat(y):prim(y)),maps=o=>o==null||(isObj(o)&&Object.values(o).every(flat));
  if(!isObj(x)||typeof x.id!=='string'||!IDOK.test(x.id)||!isObj(x.v)||!isObj(x.p)||!Array.isArray(x.scope)||!x.scope.every(line))return null;
  if(!Object.entries(x.p).every(([k,a])=>IDOK.test(k)&&Array.isArray(a)&&a.every(i=>typeof i==='string'&&IDOK.test(i))))return null;
  if(!Object.entries(x.v).every(([k,y])=>k==='walk'?arr(y,prim):k==='apps'||k==='fans'?arr(y,flat):k==='ppi'||k==='ppf'?flat(y):k==='dims'?maps(y):prim(y)||arr(y,prim)))return null;
  if(!sg(x.sig)||!maps(x.terms)||!maps(x.eq)||!maps(x.eqp)||!flat(x.eqs)||!flat(x.asLk)||!arr(x.mi,flat)||!arr(x.anc,flat)||!arr(x.stageLog,flat)||!ob(x.sync)||!flat(x.seen)||!flat(x.touched))return null;
  if(!arr(x.rr,r=>isObj(r)&&Number.isInteger(r.rev)&&Array.isArray(r.scope)&&r.scope.every(line)&&maps(r.eqp)&&flat(r.asLk)))return null;
  if(x.qi!=null&&!(isObj(x.qi)&&maps(x.qi.rows)))return null;
  if(x.qci!=null&&!(isObj(x.qci)&&sg(x.qci.sig)&&maps(x.qci.m)&&flat(x.qci.ppq)&&flat(x.qci.docs)&&flat(Array.isArray(x.qci.ca)?{...x.qci.ca}:x.qci.ca)))return null;
  if(['status','step','resAt','resOkAt','resPy','subAt','revWhy','phase'].some(k=>x[k]!=null&&typeof x[k]!=='string')||['created','updated','opened'].some(k=>x[k]!=null&&!Number.isFinite(x[k])))return null;
  if(x.step!=null&&!SID.includes(x.step))x.step='job';
  migrate([x]);const t=JSON.parse(JSON.stringify(x));progress(t);csv(t);recordCsv(t);changesCsv(t);qaFlags(t);if(t.qci)qciResult(t);return x}catch(e){return null}}
const bkIds=j=>Object.values(j.p||{}).flat();
const sameJob=(a,b)=>bkStr(a)===bkStr(b);
// a sample nobody changed (its dates move with the day it was made)
const asSeed=j=>{const o=JSON.parse(bkStr(j));delete o.created;delete o.stageLog;const sort=x=>Array.isArray(x)?x.map(sort):isObj(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,sort(x[k])])):x;return JSON.stringify(sort(o)).replace(/\d{4}-\d\d-\d\d(T[\d:.]+Z)?/g,'D').replace(/data:image\/png;base64,[^"]*/g,'S')};
async function bkRead(file){const z=await unzipper(file),bj=z.names.filter(n=>/(^|\/)backup\.json$/.test(n)&&!/__MACOSX/.test(n)).sort((a,b)=>a.length-b.length)[0];if(!bj)throw new BkErr('This .zip isn’t a full backup. An upload package holds one audit and can’t be opened here.');
 let d;try{d=JSON.parse(new TextDecoder().decode(await z.read(bj,3e8)),(k,v)=>k==='__proto__'?undefined:v)}catch(e){if(e instanceof BkErr)throw e;throw new BkErr('This backup is damaged and could not be read.')}
 if(!isObj(d)||!isObj(d.backup)||!Array.isArray(d.jobs))throw new BkErr('This isn’t an audit backup.');if(d.backup.schema!==1)throw new BkErr('This backup was made by a newer version of this page. Reload the page and try again.');
 const map=isObj(d.photos)?d.photos:{},P={z,root:bj.slice(0,-11),map,made:d.backup.made,add:[],diff:[],same:[],samples:0,bad:[],ids:new Set()};const seeds=seed();migrate(seeds);const seedKey=new Map(seeds.map(s=>[s.id,asSeed(s)]));
 d.jobs.forEach((raw,i)=>{const nm=isObj(raw)&&isObj(raw.v)&&(raw.v.cname||raw.v.pid)||`Audit ${i+1}`,j=cleanJob(raw);if(!j||P.ids.has(j.id)){P.bad.push(String(nm));return}if(j.demo){P.samples++;return}P.ids.add(j.id);
  const here=jobs.find(x=>x.id===j.id),fp=bkKey(j),before=jobs.find(x=>x.bk&&x.bk.id===j.id&&x.bk.fp===fp&&x.bk.me===bkKey(x));
  if(here&&sameJob(here,j))P.same.push([j,here]);else if(before)P.same.push([j,before]);else if(j.sample&&seedKey.get(j.id)===asSeed(j))P.samples++;else(here?P.diff:P.add).push(j)});
 return P}
const nPh=n=>`${n} photo${n===1?'':'s'}`,nAu=n=>`${n} audit${n===1?'':'s'}`;
let bkPlan=null,bkBusy=false;
let phAsk=null;
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-demos],[data-dm],[data-dmall],[data-dmaway]');if(!b||EDT?.on)return;const d=b.dataset;e.preventDefault();if(d.demos!==undefined)return dmDlg();if(d.dmall!==undefined)return dmAll();if(d.dmaway!==undefined)return dmAway();dmOpen(...d.dm.split('|'))});
document.addEventListener('toggle',e=>{if(e.target.classList?.contains('dmf'))dmShow=e.target.open},true);
document.addEventListener('toggle',e=>{const k=e.target.dataset?.nsec;if(k)HF.secs[e.target.open?'add':'delete'](k)},true);
document.addEventListener('click',e=>{const l=e.target.closest?.('label.add,input[data-cap]'),i=l&&(l.matches('input')?l:l.querySelector('input[data-cap]'));if(!i||i.disabled||LS.get('phok',0))return;e.preventDefault();e.stopPropagation();phAsk=i;const cam=!i.multiple;
 bkDlg(`<h3>${cam?'Before you take a photo':'Before you choose photos'}</h3><ul>${cam?`<li>Your iPad may ask if ${esc(appN())} can use the camera. Tap <b>Allow</b>, or the camera won’t open.</li>`:`<li>${esc(appN())} gets only the photos you pick. It can’t look through the rest of your library.</li>`}<li>Photos stay on this device until you save or share a file.</li><li>Ask the customer first. Keep people and personal papers out of the picture.</li></ul><p class="muted">You’ll see this once.</p><div class="row"><button data-phok>Continue</button><button class="g" data-x>Not now</button></div>`)},true);
const bkDlg=h=>{const g=$('#dlg');g.innerHTML=`<div class="dlg">${h}</div>`;if(!g.open)g.showModal()};
const bkNames=l=>{const n=l.map(x=>esc((typeof x==='string'?x:x.v.cname||x.v.pid)||'New audit'));return n.slice(0,12).join(', ')+(n.length>12?` and ${n.length-12} more`:'')};
async function bkOpen(file){if(bkBusy||backing)return;if(readFail)return bkDlg('<h3>Not yet</h3><p>The audits saved on this iPad could not be opened. Tap Try again at the top first, then open the backup.</p><div class="row"><button class="g" data-x>Close</button></div>');
 bkDlg('<h3>Reading the backup…</h3>');try{const P=bkPlan=await bkRead(file);const t=new Date(P.made),n=P.add.length+P.diff.length;
  bkDlg(`<h3>${n?'Add these audits?':'Nothing new in this backup'}</h3>${isFinite(t)?`<p class="muted">Backup made ${esc(t.toLocaleString([],{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'}))}</p>`:''}<ul>
  ${P.add.length?`<li><b>${P.add.length} new:</b> ${bkNames(P.add)}</li>`:''}${P.diff.length?`<li><b>${P.diff.length} different from the one on this iPad:</b> ${bkNames(P.diff)}. You keep both, and the one from the backup is marked “Copy from backup”.</li>`:''}${P.same.length?`<li><b>${P.same.length} already here:</b> left as ${P.same.length===1?'it is':'they are'}</li>`:''}${P.samples?`<li><b>${P.samples} unchanged sample audit${P.samples===1?'':'s'}:</b> left out</li>`:''}${P.bad.length?`<li class="msg err"><b>${P.bad.length} can’t be opened:</b> ${bkNames(P.bad)}. ${P.bad.length===1?'It is':'They are'} damaged, or use a measure this page doesn’t have.</li>`:''}</ul>
  <p>Nothing on this iPad is replaced or deleted.</p><div class="row">${n||P.same.length?`<button class="a" data-bkgo>${n?`Add ${nAu(n)}`:'Check for missing photos'}</button>`:''}<button class="g" data-x>${n?'Cancel':'Close'}</button></div>`)}
 catch(e){bkPlan=null;bkDlg(`<h3>Could not open this file</h3><p>${esc(e instanceof BkErr?e.message:'This backup is damaged and could not be read.')} Nothing on this iPad was changed.</p><div class="row"><button class="g" data-x>Close</button></div>`)}}
async function bkAdd(){const P=bkPlan;if(!P||bkBusy)return;bkPlan=null;bkBusy=true;const wrote=[];let ph=0,lost=0,back=0;const was=jobs;
 try{const used=new Set(jobs.flatMap(bkIds)),stored=new Set((await phAll()).map(x=>x[0])),list=[...P.add.map(j=>[j,0]),...P.diff.map(j=>[j,1])],tot=list.reduce((a,[j])=>a+bkIds(j).length,0);let done=0,shown=0;
  // a photo from the file, or null when the backup doesn't have it or it is damaged
  const get=async id=>{const n=Object.hasOwn(P.map,id)?P.map[id]:null;if(typeof n!=='string')return null;try{const u=await P.z.read(P.root+n,4e7);return u[0]===0xFF&&u[1]===0xD8?'data:image/jpeg;base64,'+u82b64(u):null}catch(e){return null}};
  const put=async(id,d)=>{wrote.push(id);const ok=await phPut(id,d);mem.delete(id);if(!ok)throw new BkErr('This iPad doesn’t have room for these audits. Free up space, then open the backup again.');ph++};
  const out=[];for(const [j,copy] of list){const fp=bkKey(j),up=syncState(j)==='ok',o=JSON.parse(JSON.stringify(j));if(copy)o.id=uid();
   for(const k of Object.keys(o.p)){const ids=[];for(const id of o.p[k]){if(Date.now()-shown>400){shown=Date.now();bkDlg(`<h3>Adding ${nAu(list.length)}…</h3><p class="muted">Photo ${done+1} of ${tot}. Keep this page open.</p>`)}done++;
     if(id.startsWith('sample:')){ids.push(id);continue}const d=await get(id),nid=copy||used.has(id)||stored.has(id)?uid():id;used.add(nid);ids.push(nid);if(d)await put(nid,d);else lost++}o.p[k]=ids}
   o.bk={id:j.id,fp,at:new Date().toISOString(),...(copy?{copy:1}:{})};o.bk.me=bkKey(o);if(up)o.sync={...o.sync,fp:fpOf(o)};out.push(o)}
  // audits already here: put back only photos this iPad has lost
  for(const [j,here] of P.same)for(const k of Object.keys(j.p))for(let i=0;i<j.p[k].length;i++){const id=(here.p[k]||[])[i];if(!id||id.startsWith('sample:')||stored.has(id)||mem.has(id))continue;const d=await get(j.p[k][i]);if(d){await put(id,d);back++}}
  if(out.length){jobs=out.concat(jobs);if(!await flush())throw new BkErr('This iPad could not save these audits. Free up space, then open the backup again.')}
  HF={q:'',f:'all',secs:new Set()};if(onFront())render_();const L=[];if(out.length)L.push(`Added ${nAu(out.length)} and ${nPh(ph-back)}.`);if(back)L.push(`Put back ${nPh(back)} that ${back===1?'was':'were'} missing here.`);if(lost)L.push(`${nPh(lost)} ${lost===1?'was':'were'} not in the backup, or damaged.`);if(!L.length)L.push('No photos were missing.');
  bkDlg(`<h3>${out.length?'Backup opened':'All set'}</h3><p>${esc(L.join(' '))}</p><div class="row"><button class="a" data-x>Done</button></div>`)}
 catch(e){if(jobs!==was)jobs=was;wrote.forEach(phDel);flush();if(onFront())render_();bkDlg(`<h3>Nothing was added</h3><p>${esc(e instanceof BkErr?e.message:'Something went wrong while adding the audits.')} The audits already on this iPad are as they were.</p><div class="row"><button class="g" data-x>Close</button></div>`)}
 finally{bkBusy=false}}
// kept outside the screen, so a redraw while the file picker is open can't lose the choice
const bkIn=document.createElement('input');bkIn.type='file';bkIn.id='bkfile';bkIn.accept='.zip,application/zip';bkIn.hidden=true;document.body.appendChild(bkIn);bkIn.addEventListener('change',()=>{const f=bkIn.files?.[0];if(f)bkOpen(f)});
// storage on this iPad
let persisted=false;
async function storageHTML(){const ph=await phAll();const used=phUsed();const live=ph.filter(([k])=>used.has(k)),orphan=ph.filter(([k])=>!used.has(k));const mb=b=>fx(b/1048576,1)+' MB';const pb=live.reduce((a,x)=>a+x[1],0),ob=orphan.reduce((a,x)=>a+x[1],0);
 let est=null;try{est=await navigator.storage?.estimate?.()}catch(e){}
 const free=jobs.filter(j=>!j.thumbs&&syncState(j)==='ok'&&j.sync.kind==='IR'&&Object.values(j.p||{}).flat().length);const notUp=jobs.filter(j=>(j.resAt||stIdx(j)>=1)&&syncState(j)!=='ok');
 return`<div class="sec store"><h3>This iPad</h3><div class="figs"><div><b>${jobs.length}</b><span>Audits</span></div><div><b>${mb(pb)}</b><span>Photos (${live.length})</span></div><div><b class="${notUp.length?'bad':''}">${notUp.length}</b><span>Not uploaded</span></div>${est&&est.quota?`<div><b>${mb(est.usage||0)}</b><span>Used of ${fx(est.quota/1073741824,1)} GB available</span></div>`:''}</div>
 <div class="row" style="margin-bottom:10px"><button class="a" data-backup ${backing?'disabled':''}>Back up all audits</button><button class="g" data-openbk>Open a backup</button><span class="muted">${esc(lastBackup())} One .zip with every audit and photo on this iPad, submitted or not. Opening one adds its audits here and never replaces an audit you already have.</span></div>
 <div class="row">${persisted?'<span class="chip ok">Protected from automatic clean-up</span>':'<button class="g" data-persist>Protect this data from automatic clean-up</button>'}<button class="g" data-freeup ${free.length||orphan.length?'':'disabled'}>Free up space${free.length||orphan.length?` (${free.length} uploaded audit${free.length===1?'':'s'}${orphan.length?`, ${orphan.length} leftover photo${orphan.length===1?'':'s'} · ${mb(ob)}`:''})`:''}</button></div>
 <p class="muted" style="margin-top:6px">Full-size photos are cleared only from audits whose incentive request package was saved and hasn't changed since; small thumbnails stay so the record still reads well.</p></div>`}
async function freeUp(){const ph=await phAll();const used=phUsed();let n=0,b=0;
 for(const [k,sz] of ph)if(!used.has(k)&&!String(k).startsWith('sample:')){phDel(k);n++;b+=sz}
 for(const j of jobs){if(j.thumbs||syncState(j)!=='ok'||j.sync.kind!=='IR')continue;const fp=j.sync.fp;for(const id of Object.values(j.p||{}).flat()){const d=await phGet(id);if(!d||String(id).startsWith('sample:'))continue;const t=await thumb(d);if(t&&t.length<d.length){b+=(d.length-t.length)*.75;await phPut(id,t)}}j.thumbs=1;j.sync.fp=fpOf(j);n++}
 save();toast(`Freed ${fx(b/1048576,1)} MB`);render()}
const thumb=d=>new Promise(r=>{const im=new Image();im.onload=()=>{const k=Math.min(1,360/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);r(c.toDataURL('image/jpeg',.6))};im.onerror=()=>r(null);im.src=d});

/* ================= exports ================= */
function csv(j){j=PJ(j);const fin=j._ph==='final';const SV=sav(j);const h=['ProjectID','Phase','Customer','Ally','Code','Measure','Category','GuideRef','Qty','Unit','UnitPrice','LineTotal','kWhPerYr','ThermsPerYr','TRMRef','Description','SavingsSource','PlannedQty','NotInstalledReason','ChangeReason','PriceOverride','OverrideReason','ALEETProduct','ALEETStage','ALEETType'];const q=s=>'"'+String(s??'').replace(/"/g,'""')+'"';
 return[h.join(',')].concat((j.scope||[]).map((l,i)=>{const m=MC[l.code],sv=lineSav(SV,l,i);return[j.v.pid,fin?'Final':'Planned',j.v.cname,allyName(j,l.al||'P'),l.code,lineName(l),D.CAT[lineCat(l)]+(m.custom?' (custom, program review)':''),m.ref,l.q,m.custom?l.unit:m.unit,m.tiered?'tiered':m.custom?l.price:m.price,lineTotal(j,l).toFixed(2),sv?sv.kwh.toFixed(0):'',sv?sv.thm.toFixed(1):'',sv?sv.ref:'',m.custom?l.desc:'',m.custom?l.src:'',fin?(l.add?'added':l.qp):'',l.nr||'',l.cr||'',l.ov?l.ov.price:'',l.ov?l.ov.reason:'',aleetProduct(j,l),j.status,aleetType(j)].map(q).join(',')}).concat((j.mi||[]).map(t=>[j.v.pid,fin?'Final':'Planned',j.v.cname,allyName(j,t.al||'P'),'MILEAGE','High-mileage travel: '+(t.note||''),'Mileage','',t.trips,'trip(s)','',tripPay(t).toFixed(2),'','','',`${t.date} · ${t.miles} mi one way · ${t.ppl} people`,'','','','','','','Authorized Measure · Other - Line Description: MILEAGE',j.status,aleetType(j)].map(q).join(',')))).join('\n')}
function recordCsv(j){j=PJ(j);const q=s=>'"'+String(s??'').replace(/"/g,'""')+'"';const R=[['Section','Item','Value']];const st=id=>BSTEP(id)?.t||STEPS.find(s=>s.id===id)?.t||'Added questions',ALLF=new Map([...FIELDS,...FHID].map(f=>[f.id,f]));[...[...BFLD.keys()].map(k=>ALLF.get(k)),...[...ALLF.values()].filter(f=>f.own)].filter(Boolean).forEach(f0=>{const f={...f0,l:f0.bl||f0.l,step:f0.bs||f0.step};if(f.t==='calc')return;if(f.t==='photo'){const n=(j.p[f.id]||[]).length;if(n)R.push([st(f.step),f.l,n+' photo(s)']);return}const v=j.v[f.id];if(!has(v))return;R.push([st(f.step),f.l,Array.isArray(v)?v.join('; '):v])});
 ['ppi','ppf'].forEach(k=>Object.entries(j.v[k]||{}).forEach(([r,x])=>R.push(['Pressure pan',(k==='ppi'?'Initial':'Final')+' register '+r,x+' Pa'])));
 (j.v.apps||[]).forEach(a=>R.push(['Combustion safety',a.type||'Appliance',`${a.vent||''} · spillage ${a.sp==='P'?'pass':a.sp==='F'?'fail':'—'} · CO ${a.co||'—'} ppm · O2 ${a.o2||'—'}% · ${(appRes(a)||['',''])[1]}`]));
 (j.v.fans||[]).forEach(f=>R.push(['Ventilation 62.2',f.loc,`pre ${f.cfm||'—'} CFM · post ${f.post||'—'} CFM · window ${f.win?'yes':'no'}`]));
 const SV=sav(j);(j.scope||[]).forEach((l,i)=>{const sv=lineSav(SV,l,i);R.push(['Scope',l.code+' · '+lineName(l),`${l.q} ${MC[l.code].custom?l.unit||'':MC[l.code].unit} · ${D.CAT[lineCat(l)]} · ${money(lineTotal(j,l))}${sv?` · ${fx(sv.kwh)} kWh · ${fx(sv.thm,1)} therms`:''}`])});
 R.push(['Review','Phase',j._ph==='final'?'Final (as installed)':'Planned']);if(j.resAt)R.push(['Review','Reservation submitted',j.resAt+' · '+(j.resPy||'')]);
 if(ally2On(j))R.push(['Job','Additional ally',`${allyName(j,'S')} · ${j.v.ally2role} · ${j.v.ally2scope||''}`],...WHOS.filter(s=>j._ph==='final'||s!=='install').map(s=>['Done by',BSTEP(s).t,`${allyName(j,whoOf(j,s))} (${whoRole(j,whoOf(j,s))})`]));
 if(j.v.kit==='Yes')D.DIMS.forEach(([k,l,b0])=>{const x=(j.v.dims||{})[k]||{};const b=has(x.b)?x.b:b0;if(num(b)>0||has(x.i))R.push(['DIMs kit',l,`${has(x.i)?x.i:"—"} of ${b} installed${x.r?' · '+x.r:''}${x.n?' · '+x.n:''}`])});
 Object.entries(j.eq||{}).forEach(([c,e])=>R.push(['Installed equipment',c,Object.entries(e).filter(([k,x])=>k[0]!=='_'&&has(x)).map(([k,x])=>(D.EQF[k]||[k])[0]+' '+x).join(' · ')]));
 if(has(j.v.post_co))R.push(['Post-work CST','Ambient CO / gas check / CAZ',`${j.v.post_co} ppm · ${j.v.post_gas||'—'} · ${j.v.caz_post||'—'} Pa`]);
 (j.v.apps||[]).filter(a=>has(a.pco)).forEach(a=>R.push(['Post-work CST',a.type,`CO ${a.pco} ppm · O2 ${a.po2||'—'}% · spillage ${a.psp==='P'?'pass':a.psp==='F'?'fail':'—'}`]));
 if(j.qi&&qiNeeded(j)){R.push(['Quality install','Technician',`${j.qi.tech||'—'} ${j.qi.phone||''}`]);R.push(['Quality install','Verified',qiOk(j)?'Yes':'No']);qiRows(j).forEach(row=>{const x=(j.qi.rows||{})[row[1]+'_'+row[0]]||{};R.push(['Quality install',row[2],`rated ${x.r||'—'} · measured ${x.t||'—'} ${row[3]} · ${x.pf||'—'}`])})}
 (j.mi||[]).forEach(t=>R.push(['Mileage',`${t.date} · ${allyName(j,t.al||'P')}`,`${t.miles} mi one way × ${t.ppl} people × ${t.trips} trips · ${t.note} · ${money(tripPay(t))}`]));
 if(has(j.v.anc))R.push(['Ancillary costs','Customer paying for extras',j.v.anc]);(j.anc||[]).forEach(a=>R.push(['Ancillary costs',a.desc,money(num(a.cost))]));
 Object.entries(j.terms||{}).forEach(([k,t])=>{if(t)R.push(['Review',{cust:'Customer',ally:'Program Ally',ally2:'Secondary Program Ally'}[k]+' accepted terms',`${t.v} · ${t.at}`])});
 if(has(j.v.done))R.push(['Review','Project completion date',j.v.done]);R.push(['Review','Customer signature',j.sig?.cust?'Signed':'Not signed']);R.push(['Review','Program Ally signature',j.sig?.ally?'Signed':'Not signed']);R.push(['Review','Status',j.status]);
 return R.map(r=>r.map(q).join(',')).join('\n')}
async function summary(j){j=PJ(j);const lg=await toData(brand.logo),mk=await toData(brand.mark),fl=await toData(brand.implLogo);const v=j.v,r=vent(j),pr=progress(j),tot=(j.scope||[]).reduce((s,l)=>s+lineTotal(j,l),0);const row=(a,b)=>/^(R-)?undefined/.test(b)?'':`<tr><th>${esc(a)}</th><td>${esc(String(b).replace(/ · (R-|HUD )?undefined.*$/,''))}</td></tr>`;
 return`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Audit ${esc(v.pid)}</title><style>body{font:14px/1.45 Arial,sans-serif;max-width:900px;margin:24px auto;padding:0 20px;color:#111}h1{color:${brand.c1};font-size:22px}h2{font-size:16px;border-bottom:3px solid ${brand.c1};padding-bottom:4px;margin-top:22px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #bbb;padding:5px 7px;text-align:left}th{background:#f1f4f8;width:38%}</style></head><body>
 <div style="border-bottom:5px solid ${brand.c2};padding-bottom:8px;display:flex;gap:14px;align-items:center">${lg?`<img src="${lg}" style="height:50px" alt="">`:''}${mk?`<img src="${mk}" style="height:44px" alt="">`:''}${fl?`<img src="${fl}" style="height:36px" alt="">`:''}<span>${esc(brand.org)} · ${esc(brand.prog)}</span></div><h1>Field audit summary — ${esc(v.cname)}</h1><p>${esc(v.addr)}, ${esc(v.city)} ${esc(v.zip)} · Project ${esc(v.pid)} · ${esc(v.adate)} · ${esc(v.ally)} · auditor ${esc(v.auditor)}</p>
 <p><b>Outcome:</b> ${outcome(j)==='go'?'Proceed':outcome(j)==='walk'?'Walk-away':'Safety stop'} · ${pr.errs} open errors · ${pr.warns} warnings${holds(j).length?' · Holds: '+esc(holds(j).join('; ')):''}</p>
 <h2>Home</h2><table>${row('Sections / year / era',`${v.sections} · ${v.year} · ${v.era}`)}${row('Floor area / bedrooms',`${v.area} sq ft · ${v.beds}`)}${row('Heating',`${v.heat} ${v.hyear||''} ${v.hvent||''}`)}${row('Water heater',`${v.whfuel} · ${v.whvent||''} · HUD ${v.whhud}`)}${row('Belly',`${v.belly} · R-${v.bellyR}`)}${row('Attic',`R-${v.attR} · target R-${attTarget(j)}`)}</table>
 <h2>Diagnostics</h2><table>${row('Ambient CO / LEL',`${v.amb_co} ppm · ${v.lel}%`)}${row('CFM50 pre / final',`${v.cfm_pre} / ${v.cfm_post||'—'}`)}${outcome(j)==='go'?row('Pressure pan initial',Object.entries(v.ppi||{}).map(([k,x])=>k+': '+x).join(', '))+row('62.2 Qfan',r?fx(Math.max(0,r.qf),1)+' CFM':'—'):''}${(v.apps||[]).map(a=>row(a.type,(appRes(a)||['',''])[1])).join('')}</table>
 ${outcome(j)==='walk'?`<h2>Walk-away</h2><table>${row('Conditions',[...(v.walk||[]).filter(x=>!/^Other reason/.test(x)),v.walkother?'Other: '+v.walkother:'',v.walkunsafe?'Felt unsafe: '+v.walkunsafe:''].filter(Boolean).join('; '))}${row('What was seen / told',v.walknote||'')}${(v.walktest||[]).length?row('Testing finished first',v.walktest.join('; ')):''}${row('Status',v.walktype||'')}${v.walkfix?row('Needed before return',v.walkfix):''}${v.walkref?row('Referred to',v.walkref):''}${row('Customer informed',v.walkinformed||'')}</table>`:''}
 ${(()=>{const N=FIELDS.filter(f=>f.t==='ta'&&!/^walk/.test(f.id)&&has(v[f.id]));return N.length?`<h2>Notes</h2><table>${N.map(f=>row(f.l,v[f.id])).join('')}</table>`:''})()}${(()=>{const N=FIELDS.filter(f=>f.own&&f.t!=='ta'&&(f.t==='photo'?(j.p[f.id]||[]).length:has(v[f.id])));return N.length?`<h2>Added questions</h2><table>${N.map(f=>row(f.l,f.t==='photo'?`${j.p[f.id].length} photo(s)`:[].concat(v[f.id]).join('; '))).join('')}</table>`:''})()}
 <h2>Scope</h2><table><tr><th>Measure</th><td><b>Qty · category · total</b></td></tr>${(()=>{const SV=sav(j);return(j.scope||[]).map((l,i)=>{const sv=lineSav(SV,l,i);return row(lineName(l),`${l.q} ${MC[l.code].custom?l.unit||'':MC[l.code].unit} · ${D.CAT[lineCat(l)]} · ${money(lineTotal(j,l))}${sv?` · ${fx(sv.kwh)} kWh · ${fx(sv.thm,1)} therms (${sv.ref})`:''}`)}).join('')+(Object.keys(SV.lines).length?row('Estimated annual savings (IL TRM v15.0)',`${fx(Object.values(SV.lines).reduce((s,x)=>s+x.kwh,0))} kWh · ${fx(Object.values(SV.lines).reduce((s,x)=>s+x.thm,0),1)} therms`):'')})()}${row('Project estimate',money(tot))}</table><p style="font-size:12px;color:#58585a;border-top:1px solid #ccc;padding-top:8px">Made with ${esc(appN())} (prototype) · ${esc(appC())}</p></body></html>`}

async function snapshotDoc(j){j=PJ(j);const v=j.v,lg=await toData(brand.logo),mk=await toData(brand.mark),fl=await toData(brand.implLogo),SV=sav(j),pr=progress(j),o=outcome(j),hd=holds(j),r=vent(j),rp=vent(j,true),L=j.scope||[],c1=brand.c1;
 const tot=L.reduce((s,l)=>s+lineTotal(j,l),0),ln=Object.values(SV.lines),kwh=ln.reduce((s,x)=>s+x.kwh,0),thm=ln.reduce((s,x)=>s+x.thm,0),mm=kwh*3412/1e6+thm/10;
 const pre=num(v.cfm_pre),post=num(v.cfm_post),asq=num((L.find(l=>l.code==='EE-AS')||{}).q),A=num(v.area);const ach=c=>isFinite(c)&&A>0?fx(c*60/(A*8),1):'—';
 const red=isFinite(post)?pre-post:NaN;
 const pct=(a,b)=>b>0&&isFinite(a)?Math.max(0,Math.min(100,a/b*100)):0;
 const bar=(l,val,max,txt,col)=>`<div class="br"><span>${esc(l)}</span><div class="tr"><i style="width:${pct(val,max)}%;background:${col||c1}"></i></div><b>${txt}</b></div>`;
 const kpi=(b,s,cl)=>`<div class="k ${cl||''}"><b>${b}</b><span>${s}</span></div>`;
 const byCat={};L.forEach(l=>{const c=lineCat(l);byCat[c]=(byCat[c]||0)+lineTotal(j,l)});
 const sl=L.map((l,i)=>[l,lineSav(SV,l,i)]).filter(x=>x[1]).map(([l,s])=>[lineName(l),s,s.kwh*3412/1e6+s.thm/10]);const smax=Math.max(0,...sl.map(x=>x[2]));
 const regs=REG.filter(k=>k!=='AH'&&(has((v.ppi||{})[k])||has((v.ppf||{})[k])));const pc=x=>has(x)?`<td class="${num(x)>=3?'no':'ok'}">${esc(x)}</td>`:'<td>—</td>';
 const iss=pr.all.filter(i=>i.lv!=='info');const grp=SID.map(s=>[s,iss.filter(i=>i.s===s)]).filter(([,a])=>a.length);
 const Q=j.qci?qciResult(j):null;const due=v.done?[addDays(v.done,3),v.done.slice(0,4)+'-12-15'].sort()[0]:'';
 const outc=o==='go'?['Proceed','ok']:o==='walk'?['Walk-away','no']:['Safety stop','no'];
 const phReq=FIELDS.filter(f=>f.t==='photo'&&isShown(f,j)&&isReq(f,j)&&!skipped(j,f.step));const phOk=phReq.filter(f=>(j.p[f.id]||[]).length>=(f.ph||1)).length;
 return`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Snapshot ${esc(v.pid)}</title><style>
 body{font:14px/1.45 Arial,sans-serif;color:#1f2023;max-width:1040px;margin:24px auto;padding:0 20px}
 .hd{display:flex;gap:16px;align-items:center;border-bottom:5px solid ${brand.c2};padding-bottom:10px;flex-wrap:wrap}.hd img{height:48px}.hd .sp{flex:1}
 h1{font-size:24px;margin:14px 0 2px;color:${c1}}h2{font-size:15px;margin:0 0 10px;text-transform:none;color:${c1}}.sub{color:#58585a}
 .pill{display:inline-block;padding:4px 12px;border-radius:20px;font-weight:700;font-size:13px;color:#fff;background:#58585a;margin-left:6px}.pill.ok{background:#1d7a3e}.pill.no{background:#b3261e}.pill.wn{background:#a35a00}
 .kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:16px 0}.k{border:1px solid #dfe5de;border-radius:10px;padding:10px 12px;background:#f3f6f2}.k b{display:block;font-size:22px}.k span{font-size:12px;color:#58585a}.k.no b{color:#b3261e}.k.wn b{color:#a35a00}.k.ok b{color:#1d7a3e}
 .two{display:grid;grid-template-columns:1fr 1fr;gap:14px}.c{border:1px solid #dfe5de;border-radius:10px;padding:14px;margin-bottom:14px;break-inside:avoid}
 .br{display:grid;grid-template-columns:minmax(0,170px) 1fr minmax(0,170px);gap:10px;align-items:center;margin:6px 0;font-size:13px}.tr{height:12px;background:#eef1ee;border-radius:6px;overflow:hidden}.tr i{display:block;height:100%}.br b{text-align:right;font-weight:600}
 table{border-collapse:collapse;width:100%;font-size:13px}th,td{border-bottom:1px solid #dfe5de;padding:5px 6px;text-align:left;vertical-align:top}th{color:#58585a;font-weight:600}
 .ok{color:#1d7a3e;font-weight:700}.no{color:#b3261e;font-weight:700}.wn{color:#a35a00;font-weight:700}ul{margin:4px 0 8px;padding-left:18px}.hold{background:#fff4e5;border-radius:8px;padding:8px 10px;margin:6px 0;font-weight:600}
 .ft{font-size:12px;color:#58585a;margin-top:18px;border-top:1px solid #ccc;padding-top:8px}
 @media(max-width:700px){.two{grid-template-columns:1fr}.br{grid-template-columns:1fr}.br b{text-align:left}}@media print{*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style></head><body>
 <div class="hd">${lg?`<img src="${lg}" alt="">`:''}${mk?`<img src="${mk}" style="height:42px" alt="">`:''}${fl?`<img src="${fl}" style="height:34px" alt="">`:''}<div><div class="sub">${esc(brand.org)} · ${esc(brand.prog)}</div><b>Project snapshot</b></div><span class="sp"></span><div class="sub">Generated ${esc(today())}</div></div>
 <h1>${esc(v.cname||'Customer')} <span class="pill ${outc[1]}">${outc[0]}</span><span class="pill ${stIdx(j)>=3?'ok':''}">${esc(j.status)}</span><span class="pill">${esc(aleetType(j))}</span>${Q?`<span class="pill ${Q.res==='Pass'?'ok':Q.res==='Fail'?'no':'wn'}">QC: ${esc(Q.res)}</span>`:''}</h1>
 <div class="sub">${esc([v.addr,v.city,v.zip].filter(Boolean).join(', '))} · ${esc(v.county||'—')} County · Project ${esc(v.pid||'—')} · ${esc(v.tier||'')} · ${esc(v.service||'')}<br>${esc(v.ally||'No ally')} · auditor ${esc(v.auditor||'—')} · assessed ${esc(v.adate||'—')}${v.done?` · completed ${esc(v.done)} · paperwork due ${esc(due)}`:''}</div>
 <div class="kpis">${kpi(money(tot),'Project estimate')}${kpi(fx(kwh),'kWh / year')}${kpi(fx(thm,1),'therms / year')}${kpi(fx(mm,1),'MMBtu / year')}${kpi(isFinite(red)?fx(red):isFinite(asq)?'~'+fx(asq):'—',isFinite(red)?'CFM50 reduction (tested)':'CFM50 reduction (estimated)',isFinite(red)&&red<200?'wn':'')}${kpi(pr.errs,'Open errors',pr.errs?'no':'ok')}${kpi(pr.warns,'Warnings',pr.warns?'wn':'ok')}${kpi(phOk+' / '+phReq.length,'Required photos',phOk<phReq.length?'no':'ok')}</div>
 ${hd.map(h=>`<div class="hold">Hold: ${esc(h)}</div>`).join('')}
 <div class="two"><div class="c"><h2>Home</h2><table><tr><th>Type</th><td>${esc([v.sections,v.year,v.era].filter(Boolean).join(' · ')||'—')}</td></tr><tr><th>Size</th><td>${has(v.area)?esc(v.area)+' sq ft':'—'} · ${esc(v.beds||'—')} bed</td></tr><tr><th>Heating</th><td>${esc([v.heat,v.hyear,v.hvent].filter(Boolean).join(' · ')||'—')}</td></tr><tr><th>Cooling</th><td>${esc([v.cool,v.cyear,v.seer?'SEER '+v.seer:''].filter(Boolean).join(' · ')||'—')}</td></tr><tr><th>Water heater</th><td>${esc([v.whfuel,v.whvent,v.whhud?'HUD '+v.whhud:''].filter(Boolean).join(' · ')||'—')}</td></tr>${o==='go'?`<tr><th>Belly</th><td>${esc(v.belly||'—')} · R-${esc(v.bellyR||'?')}</td></tr><tr><th>Attic</th><td>R-${esc(v.attR||'?')} → target R-${attTarget(j)}</td></tr>`:''}</table></div>
 <div class="c"><h2>Envelope (blower door)</h2>${pre>0?bar('Pre',pre,pre,fx(pre)+' · '+ach(pre)+' ACH50','#8a8f8a')+(asq>0?bar('Scoped target',pre-asq,pre,fx(pre-asq)+' · '+ach(pre-asq)+' ACH50',brand.c2):'')+(isFinite(post)?bar('Final',post,pre,fx(post)+' · '+ach(post)+' ACH50',c1):''):'<p class="sub">No blower door reading yet.</p>'}
 ${isFinite(red)?`<p>${fx(red)} CFM50 reduction (${fx(pct(red,pre),1)}%) · ${esc(asTier(red))} · ${money(asPay(red))}</p>`:''}
 ${o==='go'?`<h2 style="margin-top:12px">Ventilation 62.2</h2><p>${r?`Pre: ${fx(Math.max(0,r.qf),1)} CFM required <span class="${r.qf>15?'wn':'ok'}">${r.qf>15?'fan required':'none needed'}</span>`:'Pre: not calculated'}${rp?` · Post: ${fx(Math.max(0,rp.qf),1)} CFM <span class="${rp.qf>15?'wn':'ok'}">${rp.qf>15?'fan required':'none needed'}</span>`:''}${rp&&/^Yes/.test(v.ventmode||'')&&has(v.ventcfm)?` · Fan put in: ${esc(v.ventcfm)} CFM`:''}</p>`:''}</div></div>
 <div class="two"><div class="c"><h2>Scope by category</h2>${Object.entries(byCat).map(([c,x])=>bar(D.CAT[c]||c,x,tot,money(x))).join('')||'<p class="sub">No measures.</p>'}<table style="margin-top:10px"><tr><th>Measure</th><th>Qty</th><th>Total</th></tr>${L.map(l=>`<tr><td>${esc(lineName(l))}${MC[l.code]?.custom?' <span class="wn">(custom, review)</span>':''}</td><td>${esc(l.q)} ${esc(MC[l.code]?.custom?l.unit||'':MC[l.code]?.unit)}</td><td>${money(lineTotal(j,l))}</td></tr>`).join('')}</table></div>
 <div class="c"><h2>Savings by measure (IL TRM v15.0)</h2>${sl.map(([n,s,m])=>bar(n,m,smax,`${fx(s.kwh)} kWh · ${fx(s.thm,1)} th`,brand.c2)).join('')||'<p class="sub">No savings claimed yet.</p>'}${SV.reduction&&(SV.reduction.heat||SV.reduction.cool)?`<p class="sub">Envelope cuts heating load ${fx(SV.reduction.heat*100,1)}% and cooling ${fx(SV.reduction.cool*100,1)}%.</p>`:''}${SV.notes.map(n=>`<div class="hold">${esc(n)}</div>`).join('')}</div></div>
 <div class="two"><div class="c"><h2>Health & safety</h2><table><tr><th>Ambient CO / LEL</th><td>${esc(v.amb_co||'—')} ppm · ${esc(v.lel||'—')}%</td></tr>${(v.apps||[]).map(a=>{const x=appRes(a);return`<tr><th>${esc(a.type||'Appliance')}</th><td class="${x?.[0]==='bad'?'no':x?.[0]==='ok'?'ok':''}">${esc(x?x[1]:'not tested')}</td></tr>`}).join('')}${has(v.oven_co)?`<tr><th>Oven CO</th><td class="${num(v.oven_co)>225?'no':'ok'}">${esc(v.oven_co)} ppm</td></tr>`:''}<tr><th>H&S issues</th><td>${esc(D.HS.filter(([id])=>v[id]==='Yes').map(([,l])=>l).join('; ')||'None recorded')}</td></tr><tr><th>Moisture / mold</th><td>${esc([v.moist==='Yes'?'Moisture concern':'',v.mold&&v.mold!=='None'?'Mold '+v.mold:''].filter(Boolean).join(' · ')||'None recorded')}</td></tr></table></div>
 <div class="c"><h2>Pressure pan (Pa)</h2>${regs.length?`<table><tr><th>Register</th>${regs.map(k=>`<th>${esc(k)}</th>`).join('')}</tr><tr><th>Initial</th>${regs.map(k=>pc((v.ppi||{})[k])).join('')}</tr><tr><th>Final</th>${regs.map(k=>pc((v.ppf||{})[k])).join('')}</tr></table><p class="sub">3 Pa or more qualifies duct sealing; final must be under 3.</p>`:'<p class="sub">No readings.</p>'}</div></div>
 <div class="c"><h2>Reviewer flags</h2>${grp.length?grp.map(([s,a])=>`<b>${esc(STEPS.find(x=>x.id===s).t)}</b><ul>${a.map(i=>`<li class="${i.lv==='warn'?'wn':'no'}">${esc(issText(i))}</li>`).join('')}</ul>`).join(''):'<p class="ok">No errors or warnings.</p>'}</div>
 <div class="c"><h2>Sign-off</h2><p>Customer: <span class="${j.sig?.cust?'ok':'no'}">${j.sig?.cust?'Signed':'Not signed'}</span> · Program Ally: <span class="${j.sig?.ally?'ok':'no'}">${j.sig?.ally?'Signed':'Not signed'}</span>${Q?` · QC ${esc(j.qci.type||'')} ${esc(j.qci.date||'')}: ${esc(Q.res)} (${Q.bad} findings)`:' · No QC inspection yet'}</p><p>${j._ph==='final'?'Final (as installed)':'Planned'}${j.resAt?' · reserved '+esc(j.resAt):''} · Terms accepted: ${esc(Object.entries(j.terms||{}).filter(([,t])=>t).map(([k,t])=>({cust:'customer',ally:'ally',ally2:'secondary ally'}[k])+' ('+t.v+')').join(', ')||'none')}${(j.mi||[]).length?` · Mileage ${money(mileTotal(j))}`:''}${j.v.anc==='Yes'?` · Customer-paid extras ${money((j.anc||[]).reduce((s,a)=>s+(num(a.cost)||0),0))}`:''}</p>${has(v.finalnote)?`<p><b>Note for the program:</b> ${esc(v.finalnote)}</p>`:''}</div>
 <div class="ft">${esc(brand.impl)} · Made with ${esc(appN())} (prototype) · ${esc(appC())} · Open in a browser; print to PDF if needed.</div></body></html>`}

/* ================= signatures ================= */
let drawing=false;
function sigStore(scope){const j=J();if(scope==='qci'){j.qci=j.qci||{};return j.qci.sig=j.qci.sig||{}}return j.sig=j.sig||{}}
let SIGOPEN='';const INK={};
function sigHTML(scope,k,label,req){const has_=!!sigStore(scope)[k],key=scope+'|'+k,op=SIGOPEN===key;return`<div class="sigw ${op?'open':''}"><span class="l">${esc(label)}${req?' <span class="req">*</span>':''}</span><div class="sigb"><canvas class="sig" data-sig="${key}" width="600" height="150" aria-label="${esc(label)}${op?': sign here':''}"></canvas>${op||has_?'':`<button type="button" class="sigo" data-sigopen="${key}">Tap to sign</button>`}</div><div class="row" style="justify-content:space-between;margin-top:6px"><span class="${has_?'chip ok':'muted'}" data-sigst="${key}">${has_?'Signed · saved':op?'Sign with a finger or stylus':'Not signed yet'}</span><span class="row">${has_||op?`<button type="button" class="g" data-sigclear="${key}">Clear</button>`:''}${op?'<button type="button" data-sigdone>Done</button>':''}</span></div></div>`}
// Each stroke saves straight to the record, so a screen refresh can never wipe a signature.
function initSig(){$$('canvas.sig').forEach(c=>{if(c.closest('.ro')||SIGOPEN!==c.dataset.sig){const [scope,k]=c.dataset.sig.split('|');const st=sigStore(scope);if(st[k]){const im=new Image();im.onload=()=>c.getContext('2d').drawImage(im,0,0,c.width,c.height);im.src=st[k]}return}const [scope,k]=c.dataset.sig.split('|');const st=sigStore(scope);const x=c.getContext('2d');x.lineWidth=3;x.lineCap='round';x.lineJoin='round';x.strokeStyle='#10223a';
 if(st[k]){const im=new Image();im.onload=()=>x.drawImage(im,0,0,c.width,c.height);im.src=st[k]}
 if(!st[k])INK[c.dataset.sig]=INK[c.dataset.sig]&&drawing?INK[c.dataset.sig]:0;let lx=0,ly=0;
 let d=false;const p=e=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]};
 const end=()=>{if(!d)return;d=false;drawing=false;if(!st[k]&&INK[c.dataset.sig]<70)return;st[k]=c.toDataURL('image/png');save();const s=document.querySelector(`[data-sigst="${scope}|${k}"]`);if(s){s.className='chip ok';s.textContent='Signed · saved'}clearTimeout(dt);dt=setTimeout(rerender,900)};
 c.onpointerdown=e=>{e.preventDefault();d=true;drawing=true;try{c.setPointerCapture(e.pointerId)}catch(z){}const [a,b]=p(e);x.beginPath();x.moveTo(a,b);x.lineTo(a+.1,b+.1);x.stroke();lx=a;ly=b};
 c.onpointermove=e=>{if(!d)return;e.preventDefault();const [a,b]=p(e);x.lineTo(a,b);x.stroke();INK[c.dataset.sig]=(INK[c.dataset.sig]||0)+Math.hypot(a-lx,b-ly);lx=a;ly=b};
 c.onpointerup=end;c.onpointercancel=end;c.onlostpointercapture=end})}

/* ================= events ================= */
const app=$('#app');
const KEEP=['ally','auditor','bpi']; // last used on this iPad; sample audits and audits opened from a backup don't count
function lastUsed(){const l=LS.get('last',null);if(isObj(l))return{...l};const j=jobs.filter(x=>!x.sample&&!x.bk&&KEEP.some(k=>has(x.v[k]))).sort((a,b)=>(b.created||0)-(a.created||0))[0];return j?Object.fromEntries(KEEP.map(k=>[k,j.v[k]||''])):{}}
const prefill=()=>{const l=lastUsed(),me=ME(),o={};KEEP.forEach(k=>{if(has(me[k]))l[k]=me[k]});KEEP.forEach(k=>{if(has(l[k])&&typeof l[k]==='string'&&(k!=='ally'||D.ALLIES.includes(l[k])))o[k]=l[k]});return o};
function setV(id,val){const j=J();if(KEEP.includes(id)&&!j.sample){const l={...lastUsed(),[id]:val};try{localStorage.setItem('mhiaudit.last',JSON.stringify(l))}catch(e){}}j.v[id]=val;j.updated=Date.now();save()}
app.addEventListener('input',e=>{const t=e.target,j=J();const d=t.dataset;
 if(t.id==='hsearch'){HF.q=t.value;clearTimeout(home.t);home.t=setTimeout(()=>{const y=window.scrollY;home();window.scrollTo(0,y);const x=$('#hsearch');if(x){x.focus();x.setSelectionRange(x.value.length,x.value.length)}},250);return}
 if(S.view==='admin'&&ADM){if(d.adm){const [k,f]=d.adm.split('|');const o=admGet(k);if(o)o[f]=f==='price'?num(t.value):t.value}else if(d.admx){const mp={'a-py':['py'],'as-b1':['as','b1'],'as-t1':['as','t1'],'as-b2':['as','b2'],'as-t2':['as','t2'],'as-t3':['as','t3'],'as-m2':['as','m2'],'mi-free':['mile','free'],'mi-step':['mile','step'],'mi-rate':['mile','rate'],'mi-max':['mile','max']}[d.admx];if(mp){if(mp.length===1)ADM.py=t.value;else if(isFinite(num(t.value)))ADM[mp[0]][mp[1]]=num(t.value)}}return}
 if(!j)return;
 if(d.f){setV(d.f,t.value);return debounce()}
 if(d.app){const [i,k]=d.app.split('|');j.v.apps[i][k]=t.value;save();return debounce()}
 if(d.pp){const [k,r]=d.pp.split('|');(j.v[k]=j.v[k]||{});if(t.value==='')delete j.v[k][r];else j.v[k][r]=t.value;save();return debounce()}
 if(d.fan){const [i,k]=d.fan.split('|');j.v.fans[i][k]=t.value;save();return debounce()}
 if(d.stage!==undefined&&isAdmin){j.status=t.value;if(stIdx(j)<=2)delete j.testOk;if(t.value==='Reservation Request Approved'&&!j.resOkAt)j.resOkAt=today();(j.stageLog=j.stageLog||[]).push({to:t.value,at:new Date().toISOString(),by:'FutEE override'});save();return}
 if(d.alsel!==undefined){j.scope[+d.alsel].al=t.value;save();return debounce()}
 if(d.path&&/^eqp?\.[^.]+\.model$/.test(d.path)){setPath(j,d.path,t.value);j.updated=Date.now();save();if(!e.inputType||e.inputType==='insertReplacementText')return eqAuto(t);return debounce()}
 if(d.path){setPath(j,d.path,t.value);j.updated=Date.now();save();return debounce()}
 if(d.q!==undefined&&S.view==='audit'){const L=j.scope[d.q];if(phaseOf(j)==='final')L.qf=t.value;else L.q=t.value;save();return debounce()}
 if(d.ln){const [i,k]=d.ln.split('|');j.scope[i][k]=t.value;save();return debounce()}
 if(t.id==='msearch'){const s=t.value.toLowerCase();$$('[data-ms]').forEach(x=>x.hidden=s&&!x.dataset.ms.includes(s));return}
 if(S.view==='qci'){const q=j.qci;if(d.q){q[d.q]=t.value}else if(d.ppq){q.ppq[d.ppq]=t.value}else if(d.mv){const [c,k]=d.mv.split('|');(q.m[c]=q.m[c]||{})[k]=t.value}else if(d.ca!==undefined){(q.ca=q.ca||{})[d.ca]=t.value}save();debounce()}});
// a model already used on MHI jobs fills in the rest (when the field is committed or picked from the suggestions, never mid-typing)
function eqAuto(t){const j=J(),[root,code]=t.dataset.path.split('.');const E=D.EQ.find(e=>e[0].test(code));const K=E&&eqKnown(E[1],t.value),x=K&&K[0];if(!x){clearTimeout(dt);return rerender()}
 const o=j[root][code]=j[root][code]||{};const was=o._fill;E[2].filter(k=>k!=='serial').forEach(k=>{if(has(x[k]))o[k]=x[k]});o.model=x.model;o._fill=x.model;save();if(was!==x.model)toast(`Filled from ${K[1]}: ${x.mfr} ${x.model}`);clearTimeout(dt);rerender()}
function eqPick(t){const j=J(),[rt,code]=t.dataset.eqpick.split('|'),E=D.EQ.find(e=>e[0].test(code)),K=E&&t.value&&(t.value[0]==='m'?[eqMem(E[1]).find(e=>e.model===t.value.slice(2)),'an earlier audit on this iPad']:[eqLib(E[1]).find(e=>e.model===t.value.slice(2)),'program records']);if(!K||!K[0])return;
 j[rt]=j[rt]||{};const o=j[rt][code]=j[rt][code]||{};E[2].filter(k=>k!=='serial').forEach(k=>{o[k]=has(K[0][k])?String(K[0][k]):''});o._fill=o.model;j.updated=Date.now();save();toast(`Filled from ${K[1]}: ${o.mfr} ${o.model}`);clearTimeout(dt);rerender()}
let dt;const debounce=()=>{clearTimeout(dt);dt=setTimeout(rerender,650)};
app.addEventListener('change',async e=>{const t=e.target,j=J();
 if(t.dataset.eqpick&&j)return eqPick(t);
 if(t.dataset.path&&/^eqp?\.[^.]+\.model$/.test(t.dataset.path)&&j)return eqAuto(t);
 if(t.dataset.cap&&t.files?.length){const files=[...t.files],key=t.dataset.cap;let ok=0;
  for(const [i,file] of files.entries()){if(files.length>1)toast(`Adding photo ${i+1} of ${files.length}…`);try{const data=await shrink(file);const id=uid();await phPut(id,data);(j.p[key]=j.p[key]||[]).push(id);ok++;save()}catch(x){}}
  const bad=files.length-ok;if(files.length>1||bad)toast(bad?(files.length===1?'Could not read that photo':`${ok} added. ${bad} could not be read`):`${ok} photos added`);rerender();return}
 if(t.tagName==='SELECT'||t.type==='date'){clearTimeout(dt);rerender()}});
app.addEventListener('focusout',e=>{if(FX.on&&e.target.id&&e.target.id===FX.fid&&J()){FX.fid=null;clearTimeout(dt);setTimeout(rerender,0);return}if(e.target.matches('input,textarea')&&J()){clearTimeout(dt);setTimeout(()=>{if(!app.contains(document.activeElement)||!document.activeElement.matches('input,textarea'))return rerender();const id=e.target.dataset?.f,f=id&&S.view==='audit'&&FIELDS.find(x=>x.id===id),w=f&&document.getElementById('f-'+id)?.closest('.f');if(w){const j=J(),h=fieldHTML(f,j,issues(j));if(h&&!w.contains(document.activeElement)){w.outerHTML=h;hydrateImgs()}}},0)}});
app.addEventListener('click',async e=>{const b=e.target.closest('button,img[data-img]');if(!b)return;const d=b.dataset,j=J();
 if(b.tagName==='IMG'){const dl_=$('#dlg');dl_.innerHTML=`<img src="${b.src}" alt="Photo"><div class="dlg row"><button data-x>Close</button></div>`;dl_.showModal();return}
 if(d.new!==undefined){const n={id:uid(),status:'Draft',created:Date.now(),opened:Date.now(),step:'job',v:{adate:today(),walk:[],apps:[],fans:[],ppi:{},ppf:{},...prefill()},p:{},sig:{},scope:[]};jobs.unshift(n);save();S={view:'audit',id:n.id,step:'job'};return render()}
 if(d.reset!==undefined){const K=new Map(seed().map(x=>[x.id,x]));K.forEach(x=>migrate([x]));if(jobs.some(x=>x.sample&&!x.demo&&!(K.has(x.id)&&asSeed(K.get(x.id))===asSeed(x))))return askStep('reset');return doStep('reset')}
 if(d.sec){openAudit(d.id2);if(S.step!==d.sec)nav(d.sec,'jump');return}
 if(d.needall){HF.need=HF.need===d.needall?'':d.needall;const y=scrollY;home();scrollTo(0,y);return}
 if(d.open){openAudit(d.open);if(d.ix){const j=J();if(!j)return;if(d.ix==='review'){if(S.step!=='review')nav('review','jump');return}const i=issues(j).find(x=>needKey(x)===d.ix);if(i)goIssue(j,i,true);return}if(d.at){const j=J(),i=issues(j).find(x=>x.k===d.at&&!skipped(j,x.s));if(i)goIssue(j,i,true)}return}
 if(d.openqci){S={view:'qci',id:d.openqci,step:'review'};return render()}
 if(d.del)return delAsk(d.del);
 if(d.revopen){openAudit(d.revopen);const j=J();if(j&&S.step!=='review')nav('review','jump');setTimeout(()=>$('#revise')?.scrollIntoView({block:'start'}),60);return}
 if(d.step||d.next||d.go){const to=d.step||d.next||d.go;if(FX.on)fxStop();return nav(to,d.back1!==undefined?'back':'')}
 if(d.jump){const [k,s_]=d.jump.split('|');const i=issues(j).find(x=>x.k===k&&(s_?x.s===s_:x.s===S.step)&&!skipped(j,x.s));if(i)goIssue(j,i,!!s_);return}
 if(d.goto!==undefined){const i=issues(j).filter(x=>x.lv!=='info')[+d.goto];if(i)goIssue(j,i,true);return}
 if(d.sigopen){SIGOPEN=d.sigopen;return rerender()}
 if(d.sigdone!==undefined){SIGOPEN='';return rerender()}
 if(d.seg){const cur=j.v[d.seg];setV(d.seg,cur===d.v?'':d.v);return rerender()}
 if(d.multi){const a=j.v[d.multi]||[];setV(d.multi,a.includes(d.v)?a.filter(x=>x!==d.v):a.concat(d.v));return rerender()}
 if(d.rm){const [k,id]=d.rm.split('|');j.p[k]=(j.p[k]||[]).filter(x=>x!==id);phLater.add(id);save();return rerender()}
 if(d.appadd!==undefined){(j.v.apps=j.v.apps||[]).push({type:'',vent:'Direct vent',sp:'',co:'',o2:''});save();return rerender()}
 if(d.apprm!==undefined){j.v.apps.splice(+d.apprm,1);save();return rerender()}
 if(d.appseg){const [i,k]=d.appseg.split('|');j.v.apps[i][k]=d.v;save();return rerender()}
 if(d.fanadd){(j.v.fans=j.v.fans||[]).push({loc:d.fanadd,cfm:'',win:false,post:''});save();return rerender()}
 if(d.fanrm!==undefined){j.v.fans.splice(+d.fanrm,1);save();return rerender()}
 if(d.fanw!==undefined){j.v.fans[d.fanw].win=d.v==='Yes';save();return rerender()}
 if(d.addm){const m=MC[d.addm];if(m.max&&j.scope.some(l=>l.code===m.code))return;const fin=phaseOf(j)==='final';const ln=m.custom?{code:'CUSTOM',q:1,desc:'',cat:'',unit:'each',price:''}:{code:m.code,q:d.q??(m.max?1:'')};ln.al=defAlly(j,m.code);if(fin){ln.add=1;ln.qf=ln.q;ln.q=''}j.scope.push(ln);save();toast('Added '+m.name);return rerender()}
 if(d.rml!==undefined){j.scope.splice(+d.rml,1);save();return rerender()}
 if(d.who!==undefined){j.who=j.who||{};if(d.v==='S')j.who[S.step]='S';else delete j.who[S.step];if(!Object.keys(j.who).length)delete j.who;j.updated=Date.now();save();return rerender()}
 if(d.whol!==undefined){const l=j.scope.find(x=>x.code===d.whoc);if(l){l.al=d.v;j.updated=Date.now();save()}return rerender()}
 if(d.pseg){const cur=getPath(j,d.pseg);setPath(j,d.pseg,cur===d.v?'':d.v);save();return rerender()}
 if(d.ni!==undefined){const L=j.scope[+d.ni];L.ni=L.ni?0:1;if(!L.ni)delete L.nr;if(j.eqs&&j.eqs[L.code]){if(L.ni)j.eqs[L.code]='ni';else if(j.eqs[L.code]==='ni')delete j.eqs[L.code]}save();return rerender()}
 if(d.al){j.scope[+d.al].al=d.v;save();return rerender()}
 if(d.miadd!==undefined){(j.mi=j.mi||[]).push({al:'P',date:today(),miles:'',ppl:'1',trips:'1',note:''});save();return rerender()}
 if(d.mirm!==undefined){j.mi.splice(+d.mirm,1);save();return rerender()}
 if(d.ancadd!==undefined){(j.anc=j.anc||[]).push({desc:'',cost:''});save();return rerender()}
 if(d.ancrm!==undefined){j.anc.splice(+d.ancrm,1);save();return rerender()}
 if(d.terms){const t=j.terms=j.terms||{};t[d.terms]=t[d.terms]?null:{v:(window.TERMS||{}).version||'',at:new Date().toISOString()};save();return rerender()}
 if(d.reserve!==undefined||d.final!==undefined||d.incent!==undefined||d.resubmit!==undefined){const k=['reserve','final','incent','resubmit'].find(x=>d[x]!==undefined);if(k!=='final'){const p=progress(j);if(p.errs){toast(`Before you can submit: ${secDo(p)}`);$('#whatsleft')?.scrollIntoView({block:'start',behavior:'smooth'});return}if(k==='reserve'&&j.revising&&!has(j.revWhy)){toast('Say what changed in this revision');$('[data-path=revWhy]')?.focus();return}}return askStep(k,j)}
 if(d.testok!==undefined){if(j.status!=='Awaiting Reservation Approval'||j.revising)return;j.status='Reservation Request Approved';j.resOkAt=today();j.testOk=1;(j.stageLog=j.stageLog||[]).push({to:j.status,at:new Date().toISOString(),by:'Test approval'});save();toast('Approved for testing');return render()}
 if(d.reopen!==undefined&&isAdmin){j.reopen=new Date().toISOString();(j.stageLog=j.stageLog||[]).push({to:'Reopened for corrections',at:j.reopen,by:'FutEE admin'});save();toast('Reopened — the ally can correct and resubmit');return render()}
 if(d.upload!==undefined){await SYNC.send(j);return render()}
 if(d.revise!==undefined)return askStep('revise',j);
 if(d.revcancel!==undefined&&!j.revising)return;
 if(d.revcancel!==undefined){const sn=rrLast(j);if(sn){const keep=new Map(j.scope.map(l=>[lkey(l),l]));j.scope=sn.scope.map(l=>({...keep.get(lkey(l))||{},...JSON.parse(JSON.stringify(l))}));j.eqp=JSON.parse(JSON.stringify(sn.eqp||{}))}j.revising=0;j.revWhy='';save();toast('Revision cancelled');return render()}
 if(d.eqs){const L=j.scope.find(l=>l.code===d.eqs);j.eqs=j.eqs||{};const prev=j.eqs[d.eqs];if(d.v==='ni'){L.ni=1;j.eqs[d.eqs]='ni'}else{if(L.ni)L.ni=0;if(!has(L.qf)||num(L.qf)===0)L.qf=L.q||1;j.eqs[d.eqs]=d.v;if(d.v==='diff'){j.eq=j.eq||{};const e=j.eq[d.eqs]=j.eq[d.eqs]||{};Object.entries((j.eqp||{})[d.eqs]||{}).forEach(([k,x])=>{if(!has(e[k]))e[k]=x})}}save();return rerender()}
 if(d.earlyok!==undefined){delete j.early;save();return rerender()}
 if(d.unlock!==undefined&&isAdmin){return askStep('unlock',j)}
 if(d.ovr!==undefined&&isAdmin){return ovrDlg(+d.ovr)}
 if(d.sigclear){const [sc,k]=d.sigclear.split('|');sigStore(sc)[k]='';INK[d.sigclear]=0;save();return rerender()}
 if(d.exp)return doExp(j,d.exp);
 if(d.submit!==undefined){j.subAt=today();j.status='Awaiting Incentive Approval';save();render();await SYNC.send(j);return render()}
 if(d.qci!==undefined){S.view='qci';return render()}
 if(d.back!==undefined){S.view='audit';return render()}
 if(S.view==='qci'){const q=j.qci;
  if(d.qseg){q[d.qseg]=q[d.qseg]===d.v?'':d.v}else if(d.mres){(q.m[d.mres]=q.m[d.mres]||{}).res=d.v}else if(d.qdoc){q.docs[d.qdoc]=d.v}
  else if(d.qexp!==undefined){return download('QCI-'+(j.v.pid||'job')+'.html',await qciDoc(j))}
  else return;save();return rerender()}});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.home!==undefined){posSave();atSave();if(d.home==='1'&&J())(J().seen=J().seen||{})[S.step]=1;S={view:'home',id:null,step:'job'};render()}
 if(d.x!==undefined)$('#dlg').close();
 if(d.undo!==undefined){const u=UN;clearTimeout(unT);UN=null;$('#undo')?.remove();u?.fn();return}
 if(d.yes){doStep(d.yes);return}
 if(d.track!==undefined){HF.track=!HF.track;home();return}
 if(d.trackcsv!==undefined){download(`MHI-jobs_${today()}.csv`,'\ufeff'+trackCsv());return}
 if(d.rexp){const j=jobs.find(x=>x.id===($('#rep-job')?.value));if(j){HF.rep=j.id;doExp(j,d.rexp)}else toast('Choose an audit first');return}
 if(d.delok){const k=jobs.find(x=>x.id===d.delok);if(!k||b.disabled)return;b.disabled=true;snackOff();(async()=>{const ok=await delJob(k.id);$('#dlg').close();if(!ok){toast('This iPad could not keep a copy, so nothing was deleted');return}render();const at=bin[0].at;snack(`${jName(k)} deleted`,'Put it back',()=>putBack(k.id,at))})();return}
 if(d.binback){b.disabled=true;putBack(d.binback,+d.at0);return}
 if(d.binask){const x=bin.find(y=>y.j.id===d.binask&&y.at===+d.at0);if(!x)return;const g=$('#dlg');g.innerHTML=`<div class="dlg ask"><h3>Remove ${esc(jName(x.j))} for good?</h3><ul><li>The audit, its photos and its signatures are erased from this iPad.</li><li>This can't be undone.</li></ul><div class="row"><button class="danger" data-bingone="${esc(x.j.id)}" data-at0="${x.at}">Remove for good</button><button class="g" data-x>Keep it</button></div></div>`;g.showModal();return}
 if(d.bingone){$('#dlg').close();binGone(d.bingone,+d.at0);return}
 if(d.hf){HF.f=HF.f===d.hf?'all':d.hf;const y=window.scrollY;home();window.scrollTo(0,y);return}
 if(d.persist!==undefined){(async()=>{try{persisted=!!(await navigator.storage?.persist?.())}catch(e){}toast(persisted?'This iPad will keep the audit data':'The browser didn’t allow it — add the app to the Home Screen and try again');onFront()?render_():render()})();return}
 if(d.freeup!==undefined){const dlg=$('#dlg');dlg.innerHTML=`<div class="dlg"><h3>Free up space?</h3><p>Full-size photos are replaced with small thumbnails on audits whose incentive request package was already saved and hasn't changed. Leftover photos from deleted lines are removed. The saved packages keep the full photos.</p><div class="row"><button class="a" data-freeok>Free up space</button><button class="g" data-x>Cancel</button></div></div>`;dlg.showModal();return}
 if(d.backup!==undefined){backupAll();return}
 if(d.tou!==undefined){bkDlg(`<h3>Terms of use</h3>${window.MHIGATE.termsHTML()}<p class="muted">${esc(appC())}</p><div class="row"><button data-x>Close</button></div>`);$('#dlg').scrollTop=0;return}
 if(d.phok!==undefined){LS.set('phok',1);$('#dlg').close();const i=phAsk?.isConnected?phAsk:phAsk&&$$('#app input[data-cap]').find(x=>x.dataset.cap===phAsk.dataset.cap&&x.multiple===phAsk.multiple);phAsk=null;i?.click();return}
 if(d.openbk!==undefined){bkIn.value='';bkIn.click();return}
 if(d.bkgo!==undefined){bkAdd();return}
 if(d.saveretry!==undefined){b.disabled=true;(readFail?boot():flush()).finally(()=>{b.disabled=false;if(saveFail||readFail||phBad.size)toast('Still not working — keep this page open')});return}
 if(d.freeok!==undefined){$('#dlg').close();freeUp();return}
 if(d.fxstart!==undefined){fxStart(d.fxstart);return}
 if(d.fxnext!==undefined&&FX.on){const j=J();const L=fxList(j);if(L.some(i=>fxKey(i)===FX.cur))FX.skip.add(FX.cur);fxGo(j);return}
 if(d.fxskip!==undefined&&FX.on){FX.skip.add(FX.cur);fxGo(J());return}
 if(d.fxexit!==undefined){fxStop('Stopped. Everything still open is listed on Review');return}
 if(d.home!==undefined&&FX.on)fxStop();
 if(d.brand!==undefined)editorOpen('look');
 if(d.edlay!==undefined&&isAdmin)return editorOpen();
 if(d.lact)return layAct(d.lact);
 if(d.ptab!==undefined){posSave();S=d.ptab?{view:'page',id:d.ptab,step:'job'}:{view:'home',id:null,step:'job'};return render()}
 if(d.admin!==undefined&&isAdmin){ADM=null;S={view:'admin',id:null,step:'job'};render()}
 if(S.view==='admin'&&ADM){if(d.admact){const o=admGet(d.admact);o.active=o.active===false?true:false;render()}if(d.admas){ADM.as.mode=d.admas;render()}if(d.admmi){ADM.mile.mode=d.admmi;render()}if(d.admper){ADM.mile.per=d.admper==='Yes';render()}if(d.admsav){ADM.sav=d.admsav;render()}if(d.admpy27!==undefined){ADM.as={...ADM.as,...(NOTE.py27v||{})};ADM.py='PY2027';render();toast('PY2027 air sealing loaded — Save to apply')}if(d.admpy26!==undefined){ADM.as={...DEFCFG().as};ADM.py='PY2026';render();toast('PY2026 tiers loaded — Save to apply')}
  if(d.admadd!==undefined){const c=($('#n-code').value||'').trim().toUpperCase(),n=$('#n-name').value.trim(),pr=num($('#n-price').value);if(!/^[A-Z0-9-]{3,}$/.test(c)||MC[c]||(ADM.added||[]).some(a=>a.code===c))return toast('Enter a new, unique code');if(!n||!(pr>=0))return toast('Name and price required');(ADM.added=ADM.added||[]).push({code:c,name:n,cat:$('#n-cat').value,unit:$('#n-unit').value||'each',price:pr});render()}
  if(d.admsave!==undefined)admSave();if(d.admreset!==undefined){ADM=DEFCFG();render();toast('Defaults loaded — Save to apply')}}
 if(d.ovrsave!==undefined){const j=J(),L=j.scope[+d.ovrsave];const p=num($('#ov-p').value),r=$('#ov-r').value.trim();if(!(p>=0))return toast('Enter a price');if(r.length<5)return toast('Give a reason');L.ov={price:p,reason:r,at:new Date().toISOString(),by:'Program owner'};save();$('#dlg').close();render();toast('Override saved')}
 if(d.ovrclr!==undefined){const j=J();delete j.scope[+d.ovrclr].ov;save();$('#dlg').close();render()}
 if(d.brandsave!==undefined){brand.org=$('#b-org').value;brand.prog=$('#b-prog').value;brand.impl=$('#b-impl').value;brand.c1=$('#b-c1').value;brand.c2=$('#b-c2').value;LS.set('brand2',brand);applyBrand();$('#dlg').close();render();toast('Branding saved')}
 if(d.logoclr!==undefined){brand.logo='';LS.set('brand2',brand);brandDlg()}
 if(d.logodef!==undefined){Object.assign(brand,DEFBRAND());LS.set('brand2',brand);applyBrand();brandDlg();render()}});
const NOSEND='The app does not send anything to Ameren or Leidos. It saves an upload package (.zip) on this iPad, and you put that in the MHI upload folder in SharePoint.';
const ASK={revise:j=>['Revise the reservation?',['Planned measures, quantities and proposed equipment open again.','Nothing changes for Ameren and Leidos until you resubmit. Then it needs approval again.','You can cancel, and the reserved scope comes back.'],'Start revising'],
 reserve:j=>[j.revising?'Submit the revised reservation?':outcome(j)!=='go'?'Submit the walk-away?':'Submit the reservation request?',[outcome(j)!=='go'?`Records the walk-away and the audit stipend${wtC(j)?', with the combustion testing':''}.`:'Locks the prices and the planned quantities.',NOSEND,'Next: Ameren and Leidos review it in ALEET. Wait for approval before starting the work.'],'Submit and save package'],
 final:j=>['Start the final scope?',['Opens the Test-out page for everything measured after the work.','Installed quantities start as planned, so you only change what was different.','The reservation stays on record. Do this once the work is done.'],'Start final scope'],
 incent:j=>['Submit the incentive request?',['This is your second and last submission. The audit is read-only after this.',NOSEND,'Next: Ameren and Leidos review it in ALEET and move it toward payment.'],'Submit and save package'],
 resubmit:j=>['Resubmit the corrected incentive request?',['The audit is read-only again after this.',NOSEND],'Resubmit and save package'],
 unlock:j=>['Reopen this audit as planned?',['The reservation date and approval are cleared, and the job goes back to Draft.','Answers, readings and photos stay.'],'Reopen as planned'],
 reset:()=>['Reload the sample audits?',['Changes you made in the sample audits are replaced. Your own audits are not touched.'],'Reload samples']};
function askStep(k,j){const [t,L,go]=ASK[k](j),g=$('#dlg');g.innerHTML=`<div class="dlg ask"><h3>${esc(t)}</h3><ul>${L.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><div class="row"><button class="a" data-yes="${k}">${esc(go)}</button><button class="g" data-x>Not yet</button></div></div>`;if(!g.open)g.showModal()}
async function doStep(k){const j=J();$('#dlg').close();snackOff();
 if(k==='reset'){jobs=jobs.filter(x=>!x.sample||x.demo).concat(seed());save();toast('Sample audits reloaded');return render()}
 if(!j)return;if(k==='revise'){if(!canRevise(j))return;j.revising=1;save();toast('Revising. Make your changes, then resubmit on Review');posSave();S.step='scope';j.step='scope';return render()}
 if(k!=='final'&&k!=='unlock'&&progress(j).errs)return;
 if(k==='reserve'){const rev=!!j.revising;if(rev&&!has(j.revWhy))return;if(outcome(j)!=='go')feeLines(j).forEach(({code})=>{if(!j.scope.some(l=>l.code===code))j.scope.push({code,q:1})});
  j.scope.forEach(l=>{const m=MC[l.code];if(m&&!m.custom&&!m.tiered&&!m.money&&!has(l.lk))l.lk=m.price});if(!j.asLk)j.asLk={...CFG.as};
  (j.rr=j.rr||[]).push(rrSnap(j,rev?j.revWhy:''));j.revising=0;j.revWhy='';j.resAt=today();j.resPy=j.resPy||CFG.py;j.status='Awaiting Reservation Approval';delete j.resOkAt;delete j.testOk;save();toast(rev?`Revised reservation submitted (rev ${j.rr.length})`:'Reservation submitted, prices locked');render();await SYNC.send(j);return render()}
 if(k==='resubmit'){(j.stageLog=j.stageLog||[]).push({to:'Corrected incentive request',at:new Date().toISOString()});j.reopen=0;j.status='Awaiting Incentive Approval';j.subAt=today();save();render();await SYNC.send(j);return render()}
 if(k==='final'){if(earlyPost(j).length)j.early=1;j.phase='final';j.scope.forEach(l=>{if(!has(l.qf))l.qf=l.q});posSave();S.step='install';j.step='install';save();toast('Final scope started. Enter what was installed');return render()}
 if(k==='incent'){j.status='Awaiting Incentive Approval';j.subAt=today();save();render();toast('Incentive request submitted. Saving the upload package');await SYNC.send(j);return render()}
 if(k==='unlock'&&isAdmin){j.phase='planned';delete j.early;delete j.resAt;delete j.resOkAt;delete j.testOk;j.status='Draft';save();toast('Reopened as planned');return render()}}
function ovrDlg(i){const j=J(),L=j.scope[i],m=MC[L.code],dlg=$('#dlg');dlg.innerHTML=`<div class="dlg"><h3>Override price · ${esc(lineName(L))}</h3><p class="muted">Program price ${m.tiered?'(tiered) '+money(lineTotal(PJ(j),PJ(j).scope[i])):money(lineUnit({...L,ov:null}))} per ${esc(m.unit||'unit')}. The override replaces the unit price on this job only${m.tiered?' (for EE-AS it is a per-CFM price)':''}, is shown to everyone on the job, and is kept with your reason.</p>
 <div class="grid"><div><label class="l" for="ov-p">Unit price ($)</label><input id="ov-p" inputmode="decimal" value="${esc(L.ov?.price??'')}"></div><div><label class="l" for="ov-r">Reason</label><input id="ov-r" value="${esc(L.ov?.reason||'')}"></div></div>
 <div class="row" style="margin-top:14px"><button data-ovrsave="${i}">Save override</button>${L.ov?`<button class="g" data-ovrclr="${i}">Remove override</button>`:''}<button class="g" data-x>Cancel</button></div></div>`;dlg.showModal()}
function brandDlg(){const dlg=$('#dlg');dlg.innerHTML=`<div class="dlg"><h3>Branding for the QC report</h3><p class="muted">Ameren Illinois Energy Efficiency Program logo and Ameren green from the program's own documents. You can override them here; changes stay in this browser.</p>
 <div class="grid"><div><label class="l" for="b-org">Header line</label><input id="b-org" value="${esc(brand.org)}"></div><div><label class="l" for="b-prog">Program</label><input id="b-prog" value="${esc(brand.prog)}"></div><div><label class="l" for="b-impl">Implementer line</label><input id="b-impl" value="${esc(brand.impl)}"></div><div><label class="l" for="b-c1">Primary color</label><input id="b-c1" type="color" value="${esc(brand.c1)}"></div><div><label class="l" for="b-c2">Accent color</label><input id="b-c2" type="color" value="${esc(brand.c2)}"></div>
 <div><span class="l">Logo (PNG/JPG/SVG)</span>${brand.logo?`<img src="${esc(onWhite(brand.logo))}" alt="Logo" style="max-height:56px;display:block;margin-bottom:6px"><button class="g" data-logoclr>Remove</button>`:`<label class="add" style="display:inline-grid;place-items:center;padding:12px 16px;border:2px dashed var(--line);border-radius:10px;cursor:pointer">Choose file<input type="file" accept="image/png,image/jpeg,image/svg+xml" id="b-logo" style="display:none"></label>`}</div></div>
 <div class="row" style="margin-top:16px"><button data-brandsave>Save</button><button class="g" data-logodef>Restore the defaults</button><button class="g" data-x>Cancel</button></div></div>`;if(!dlg.open)dlg.showModal();
 $('#b-logo')?.addEventListener('change',e=>{const f=e.target.files[0];if(!f)return;if(f.size>600000){toast('Logo over 600 KB — use a smaller file');return}const r=new FileReader();r.onload=()=>{brand.logo=r.result;LS.set('brand2',brand);brandDlg()};r.readAsDataURL(f)})}
if(HOST.ready)HOST.ready({render:()=>render(),redraw(){if(isMain()&&!sliding&&!document.activeElement?.matches?.('#app input,#app select'))render_()},toast,get jobs(){return jobs},get view(){return S.view},flush:()=>flush(),cfg:()=>CFG,setAdmin(v){isAdmin=!!v;onFront()?render_():render()},cfgIn:c=>{cfgIn(c);render()},src:s=>{cfgSrc=s}});
addEventListener('claude:export',e=>{try{e.detail.setRows('#app',jobs.map(j=>({Customer:j.v.cname,Status:j.status,Ally:j.v.ally,'Project ID':j.v.pid})))}catch(x){}});

/* ================= boot ================= */
function cfgIn(c){if(!c||typeof c!=='object')return;CFG={...DEFCFG(),...c,as:{...DEFCFG().as,...(c.as||{})},mile:{...DEFCFG().mile,...(c.mile||{})}};applyCfg();try{localStorage.setItem('mhiaudit.cfg',JSON.stringify(CFG))}catch(e){}}
(async()=>{try{const u=await window.claude?.use?.('user');if(u&&await u.isOwner()){isAdmin=true;if(S.view==='me')render_();else if(S.view==='home')band()}}catch(e){}
 try{const db=await window.claude?.use?.('db');if(!db)return;dbh=db;db.doc('config/pricing').onSnapshot(s=>{if(s.exists){cfgIn(s.data());cfgSrc=s.src||HOST.shared}else cfgSrc='built-in defaults (nothing saved yet)';if(S.view!=='admin'&&S.view!=='edit'){if(onFront())band();else rerender()}},()=>{});
  db.doc('config/layout').onSnapshot(s=>{if(s.exists)layIn(s.data());else if(!s.metadata?.fromCache)layIn(null);imgLoad()},()=>{})}catch(e){}})();
function start(d){d=d||{};const hot=!!d.view;if(!d.view){const a=LS.get('at',null);if(isObj(a)&&typeof a.view==='string'&&Date.now()-a.t<432e5&&['audit','qci'].includes(a.view)&&SID.includes(a.step))d={view:a.view,id:a.id,step:a.step,y:num(a.y)}}if(d.view&&d.view!=='edit'&&d.id!=='~ed')S={view:d.view,id:d.id,step:d.step||'job'};else d={};applyBrand();{const L=LS.get('lay',null);if(isObj(L))layIn(L,1)}boot(d,hot)}
async function boot(d={},hot){await idbOpen();imgLoad();let k=await kvGet('jobs');if(k===KVERR){await idbOpen();k=await kvGet('jobs')}
 {const b=await kvGet('bin');if(Array.isArray(b))bin=b.filter(x=>x&&isObj(x.j)&&isObj(x.j.v)&&x.j.id)}
 readFail=(k===KVERR||(!idb&&LS.get('big',0)))&&!lsHad;
 if(k===KVERR);else if(Array.isArray(k)&&k.length){dbOk=true;const a=LS.get('ahead',0)?LS.get('jobs',null):null;if(Array.isArray(a)&&a.length){jobs=a;migrate();save()}else{jobs=k;migrate()}}
 else if(idb){dbOk=true;kvPut('jobs',jobs)}
 try{navigator.storage?.persisted?.().then(p=>{persisted=!!p})}catch(e){}if(d.view&&!SCRN[d.view]&&!(d.view==='page'&&LAY)&&!jobs.some(j=>j.id===d.id))S={view:'home',id:null,step:'job'};render();goY(d.y);saveBar();storeNow();window.MHIGATE?.ready({brand,skip:hot,inJob:()=>['audit','qci'].includes(S.view)&&!EDT?.on,where:()=>{const j=['audit','qci'].includes(S.view)&&!EDT?.on?J():null;return j?`You were on ${esc0(j.v.cname||'a new audit')}${S.view==='audit'?', '+(STEPS.find(x=>x.id===S.step)?.t||''):''}.`:''},home(){posSave();atSave();S={view:'home',id:null,step:'job'};render()},redraw(){if(onFront())render_()},relook(){brandNow()},toast})}
const esc0=v=>String(v);
if(location.hostname==='localhost')window.__t={DEMO,dmBuild,dmTot,dmOpen,dmAt,dmFacts,mainGo,mainHTML,SCR,PARTS,prefill,POS,get bin(){return bin},worked,boxes,seenArea,keepSeen,nextStep,jobGroup,trackCsv,diffPaths,get S(){return S},isBlankMsg,render,go(id,step){S={view:'audit',id,step};render()},eqMem,eqSt,earlyPost,outcome,flush,backupAll,bkRead,bkAdd,cleanJob,migrate,issText,STEPS,CUSTOM,seed,phBad,zipBlob,rrSnap,changesCsv,qaFlags,csv,recordCsv,summary,snapshotDoc,qciDoc,J,issues,sav,PJ,milePay,tripPay,qiOk,progress,get CFG(){return CFG},get jobs(){return jobs},SID,FIELDS,get FHID(){return FHID},BSTEPS,BFLD,BSEC,layNorm,layUse,layIn,noPlace,layHide,layReq,secLock,blkHTML,chData,inkOn,ratio,editorOpen,get EDT(){return EDT},get LAY(){return LAY},get LIVE(){return LIVE},get brand(){return brand},get db(){return dbh},set db(v){dbh=v},IMGS};
moveInit();swipeInit();
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
}
