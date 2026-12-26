// admin.html runs the game and is shared to the TV. It never says who the killer is until the reveal.
// index.html is for players and shows one thing only: their own secret role.
{
const $=s=>document.querySelector(s),app=$('#app'),E=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const ls=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem('fmo-'+k));v===null?localStorage.removeItem('fmo-'+k):localStorage.setItem('fmo-'+k,JSON.stringify(v))}catch{return null}};
const LET='ABCDEFGHJKMNPQRSTUVWXYZ',newId=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(b=>LET[b%LET.length]).join('');
// pages still running a newer build see this number and reload onto this one
const VER=9,BOOT=Date.now();
const MAX=14,MIN=3,ADMIN=document.body.dataset.role=='admin';
// A player lasts only as long as their tab. Refreshing keeps them in; opening or scanning the link always starts a new person.
const ss=(k,v)=>{try{if(v===undefined)return JSON.parse(sessionStorage.getItem('fmo-'+k));v===null?sessionStorage.removeItem('fmo-'+k):sessionStorage.setItem('fmo-'+k,JSON.stringify(v))}catch{return null}};
const kept=(()=>{try{return performance.getEntriesByType('navigation')[0].type!='navigate'}catch{return false}})();
const keepMe=v=>ADMIN?ls('admin9',v):ss('me',v);
let myId=!ADMIN&&kept&&ss('id')||newId(12),dev=ls('dev'),note='',dialled=0,hid=0;if(!dev){dev=newId(12);ls('dev',dev)}
let me=ADMIN?ls('admin9'):kept?ss('me'):null,G=null,net=null,online=0,heard=0,voice=false,ac,sure=0;
let got=null,rev=0,show=false,readGid=ADMIN?null:ss('read');   // a player's phone: the last message, and which game's card was read
const hashCode_=()=>location.hash.slice(1).toUpperCase().replace(/[^A-Z]/g,'').slice(0,5);

const beep=(...n)=>{try{ac??=new AudioContext;ac.resume();n.forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.2;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.2,t);g.gain.exponentialRampToValueAtTime(.001,t+.5);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.55)})}catch{}};
const say=t=>{try{speechSynthesis.cancel();if(!voice||!t)return;const u=new SpeechSynthesisUtterance(t);u.lang='en-GB';u.rate=.92;speechSynthesis.speak(u)}catch{}};
const awake=async()=>{try{if(me&&document.visibilityState=='visible')await navigator.wakeLock.request('screen')}catch{}};
const isHost=()=>me?.role=='host',on=id=>Date.now()-(G.seen[id]||0)<12000;

// ---------- master ----------
const cards=()=>G.S?Object.fromEntries(G.S.ids.map((id,s)=>{const k=G.S.z.card[s],o=ODD[G.S.odd[s]],imp=s==G.S.z.K;return [id,{imp,room:k.room,item:k.item,s:k.s,odd:o[0].replace('{r}',k.room),why:imp?'You have no innocent excuse. Make one up.':o[2]}]})):{};
const packet=()=>({ver:VER,boot:BOOT,rev:G.rev,gid:G.gid,in:G.players.map(p=>p.id),gone:G.gone.slice(-40),full:G.players.length>=MAX,on:!!G.S,over:!!G.S&&['who','score'].includes(G.S.st[G.S.i][0]),c:cards()});
const send=()=>net?.send(packet());
const save=()=>{G.rev=Math.max((G.rev||0)+1,Date.now());ls('game9',G);send();draw()};
const fromPlayer=m=>{if(!m||typeof m.id!='string'||m.n<=(G.last[m.id]||0))return;G.last[m.id]=m.n;const was=on(m.id);G.seen[m.id]=Date.now();let ch=!was;
 if(!G.players.some(x=>x.id==m.id)&&!G.gone.includes(m.id)){const base=String(m.name||'').trim().slice(0,16)||'Player',same=x=>x.name.toLowerCase()==base.toLowerCase();
  // the same name coming back from the same phone, or after the old one has gone quiet, takes its place back
  const old=G.players.find(x=>same(x)&&(!on(x.id)||m.dev&&x.dev==m.dev));
  if(old){const s=G.S?G.S.ids.indexOf(old.id):-1;if(s>=0)G.S.ids[s]=m.id;G.gone.push(old.id);old.id=m.id;old.dev=m.dev;ch=true}
  else if(!G.S&&G.players.length<MAX){let nm=base,i=2;while(G.players.some(x=>x.name.toLowerCase()==nm.toLowerCase()))nm=base+' '+i++;
   let k=(m.m|0)%14;while(G.players.some(x=>x.m==k))k=(k+1)%14;G.players.push({id:m.id,dev:m.dev,name:nm,m:k});ch=true;beep(523,659)}}
 const s=G.S?G.S.ids.indexOf(m.id):-1;if(s>=0&&m.read==G.gid&&!G.S.read[s])G.S.read[s]=ch=true;
 if(ch)save()};
const begin=()=>{const ps=G.players,names=ps.map(p=>p.name),c=G.ci<0?R(CASES.length):G.ci,z=make(names,c);G.gid=newId(8);G.S={c,z,names,ids:ps.map(p=>p.id),ms:ps.map(p=>p.m),odd:shuf([...ODD.keys()]).slice(0,ps.length),st:story(names,z),i:0,end:0,read:{},votes:[{},{}],feel:{}};enter()};
const enter=()=>{const S=G.S;if(S){const k=S.st[S.i][0];S.end=Date.now()+({ask:30,duel:60}[k]||120)*1000;k=='scene'?beep(147,139,131):k=='clue'||k=='odd'||k=='duel'?beep(392,311):k=='drum'?beep(196,185,175,165):k=='who'?beep(523,392,311,196):0}save();scrollTo(0,0);$('[data-a=next]')?.focus({preventScroll:true});say(speak())};
const caught=()=>{const v=Object.values(G.S.votes[1]),n=G.S.ids.map((_,s)=>v.filter(x=>x===s).length);return n.every((x,s)=>s==G.S.z.K||x<n[G.S.z.K])};
const scores=()=>{const S=G.S,K=S.z.K,[a,b]=S.votes,c=caught();return S.names.map((n,s)=>[n,s==K?S.ids.filter((_,i)=>i!=K&&b[i]!==K).length:(a[s]===K?1:0)+(b[s]===K?2:0)+(c?1:0)]).sort((x,y)=>y[1]-x[1])};

// ---------- connection ----------
let n=0;const local=()=>!ADMIN&&me&&ls('code9')==me.code&&!!ls('game9');   // the admin page is on this same phone
const fromHere=()=>{const m=ls('here9');if(m&&G){ls('here9',null);fromPlayer(m)}};
const readHere=()=>{const g=ls('game9');if(!g)return;G=g;const p=packet();G=null;online=1;receive(p)};
const tell=()=>{const m={id:myId,dev,n:n=Math.max(n+1,Date.now()),name:me.name,m:me.m,read:readGid};if(local()){ls('here9',m);readHere()}else net?.send(m)};
const receive=m=>{if(!m||typeof m.rev!='number')return;heard=Date.now();if(!me)return;if(m.rev<rev)return status();const fresh=m.rev>rev,g=got?.gid;rev=m.rev;got=m;if(g!=m.gid)show=false;
 if(m.gone?.includes(myId)){net?.close();net=me=got=null;keepMe(null);note='You’ve left this game. Type your name to join again.';return draw()}
 if(fresh)draw();status()};
const open=async()=>{keepMe(me);rev=0;got=null;heard=Date.now();history.replaceState(null,'','#'+me.code);draw();awake();
 if(local()){net={send(){},wake(){},close(){}};online=1;return tell()}
 try{net=await connect(me.code,isHost(),m=>isHost()?G&&fromPlayer(m):me&&receive(m),k=>{online=k;if(k&&me)isHost()?send():tell();status()})}catch{app.innerHTML='<section class="pick"><h1>This page needs a secure link</h1><p>Open it from the https:// address on GitHub.</p></section>'}};
const leave=()=>{const h=isHost();net?.close();net=null;if(h){ls('game9',null);G=null}me=got=null;keepMe(null);say('');if(h)history.replaceState(null,'',location.pathname);draw()};
let live='';setInterval(()=>{if(!me||!net)return;if(isHost()){const l=G.players.map(p=>on(p.id)).join();if(l!=live){live=l;draw()}fromHere();send()}else{tell();if(!local()&&Date.now()-Math.max(heard,dialled)>9000){dialled=Date.now();net?.wake(true)}}status()},3000);
setInterval(()=>{const e=$('#t');if(!e||!G?.S)return;const l=Math.max(0,Math.ceil((G.S.end-Date.now())/1000)),t=l?String(l):'Time!';if(e.textContent!=t){e.textContent=t;if(!l)beep(300,220)}},250);
const status=()=>{const e=$('#net');if(!e)return;const bad=!online?'Connecting…':!isHost()&&Date.now()-heard>10000?(got?'Can’t reach the main screen. Your card still works.':'Looking for the game. If this doesn’t go away, scan the QR code on the TV again.'):'';e.textContent=bad;e.hidden=!bad};

// ---------- master screens ----------
const pap=(h,t)=>`<div class="pap"><h2>${h}</h2><p>${E(t)}</p></div>`;
const feel=s=>({ok:'Convincing',no:'Fishy'})[G.S.feel[s]];
const row=(d,x)=>`<div class="sus ${G.S.names.length>7?'many':''}">${G.S.names.map((p,s)=>`<div class="s ${d&&!d[s]?'off':''}">${mask(G.S.ms[s])}<span class="${d?.[s]?'ok':''}">${E(p)}</span>${x?x(s):''}</div>`).join('')}</div>`;
const line=()=>row(null,s=>`<small>${G.S.z.T[s].map((x,i)=>cap(TAG[i][x])).join('<br>')}${feel(s)?`<br><b class="${G.S.feel[s]}">${feel(s)}</b>`:''}</small>`);
const seen=()=>G.S.st.slice(0,G.S.i+1).filter(x=>x[0]=='clue').map(x=>G.S.z.cl[x[1]]);
const log=()=>`<ol class="log">${seen().map((c,i)=>`<li><b>${i+1}</b>${E(c)}</li>`).join('')}</ol>`;
const oddText=s=>{const S=G.S;return ODD[S.odd[s]][0].replace('{r}',S.z.card[s].room)+' '+S.names[s]+' was the only one there.'};
const link=()=>new URL('./',location.href).href+'#'+me.code;
const qr=()=>{try{const q=qrcode(0,'M');q.addData(link());q.make();return `<div class="qr">${q.createSvgTag({cellSize:4,margin:0,scalable:true})}</div>`}catch{return ''}};
const V={
lobby:()=>`<div class="lob">${qr()}<div><h1>Scan to get your secret role</h1><p class="tx" style="margin:.4em 0">Or open the link you were sent. ${G.players.length} ${G.players.length==1?'player':'players'} in. Code ${E(me.code)}.</p><div class="row"><button data-a="share">Share the link</button><button data-a="mine">I’m playing too</button><span id="copied" role="status"></span></div></div></div>${G.players.length?`<div class="sus ${G.players.length>7?'many':''}">${G.players.map(p=>`<div class="s ${on(p.id)?'':'off'}">${mask(p.m)}${E(p.name)}<button data-a="kick" data-i="${E(p.id)}" class="tiny">Remove</button></div>`).join('')}</div>`:''}${G.msg?`<p class="tx">${E(G.msg)}</p>`:''}`,
intro:()=>`<h1>${E(CASES[G.S.c].t)}</h1><p class="tx">${E(CASES[G.S.c].i)}</p><h2>One of you did it</h2>`,
line:()=>`<h1>The suspects</h1>${line()}<p class="tx">Remember these details. The murderer left traces behind.</p>`,
cards:()=>`<h1>Check your phones</h1><p class="tx">Your phone shows whether you are innocent or the killer. Don’t let anyone see it.</p>${row(G.S.read)}`,
state:()=>`<h1>Where were you all?</h1><p class="tx">Go round the room. Say where you were and what you had with you. Every room had just one person in it.</p><p class="tx">The killer is allowed to lie.</p>`,
clue:(i)=>pap('Clue '+(i+1),G.S.z.cl[i]),
scene:i=>`<h1>Meanwhile…</h1><p class="tx tell">${E(CASES[G.S.c].s[i])}</p>`,
duel:(a,b,t)=>`<h1>${E(G.S.names[a])} and ${E(G.S.names[b])}, stand up</h1><div class="face">${mask(G.S.ms[a])}<p class="tm" id="t"></p>${mask(G.S.ms[b])}</div><p class="tx">${E(t)}</p>`,
odd:s=>pap('Something doesn’t add up',oddText(s)),
ask:s=>`<div class="hot"><div class="big">${mask(G.S.ms[s])}</div><div><h1>${E(G.S.names[s])}, ${E(ODD[G.S.odd[s]][1])}</h1><p class="tx">Talk your way out of it.</p></div></div><p class="tm" id="t"></p><div class="two">${[['ok','Convincing'],['no','Fishy']].map(([k,t])=>`<button data-a="feel" data-i="${k}" class="${G.S.feel[s]==k?'on':''}" aria-pressed="${G.S.feel[s]==k}">${t}</button>`).join('')}</div>`,
talk:()=>`<h1>Time to argue</h1><p class="tx">Share what only you know. One of you has the evidence that settles it, and one of you is making it up.</p><p class="tm" id="t"></p>`,
vote:r=>{const S=G.S,v=S.votes[r],w=S.names.findIndex((_,i)=>v[i]==null),done=S.names.map((p,i)=>v[i]==null?'':`<button class="tiny" data-a="unvote" data-i="${i}">Change ${E(p)}</button>`).join('');
 return `${w<0?`<h1>All votes are in</h1>${row(null,i=>`<small>picked ${E(S.names[v[i]])}</small>`)}`:`<h1>${E(S.names[w])}, who did it?</h1><div class="choice">${S.names.map((p,i)=>i==w?'':`<button data-a="vote" data-i="${i}">${mask(S.ms[i])}<span>${E(p)}${feel(i)?`<small class="${S.feel[i]}">${feel(i)}</small>`:''}</span></button>`).join('')}</div>`}<div class="row" style="justify-content:center">${done}</div>${w<0?'':log()}`},
drum:()=>`<h1>The murderer is…</h1><p class="tx">Take one last look around the room.</p>`,
who:()=>{const z=G.S.z,N=G.S.names,f=G.S.feel[z.K];return `<div class="hot"><div class="big">${mask(G.S.ms[z.K])}</div><div><h1>${E(N[z.K])} did it, ${caught()?'and got caught!':'and got away with it!'}</h1><p class="tx">${cap(z.room)}, with ${E(z.item)}. ${E(z.mot)}${f?` You all thought their excuse was ${f=='ok'?'convincing':'fishy'}.`:''}</p><p class="tx" style="margin-top:.6em">${E(N[z.key])} had the evidence that settled it: “${E(z.proof)}” That ruled out ${E(N[z.d])}.</p></div></div>`},
score:()=>`<h1>${caught()?'The family wins':E(G.S.names[G.S.z.K])+' fooled you'}</h1><div class="rk">${scores().map(r=>`<div><span>${E(r[0])}</span><b>${r[1]}</b></div>`).join('')}</div>`};
const speak=()=>{if(!G?.S)return '';const S=G.S,[k,a]=S.st[S.i],C=CASES[S.c];return {intro:()=>C.t+'. '+C.i+' One of you did it.',line:()=>'Meet the suspects. '+S.names.join(', '),cards:()=>'Check your phones. Your secret role is ready.',state:()=>'Where were you all?',clue:()=>S.z.cl[a],scene:()=>'Meanwhile. '+C.s[a],duel:()=>S.names[a]+' and '+S.names[S.st[S.i][2]]+', stand up. '+S.st[S.i][3],odd:()=>oddText(a),ask:()=>S.names[a]+', '+ODD[S.odd[a]][1],talk:()=>'Time to argue.',vote:()=>a?'Final accusation.':'Who do you suspect?',drum:()=>'The murderer is',who:()=>S.names[S.z.K]+' did it, '+(caught()?'and got caught!':'and got away with it!'),score:()=>''}[k]()};
const NEXT={intro:'Meet the suspects',line:'Send out the secret roles',cards:'Everyone’s ready',state:'First clue',clue:'Next',ask:'Next',scene:'Carry on',duel:'Next',talk:'Make your accusations',vote:'Lock in the votes',drum:'Unmask them',who:'See the scores',score:'Play again'};
const bar=()=>{if(!G.S){const l=G.players.length;return `<select id="case" aria-label="Choose a mystery"><option value="-1">Surprise mystery</option>${CASES.map((c,i)=>`<option value="${i}" ${i==G.ci?'selected':''}>${c.t}</option>`).join('')}</select><button class="go" data-a="begin" ${l<MIN?'disabled':''}>${l<MIN?`Need at least ${MIN} players`:'Start the mystery'}</button>`}
 const S=G.S,[k,a]=S.st[S.i],w=k=='cards'?S.ids.filter((_,s)=>!S.read[s]).length:k=='vote'?S.ids.filter((_,s)=>S.votes[a][s]==null).length:0;
 return `${S.i?'<button data-a="back">Back</button>':''}<button class="go" data-a="next">${w?`Skip waiting (${w} to go)`:k=='odd'?'Ask '+E(S.names[a]):NEXT[k]}</button>`};

// ---------- player's phone ----------
const player=()=>{const c=got?.c?.[myId];
 if(!got)return '<h1>Joining…</h1>';
 if(c&&got.over)return '<h1>The secret is out</h1><p class="tx">Look at the TV. If you play again, your new role will appear here.</p>';
 if(c)return show?`<div class="pap card"><h2>${c.imp?'You are the killer':'You are innocent'}</h2><p>${c.imp?'You did it. Don’t get caught.':'One of the others did it. Find them.'}</p><dl><dt>You were</dt><dd>${E(c.room)}</dd><dt>You had</dt><dd>${E(c.item)}</dd><dt>What happened there</dt><dd>${E(c.odd)}</dd><dt>${c.imp?'Your excuse':'The real reason'}</dt><dd>${E(c.why)}</dd><dt>${c.imp?'Your trick':'Only you know'}</dt><dd>${E(c.s)}</dd></dl></div><button class="go" data-a="show">Hide my role</button>`:`<h1>${E(me.name)}, your secret role is ready</h1><p class="tx">${local()?'This phone also runs the main screen. Stop sharing it to the TV before you look.':'Make sure nobody can see your phone.'}</p><button class="go" data-a="show">Show my role</button>`;
 if(got.on)return '<h1>A game is already going</h1><p class="tx">You’ll join by yourself when the next one starts. If you were already playing, tap Leave and type the same name to get your role back.</p>';
 if(local()&&!got.in.includes(myId))return '<h1>Nearly there</h1><p class="tx">Go back to the main screen on this phone and you’ll be added. Then come back here for your role.</p>';
 if(got.in.includes(myId))return `<div class="big">${mask(me.m)}</div><h1>You’re in, ${E(me.name)}</h1><p class="tx">Your secret role will appear here when the game starts.</p>`;
 return got.full?'<h1>This game is full</h1><p class="tx">Fourteen people have already joined.</p>':'<h1>Joining…</h1>'};

// ---------- pages ----------
const sky=`<div class="sky"><svg viewBox="0 0 1200 420" preserveAspectRatio="xMaxYMax meet" aria-hidden="true"><circle cx="1010" cy="92" r="58" fill="#f7e6d0"/><path d="M560 400V190h110v-70l60-60 60 60v50h170V90l50-55 50 55v310z" fill="#1b0b22"/><path d="M545 195l70-50 70 50zM780 175l90-55 95 55z" fill="#120617"/><path d="M835 400v-70q30-36 60 0v70z" fill="#4a2856"/>${[[590,220],[630,220],[590,290],[630,290],[715,140],[715,220],[715,300],[810,210],[860,210],[910,210],[990,120],[990,210],[990,300]].map(([x,y],i)=>`<path d="M${x} ${y+44}v-32q14-16 28 0v32z" fill="${i%4==1?'#4a2856':'#ffb46b'}"/>`).join('')}<path d="M0 392q300-22 600 0t600-4v32H0z" fill="#1b0b22"/></svg><h1>Family murder mystery</h1></div>`;
const pickM=R(14);
const landing=()=>`<div class="home">${sky}<section class="pick">${ADMIN?`<form id="host"><h2>Admin screen</h2><p class="tx" style="font-size:19px">Share this screen to the TV and move the story along from here. It never shows who the killer is until the end, so you can play too.</p><button class="go">Open the main screen</button></form>`
 :`<form id="join">${hashCode_().length==5?'':'<label for="code">Game code<input id="code" class="code" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>'}<label for="name">Your name<input id="name" maxlength="16" autocomplete="off" ></label><fieldset class="animals"><legend>Pick your disguise</legend>${MASK.map((_,i)=>`<label><input type="radio" name="m" value="${i}" aria-label="Disguise ${i+1}" ${i==pickM?'checked':''}>${mask(i)}</label>`).join('')}</fieldset><p id="err" role="alert" style="margin:0">${E(note)}</p><button class="go">Get my secret role</button></form>`}</section></div>`;
const draw=()=>{if(!me){app.innerHTML=landing();return}
 const h=isHost(),S=G?.S,[k,...a]=S?S.st[S.i]:['lobby'],f=document.activeElement?.dataset,key=f?.a&&`[data-a="${f.a}"]${f.i!=null?`[data-i="${f.i}"]`:''}`;
 app.innerHTML=`<div class="play ${h?'master':'phone'}"><div><p class="warn" id="net" role="status" hidden></p><div class="row top"><span>${h&&S?E(CASES[S.c].t):'Family murder mystery'}</span><span class="sp"></span>${h?`<button data-a="voice">${voice?'Stop reading aloud':'Read aloud'}</button>`:''}<button data-a="leave">${h?'End game':'Leave'}</button></div></div><section class="st">${h?V[k](...a):player()}</section>${h?`<div class="row foot">${bar()}</div>`:'<div></div>'}</div>`;
 const t=$('#t');if(t){const l=Math.ceil((S.end-Date.now())/1000);t.textContent=l>0?l:'Time!'}if(key)$(key)?.focus({preventScroll:true});status()};
const A={begin,next(){const S=G.S;if(++S.i>=S.st.length)G.S=null;enter()},back(){G.S.i--;enter()},kick(i){G.gone.push(i);G.players=G.players.filter(p=>p.id!=i);save()},
 vote(i){const v=G.S.votes[G.S.st[G.S.i][1]],w=G.S.names.findIndex((_,j)=>v[j]==null);if(w>=0&&w!=i)v[w]=+i;beep(440);save()},unvote(i){delete G.S.votes[G.S.st[G.S.i][1]][i];save()},
 feel(i){const s=G.S.st[G.S.i][1];G.S.feel[s]=G.S.feel[s]==i?undefined:i;save()},
 show(){show=!show;if(show&&readGid!=got.gid){readGid=got.gid;ss('read',readGid);tell()}draw()},
 mine(){const a=document.createElement('a');a.href=link();a.target='_blank';a.rel='noopener';a.click()},
 async share(){const url=link();try{if(navigator.share)await navigator.share({title:'Family murder mystery',text:'Tap to get your secret role',url});else{await navigator.clipboard.writeText(url);$('#copied').textContent='Link copied'}}catch(e){if(e.name!='AbortError')$('#copied').textContent=url}},
 leave(_,b){if(Date.now()-sure<4000)return leave();sure=Date.now();b.textContent='Tap again'},voice(){voice=!voice;draw();say(speak())}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled)A[b.dataset.a](b.dataset.i,b)});
document.addEventListener('change',e=>{if(e.target.id=='case'){G.ci=+e.target.value;save()}});
document.addEventListener('submit',e=>{e.preventDefault();
 if(e.target.id=='host'){G={gid:'',rev:0,players:[],gone:[],seen:{},last:{},ci:-1,S:null};const code=newId(5);ls('code9',code);ls('boss',BOOT);me={role:'host',code};beep(523);return open()}
 const name=$('#name').value.trim(),m=+(document.querySelector('[name=m]:checked')?.value||0);const code=hashCode_().length==5?hashCode_():($('#code')?.value||'').toUpperCase().replace(/[^A-Z]/g,'');if(code.length!=5){$('#code').focus();return $('#err').textContent='The game code is five letters.'}if(!name){$('#name').focus();return $('#err').textContent='Type your name first.'}myId=newId(12);ss('id',myId);readGid=null;ss('read',null);note='';me={role:'play',name,m,code};open()});
addEventListener('hashchange',()=>{const c=hashCode_();if(isHost())return history.replaceState(null,'','#'+me.code);if(c!=me?.code){net?.close();net=null;me=got=null;keepMe(null);draw()}});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState=='hidden'){hid=Date.now();if(show){show=false;draw()}return}net?.wake(hid&&Date.now()-hid>4000);dialled=Date.now();awake();if(me&&net){if(isHost()){fromHere();send()}else tell()}});
// only one admin tab at a time: the newest takes over
const stepAside=()=>{net?.close();net=me=G=null;app.innerHTML='<section class="pick"><h1>The game is open in another tab</h1><p>You can close this one.</p></section>'};
addEventListener('storage',e=>{if(ADMIN&&e.key=='fmo-boss'&&me&&ls('boss')>BOOT)return stepAside();if(e.key=='fmo-here9'&&isHost())fromHere();if(e.key=='fmo-game9'&&local())readHere()});
// pick up where this phone left off
{const c=hashCode_();if(ADMIN)ls('boss',BOOT);if(me?.role=='play'&&c!=me.code)me=null;if(me?.role=='host'){G=ls('game9');if(!G)me=null}
 if(me)open();else draw()}
}
