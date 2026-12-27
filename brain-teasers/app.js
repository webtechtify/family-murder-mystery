// admin.html runs the game and is shared to the TV. index.html is what people answer on.
// Passing messages between them is done by ../net.js, shared with the murder mystery.
{
const $=s=>document.querySelector(s),app=$('#app'),ADMIN=document.body.dataset.role=='admin';
const E=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const store=(box,pre)=>(k,v)=>{try{if(v===undefined)return JSON.parse(box().getItem(pre+k));v===null?box().removeItem(pre+k):box().setItem(pre+k,JSON.stringify(v))}catch{return null}};
const ls=store(()=>localStorage,'bt-'),ss=store(()=>sessionStorage,'bt-');
const LET='ABCDEFGHJKMNPQRSTUVWXYZ',newId=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(b=>LET[b%LET.length]).join('');
const MAX=40,BOOT=Date.now(),HOST='HOST';
const ALL=QUESTIONS,SECS=60,TICK=' ✓';
const names=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' and '+l.at(-1);

let net=null,online=0,sure=0,ac;
const beep=(...n)=>{try{ac??=new AudioContext;ac.resume();n.forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.13;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.18,t);g.gain.exponentialRampToValueAtTime(.001,t+.35);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.4)})}catch{}};
const awake=async()=>{try{if(document.visibilityState=='visible')await navigator.wakeLock.request('screen')}catch{}};

// ---------- pictures ----------
const face=(x,y,c,sly)=>`<g fill="${c}"><ellipse cx="${x-24}" cy="${y}" rx="7" ry="9"/>${sly?`<path d="M${x+14} ${y+2}q11-9 22 0" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/>`:`<ellipse cx="${x+24}" cy="${y}" rx="7" ry="9"/>`}</g><path d="M${x-18} ${y+22}q${sly?24:18} ${sly?20:22} ${sly?40:36} ${sly?-4:0}" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/>`;
const FRUIT=[
`<svg class="fruit" viewBox="0 0 220 220" aria-hidden="true"><path d="M110 14c46 0 76 92 76 128 0 42-34 68-76 68s-76-26-76-68c0-36 30-128 76-128z" fill="#c67a4a"/><path d="M110 14c46 0 76 92 76 128 0 42-34 68-76 68 60-30 50-150 0-196z" fill="#a65f34"/><path d="M58 116q8-34 24-54" fill="none" stroke="#eab48e" stroke-width="10" stroke-linecap="round"/>${face(106,130,'#260b2c')}</svg>`,
`<svg class="fruit" viewBox="0 0 220 220" aria-hidden="true"><path d="M82 160h56v36q0 14-14 14H96q-14 0-14-14z" fill="#b9c3cc"/><path d="M116 160h22v36q0 14-14 14h-8z" fill="#8d99a5"/><path d="M80 178h60" stroke="#6d7884" stroke-width="6" stroke-linecap="round"/><path d="M110 10c42 0 72 30 72 70 0 38-30 48-36 82H74C68 128 38 118 38 80c0-40 30-70 72-70z" fill="#ffd84d"/><path d="M110 10c42 0 72 30 72 70 0 38-30 48-36 82h-26c30-50 32-116-10-152z" fill="#f0b52a"/><path d="M58 78q2-28 26-42" fill="none" stroke="#fff3c4" stroke-width="10" stroke-linecap="round"/>${face(108,92,'#260b2c',1)}</svg>`];

// ---------- main screen: the game ----------
let G=null,code='';
const on=id=>id==HOST||Date.now()-(G.seen[id]||0)<12000;
const round=()=>G.S&&{q:G.S.q[G.S.i],v:G.S.votes[G.S.i],key:G.gid+':'+G.S.i};
const packet=()=>{const S=G.S,p={rev:G.rev,in:G.players.map(x=>x.id),gone:G.gone.slice(-60),full:G.players.length>=MAX,ph:S?S.ph:'lobby'};
 if(S&&S.ph!='end'){const r=round();Object.assign(p,{key:r.key,q:r.q.q,a:r.q.a,v:r.v,left:Math.max(0,S.end-Date.now())});if(S.ph=='show'){p.right=r.q.right;p.why=r.q.why}}
 if(S&&S.ph!='vote')p.pts=points();return p};
const send=()=>net?.send(packet());
const save=()=>{G.rev=Math.max((G.rev||0)+1,Date.now());send();draw()};
// One point for each right answer.
const points=()=>{const o={};for(const p of G.players)o[p.id]=G.S.votes.filter((v,i)=>v[p.id]===G.S.q[i].right).length;return o};
// The answer shows when the minute is up, or as soon as everyone has answered.
const allIn=()=>{const S=G.S;if(S?.ph=='vote'&&G.players.length&&G.players.every(p=>S.votes[S.i][p.id]!=null))reveal()};
const vote=(id,s)=>{const S=G.S;if(S?.ph!='vote'||![0,1,2,3].includes(s))return false;const v=S.votes[S.i];if(v[id]===s)return false;v[id]=s;allIn();return true};
const reveal=()=>{const S=G.S;S.ph='show';beep(330,415,494,659)};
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
const ask=()=>{const S=G.S;S.ph='vote';S.votes[S.i]={};S.end=Date.now()+SECS*1000;beep(392,523);save()};

const A={
 begin(){G.gid=newId(6);G.S=null;G.S={q:ALL,i:0,votes:[{}],ph:'vote',end:0};ask()},
 reveal(){reveal();save()},
 next(){const S=G.S;if(S.i+1>=S.q.length){S.ph='end';S.endAt=Date.now();called='';return save()}S.i++;ask()},
 skip(){G.S.votes[G.S.i]={};A.next()},
 again(){G.S=null;save()},
 kick(id){G.gone.push(id);G.players=G.players.filter(p=>p.id!=id);G.S?.votes.forEach(v=>delete v[id]);allIn();save()},
 pick(s){if(ADMIN){if(vote(HOST,+s)){beep(440);save()}return}
  if(got?.ph!='vote')return;mine={key:got.key,v:+s};ss('mine',mine);try{navigator.vibrate?.(30)}catch{}tell();draw()},
 invite(){const d=$('#invite');d.innerHTML=`${qr()}<p>Scan to join. You can jump in at any time.</p><form method="dialog"><button class="go">Close</button></form>`;d.showModal()},
 async share(_,b){const url=link();try{if(navigator.share)await navigator.share({title:'Brain teasers',text:'Tap to join the quiz',url});else{await navigator.clipboard.writeText(url);b.textContent='Link copied'}}catch(e){if(e.name!='AbortError')prompt('Copy this link',url)}},
 leave(_,b){if(Date.now()-sure>4000){sure=Date.now();b.textContent='Tap again';setTimeout(()=>{if(b.isConnected)b.textContent=ADMIN?'End game':'Leave'},4000);return}
  const c=net;net=null;if(ADMIN){c?.send({rev:Date.now(),ended:1});setTimeout(()=>c?.close(),800);return start()}else{c?.send({id:myId,n:Date.now()+1,bye:1});quit()}
  setTimeout(()=>c?.close(),800);draw()}};

// ---------- main screen: what the TV shows ----------
const link=()=>new URL('./',location.href).href+'#'+code;
const qr=()=>{const q=qrcode(0,'M');q.addData(link());q.make();return `<div class="qr">${q.createSvgTag({cellSize:4,margin:0,scalable:true})}</div>`};
const chip=(p,c='')=>`<li class="${c} ${on(p.id)?'':'off'}">${E(p.name)}</li>`;
const verdict=()=>{const {q,v}=round(),R=G.players.filter(p=>v[p.id]===q.right),n=Object.keys(v).length;
 return !n?'Nobody answered. Hello?':!R.length?'Nobody got it. Shameful.':R.length==G.players.length&&n>1?'Everyone got it. Too easy.':R.length<4?`Only ${names(R.map(p=>p.name))} got it.`:`${R.length} of you got it.`};
// The podium: people on the same score share a step. AT is when first, second and third appear, in milliseconds.
const AT=[9500,5000,1500];
const places=()=>{const o=points(),l=[...new Set(Object.values(o))].sort((a,b)=>b-a).slice(0,3);return l[0]?l.map(pts=>({pts,who:G.players.filter(p=>o[p.id]==pts)})):[]};
let called='';
const callOut=()=>{const e=$('#call');if(!e)return;const pl=places(),t=Date.now()-G.S.endAt,w=pl[0].who,
 c=t>=AT[0]?`${w.length>3?w.length+' people':names(w.map(p=>p.name))} ${w.length>1?'win':'wins'}!`:t>=AT[1]+2000||!pl[1]?'And the winner is…':t>=AT[2]+2000||!pl[2]?(t>=AT[1]?'Second place':'In second place…'):t>=AT[2]?'Third place':'In third place…';
 if(e.textContent!=c)e.textContent=c;
 if(called!=c){called=c;if(t>=AT[0]){if(t<AT[0]+1500)beep(523,659,784,1047,784,1047)}else if(c.endsWith('place'))beep(392,523);else if(c.startsWith('And'))beep(...Array.from({length:18},(_,i)=>i%2?150:130));else beep(262,247)}};
const board=(q,a,cell,extra='')=>`<section class="quiz ${extra?'told':''}"><div class="ask"><h2>${E(q)}</h2>${extra}</div><div class="opts">${a.map(cell).join('')}</div></section>`;
const TV={
lobby:()=>{const me=G.players.find(p=>p.id==HOST);return `<section class="mid"><div class="lobby"><div>${qr()}</div><div><h1>Scan to play</h1><p>You get one minute for each question. Tap your answer on your own phone. Once everyone’s in, the answer shows.</p>
<ul class="chips">${G.players.map(p=>`<li class="${on(p.id)?'':'off'}">${E(p.name)}<button class="tiny" data-a="kick" data-i="${E(p.id)}" aria-label="Remove ${E(p.name)}">Remove</button></li>`).join('')||'<li>Nobody’s in yet</li>'}</ul>
<div class="row"><button data-a="share">Share the link</button><span>Code ${E(code)}</span></div>
${me?'<p>You’ll answer by tapping this screen.</p>':'<form id="self" class="row"><input id="selfname" maxlength="16" placeholder="Your name" aria-label="Your name" autocomplete="off"><button>I’ll answer on this screen</button></form>'}</div></div></section>`},
vote:()=>{const {q}=round(),me=G.players.some(p=>p.id==HOST),t=me?'button':'div';return board(q.q,q.a,(x,s)=>`<${t} class="opt" ${me?`data-a="pick" data-i="${s}"`:''}><h3>${E(x)}</h3></${t}>`)},
show:()=>{const {q,v}=round();return board(q.q,q.a,(x,s)=>`<div class="opt ${s==q.right?'yes':'lose'}"><h3>${E(x)}${s==q.right?TICK:''}</h3><ul class="chips">${G.players.filter(p=>v[p.id]===s).map(p=>chip(p)).join('')}</ul></div>`,`<p>${E(q.why)}</p>`)},
end:()=>{const o=points(),pl=places(),up=G.S.endAt-Date.now(),rest=G.players.filter(p=>!pl.some(x=>x.pts==o[p.id])).sort((a,b)=>o[b.id]-o[a.id]);
 if(!pl.length)return '<section class="mid"><h1>Nobody scored a thing</h1><p>Not one right answer between you. Impressive, really.</p></section>';
 const col=n=>{const x=pl[n];return x?`<div class="place p${n+1}" style="animation-delay:${up+AT[n]}ms"><h2>${x.who.slice(0,3).map(p=>`<span>${E(p.name)}</span>`).join('')}${x.who.length>3?`<span>and ${x.who.length-3} more</span>`:''}</h2><div class="step"><b>${['1st','2nd','3rd'][n]}</b><span>${x.pts} ${x.pts==1?'point':'points'}</span></div></div>`:'<div></div>'};
 return `<section class="podium"><h1 id="call" role="status"></h1><div class="steps">${[1,0,2].map(col).join('')}</div><ul class="chips rest" style="animation-delay:${up+AT[0]+2500}ms">${rest.map(p=>`<li>${E(p.name)}: ${o[p.id]}</li>`).join('')}</ul><div class="confetti" aria-hidden="true">${Array.from({length:60},(_,i)=>`<i style="left:${i*37%100}%;animation-delay:${up+AT[0]+300+i*83%1700}ms;animation-duration:${2600+i*53%1600}ms"></i>`).join('')}</div></section>`}};
const foot=()=>{const S=G.S;if(!S)return `<div class="bar foot"><b class="wide">${ALL.length} questions</b><b>1 minute each</b><span class="sp"></span><button class="go" data-a="begin" ${G.players.length<2?'disabled':''}>${G.players.length<2?'Need at least 2 people':'Start'}</button></div>`;
 if(S.ph=='end')return '<div class="bar foot"><span class="sp"></span><button class="go" data-a="again">Play again</button></div>';
 if(S.ph=='show')return `<div><div class="verdict" role="status"><h2>${E(verdict())}</h2></div><div class="bar foot"><span class="sp"></span><button class="go" data-a="next">${S.i+1<S.q.length?'Next question':'See who won'}</button></div></div>`;
 const v=round().v,w=G.players.filter(p=>v[p.id]==null).length;
 return `<div class="bar foot"><ul class="chips">${G.players.map(p=>chip(p,v[p.id]==null?'wait':'in')).join('')}</ul><span class="sp"></span><button data-a="skip">Skip</button><button class="go" data-a="reveal">Show the answer${w?` (${w} to go)`:''}</button></div>`};

// ---------- a player's phone ----------
const kept=(()=>{try{return performance.getEntriesByType('navigation')[0].type!='navigate'}catch{return false}})();
let dev=ls('dev');if(!dev)ls('dev',dev=newId(12));
let me=!ADMIN&&kept&&ss('me')||null,myId=me&&ss('id')||newId(12),got=null,mine=ss('mine'),heard=0,dialled=0,hid=0,n=0,note='';
const hashCode=()=>location.hash.slice(1).toUpperCase().replace(/[^A-Z]/g,'').slice(0,5);
const quit=()=>{me=got=null;ss('me',null)};
const tell=()=>net?.send({id:myId,dev,n:n=Math.max(n+1,Date.now()),name:me.name,key:mine?.key,v:mine?.v});
let lastKey='',due=0;
const receive=m=>{if(!me||typeof m?.rev!='number'||m.rev<(got?.rev||0))return;heard=Date.now();
 if(m.ended||m.gone.includes(myId)){net?.close();net=null;note=m.ended?'That game has finished. Scan the code on the TV to join the next one.':'You’ve left this game. Type your name to join again.';if(m.ended)history.replaceState(null,'',location.pathname);quit();return draw()}
 const f=m.rev!=got?.rev;got=m;if(m.key!=lastKey){lastKey=m.key;due=Date.now()+m.left}if(f)draw();status()};
const phone=()=>{if(!got||!got.full&&!got.in.includes(myId))return '<section class="mid"><h1>Joining…</h1></section>';
 if(!got.in.includes(myId))return '<section class="mid"><h1>It’s full</h1><p>Forty people have already joined. You’ll get in if someone leaves.</p></section>';
 if(got.ph=='lobby')return `<section class="mid">${FRUIT[0]}<h1>You’re in, ${E(me.name)}</h1><p>The first question will appear here.</p></section>`;
 const pts=got.pts?.[myId]||0,total=`${pts} ${pts==1?'point':'points'}`;
 if(got.ph=='end')return `<section class="mid">${FRUIT[1]}<h1>You scored ${pts} out of ${ALL.length}</h1><p>Look at the TV to see who won.</p></section>`;
 const v=mine?.key==got.key&&got.ph=='vote'?mine.v:got.v?.[myId];
 if(got.ph=='vote')return board(got.q,got.a,(x,s)=>`<button class="opt ${v!=null&&v!=s?'no':''}" data-a="pick" data-i="${s}" aria-pressed="${v===s}"><h3>${E(x)}</h3>${v===s?'<span>Your answer</span>':''}</button>`);
 return `<section class="mid">${FRUIT[v===got.right?1:0]}<h1>${v==null?'Too slow':v===got.right?'You got it':'Wrong'}</h1><p>The answer is</p><h2>${E(got.a[got.right])}</h2><p>${E(got.why)}</p><p><b>You have ${total}</b></p></section>`};

// ---------- drawing ----------
const home=()=>`<div class="home"><div class="poster"><div>${FRUIT[0]}</div><div>${FRUIT[1]}</div></div><section class="pick"><h1>Brain teasers</h1>${`<form id="join">${hashCode().length==5?'':'<label for="code">Game code<input id="code" class="code" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>'}<label for="name">Your name<input id="name" maxlength="16" autocomplete="off" value="${E(ls('name')||'')}"></label><p class="err" id="err" role="alert">${E(note)}</p><button class="go">Let me play</button></form>`}</section></div>`;
const draw=()=>{if(ADMIN?!G:!me){if(!ADMIN)app.innerHTML=home();return}
 const S=G?.S,a=document.activeElement,key=a?.id?'#'+a.id:a?.dataset?.a&&`[data-a="${a.dataset.a}"]${a.dataset.i!=null?`[data-i="${a.dataset.i}"]`:''}`,typed=$('#selfname')?.value;
 app.innerHTML=`<div class="play ${ADMIN?'tv':'phone'}"><div><p class="warn" id="net" role="status" hidden></p><div class="bar"><b>${ADMIN&&S&&S.ph!='end'?`Question ${S.i+1} of ${S.q.length}`:'Brain teasers'}</b><span class="sp"></span>${(ADMIN?S:got)?.ph=='vote'?'<span class="tm" id="t"></span>':''}${ADMIN&&S?'<button class="tiny" data-a="invite">Invite</button>':''}<button class="tiny" data-a="leave">${ADMIN?'End game':'Leave'}</button></div></div>${ADMIN?TV[S?S.ph:'lobby']():phone()}${ADMIN?foot():'<div></div>'}</div>`;
 if(typed&&$('#selfname'))$('#selfname').value=typed;if(key)$(key)?.focus({preventScroll:true});
 tick();status()};
const status=()=>{const e=$('#net');if(!e)return;const t=!online?'Connecting…':!ADMIN&&Date.now()-heard>10000?(got?'Can’t reach the main screen. Trying again…':'Looking for the game. If this doesn’t go away, scan the code on the TV again.'):'';e.textContent=t;e.hidden=!t};
const tick=()=>{const S=G?.S;if(S?.ph=='end')return callOut();if((ADMIN?S:got)?.ph!='vote')return;const l=Math.max(0,Math.ceil(((ADMIN?S.end:due)-Date.now())/1000)),e=$('#t');if(e&&e.textContent!=l){e.textContent=l;if(ADMIN&&l&&l<=5)beep(500)}if(ADMIN&&!l)A.reveal()};
setInterval(tick,250);

// ---------- connection ----------
const start=()=>{code=newId(5);G={rev:0,gid:'',players:[],gone:[],seen:{},last:{},S:null};ls('code',code);ls('boss',BOOT);scrollTo(0,0);open()};
// Tell any phones still sitting in the last game that it's over.
const goodbye=async c=>{let x;const bye=()=>x?.send({rev:Date.now(),ended:1});try{x=await connect(c,true,bye,bye);bye();setTimeout(()=>x.close(),15000)}catch{}};
const open=async()=>{heard=Date.now();history.replaceState(null,'','#'+code);draw();awake();const c=code;
 try{const x=await connect(c,ADMIN,m=>ADMIN?fromPlayer(m):receive(m),k=>{online=k;if(k&&net)ADMIN?G&&send():me&&tell();status()});if(c!=code||(ADMIN?!G:!me))return x.close();net=x;if(online)ADMIN?send():tell()}
 catch{app.innerHTML='<section class="pick"><h1>This page needs a secure link</h1><p>Open it from its https:// address.</p></section>'}};
let live='';setInterval(()=>{if(!net)return;if(ADMIN){const l=G.players.map(p=>on(p.id)).join();if(l!=live){live=l;draw()}send()}else{tell();if(Date.now()-Math.max(heard,dialled)>9000){dialled=Date.now();net.wake(true)}}status()},3000);

document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled)A[b.dataset.a](b.dataset.i,b)});
document.addEventListener('submit',e=>{if(e.target.method=='dialog')return;e.preventDefault();
 if(e.target.id=='self'){const name=$('#selfname').value.trim();if(!name)return $('#selfname').focus();$('#selfname').value='';let nm=name,i=2;while(G.players.some(p=>p.name.toLowerCase()==nm.toLowerCase()))nm=name+' '+i++;G.players.push({id:HOST,name:nm});return save()}
 const name=$('#name').value.trim(),c=hashCode().length==5?hashCode():$('#code').value.toUpperCase().replace(/[^A-Z]/g,'');
 if(c.length!=5){$('#code').focus();return $('#err').textContent='The game code is five letters.'}if(!name){$('#name').focus();return $('#err').textContent='Type your name first.'}
 code=c;note='';myId=newId(12);me={name,code};mine=null;ss('id',myId);ss('me',me);ss('mine',null);ls('name',name);open()});
addEventListener('hashchange',()=>{if(ADMIN){if(G)history.replaceState(null,'','#'+code);return}if(hashCode()!=me?.code){net?.close();net=null;quit();draw()}});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState=='hidden'){hid=Date.now();return}net?.wake(hid&&Date.now()-hid>4000);dialled=Date.now();awake();if(net)ADMIN?send():tell()});
// Only one main screen at a time: the newest tab takes over.
addEventListener('storage',e=>{if(ADMIN&&e.key=='bt-boss'&&G&&ls('boss')>BOOT){net?.close();net=G=null;app.innerHTML='<section class="pick"><h1>The game is open in another tab</h1><p>You can close this one.</p></section>'}});

// The main screen always opens on a new joining screen. A voter who refreshes stays in.
if(ADMIN){const old=ls('code');start();if(old)goodbye(old)}
else if(me&&me.code==hashCode()){code=me.code;open()}else{me=null;draw()}
}
