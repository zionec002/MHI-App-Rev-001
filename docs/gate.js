// The app's name, whose name is on the copyright line, the name after "Powered by", and the first year. Change them here, and everything follows.
window.APPB={name:'Audit Go',owner:'Audit Go',by:'Audit Go',year:2026};
window.APPC=o=>{const y=new Date().getFullYear(),f=window.APPB.year;return`© ${y>f?f+'-'+y:f} ${String(o||window.APPB.owner).replace(/\.$/,'')}. All rights reserved.`};
// The app's own drawings: a home by day or by night, in two layers so the home is always whole and in the middle, and the app's mark.
window.MHIART=(()=>{let n=0;
const DAY={sky:['#8fcbe6','#d7eee9','#fff0cf'],h1:'#a9d29a',h2:'#6fb368',tr:['#3f8f48','#357f40','#4c9b52'],tk:'#6d4c33',lawn:'#2f7d2b',roof:'#4a5568',side:'#f7f3ea',ln:'#e4ddcd',sk:'#b9b3a4',skl:'#9f998a',fr:'#fff',gl:'#ffd98a',door:'#26378a',dg:'#cfe0f5',st:'#d9d2c2',rl:'#8b8577',walk:'#e9dcb9'};
const NIGHT={sky:['#070f1c','#10293a','#1c4a49'],h1:'#17413a',h2:'#123527',tr:['#0e2c1e','#0b261a','#103222'],tk:'#1b1a17',lawn:'#0f2a1a',roof:'#364255',side:'#a9b3b6',ln:'#929da1',sk:'#5d6668',skl:'#4c5557',fr:'#e8ecec',gl:'#ffd27a',door:'#22337f',dg:'#ffe3a8',st:'#7b8485',rl:'#667072',walk:'#5c6a5a'};
const tree=(x,y,k,c,t)=>`<g transform="translate(${x} ${y}) scale(${k})"><rect x="-5" y="-26" width="10" height="28" rx="3" fill="${t}"/><circle cy="-62" r="36" fill="${c}"/><circle cx="-24" cy="-42" r="24" fill="${c}"/><circle cx="24" cy="-44" r="25" fill="${c}"/></g>`;
const win=(C,x,w=62)=>`<rect x="${x}" y="318" width="${w}" height="52" rx="4" fill="${C.fr}"/><rect x="${x+5}" y="323" width="${w-10}" height="42" rx="2" fill="${C.gl}"/><path d="M${x+w/2} 323v42M${x+5} 344h${w-10}" stroke="${C.fr}" stroke-width="3"/>`;
const star=[[96,70,2.2],[182,150,1.6],[268,52,1.8],[356,118,1.5],[430,44,2.4],[520,96,1.6],[604,40,1.8],[688,132,1.5],[716,46,2.2],[884,190,1.6],[1072,34,1.9],[1108,142,2.2],[1160,66,1.6],[60,210,1.5],[312,204,1.5],[1066,226,1.5],[470,176,1.4],[640,196,1.4]];
const scene=night=>{const i='a'+(++n),C=night?NIGHT:DAY;return`<svg class="sky" viewBox="0 0 1200 560" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false"><defs><linearGradient id="${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.sky[0]}"/><stop offset=".45" stop-color="${C.sky[1]}"/><stop offset=".8" stop-color="${C.sky[2]}"/></linearGradient></defs>
<rect width="1200" height="560" fill="url(#${i})"/>${night?`<g fill="#fff">${star.map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" opacity="${r>1.7?.9:.6}"/>`).join('')}</g><g class="sun"><circle cx="985" cy="104" r="70" fill="#dfe9f2" opacity=".08"/><path d="M1005 62a46 46 0 1 0 28 66 38 38 0 0 1-28-66z" fill="#f4efdc"/></g>`
:`<g class="sun"><circle cx="1000" cy="150" r="92" fill="#fff" opacity=".35"/><circle cx="1000" cy="150" r="54" fill="#ffd66b"/></g><g fill="#fff" opacity=".85"><path d="M150 132a30 30 0 0 1 56-12 26 26 0 0 1 44 12 20 20 0 0 1 2 40H146a20 20 0 0 1 4-40z"/><path d="M612 84a22 22 0 0 1 42-8 20 20 0 0 1 33 9 15 15 0 0 1 1 30h-78a15 15 0 0 1 2-31z"/></g>`}
<path d="M0 350C190 270 380 300 590 326S980 256 1200 312V560H0z" fill="${C.h1}"/><path d="M0 384C240 344 470 360 700 368S1010 344 1200 362V560H0z" fill="${C.h2}"/>
${tree(170,392,1.15,C.tr[0],C.tk)}${tree(258,398,.8,C.tr[2],C.tk)}${tree(1010,390,1.3,C.tr[1],C.tk)}${tree(1092,398,.85,C.tr[2],C.tk)}<path d="M0 396C300 382 860 382 1200 392V560H0z" fill="${C.lawn}"/></svg>
<svg class="hm" viewBox="315 200 600 360" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">${night?`<defs><radialGradient id="${i}g"><stop offset="0" stop-color="#ffd27a" stop-opacity=".34"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient></defs>`:''}<path d="M611 438c-10 42-60 62-120 122h240c-10-60-90-80-100-122z" fill="${C.walk}"/>
<path d="M334 296 372 262H858L896 296z" fill="${C.roof}"/><rect x="352" y="294" width="526" height="112" fill="${C.side}"/><path d="M352 322h526M352 350h526M352 378h526" stroke="${C.ln}" stroke-width="2"/><rect x="352" y="400" width="526" height="26" fill="${C.sk}"/><path d="M400 400v26M460 400v26M520 400v26M700 400v26M760 400v26M820 400v26" stroke="${C.skl}" stroke-width="2"/>
${night?[415,501,732,826].map(x=>`<ellipse cx="${x}" cy="346" rx="74" ry="58" fill="url(#${i}g)"/>`).join(''):''}${win(C,384)}${win(C,470)}${win(C,690,84)}${win(C,800,52)}<rect x="582" y="312" width="58" height="90" rx="3" fill="${C.door}"/><rect x="592" y="322" width="38" height="28" rx="2" fill="${C.dg}"/><circle cx="630" cy="364" r="3.5" fill="#ffd66b"/>
<path d="M566 426v-12h90v12zM556 440v-14h110v14z" fill="${C.st}"/><path d="M566 414v-36M656 414v-36M560 378h16M646 378h16" stroke="${C.rl}" stroke-width="5" stroke-linecap="round"/></svg>`};
const mark='<svg viewBox="0 0 96 96" aria-hidden="true" focusable="false"><rect width="96" height="96" rx="24" fill="var(--brand)"/><g transform="translate(-4 .5)" fill="none" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round"><path d="M62 72H26a4 4 0 0 1-4-4V46L46 25l12 10.5" stroke="#fff"/><path d="m38 53 11 11 27-31" stroke="#ffd66b"/></g></svg>';
return k=>k==='mark'?mark:k==='both'?`<div class="sc n">${scene(true)}</div><div class="sc w"></div><div class="sc d">${scene(false)}</div>`:scene(k==='night')})();
// A logo saved with a clear background can be painted on black by some iPads. So every logo is shown from a copy with a plain white background,
// worked out here from the picture's own dots. The logo itself is not changed, and the file it came from is kept as it was.
window.MHIWHITE=(()=>{'use strict';
const K='mhiaudit.wl',mem={},wait={},fn=[];let kept={};try{kept=JSON.parse(localStorage.getItem(K)||'{}')||{}}catch(e){}
const key=s=>{let h=5381;for(let i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))>>>0;return h.toString(36)+'.'+s.length.toString(36)};
const need=s=>typeof s==='string'&&s.startsWith('data:image/png;base64,')&&typeof DecompressionStream!=='undefined'&&typeof CompressionStream!=='undefined';
const keep=(k,v)=>{mem[k]=v;kept={...Object.fromEntries(Object.entries(kept).filter(([x])=>x!==k).slice(-5)),[k]:v};try{localStorage.setItem(K,JSON.stringify(kept))}catch(e){}};
const pass=async(u,s,max)=>{const w=s.writable.getWriter(),r=s.readable.getReader(),out=[];let n=0;w.write(u).catch(()=>{});w.close().catch(()=>{});for(;;){const {done,value}=await r.read();if(done)break;n+=value.length;if(n>max)throw 0;out.push(value)}const o=new Uint8Array(n);let p=0;for(const c of out){o.set(c,p);p+=c.length}return o};
const crcT=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^n>>>1:n>>>1;return n>>>0});
const chunk=(t,d)=>{const o=new Uint8Array(d.length+12),v=new DataView(o.buffer);v.setUint32(0,d.length);for(let i=0;i<4;i++)o[4+i]=t.charCodeAt(i);o.set(d,8);let c=~0;for(let i=4;i<d.length+8;i++)c=crcT[(c^o[i])&255]^c>>>8;v.setUint32(d.length+8,~c>>>0);return o};
// '' when the picture has no clear parts, or is of a kind this doesn't read
async function flat(src){const s=atob(src.slice(22)),u=Uint8Array.from(s,c=>c.charCodeAt(0)),v=new DataView(u.buffer);if(u.length<45||u[0]!==137||u[1]!==80)return'';
 const w=v.getUint32(16),h=v.getUint32(20),bits=u[24],type=u[25];if(!w||!h||w*h>4e6||bits!==8||u[28]||![3,4,6].includes(type))return'';
 let p=8,pal=null,tr=null;const id=[];while(p+12<=u.length){const n=v.getUint32(p),t=s.slice(p+4,p+8),d=u.subarray(p+8,p+8+n);if(t==='IDAT')id.push(d);if(t==='PLTE')pal=d;if(t==='tRNS')tr=d;if(t==='IEND')break;p+=n+12}
 if(type===3&&(!pal||!tr))return'';
 const B={3:1,4:2,6:4}[type],W=w*B,all=new Uint8Array(id.reduce((a,d)=>a+d.length,0));let q=0;for(const d of id){all.set(d,q);q+=d.length}
 const raw=await pass(all,new DecompressionStream('deflate'),(W+1)*h);if(raw.length!==(W+1)*h)return'';
 const px=new Uint8Array(W*h);for(let y=0;y<h;y++){const f=raw[y*(W+1)];for(let x=0;x<W;x++){const i=y*W+x,a=x>=B?px[i-B]:0,b=y?px[i-W]:0,c=x>=B&&y?px[i-W-B]:0;let e=0;if(f===1)e=a;else if(f===2)e=b;else if(f===3)e=a+b>>1;else if(f===4){const z=a+b-c,A=Math.abs(z-a),Q=Math.abs(z-b),C=Math.abs(z-c);e=A<=Q&&A<=C?a:Q<=C?b:c}px[i]=raw[y*(W+1)+1+x]+e}}
 const out=new Uint8Array((w*3+1)*h);let clear=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*W+x*B,o=y*(w*3+1)+1+x*3;let r,g,b,a;if(type===6){r=px[i];g=px[i+1];b=px[i+2];a=px[i+3]}else if(type===4){r=g=b=px[i];a=px[i+1]}else{const n=px[i];r=pal[n*3];g=pal[n*3+1];b=pal[n*3+2];a=n<tr.length?tr[n]:255}if(a<255)clear++;const m=c=>Math.round((c*a+255*(255-a))/255);out[o]=m(r);out[o+1]=m(g);out[o+2]=m(b)}
 if(!clear)return'';
 const hd=new Uint8Array(13),hv=new DataView(hd.buffer);hv.setUint32(0,w);hv.setUint32(4,h);hd[8]=8;hd[9]=2;
 let t='';for(const c of [Uint8Array.of(137,80,78,71,13,10,26,10),chunk('IHDR',hd),chunk('IDAT',await pass(out,new CompressionStream('deflate'),4e7)),chunk('IEND',new Uint8Array(0))])for(let i=0;i<c.length;i+=8192)t+=String.fromCharCode(...c.subarray(i,i+8192));
 return'data:image/png;base64,'+btoa(t)}
const get=(s,k)=>{const v=mem[k]??kept[k];return v===undefined?null:v&&typeof v==='string'&&/^data:image\/png;base64,/.test(v)?v:s};
// the copy, straight away when it is known. null means it is still being made, and on() is called when it is ready
const W=s=>{if(!s||!need(s))return s||'';const k=key(s),v=get(s,k);if(v)return v;W.p(s);return null};
W.p=s=>{if(!s||!need(s))return Promise.resolve(s||'');const k=key(s),v=get(s,k);if(v)return Promise.resolve(v);return wait[k]??=flat(s).catch(()=>'').then(d=>{keep(k,d);delete wait[k];setTimeout(()=>fn.forEach(f=>f()),0);return d||s})};
W.on=f=>fn.push(f);return W})();
// What shows before the app does: the loading screen, the passcode (only where the app has no sign-in of its own) and the welcome.
// The app keeps running underneath, untouched, so an audit in progress is exactly where it was when this goes away.
window.MHIGATE=(()=>{'use strict';
const $=s=>document.querySelector(s),nm=()=>app?.brand?.title||get('nm',null)?.t||window.APPB.name,copy=()=>window.APPC(app?app.brand?.own:get('nm',null)?.o),word=()=>{const n=esc(nm());return n===window.APPB.name?n.replace(/ (\S+)$/,' <i>$1</i>'):n},esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const get=(k,d)=>{try{const v=localStorage.getItem('mhiaudit.'+k);return v?JSON.parse(v):d}catch(e){return d}};
const set=(k,v)=>{try{v==null?localStorage.removeItem('mhiaudit.'+k):localStorage.setItem('mhiaudit.'+k,JSON.stringify(v));return true}catch(e){return false}};
const ses=(k,v)=>{try{if(v===undefined)return JSON.parse(sessionStorage.getItem('mhiaudit.'+k)||'null');sessionStorage.setItem('mhiaudit.'+k,JSON.stringify(v))}catch(e){}return null};
const T={min:4200,hold:500,back:1600,slow:9000,fade:260,flip:2500,reset:6e5,free:5,waits:[30,60,120,300]},now=()=>Date.now();
const lockable=()=>!!window.MHIHOST?.lock&&!!window.crypto?.subtle;
const code=()=>{const c=lockable()?get('gate',null):null;return c&&typeof c.s==='string'&&typeof c.h==='string'&&c.n>0?c:null};
const fail=()=>{const f=get('gatef',null)||{};return{n:Number(f.n)||0,t:Number(f.t)||0,r:Number(f.r)||0}};
/* ---- terms of use: asked once on each iPad, and again only when TV changes. A draft until the program's people have read it ---- */
const TV='1',TERMS=()=>{const own=!!window.MHIHOST?.lock;return[
['What it’s for',`${esc(nm())} helps trained field staff record a home audit. This version is a prototype, so use made-up customers only until your program says real ones are allowed.`],
['Where your work is kept',own?'Audits, photos and signatures are saved on this device only. The app doesn’t send them to anyone. They leave it only when you save or share a file. Deleting the app, or clearing its data, deletes them too, so back up often.':'Audits, photos and signatures are saved in this browser, on this device only. The app doesn’t send them to anyone. They leave it only when you save or share a file. Clearing the browser’s data deletes them too, so back up often.'],
['Customers and photos','Enter only what the audit asks for. Get the customer’s OK before you take photos. Keep people, papers and anything private out of the picture.'],
['Numbers are estimates','Savings, costs and incentives in the app are estimates, not promises. The program decides what it approves and pays.'],
['Your judgment comes first','The app doesn’t replace your training, building codes, manufacturer instructions or program rules. If something looks unsafe, stop, whatever the app shows.'],
['Program papers still apply','These terms cover this app only. They don’t replace the program’s own customer terms or your company’s agreement with the program.'],
['Keep it safe',own?'Don’t share your passcode. If this device is lost or stolen, tell your company right away.':'Don’t share your sign-in. If this device is lost or stolen, tell your company right away.'],
['As it is','The app comes as it is, with no warranty, and it can have mistakes. Check important numbers before you rely on them.'],
['Names and logos','Partner names and logos belong to their owners. Seeing them here doesn’t mean those companies endorse this app or answer for it.'],
['If the terms change','The app shows you the new ones and asks again.']]};
const said={};
const agreed=()=>{if(!TV)return{v:TV};const t=get('tou',null)||said.tou;return t&&typeof t==='object'&&t.v===TV?t:null};
const G={on:true,mode:'load',T};let app=null,preview=false,after=null,modal=false,pb=null,typed='',first='',busy=false,tick=0,began=now(),hid=0,closing=0;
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
function cover(){clearTimeout(closing);G.on=true;setTimeout(tint,0);g.classList.remove('bye');frame();if(!modal&&G.mode!=='load')still(eff());const a=document.activeElement;if(a&&a!==document.body&&!g.contains(a))a.blur?.();if(modal&&g.open)return;try{if(g.open)g.close();g.showModal();modal=true}catch(e){g.setAttribute('open','')}}
function gone(){clearInterval(tick);G.on=false;G.mode='';typed=first='';stamp();tint();const end=()=>{if(G.on)return;modal=false;try{g.close()}catch(e){g.removeAttribute('open')}g.classList.remove('bye');g.innerHTML='';const f=after;after=null;f?.()};if(calm()||!g.animate)return end();g.classList.add('bye');clearTimeout(closing);closing=setTimeout(end,T.fade)}
const calm=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return true}};
/* ---- the sky behind the opening screens: night or day, with the sun and the moon trading places. Nothing ever waits for it ---- */
const eff=x=>(x===undefined?document.documentElement.dataset.look:x)||(()=>{try{return matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}catch(e){return'light'}})();
const SKY=k=>k==='dark'?'night':'day';
// the screen has a fixed frame, so the picture carries on while the words under it change
function frame(){if(!$('#gbody'))g.innerHTML='<div class="gart skybox"></div><div id="gbody"></div><div id="gup"></div>';const a=g.querySelector('.gart');if(!a.firstChild)a.innerHTML=window.MHIART?.('both')||''}
function sky(k){const s=SKY(k);if(g.dataset.sky===s)return;g.dataset.sky=s;const a=g.querySelector('.gart');if(a&&!calm()){a.classList.remove('turn');void a.offsetWidth;a.classList.add('turn')}for(let t=0;t<3400;t+=300)setTimeout(tint,t)}
function still(k){g.dataset.still='';g.dataset.sky=SKY(k);void g.offsetWidth;delete g.dataset.still}
G.eff=eff;
// light or dark was changed while the app is open: the same sky passes over once. A tap ends it, and what was tapped under it is not pressed
G.flip=(was,then,md)=>{const go=()=>{then?.();tint()};document.getElementById('flip')?.end();const to=eff(md||'');if(calm()||to===was||G.on)return go();
 const f=document.createElement('div');let did=0,over=0;f.id='flip';f.className='skybox';f.setAttribute('aria-hidden','true');f.dataset.sky=SKY(was);f.innerHTML=window.MHIART?.('both')||'';const mid=()=>{if(!did++)go()};f.end=()=>{if(over++)return;mid();f.remove()};
 document.body.appendChild(f);f.addEventListener('click',e=>{e.stopPropagation();f.end()});void f.offsetWidth;f.classList.add('in');setTimeout(()=>{f.dataset.sky=SKY(to);f.classList.add('turn')},40);setTimeout(mid,340);setTimeout(()=>f.classList.add('out'),T.flip);setTimeout(f.end,T.flip+320)};
g.addEventListener('cancel',e=>e.preventDefault());
g.addEventListener('close',()=>{if(G.on&&!g.open)try{g.showModal()}catch(e){}});
const upd=()=>G.waiting?'<button type="button" class="glink" data-hostupdate>Update to the new version</button>':'';
G.upd=v=>{G.waiting=!!v;const s=$('#gup');if(s)s.innerHTML=upd()};
const paint=(mode,h)=>{clearInterval(tick);G.mode=mode;g.className='g-'+mode;frame();$('#gbody').innerHTML=h;$('#gup').innerHTML=upd();sky(eff());focusOn()};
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
/* ---- terms: once, before the welcome ---- */
G.termsHTML=()=>`<p class="gdraft">Draft for your company to review</p><dl class="gterms">${TERMS().map(([h,t])=>`<div><dt>${h}</dt><dd>${t}</dd></div>`).join('')}</dl>`;
G.agreed=()=>agreed();
function termsFace(){cover();paint('terms',`<div class="gin"><div class="gmark">${window.MHIART?.('mark')||''}</div><h1>Terms of use</h1><p class="gsub">Please read these before you start. You’re asked once on this device.</p>${G.termsHTML()}<p class="gcopy">${esc(copy())}</p><div class="gagree"><button type="button" class="gbig" data-gate="agree">I agree</button><p>If you don’t agree, close the app. Nothing saved here changes.</p></div></div>`);g.scrollTop=0}
/* ---- light or dark: asked once, after the terms. A tap shows it at once, and Continue is ready the whole time ---- */
const ICO={light:'<circle cx="12" cy="12" r="4.4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M5.3 18.7l1.5-1.5M17.2 6.8l1.5-1.5"/>',dark:'<path d="M20 14.2A8.3 8.3 0 0 1 9.8 4a8.3 8.3 0 1 0 10.2 10.2z"/>','':'<rect x="5" y="2.8" width="14" height="18.4" rx="2.4"/><path d="M10.5 18.3h3"/>'};
const lookBtns=()=>[['light','Light'],['dark','Dark'],['','Match the iPad']].map(([k,t])=>`<button type="button" data-gate="lk-${k||'auto'}" aria-pressed="${(get('look','')||'')===k}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICO[k]}</svg>${t}</button>`).join('');
function lookFace(){cover();paint('look',`<div class="gin"><h1>Light or dark?</h1><p class="gsub">Pick how ${esc(nm())} looks. You’re asked once, and you can change it in Settings.</p><div class="glook" role="group" aria-label="Light or dark">${lookBtns()}</div><button type="button" class="gbig" data-gate="lookok">Continue</button></div>`)}
function lookPick(k){if(G.mode!=='look')return;set('look',k);const d=document.documentElement;if(k)d.dataset.look=k;else delete d.dataset.look;app?.relook?.();g.querySelectorAll('.glook button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.gate==='lk-'+(k||'auto')));sky(eff())}
/* ---- welcome: every time the app opens, one tap to pass ---- */
function welcome(){if(!preview&&!agreed())return termsFace();if(G.skipWelcome){G.skipWelcome=false;return done()}if(!preview&&!said.look&&!get('lookok',0))return lookFace();const b=app?.brand||{},w=app?.where?.()||'';cover();
 paint('hello',`<div class="gin"><h1>${esc(b.wh||'Welcome to '+nm())}</h1><p class="gsub">${esc(b.wx||'Walk the home one section at a time. Every answer is saved as you go.')}</p>${w?`<p class="gwhere">${esc(w)}</p>`:''}<button type="button" class="gbig" data-gate="go">${w?'Back to my audit':'Continue'}</button><div class="gfoot">${w?'<button type="button" class="glink" data-gate="home">Go to Home</button>':''}</div>${G.plate(b)}${pwr()}<p class="gcopy">${esc(copy())}</p></div>`);setTimeout(()=>{if(G.mode==='hello')$('[data-gate=go]')?.focus?.({preventScroll:true})},60)}
function done(home){const n=G.note;G.note='';if(home)app?.home?.();after=()=>{if(n)app?.toast?.(n)};gone()}
G.preview=b=>{const was=app,w=G.on;if(w)return;app={...was,brand:b,where:()=>''};G.skipWelcome=false;preview=true;welcome();preview=false;app=was};
G.name=nm;G.word=word;G.copy=copy;
// the companies the app is used with, on one small light plate so their logos read the same on a dark screen
const W=s=>window.MHIWHITE?window.MHIWHITE(s):s;
G.plate=b=>{pb=b;const l=[[b?.logo,'plogo'],[b?.mark,'pmark'],[b?.implLogo,'pimpl']].filter(x=>x[0]).map(([s,c])=>[W(s),c]);if(l.some(x=>x[0]===null))return'<span class="plate" hidden></span>';return l.length?`<span class="plate" role="group" aria-label="Program partners">${l.map(([s,c])=>`<img class="${c}" src="${esc(s)}" alt="${esc(c==='plogo'?b.org||'':c==='pmark'?b.prog||'':b.impl||'')}">`).join('')}</span>`:''};
window.MHIWHITE?.on(()=>{if(pb)for(const p of document.querySelectorAll('.plate'))p.outerHTML=G.plate(pb)});
// the small "Powered by" badge, and the foot of the main screens
const pwr=()=>`<p class="pwr">${window.MHIART?.('mark')||''}<span>Powered by <b>${esc(window.APPB.by||window.APPB.name)}</b></span></p>`;
G.foot=()=>`${pwr()}<p class="gcopy">${esc(copy())}</p>`;
/* ---- opening, and coming back ---- */
const stamp=()=>ses('seen',{t:now()});
// a: {brand, where(), inJob(), home(), redraw(), toast(), skip}
G.ready=a=>{app=a;if(a.brand)remember(a.brand);const s=ses('seen'),again=!!s;if(a.skip){stamp();return gone()}
 // the iPad reloaded the page by itself in the middle of an audit: go straight back to it
 if(again&&a.inJob())G.skipWelcome=true;const c=code(),fresh=c&&!(again&&now()-s.t<c.min*6e4);
 const go=()=>{if(!G.next1)return;G.next1=null;if(c&&fresh)return lockFace();if(!c&&lockable()&&!get('gateno',0))return newFace('first');welcome()};G.next1=go;setTimeout(go,Math.max(0,Math.min(T.min,calm()?600:G.skipWelcome?T.back:T.min)-(now()-began)))};
const remember=b=>{set('nm',b.title||b.own?{t:b.title||'',o:b.own||''}:null);const p=get('pack',null)?.brand||{},l={};['logo','mark','implLogo'].forEach(k=>{const x=b[k];if(x)l[k]=x===p[k]?'pack':x.length<200?x:''});set('pl',l);loadPlate()};
G.brand=b=>{if(app)app.brand=b;remember(b);tint()};
// the partner logos on the loading screen: the ones this device showed last time, straight away
const loadPlate=()=>{if(G.mode!=='load')return;const b=app?.brand||(()=>{const l=get('pl',null);if(!l)return null;const p=get('pack',null)?.brand||{},o={};['logo','mark','implLogo'].forEach(k=>{o[k]=l[k]==='pack'?p[k]:l[k]});return{...p,...o}})();const h=b?G.plate(b):'',c=g.querySelector('.pwr');g.querySelector('.plate')?.remove();if(h&&c)c.insertAdjacentHTML('beforebegin',h)};
// the strip above the app follows the page, or the dark opening screens
const tint=()=>{const m=$('meta[name="theme-color"]');if(!m)return;try{const c=getComputedStyle(G.on?g:document.body).backgroundColor;if(/^rgb/.test(c)&&!/, 0\)$/.test(c))m.content=c}catch(e){}};
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>setTimeout(tint,50))}catch(e){}
// back after a while: the passcode, and the welcome too unless an audit is open
G.back=away=>{const c=code(),min=c?.min||5;if(!app||away<min*6e4||G.mode==='terms'&&!c)return;if(G.on){if(c&&(G.mode==='hello'||G.mode==='terms'||G.mode==='look'||G.next||G.mode==='new')){G.next=null;after=null;G.skipWelcome=!!app.inJob();lockFace()}return}G.skipWelcome=!!app.inJob();if(c)return lockFace();if(!G.skipWelcome)return welcome();G.skipWelcome=false};
document.addEventListener('visibilitychange',()=>{if(document.hidden){hid=now();if(!G.on)stamp()}else if(hid){const a=now()-hid;hid=0;G.back(a)}});
addEventListener('pagehide',()=>{if(!G.on)stamp()});
/* ---- the lock part of Settings ---- */
G.settings=()=>{const c=code();if(!window.MHIHOST?.lock)return'<p>This page has no passcode of its own, because people already sign in to Claude to open it.</p>';if(!lockable())return'<p class="muted">This browser can’t keep a passcode. Open the app from its Home Screen icon.</p>';
 return`${c?`<p><b>On.</b> Asked for each time the app opens, and after you’ve been away.</p><div class="setrow"><span id="gmin">Ask again after</span><div class="seg" role="group" aria-labelledby="gmin">${[[1,'1 min'],[5,'5 min'],[15,'15 min'],[60,'1 hour']].map(([m,t])=>`<button type="button" data-gmin="${m}" aria-pressed="${(c.min||5)===m}">${t}</button>`).join('')}</div></div><div class="row"><button type="button" class="g" data-gate="change">Change passcode</button><button type="button" class="g" data-gate="off">Turn off</button></div>`:'<p><b>Off.</b> Anyone holding this iPad can open the app.</p><div class="row"><button type="button" data-gate="set">Set a passcode</button></div>'}<p class="muted">It keeps other people out of the app on this iPad. It doesn’t scramble the saved files, so keep the iPad’s own passcode on too.</p>`};
G.off=()=>{set('gate',null);set('gatef',null);set('gateno',1)};
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-gate],[data-gk],[data-gmin]');if(!b||b.disabled)return;const d=b.dataset;
 if(d.gk!==undefined)return key(d.gk);
 if(d.gmin){const c=get('gate',null);if(c){set('gate',{...c,min:+d.gmin});app?.redraw?.()}return}
 const k=d.gate;if(k==='go')return done();if(k==='agree'){if(G.mode!=='terms')return;said.tou={v:TV,at:now()};set('tou',said.tou);return welcome()}if(/^lk-/.test(k))return lookPick(k==='lk-auto'?'':k.slice(3));if(k==='lookok'){if(G.mode!=='look')return;said.look=1;set('lookok',1);app?.redraw?.();return welcome()}if(k==='home')return done(1);if(k==='set')return newFace(G.on?'first':'me');if(k==='nocode'){set('gateno',1);return welcome()}
 if(k==='cancel'){if(G.why==='reset'){G.off();return welcome()}G.next=null;after=null;return gone()}
 if(k==='forgot')return forgot();if(k==='back'){if(fail().r)set('gatef',{...fail(),r:0});return lockFace()}if(k==='startreset'){set('gatef',{...fail(),r:now()});return forgot()}
 if(k==='newcode'){const f=fail();if(!f.r||f.r+T.reset>now())return forgot();set('gate',null);set('gatef',null);G.note='The passcode was reset on this iPad';return newFace('reset')}
 if(k==='change'||k==='off'){G.next=k==='change'?()=>newFace('me'):()=>{G.off();after=()=>{app?.redraw?.();app?.toast?.('Passcode turned off')};gone()};lockFace();const f=$('.gfoot');if(f)f.innerHTML='<button type="button" class="glink" data-gate="cancel">Cancel</button>';return}});
// a tap on the loading screen goes on as soon as the app is ready
g.addEventListener('click',()=>{if(G.mode==='load'&&G.next1){try{g.getAnimations({subtree:true}).forEach(a=>a.updatePlaybackRate(5))}catch(e){}G.next1()}});
// the ring around a button is for people using a keyboard: it shows from the first key press, and a touch puts it away
addEventListener('keydown',()=>{document.documentElement.dataset.kb=''},true);addEventListener('pointerdown',()=>{delete document.documentElement.dataset.kb},true);
document.addEventListener('keydown',e=>{const f=document.getElementById('flip');if(f&&e.key==='Escape')f.end();if(!G.on)return;if(e.key==='Escape')e.preventDefault();if(e.metaKey||e.ctrlKey||e.altKey)return;if(/^\d$/.test(e.key))key(e.key);else if(e.key==='Backspace')key('x')});
{const m=$('#gate .gmark'),p=$('#gate .pwr');frame();if(p)p.outerHTML=pwr();if(m)m.innerHTML=window.MHIART?.('mark')||'';const h=$('#gate h1'),c=$('#gate .gcopy');if(h)h.innerHTML=word();if(c)c.textContent=copy();loadPlate()}
cover();if(calm())still(eff());else setTimeout(()=>{if(G.mode==='load')sky('light')},T.hold);setTimeout(()=>{const m=$('#gload');if(G.mode==='load'&&m)m.textContent='Still opening. If this stays here, close the app and open it again.'},T.slow);
Object.defineProperties(G,{code:{get:code},fail:{get:fail},waitLeft:{get:waitLeft},lockable:{get:lockable}});
return G})();
