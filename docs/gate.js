// The app's own drawings: a home at sunrise for the opening screens and the first card, and the app's mark.
window.MHIART=(()=>{let n=0;const tree=(x,y,k,c)=>`<g transform="translate(${x} ${y}) scale(${k})"><rect x="-5" y="-26" width="10" height="28" rx="3" fill="#6d4c33"/><circle cy="-62" r="36" fill="${c}"/><circle cx="-24" cy="-42" r="24" fill="${c}"/><circle cx="24" cy="-44" r="25" fill="${c}"/></g>`;
const win=(x,w=62)=>`<rect x="${x}" y="318" width="${w}" height="52" rx="4" fill="#fff"/><rect x="${x+5}" y="323" width="${w-10}" height="42" rx="2" fill="#ffd98a"/><path d="M${x+w/2} 323v42M${x+5} 344h${w-10}" stroke="#fff" stroke-width="3"/>`;
const scene=()=>{const i='a'+(++n);return`<svg viewBox="0 0 1200 560" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false"><defs><linearGradient id="${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fcbe6"/><stop offset=".55" stop-color="#d7eee9"/><stop offset="1" stop-color="#fff0cf"/></linearGradient></defs>
<rect width="1200" height="560" fill="url(#${i})"/><g class="sun"><circle cx="930" cy="196" r="96" fill="#fff" opacity=".35"/><circle cx="930" cy="196" r="58" fill="#ffd66b"/></g>
<g fill="#fff" opacity=".85"><path d="M150 132a30 30 0 0 1 56-12 26 26 0 0 1 44 12 20 20 0 0 1 2 40H146a20 20 0 0 1 4-40z"/><path d="M612 84a22 22 0 0 1 42-8 20 20 0 0 1 33 9 15 15 0 0 1 1 30h-78a15 15 0 0 1 2-31z"/></g>
<path d="M0 372C190 292 380 318 590 344S980 270 1200 330V560H0z" fill="#a9d29a"/><path d="M0 422C240 372 470 392 700 402S1010 372 1200 396V560H0z" fill="#6fb368"/>
${tree(214,410,1.15,'#3f8f48')}${tree(1010,404,1.3,'#357f40')}${tree(1090,414,.85,'#4c9b52')}
<path d="M0 446C300 414 860 414 1200 438V560H0z" fill="#2f7d2b"/>
<path d="M334 296 372 262H858L896 296z" fill="#4a5568"/><rect x="352" y="294" width="526" height="112" fill="#f7f3ea"/><path d="M352 322h526M352 350h526M352 378h526" stroke="#e4ddcd" stroke-width="2"/><rect x="352" y="400" width="526" height="26" fill="#b9b3a4"/><path d="M400 400v26M460 400v26M520 400v26M700 400v26M760 400v26M820 400v26" stroke="#9f998a" stroke-width="2"/>
${win(384)}${win(470)}${win(690,84)}${win(800,52)}<rect x="582" y="312" width="58" height="90" rx="3" fill="#26378a"/><rect x="592" y="322" width="38" height="28" rx="2" fill="#cfe0f5"/><circle cx="630" cy="364" r="3.5" fill="#ffd66b"/>
<path d="M566 426v-12h90v12zM556 440v-14h110v14z" fill="#d9d2c2"/><path d="M566 414v-36M656 414v-36M560 378h16M646 378h16" stroke="#8b8577" stroke-width="5" stroke-linecap="round"/>
<g class="acu"><rect x="902" y="384" width="46" height="44" rx="5" fill="#dfe4e8"/><circle cx="925" cy="406" r="14" fill="none" stroke="#98a3ab" stroke-width="4"/></g><path d="M611 440c-10 40-60 60-120 120h190c-6-50-36-78-50-120z" fill="#e9dcb9"/></svg>`};
const mark='<svg viewBox="0 0 96 96" aria-hidden="true" focusable="false"><rect width="96" height="96" rx="24" fill="var(--brand)"/><path d="M18 46 28 34H68L78 46z" fill="#fff" opacity=".75"/><rect x="22" y="46" width="52" height="22" rx="3" fill="#fff"/><path d="m38 56 7 7 14-14" fill="none" stroke="var(--brand)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
return k=>k==='mark'?mark:scene()})();
// What shows before the app does: the loading screen, the passcode (only where the app has no sign-in of its own) and the welcome.
// The app keeps running underneath, untouched, so an audit in progress is exactly where it was when this goes away.
window.MHIGATE=(()=>{'use strict';
const $=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const get=(k,d)=>{try{const v=localStorage.getItem('mhiaudit.'+k);return v?JSON.parse(v):d}catch(e){return d}};
const set=(k,v)=>{try{v==null?localStorage.removeItem('mhiaudit.'+k):localStorage.setItem('mhiaudit.'+k,JSON.stringify(v));return true}catch(e){return false}};
const ses=(k,v)=>{try{if(v===undefined)return JSON.parse(sessionStorage.getItem('mhiaudit.'+k)||'null');sessionStorage.setItem('mhiaudit.'+k,JSON.stringify(v))}catch(e){}return null};
const T={min:1100,slow:8000,fade:260,reset:6e5,free:5,waits:[30,60,120,300]},now=()=>Date.now();
const lockable=()=>!!window.MHIHOST?.lock&&!!window.crypto?.subtle;
const code=()=>{const c=lockable()?get('gate',null):null;return c&&typeof c.s==='string'&&typeof c.h==='string'&&c.n>0?c:null};
const fail=()=>{const f=get('gatef',null)||{};return{n:Number(f.n)||0,t:Number(f.t)||0,r:Number(f.r)||0}};
const G={on:true,mode:'load',T};let app=null,after=null,typed='',first='',busy=false,tick=0,began=now(),hid=0,closing=0;
const g=$('#gate');
try{const L=get('look','');if(L==='light'||L==='dark')document.documentElement.dataset.look=L}catch(e){}
/* ---- the passcode is never kept, only a salted check of it ---- */
const b64=u=>btoa(String.fromCharCode(...new Uint8Array(u))),un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const mix=async(p,s,n)=>{const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(p),'PBKDF2',false,['deriveBits']);return b64(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:s,iterations:n},k,256))};
G.setCode=async p=>{if(!/^\d{4}$/.test(p)||!lockable())return false;const s=crypto.getRandomValues(new Uint8Array(16)),n=150000,h=await mix(p,s,n);const ok=set('gate',{s:b64(s),h,n,min:code()?.min||5});if(ok)set('gatef',null);return ok};
G.check=async p=>{const c=code();if(!c)return true;try{return await mix(p,un64(c.s),c.n)===c.h}catch(e){return false}};
const waitLeft=()=>{const f=fail();if(f.n<T.free)return 0;const w=T.waits[Math.min(T.waits.length-1,f.n-T.free)]*1000;return Math.min(w,Math.max(0,f.t+w-now()))};
const mmss=ms=>{const s=Math.ceil(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
/* ---- the screen itself: a dialog on top of everything, so nothing under it can be tapped or read ---- */
function cover(){clearTimeout(closing);G.on=true;g.classList.remove('bye');const a=document.activeElement;if(a&&a!==document.body&&!g.contains(a))a.blur?.();try{if(g.open)g.close();g.showModal()}catch(e){g.setAttribute('open','')}}
function gone(){clearInterval(tick);G.on=false;G.mode='';typed=first='';stamp();const end=()=>{if(G.on)return;try{g.close()}catch(e){g.removeAttribute('open')}g.classList.remove('bye');g.innerHTML='';const f=after;after=null;f?.()};if(calm()||!g.animate)return end();g.classList.add('bye');clearTimeout(closing);closing=setTimeout(end,T.fade)}
const calm=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return true}};
g.addEventListener('cancel',e=>e.preventDefault());
g.addEventListener('close',()=>{if(G.on&&!g.open)try{g.showModal()}catch(e){}});
const upd=()=>G.waiting?'<button type="button" class="glink" data-hostupdate>Update to the new version</button>':'';
G.upd=v=>{G.waiting=!!v;const s=$('#gup');if(s)s.innerHTML=upd()};
const paint=(mode,h)=>{clearInterval(tick);G.mode=mode;g.className='g-'+mode;g.innerHTML=h+`<div id="gup">${upd()}</div>`;focusOn()};
/* ---- passcode ---- */
const pad=()=>`<div class="gdots" id="gdots" role="img" aria-label="No digits entered">${'<i></i>'.repeat(4)}</div><p class="gmsg" id="gmsg" role="status"></p><div class="gpad">${[1,2,3,4,5,6,7,8,9].map(n=>`<button type="button" data-gk="${n}">${n}</button>`).join('')}<span></span><button type="button" data-gk="0">0</button><button type="button" class="x" data-gk="x" aria-label="Delete the last digit">⌫</button></div>`;
const focusOn=()=>{g.tabIndex=-1;g.focus?.({preventScroll:true})};
const face=(t,x,foot='')=>`<div class="gin"><div class="gmark">${window.MHIART?.('mark')||''}</div><h1>${t}</h1><p class="gsub" id="gsub">${x}</p>${pad()}<div class="gfoot">${foot}</div></div>`;
function dots(){const d=$('#gdots');if(!d)return;[...d.children].forEach((i,n)=>i.classList.toggle('on',n<typed.length));d.setAttribute('aria-label',`${typed.length} of 4 digits entered`)}
const say=(t,bad)=>{const m=$('#gmsg');if(m){m.textContent=t;m.classList.toggle('bad',!!bad)}};
function shake(){const d=$('#gdots');if(!d)return;d.classList.remove('no');void d.offsetWidth;d.classList.add('no')}
function lockFace(){typed='';cover();paint('code',face('Enter your passcode','Your audits are kept just as you left them.','<button type="button" class="glink" data-gate="forgot">Forgot passcode?</button>'));held();tick=setInterval(held,500)}
function held(){if(G.mode!=='code'||busy)return;const w=waitLeft();g.classList.toggle('wait',w>0);if(w)say(`Too many tries. Try again in ${mmss(w)}.`,1);else if(/^Too many/.test($('#gmsg')?.textContent||''))say('')}
// new: choose, then type it again. why: 'first' the first time, 'me' from Settings, 'reset' after a reset
function newFace(why){G.why=why;typed=first='';cover();paint('new',face('Choose a passcode','Four digits, asked for each time the app opens on this iPad.',`<button type="button" class="glink" data-gate="${why==='first'?'nocode':'cancel'}">${why==='first'?'Not now':why==='reset'?'Go on without one':'Cancel'}</button>`))}
async function full(){const p=typed;busy=true;try{
 if(G.mode==='new'){if(!first){first=p;typed='';dots();$('.gin h1').textContent='Type it once more';say('');return}
  if(first!==p){first='';typed='';dots();shake();$('.gin h1').textContent='Choose a passcode';say('Those didn’t match. Start again.',1);return}
  if(!await G.setCode(p)){typed=first='';dots();$('.gin h1').textContent='Choose a passcode';return say('This iPad couldn’t save it. Try again.',1)}
  const why=G.why;if(why==='me'){after=()=>{app?.redraw?.();app?.toast?.('Passcode set')};return gone()}return welcome()}
 if(waitLeft())return;
 if(await G.check(p)){const f=fail();set('gatef',null);if(G.next){const n=G.next;G.next=null;return n()}if(f.r)G.note='Someone started a passcode reset on this iPad. Your passcode still works, so the reset was stopped.';return welcome()}
 const f=fail();set('gatef',{...f,n:f.n+1,t:now()});typed='';dots();shake();say(waitLeft()?'':'That isn’t it. Try again.',1)
}finally{busy=false;if(G.mode==='code')held()}}
function key(k){if(busy||!['code','new'].includes(G.mode)||G.mode==='code'&&waitLeft())return;if(k==='x')typed=typed.slice(0,-1);else if(typed.length<4)typed+=k;if($('#gmsg')?.textContent&&!waitLeft())say('');dots();if(typed.length===4){busy=true;setTimeout(()=>full(),90)}}
/* ---- forgotten: no code and no erasing, just a wait, so a passer-by can't do it on the spot ---- */
function forgot(){const f=fail(),left=f.r?Math.max(0,Math.min(T.reset,f.r+T.reset-now())):0;const done=f.r&&!left;
 paint('forgot',`<div class="gin"><div class="gmark">${window.MHIART?.('mark')||''}</div><h1>${done?'Ready for a new passcode':f.r?'Reset under way':'Reset your passcode'}</h1><p class="gsub">Your audits, photos and signatures stay on this iPad. Nothing is erased.</p>${done?'<button type="button" class="gbig" data-gate="newcode">Choose a new passcode</button>':f.r?`<p class="gclock" id="gclock" role="timer">${mmss(left)}</p><p class="gsub">You can close the app and come back. The clock keeps going.</p>`:'<p class="gsub">It takes 10 minutes, so nobody can do it while you step away for a moment.</p><button type="button" class="gbig" data-gate="startreset">Start the reset</button>'}<div class="gfoot"><button type="button" class="glink" data-gate="back">${f.r?'I remember it now':'Back'}</button></div></div>`);
 if(f.r&&!done)tick=setInterval(()=>{const l=fail().r+T.reset-now();if(l<=0)return forgot();const c=$('#gclock');if(c)c.textContent=mmss(l)},500)}
/* ---- welcome: every time the app opens, one tap to pass ---- */
function welcome(){if(G.skipWelcome){G.skipWelcome=false;return done()}const b=app?.brand||{},w=app?.where?.()||'';cover();
 paint('hello',`<div class="gart">${window.MHIART?.('scene')||''}</div><div class="gin"><h1>${esc(b.wh||'Welcome to the field audit')}</h1><p class="gsub">${esc(b.wx||'Walk the home one step at a time. Every answer is saved as you go.')}</p>${w?`<p class="gwhere">${esc(w)}</p>`:''}<button type="button" class="gbig" data-gate="go">${w?'Back to my audit':'Continue'}</button><div class="gfoot">${w?'<button type="button" class="glink" data-gate="home">Go to Home</button>':''}</div></div>`);setTimeout(()=>{if(G.mode==='hello')$('[data-gate=go]')?.focus?.({preventScroll:true})},60)}
function done(home){const n=G.note;G.note='';if(home)app?.home?.();after=()=>{if(n)app?.toast?.(n)};gone()}
G.preview=b=>{const was=app,w=G.on;if(w)return;app={...was,brand:b,where:()=>''};G.skipWelcome=false;welcome();app=was};
/* ---- opening, and coming back ---- */
const stamp=()=>ses('seen',{t:now()});
// a: {brand, where(), inJob(), home(), redraw(), toast(), skip}
G.ready=a=>{app=a;const s=ses('seen'),again=!!s;if(a.skip){stamp();return gone()}
 // the iPad reloaded the page by itself in the middle of an audit: go straight back to it
 if(again&&a.inJob())G.skipWelcome=true;const c=code(),fresh=c&&!(again&&now()-s.t<c.min*6e4);
 setTimeout(()=>{if(c&&fresh)return lockFace();if(!c&&lockable()&&!get('gateno',0))return newFace('first');welcome()},Math.max(0,T.min-(now()-began)))};
G.brand=b=>{if(app)app.brand=b};
// back after a while: the passcode, and the welcome too unless an audit is open
G.back=away=>{const c=code(),min=c?.min||5;if(!app||away<min*6e4)return;if(G.on){if(c&&(G.mode==='hello'||G.next||G.mode==='new')){G.next=null;after=null;G.skipWelcome=!!app.inJob();lockFace()}return}G.skipWelcome=!!app.inJob();if(c)return lockFace();if(!G.skipWelcome)return welcome();G.skipWelcome=false};
document.addEventListener('visibilitychange',()=>{if(document.hidden){hid=now();if(!G.on)stamp()}else if(hid){const a=now()-hid;hid=0;G.back(a)}});
addEventListener('pagehide',()=>{if(!G.on)stamp()});
/* ---- the lock part of Settings ---- */
G.settings=()=>{const c=code();if(!window.MHIHOST?.lock)return'<p>This page has no passcode of its own, because people already sign in to Claude to open it.</p>';if(!lockable())return'<p class="muted">This browser can’t keep a passcode. Open the app from its Home Screen icon.</p>';
 return`${c?`<p><b>On.</b> Asked for each time the app opens, and after you’ve been away.</p><div class="setrow"><span id="gmin">Ask again after</span><div class="seg" role="group" aria-labelledby="gmin">${[[1,'1 min'],[5,'5 min'],[15,'15 min'],[60,'1 hour']].map(([m,t])=>`<button type="button" data-gmin="${m}" aria-pressed="${(c.min||5)===m}">${t}</button>`).join('')}</div></div><div class="row"><button type="button" class="g" data-gate="change">Change passcode</button><button type="button" class="g" data-gate="off">Turn off</button></div>`:'<p><b>Off.</b> Anyone holding this iPad can open the app.</p><div class="row"><button type="button" data-gate="set">Set a passcode</button></div>'}<p class="muted">It keeps other people out of the app on this iPad. It doesn’t scramble the saved files, so keep the iPad’s own passcode on too.</p>`};
G.off=()=>{set('gate',null);set('gatef',null);set('gateno',1)};
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-gate],[data-gk],[data-gmin]');if(!b||b.disabled)return;const d=b.dataset;
 if(d.gk!==undefined)return key(d.gk);
 if(d.gmin){const c=get('gate',null);if(c){set('gate',{...c,min:+d.gmin});app?.redraw?.()}return}
 const k=d.gate;if(k==='go')return done();if(k==='home')return done(1);if(k==='set')return newFace(G.on?'first':'me');if(k==='nocode'){set('gateno',1);return welcome()}
 if(k==='cancel'){if(G.why==='reset'){G.off();return welcome()}G.next=null;after=null;return gone()}
 if(k==='forgot')return forgot();if(k==='back'){if(fail().r)set('gatef',{...fail(),r:0});return lockFace()}if(k==='startreset'){set('gatef',{...fail(),r:now()});return forgot()}
 if(k==='newcode'){const f=fail();if(!f.r||f.r+T.reset>now())return forgot();set('gate',null);set('gatef',null);G.note='The passcode was reset on this iPad';return newFace('reset')}
 if(k==='change'||k==='off'){G.next=k==='change'?()=>newFace('me'):()=>{G.off();after=()=>{app?.redraw?.();app?.toast?.('Passcode turned off')};gone()};lockFace();const f=$('.gfoot');if(f)f.innerHTML='<button type="button" class="glink" data-gate="cancel">Cancel</button>';return}});
document.addEventListener('keydown',e=>{if(!G.on)return;if(e.key==='Escape')e.preventDefault();if(e.metaKey||e.ctrlKey||e.altKey)return;if(/^\d$/.test(e.key))key(e.key);else if(e.key==='Backspace')key('x')});
{const a=$('#gate .gart'),m=$('#gate .gmark');if(a)a.innerHTML=window.MHIART?.('scene')||'';if(m)m.innerHTML=window.MHIART?.('mark')||''}
cover();setTimeout(()=>{const m=$('#gload');if(G.mode==='load'&&m)m.textContent='Still opening. If this stays here, close the app and open it again.'},T.slow);
Object.defineProperties(G,{code:{get:code},fail:{get:fail},waitLeft:{get:waitLeft},lockable:{get:lockable}});
return G})();
