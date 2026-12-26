// admin.html runs the game and is shared to the TV. index.html is what people vote on.
// Passing messages between them is done by ../net.js, shared with the murder mystery.
{
const $=s=>document.querySelector(s),app=$('#app'),ADMIN=document.body.dataset.role=='admin';
const E=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const store=(box,pre)=>(k,v)=>{try{if(v===undefined)return JSON.parse(box().getItem(pre+k));v===null?box().removeItem(pre+k):box().setItem(pre+k,JSON.stringify(v))}catch{return null}};
const ls=store(()=>localStorage,'wyr-'),ss=store(()=>sessionStorage,'wyr-');
const LET='ABCDEFGHJKMNPQRSTUVWXYZ',newId=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(b=>LET[b%LET.length]).join('');
const shuf=a=>{for(let i=a.length;i>1;){const j=Math.floor(Math.random()*i--);[a[i],a[j]]=[a[j],a[i]]}return a};
const MAX=40,BOOT=Date.now(),HOST='HOST';
const ALL=Object.entries(PACKS).flatMap(([p,{q}])=>q.map(([a,b])=>({p,a,b,k:a+'|'+b})));
const names=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' and '+l.at(-1);

let net=null,online=0,sure=0,ac;
const beep=(...n)=>{try{ac??=new AudioContext;ac.resume();n.forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.13;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.18,t);g.gain.exponentialRampToValueAtTime(.001,t+.35);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.4)})}catch{}};
const awake=async()=>{try{if(document.visibilityState=='visible')await navigator.wakeLock.request('screen')}catch{}};

// ---------- pictures ----------
const face=(x,y,c,sly)=>`<g fill="${c}"><ellipse cx="${x-24}" cy="${y}" rx="7" ry="9"/>${sly?`<path d="M${x+14} ${y+2}q11-9 22 0" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/>`:`<ellipse cx="${x+24}" cy="${y}" rx="7" ry="9"/>`}</g><path d="M${x-18} ${y+22}q${sly?24:18} ${sly?20:22} ${sly?40:36} ${sly?-4:0}" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/>`;
const FRUIT=[
`<svg class="fruit" viewBox="0 0 220 220" aria-hidden="true"><path d="M110 44C70 18 14 52 14 116c0 60 50 96 96 96s96-36 96-96c0-64-56-98-96-72z" fill="#ff6f52"/><path d="M110 44c40-26 96 8 96 72 0 60-50 96-96 96 46-26 44-120 0-168z" fill="#e2503f"/><path d="M40 82q14-26 40-28" fill="none" stroke="#ffc3a4" stroke-width="10" stroke-linecap="round"/><path d="M110 46Q112 20 128 8" fill="none" stroke="#5a3320" stroke-width="8" stroke-linecap="round"/><path d="M116 34q36-34 78-12-34 32-78 12z" fill="#7fae3a"/>${face(102,122,'#260b2c')}</svg>`,
`<svg class="fruit" viewBox="0 0 220 220" aria-hidden="true"><path d="M112 48c-34 6-42 40-56 70-20 40-8 92 52 94 66 2 86-48 72-92-10-32-22-76-68-72z" fill="#9a4fc0"/><path d="M112 48c46-4 58 40 68 72 14 44-6 94-72 92 48-14 58-92 4-164z" fill="#7a359f"/><path d="M74 122q6-26 20-46" fill="none" stroke="#d6a4ee" stroke-width="10" stroke-linecap="round"/><path d="M66 62q18-34 48-30 38-2 52 34-16 0-24-8-6 14-22 16-12-6-18-16-14 12-36 4z" fill="#7fae3a"/><path d="M112 36q-4-20 12-32" fill="none" stroke="#5f8a26" stroke-width="12" stroke-linecap="round"/>${face(114,134,'#fff3e8',1)}</svg>`];

// ---------- main screen: the game ----------
let G=null,code='';
const on=id=>id==HOST||Date.now()-(G.seen[id]||0)<12000;
const round=()=>G.S&&{q:G.S.q[G.S.i],v:G.S.votes[G.S.i],key:G.gid+':'+G.S.i};
const count=v=>[0,1].map(s=>Object.values(v).filter(x=>x===s).length);
const share=([a,b])=>{const n=a+b;if(!n)return [0,0];const p=Math.round(a/n*100);return [p,100-p]};
const packet=()=>{const S=G.S,p={rev:G.rev,in:G.players.map(x=>x.id),gone:G.gone.slice(-60),full:G.players.length>=MAX,ph:S?S.ph:'lobby'};
 if(S&&S.ph!='end'){const r=round();Object.assign(p,{key:r.key,a:r.q.a,b:r.q.b,v:r.v});if(S.ph=='show')p.c=count(r.v)}
 if(S?.ph=='end')p.odd=odds();return p};
const send=()=>net?.send(packet());
const save=()=>{G.rev=Math.max((G.rev||0)+1,Date.now());ls('game',G);send();draw()};
// Being outvoted counts as odd. A tie or a unanimous vote counts for nobody.
const odds=()=>{const o={};G.S.votes.forEach(v=>{const [a,b]=count(v);if(!a||!b||a==b)return;for(const id in v)if(v[id]==(a<b?0:1))o[id]=(o[id]||0)+1});return o};
const vote=(id,s)=>{const S=G.S;if(S?.ph!='vote'||s!==0&&s!==1)return false;const v=S.votes[S.i];if(v[id]===s)return false;v[id]=s;if(G.players.length>1&&G.players.every(p=>v[p.id]!=null))reveal();return true};
const reveal=()=>{const S=G.S;S.ph='show';fresh=true;beep(330,415,494,659)};
let fresh=false;
const fromPlayer=m=>{if(!G||!m||!/^[A-Z]{12}$/.test(m.id)||!(m.n>(G.last[m.id]||0)))return;G.last[m.id]=m.n;
 if(m.bye){if(G.players.some(p=>p.id==m.id))A.kick(m.id);return}
 let ch=!on(m.id);G.seen[m.id]=Date.now();if(G.gone.includes(m.id))return;
 if(!G.players.some(x=>x.id==m.id)){const base=String(m.name||'').trim().slice(0,16)||'Someone',same=x=>x.name.toLowerCase()==base.toLowerCase();
  // the same name coming back, from the same phone or after the old one went quiet, keeps its votes
  const old=G.players.find(x=>x.id!=HOST&&same(x)&&(!on(x.id)||m.dev&&x.dev==m.dev));
  if(old){G.S?.votes.forEach(v=>{if(old.id in v){v[m.id]=v[old.id];delete v[old.id]}});G.gone.push(old.id);old.id=m.id;old.dev=m.dev}
  else if(G.players.length<MAX){let nm=base,i=2;while(G.players.some(x=>x.name.toLowerCase()==nm.toLowerCase()))nm=base+' '+i++;G.players.push({id:m.id,dev:m.dev,name:nm});beep(523,659)}
  else return;ch=true}
 if(G.S&&m.key==round().key&&vote(m.id,m.v))ch=true;
 if(ch)save()};
const pool=()=>ALL.filter(q=>G.pack=='all'||q.p==G.pack);
// Questions already seen on this device stay out until the pack runs dry.
const deal=n=>{const old=new Set(ls('used')||[]),inGame=new Set(G.S?.q.map(q=>q.k)),free=pool().filter(q=>!inGame.has(q.k)),out=[...shuf(free.filter(q=>!old.has(q.k))),...shuf(free.filter(q=>old.has(q.k)))].slice(0,n);return out};
const ask=()=>{const S=G.S,r=round();S.ph='vote';S.votes[S.i]={};S.end=G.secs?Date.now()+G.secs*1000:0;
 const used=(ls('used')||[]).filter(k=>k!=r.q.k);used.push(r.q.k);const all=pool();ls('used',all.every(q=>used.includes(q.k))?used.filter(k=>!all.some(q=>q.k==k)||k==r.q.k):used);beep(392,523);save()};

const A={
 begin(){G.gid=newId(6);G.S=null;G.S={q:deal(G.n),i:0,votes:[{}],ph:'vote',end:0};ask()},
 reveal(){reveal();save()},
 next(){const S=G.S;if(S.i+1>=S.q.length){S.ph='end';beep(523,659,784,1047);return save()}S.i++;ask()},
 skip(){const S=G.S,[q]=deal(1);if(!q)return A.next();S.q[S.i]=q;G.gid=newId(6);ask()},
 again(){G.S=null;save()},
 kick(id){G.gone.push(id);G.players=G.players.filter(p=>p.id!=id);G.S?.votes.forEach(v=>delete v[id]);save()},
 pick(s){if(ADMIN){if(vote(HOST,+s)){beep(440);save()}return}
  if(got?.ph!='vote')return;mine={key:got.key,v:+s};ss('mine',mine);try{navigator.vibrate?.(30)}catch{}tell();draw()},
 invite(){const d=$('#invite');d.innerHTML=`${qr()}<p>Scan to join. You can jump in at any time.</p><form method="dialog"><button class="go">Close</button></form>`;d.showModal()},
 async share(_,b){const url=link();try{if(navigator.share)await navigator.share({title:'Would you rather',text:'Tap to join and vote',url});else{await navigator.clipboard.writeText(url);b.textContent='Link copied'}}catch(e){if(e.name!='AbortError')prompt('Copy this link',url)}},
 leave(_,b){if(Date.now()-sure>4000){sure=Date.now();b.textContent='Tap again';setTimeout(()=>{if(b.isConnected)b.textContent=ADMIN?'End game':'Leave'},4000);return}
  const c=net;net=null;if(ADMIN){c?.send({rev:Date.now(),ended:1});ls('game',null);G=null;history.replaceState(null,'',location.pathname)}else{c?.send({id:myId,n:Date.now()+1,bye:1});quit()}
  setTimeout(()=>c?.close(),800);draw()}};

// ---------- main screen: what the TV shows ----------
const link=()=>new URL('./',location.href).href+'#'+code;
const qr=()=>{const q=qrcode(0,'M');q.addData(link());q.make();return `<div class="qr">${q.createSvgTag({cellSize:4,margin:0,scalable:true})}</div>`};
const chip=(p,c='')=>`<li class="${c} ${on(p.id)?'':'off'}">${E(p.name)}</li>`;
const verdict=()=>{const v=round().v,[a,b]=count(v),n=a+b;if(!n)return 'Nobody voted. Cowards.';if(n==1)return 'One vote. A landslide.';if(a==b)return 'Dead even. Fight it out.';if(!a||!b)return 'Everyone agrees. Worrying.';
 if(Math.min(a,b)==1){const s=a<b?0:1,p=G.players.find(p=>v[p.id]===s);return p.name+', explain yourself.'}return 'The room has spoken. The room needs help.'};
const TV={
lobby:()=>{const me=G.players.find(p=>p.id==HOST);return `<section class="mid"><div class="lobby"><div>${qr()}</div><div><h1>Scan to vote</h1><p>Adults only. Everyone votes on their own phone, then the screen shows who picked what.</p>
<ul class="chips">${G.players.map(p=>`<li class="${on(p.id)?'':'off'}">${E(p.name)}<button class="tiny" data-a="kick" data-i="${E(p.id)}" aria-label="Remove ${E(p.name)}">Remove</button></li>`).join('')||'<li>Nobody’s in yet</li>'}</ul>
<div class="row"><button data-a="share">Share the link</button><span>Code ${E(code)}</span></div>
${me?'<p>You’ll vote by tapping this screen.</p>':'<form id="self" class="row"><input id="selfname" maxlength="16" placeholder="Your name" aria-label="Your name" autocomplete="off"><button>I’ll vote on this screen</button></form>'}</div></div></section>`},
vote:()=>{const {q,v}=round(),me=G.players.some(p=>p.id==HOST),t=me?'button':'div';return `<section class="split">${[q.a,q.b].map((x,s)=>`<${t} class="half" ${me?`data-a="pick" data-i="${s}"`:''}>${FRUIT[s]}<h2>${E(x)}</h2></${t}>`).join('')}<span class="or">or</span></section>`},
show:()=>{const {q,v}=round(),c=count(v),p=share(c);return `<section class="split show">${[q.a,q.b].map((x,s)=>`<div class="half ${c[s]<c[1-s]?'lose':''}" style="flex-grow:${Math.max(.55,Math.min(1.45,(c[0]+c[1]?p[s]:50)/50))}">${FRUIT[s]}<div class="pct">${p[s]}%</div><h2>${E(x)}</h2><ul class="chips">${G.players.filter(p=>v[p.id]===s).map(p=>chip(p)).join('')}</ul></div>`).join('')}</section>`},
end:()=>{const o=odds(),P=G.players,V=G.S.votes,played=P.map(p=>({p,n:V.filter(v=>p.id in v).length,o:o[p.id]||0})).filter(x=>x.n);
 const top=(l,f)=>{const m=Math.max(...l.map(f));return l.filter(x=>f(x)==m)};
 const cards=[],hi=played.length?top(played,x=>x.o):[];
 if(hi.length&&hi[0].o){cards.push(['Weirdest in the room',names(hi.map(x=>x.p.name)),`Outvoted ${hi[0].o} ${hi[0].o==1?'time':'times'}. Seek help.`]);
  const lo=top(played,x=>x.n>=V.length/2?-x.o/x.n:-9);if(lo.length<played.length)cards.push(['Suspiciously normal',names(lo.map(x=>x.p.name)),lo[0].o?`Only outvoted ${lo[0].o} ${lo[0].o==1?'time':'times'}. What are they hiding?`:'Never outvoted once. What are they hiding?'])}
 const pairs=[];P.forEach((a,i)=>P.slice(i+1).forEach(b=>{const both=V.filter(v=>a.id in v&&b.id in v),s=both.filter(v=>v[a.id]==v[b.id]).length;if(both.length>=3&&s)pairs.push({a,b,s,n:both.length})}));
 if(pairs.length&&P.length>2){const x=top(pairs,x=>x.s/x.n)[0];cards.push(['Should get a room',names([x.a.name,x.b.name]),`Agreed on ${x.s} out of ${x.n}.`])}
 return `<section class="mid"><h1>What we learned tonight</h1>${cards.length?`<div class="awards">${cards.map(c=>`<div><p>${c[0]}</p><h2>${E(c[1])}</h2><p>${c[2]}</p></div>`).join('')}</div>`:'<p>You all agreed on everything, which is the most disturbing result possible.</p>'}</section>`}};
const opt=(id,label,l,val)=>`<label for="${id}">${label}<select id="${id}">${l.map(([v,t])=>`<option value="${v}" ${v==val?'selected':''}>${t}</option>`).join('')}</select></label>`;
const foot=()=>{const S=G.S;if(!S)return `<div class="bar foot">${opt('pack','Questions',[['all','The lot'],...Object.entries(PACKS).map(([k,p])=>[k,p.name])],G.pack)}${opt('n','How many',[[5,5],[10,10],[15,15],[25,25]],G.n)}${opt('secs','Time to vote',[[20,'20 seconds'],[40,'40 seconds'],[0,'No limit']],G.secs)}<span class="sp"></span><button class="go" data-a="begin" ${G.players.length<2?'disabled':''}>${G.players.length<2?'Need at least 2 people':'Start'}</button></div>`;
 if(S.ph=='end')return '<div class="bar foot"><span class="sp"></span><button class="go" data-a="again">Play again</button></div>';
 if(S.ph=='show')return `<div><div class="verdict" role="status"><h2>${E(verdict())}</h2></div><div class="bar foot"><span class="sp"></span><button class="go" data-a="next">${S.i+1<S.q.length?'Next question':'See the awards'}</button></div></div>`;
 const v=round().v,w=G.players.filter(p=>v[p.id]==null).length;
 return `<div class="bar foot"><ul class="chips">${G.players.map(p=>chip(p,v[p.id]==null?'wait':'in')).join('')}</ul><span class="sp"></span><button data-a="skip">Skip this one</button><button class="go" data-a="reveal">Show results${w?` (${w} to vote)`:''}</button></div>`};

// ---------- a player's phone ----------
const kept=(()=>{try{return performance.getEntriesByType('navigation')[0].type!='navigate'}catch{return false}})();
let dev=ls('dev');if(!dev)ls('dev',dev=newId(12));
let me=!ADMIN&&kept&&ss('me')||null,myId=me&&ss('id')||newId(12),got=null,mine=ss('mine'),heard=0,dialled=0,hid=0,n=0,note='';
const hashCode=()=>location.hash.slice(1).toUpperCase().replace(/[^A-Z]/g,'').slice(0,5);
const quit=()=>{me=got=null;ss('me',null)};
const tell=()=>net?.send({id:myId,dev,n:n=Math.max(n+1,Date.now()),name:me.name,key:mine?.key,v:mine?.v});
const receive=m=>{if(!me||typeof m?.rev!='number'||m.rev<(got?.rev||0))return;heard=Date.now();
 if(m.ended||m.gone.includes(myId)){net?.close();net=null;note=m.ended?'That game has finished.':'You’ve left this game. Type your name to join again.';quit();return draw()}
 const f=m.rev!=got?.rev;got=m;if(f)draw();status()};
const phone=()=>{if(!got||!got.full&&!got.in.includes(myId))return '<section class="mid"><h1>Joining…</h1></section>';
 if(!got.in.includes(myId))return '<section class="mid"><h1>It’s full</h1><p>Forty people have already joined. You’ll get in if someone leaves.</p></section>';
 if(got.ph=='lobby')return `<section class="mid">${FRUIT[0]}<h1>You’re in, ${E(me.name)}</h1><p>The first question will appear here.</p></section>`;
 if(got.ph=='end'){const o=got.odd?.[myId]||0;return `<section class="mid">${FRUIT[1]}<h1>${o?`You were outvoted ${o} ${o==1?'time':'times'}`:'You were never outvoted'}</h1><p>${o?'Look at the TV to see if that makes you the weirdest.':'How disappointingly normal. Look at the TV.'}</p></section>`}
 const v=mine?.key==got.key&&got.ph=='vote'?mine.v:got.v?.[myId],T=[got.a,got.b];
 if(got.ph=='vote')return `<section class="split">${T.map((x,s)=>`<button class="half ${v==1-s?'no':''}" data-a="pick" data-i="${s}" aria-pressed="${v===s}">${FRUIT[s]}<h2>${E(x)}</h2><span class="tag">${v===s?'Your pick':''}</span></button>`).join('')}<span class="or">or</span></section>`;
 const p=share(got.c),k=v==null?0:got.c[v]-1;
 return `<section class="split show">${T.map((x,s)=>`<div class="half ${got.c[s]<got.c[1-s]?'lose':''}"><div class="pct">${p[s]}%</div><h2>${E(x)}</h2><span class="tag">${v===s?(k?`You and ${k} ${k==1?'other':'others'}`:'Just you, then'):''}</span></div>`).join('')}</section>`};

// ---------- drawing ----------
const home=()=>`<div class="home"><div class="poster"><div>${FRUIT[0]}</div><div>${FRUIT[1]}</div><span class="or">or</span></div><section class="pick"><h1>Would you rather</h1>${ADMIN
 ?'<p>Share this screen to the TV and run the game from here. Adults only.</p><button class="go" id="host">Open the main screen</button>'
 :`<form id="join">${hashCode().length==5?'':'<label for="code">Game code<input id="code" class="code" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>'}<label for="name">Your name<input id="name" maxlength="16" autocomplete="off" value="${E(ls('name')||'')}"></label><p class="err" id="err" role="alert">${E(note)}</p><button class="go">I’m over 18, let me vote</button></form>`}</section></div>`;
const draw=()=>{if(ADMIN?!G:!me){app.innerHTML=home();return}
 const S=G?.S,a=document.activeElement,key=a?.id?'#'+a.id:a?.dataset?.a&&`[data-a="${a.dataset.a}"]${a.dataset.i!=null?`[data-i="${a.dataset.i}"]`:''}`,typed=$('#selfname')?.value;
 app.innerHTML=`<div class="play ${ADMIN?'tv':'phone'}"><div><p class="warn" id="net" role="status" hidden></p><div class="bar"><b>${ADMIN&&S&&S.ph!='end'?`Question ${S.i+1} of ${S.q.length}: would you rather…`:'Would you rather…'}</b><span class="sp"></span>${ADMIN&&S?.ph=='vote'&&S.end?'<span class="tm" id="t"></span>':''}${ADMIN&&S?'<button class="tiny" data-a="invite">Invite</button>':''}<button class="tiny" data-a="leave">${ADMIN?'End game':'Leave'}</button></div></div>${ADMIN?TV[S?S.ph:'lobby']():phone()}${ADMIN?foot():'<div></div>'}</div>`;
 if(typed&&$('#selfname'))$('#selfname').value=typed;if(key)$(key)?.focus({preventScroll:true});
 if(fresh&&ADMIN){fresh=false;if(!matchMedia('(prefers-reduced-motion:reduce)').matches)document.querySelectorAll('.show .half').forEach(h=>h.animate([{flexGrow:1},{flexGrow:h.style.flexGrow}],{duration:900,easing:'cubic-bezier(.3,1.5,.5,1)'}))}
 tick();status()};
const status=()=>{const e=$('#net');if(!e)return;const t=!online?'Connecting…':!ADMIN&&Date.now()-heard>10000?(got?'Can’t reach the main screen. Trying again…':'Looking for the game. If this doesn’t go away, scan the code on the TV again.'):'';e.textContent=t;e.hidden=!t};
const tick=()=>{const S=G?.S;if(S?.ph!='vote'||!S.end)return;const l=Math.max(0,Math.ceil((S.end-Date.now())/1000)),e=$('#t');if(e&&e.textContent!=l){e.textContent=l;if(l&&l<=5)beep(500)}if(!l)A.reveal()};
setInterval(tick,250);

// ---------- connection ----------
const open=async()=>{heard=Date.now();history.replaceState(null,'','#'+code);draw();awake();const c=code;
 try{const x=await connect(c,ADMIN,m=>ADMIN?fromPlayer(m):receive(m),k=>{online=k;if(k&&net)ADMIN?G&&send():me&&tell();status()});if(c!=code||(ADMIN?!G:!me))return x.close();net=x;if(online)ADMIN?send():tell()}
 catch{app.innerHTML='<section class="pick"><h1>This page needs a secure link</h1><p>Open it from its https:// address.</p></section>'}};
let live='';setInterval(()=>{if(!net)return;if(ADMIN){const l=G.players.map(p=>on(p.id)).join();if(l!=live){live=l;draw()}send()}else{tell();if(Date.now()-Math.max(heard,dialled)>9000){dialled=Date.now();net.wake(true)}}status()},3000);

document.addEventListener('click',e=>{if(e.target.id=='host'){const o=ls('opts')||{};code=newId(5);G={rev:0,gid:'',players:[],gone:[],seen:{},last:{},S:null,pack:PACKS[o.pack]?o.pack:'all',n:o.n||10,secs:o.secs??40};ls('code',code);ls('boss',BOOT);ls('game',G);beep(523);return open()}
 const b=e.target.closest('[data-a]');if(b&&!b.disabled)A[b.dataset.a](b.dataset.i,b)});
document.addEventListener('change',e=>{const k=e.target.id;if(['pack','n','secs'].includes(k)){G[k]=k=='pack'?e.target.value:+e.target.value;ls('opts',{pack:G.pack,n:G.n,secs:G.secs});save()}});
document.addEventListener('submit',e=>{if(e.target.method=='dialog')return;e.preventDefault();
 if(e.target.id=='self'){const name=$('#selfname').value.trim();if(!name)return $('#selfname').focus();$('#selfname').value='';let nm=name,i=2;while(G.players.some(p=>p.name.toLowerCase()==nm.toLowerCase()))nm=name+' '+i++;G.players.push({id:HOST,name:nm});return save()}
 const name=$('#name').value.trim(),c=hashCode().length==5?hashCode():$('#code').value.toUpperCase().replace(/[^A-Z]/g,'');
 if(c.length!=5){$('#code').focus();return $('#err').textContent='The game code is five letters.'}if(!name){$('#name').focus();return $('#err').textContent='Type your name first.'}
 code=c;note='';myId=newId(12);me={name,code};mine=null;ss('id',myId);ss('me',me);ss('mine',null);ls('name',name);open()});
addEventListener('hashchange',()=>{if(ADMIN){if(G)history.replaceState(null,'','#'+code);return}if(hashCode()!=me?.code){net?.close();net=null;quit();draw()}});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState=='hidden'){hid=Date.now();return}net?.wake(hid&&Date.now()-hid>4000);dialled=Date.now();awake();if(net)ADMIN?send():tell()});
// Only one main screen at a time: the newest tab takes over.
addEventListener('storage',e=>{if(ADMIN&&e.key=='wyr-boss'&&G&&ls('boss')>BOOT){net?.close();net=G=null;app.innerHTML='<section class="pick"><h1>The game is open in another tab</h1><p>You can close this one.</p></section>'}});

// Refreshing picks up where this device left off.
if(ADMIN){G=ls('game');code=ls('code');if(G&&code){ls('boss',BOOT);open()}else{G=null;draw()}}
else if(me&&me.code==hashCode()){code=me.code;open()}else{me=null;draw()}
}
