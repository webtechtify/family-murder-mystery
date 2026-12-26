// admin.html runs the game and is shared to the TV. It never says who the killer is until the reveal.
// index.html is for players: their own secret role, notes on the suspects, and the voting buttons.
{
const $=s=>document.querySelector(s),app=$('#app'),E=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const ls=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem('fmo-'+k));v===null?localStorage.removeItem('fmo-'+k):localStorage.setItem('fmo-'+k,JSON.stringify(v))}catch{return null}};
const LET='ABCDEFGHJKMNPQRSTUVWXYZ',newId=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(b=>LET[b%LET.length]).join('');
// Goes up with every update. A page that hears from a newer one reloads itself once.
const VER=7,BOOT=Date.now(),update=v=>{try{if(!(v>VER)||typing()||sessionStorage.getItem('fmo-up')==v)return;sessionStorage.setItem('fmo-up',v);const u=new URL(location.href);u.searchParams.set('v',v);location.replace(u)}catch{}};
const MAX=14,MIN=3,ADMIN=document.body.dataset.role=='admin',ME=ADMIN?'admin':'me';
let myId=ls('id');   // admin and player pages keep separate notes, so one phone can do both
if(!myId){myId=newId(12);ls('id',myId)}
let me=ls(ME),G=null,net=null,online=0,heard=0,voice=false,ac,sure=0;
let act=ls('act')||{};   // this player's latest vote
let shown='',held=0,waiting=false,edit='',missed=false,tab='main',lie=ls('lie')||{},notes=ls('notes')||{};   // private to this phone
let got=null,rev=0,show=false,readGid=ls('read');   // a player's phone: the last message, and which game's card was read
const hashCode_=()=>location.hash.slice(1).toUpperCase().replace(/[^A-Z]/g,'').slice(0,5);

const beep=(...n)=>{try{ac??=new AudioContext;ac.resume();n.forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.2;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.2,t);g.gain.exponentialRampToValueAtTime(.001,t+.5);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.55)})}catch{}};
const say=t=>{try{speechSynthesis.cancel();if(!voice||!t)return;const u=new SpeechSynthesisUtterance(t);u.lang='en-GB';u.rate=.92;speechSynthesis.speak(u)}catch{}};
const awake=async()=>{try{if(me&&document.visibilityState=='visible')await navigator.wakeLock.request('screen')}catch{}};
const isHost=()=>me?.role=='host',on=id=>Date.now()-(G.seen[id]||0)<12000;

// ---------- master ----------
// Voting. Each round people vote or skip. More votes than skips: skippers must vote, then the reveal.
// Otherwise, including a tie, the story carries on. In the last round nobody can skip.
const LAST=2,round=()=>G.S&&G.S.st[G.S.i][0]=='vote'?G.S.st[G.S.i][1]:-1,must=()=>round()==LAST||G.S.force===round();
const ballot=()=>round()<0?null:{r:round(),must:must(),forced:G.S.force===round(),wait:tally().a.map((x,i)=>x==null||must()&&x<0?i:-1).filter(i=>i>=0),names:G.S.names,ms:G.S.ms};
const tally=()=>{const v=G.S.votes[round()],a=G.S.ids.map((_,s)=>v[s]);return {a,yes:a.filter(x=>x>=0).length,skip:a.filter(x=>x===-1).length,wait:a.filter(x=>x==null||must()&&x<0).length}};
const cast=(s,x)=>{const r=round(),v=G.S.votes[r];if(r<0||!Number.isInteger(x)||x==s||x>=G.S.names.length||x<-1||x==-1&&must()||v[s]===x)return false;v[s]=x;const t=tally();if(!t.wait&&!must()&&t.yes>t.skip&&t.skip)G.S.force=r;return true};
// Phones only get what the story has reached: the role, then the odd thing found where you were,
// then what only you know. Nothing later is sent early.
const been=(k,a)=>G.S.st.slice(0,G.S.i+1).some(x=>x[0]==k&&(a==null||x[1]==a));
const cards=()=>G.S?Object.fromEntries(G.S.ids.map((id,s)=>{if(!been('cards'))return [id,{self:s,wait:true}];
 const k=G.S.z.card[s],o=ODD[G.S.odd[s]],imp=s==G.S.z.K,c={imp,self:s,pick:G.S.votes[round()]?.[s]??null,room:k.room,item:k.item};
 if(been('odd',s))Object.assign(c,{odd:o[0].replace('{r}',k.room),q:o[1],...(imp?{lies:o[3]}:{why:o[2]})});
 if(been('know')||been('talk'))c.s=k.s.replace(/^Lie you could tell: “(.*)”$/,'$1');
 return [id,c]})):{};
const packet=()=>({ver:VER,boot:BOOT,pl:{names:G.players.map(p=>p.name),ms:G.players.map(p=>p.m)},rev:G.rev,gid:G.gid,in:G.players.map(p=>p.id),full:G.players.length>=MAX,on:!!G.S,over:!!G.S&&['who','score'].includes(G.S.st[G.S.i][0]),v:ballot(),now:G.S?G.S.st[G.S.i]:null,clues:G.S?seen():[],sus:G.S?{names:G.S.names,ms:G.S.ms,tags:G.S.z.T.map(t=>TAG.map((x,i)=>x[t[i]])),victim:CASES[G.S.c].v}:null,c:cards()});
const send=()=>net?.send(packet());
const save=()=>{G.rev=Math.max((G.rev||0)+1,Date.now());ls('save',G);send();draw()};
const fromPlayer=m=>{if(!m||typeof m.id!='string'||m.n<=(G.last[m.id]||0))return;if(!G.S)update(m.ver);G.last[m.id]=m.n;if(m.rev<G.rev)setTimeout(send);const was=on(m.id);G.seen[m.id]=Date.now();let ch=!was;
 if(!G.players.some(x=>x.id==m.id)&&!G.S&&!G.gone.includes(m.id)&&G.players.length<MAX){const base=String(m.name||'').trim().slice(0,16)||'Player';let nm=base,i=2;while(G.players.some(x=>x.name.toLowerCase()==nm.toLowerCase()))nm=base+' '+i++;
  let k=(m.m|0)%14;while(G.players.some(x=>x.m==k))k=(k+1)%14;G.players.push({id:m.id,name:nm,m:k});ch=true;beep(523,659)}
 const s=G.S?G.S.ids.indexOf(m.id):-1;if(s>=0&&m.read==G.gid&&!G.S.read[s])G.S.read[s]=ch=true;
 if(s>=0&&m.act?.gid==G.gid&&m.act.r===round()&&cast(s,m.act.v))ch=true;
 if(ch)save()};
const begin=()=>{const ps=G.players,names=ps.map(p=>p.name),c=G.ci<0?R(CASES.length):G.ci,z=make(names,c);G.gid=newId(8);G.S={c,z,names,ids:ps.map(p=>p.id),ms:ps.map(p=>p.m),odd:shuf([...ODD.keys()]).slice(0,ps.length),st:story(names,z),i:0,end:0,read:{},votes:[{},{},{}],force:null,final:null,from:0,at:null,feel:{}};enter()};
const enter=()=>{const S=G.S;if(S){const k=S.st[S.i][0];S.end=Date.now()+({ask:30,duel:60}[k]||120)*1000;k=='scene'?beep(147,139,131):k=='clue'||k=='odd'||k=='duel'?beep(392,311):k=='drum'?beep(196,185,175,165):k=='who'?beep(523,392,311,196):0}save();scrollTo(0,0);$('[data-a=next]')?.focus({preventScroll:true});say(speak())};
const caught=()=>{const v=Object.values(G.S.votes[G.S.final??LAST]),n=G.S.ids.map((_,s)=>v.filter(x=>x===s).length);return n.every((x,s)=>s==G.S.z.K||x<n[G.S.z.K])};
const scores=()=>{const S=G.S,K=S.z.K,f=S.final??LAST,b=S.votes[f],c=caught();return S.names.map((n,s)=>[n,s==K?S.ids.filter((_,i)=>i!=K&&b[i]!==K).length:(b[s]===K?3-f:0)+(c?1:0),S.names[b[s]]]).sort((x,y)=>y[1]-x[1])};

// ---------- connection ----------
let n=0;const local=()=>!ADMIN&&me&&ls('code')==me.code&&!!ls('save');   // the admin page is on this same phone
const fromHere=()=>{const m=ls('post');if(m&&G){ls('post',null);fromPlayer(m)}};
const readHere=()=>{const g=ls('save');if(!g)return;G=g;const p=packet();G=null;online=1;receive(p)};
const watching=()=>me?.role=='watch';   // looking at the suspects before joining
const tell=()=>{if(watching()){if(local())readHere();return}const m={ver:VER,id:myId,n:n=Math.max(n+1,Date.now()),name:me.name,m:me.m,read:readGid,act,rev};if(local()){ls('post',m);readHere()}else net?.send(m)};
const typing=()=>document.activeElement?.tagName=='TEXTAREA';
const receive=m=>{if(!m||typeof m.rev!='number')return;heard=Date.now();update(m.ver);
 // two admin pages open? follow the one opened last
 const nb=m.boot||0,ob=got?.boot||0;if(!local()){if(nb<ob)return;if(nb>ob)rev=0}
 if(m.rev<rev)return status();const fresh=m.rev>rev,old=got,g=got?.gid;rev=m.rev;got=m;if(g!=m.gid||(old?.v?.r??-1)!=(m.v?.r??-1)||(old?.v?.forced)!=(m.v?.forced)){show=false;tab='main';edit='';document.activeElement?.blur?.()}
 if(lie.gid!=m.gid)lie={gid:m.gid,ex:null,ev:null,who:null,exOwn:'',evOwn:''};if(notes.gid!=m.gid)notes={gid:m.gid,m:{}};
 if(fresh)typing()?missed=true:draw();status()};
const open=async()=>{if(!watching())ls(ME,me);rev=0;got=null;heard=Date.now();history.replaceState(null,'','#'+me.code);draw();awake();
 if(local()){net={send(){},wake(){},close(){}};online=1;return tell()}
 try{net=await connect(me.code,isHost(),m=>isHost()?G&&fromPlayer(m):me&&receive(m),k=>{online=k;if(k&&me)isHost()?send():tell();status()})}catch{app.innerHTML='<section class="pick"><h1>This page needs a secure link</h1><p>Open it from the https:// address on GitHub.</p></section>'}};
const leave=()=>{const h=isHost();net?.close();net=null;if(h){ls('save',null);G=null}me=got=null;ls(ME,null);say('');if(h)history.replaceState(null,'',location.pathname);draw()};
let dialled=0,hid=0,live='';setInterval(()=>{if(!me||!net)return;if(isHost()){const l=G.players.map(p=>on(p.id)).join();if(l!=live){live=l;draw()}fromHere();send()}else{tell();
  if(!local()&&Date.now()-Math.max(heard,dialled)>9000){dialled=Date.now();net.wake(true)}}
 if((waiting||missed)&&!typing()&&!held){waiting=missed=false;draw()}
 status()},3000);
setInterval(()=>{const e=$('#t');if(!e||!G?.S)return;const l=Math.max(0,Math.ceil((G.S.end-Date.now())/1000)),t=l?String(l):'Time!';if(e.textContent!=t){e.textContent=t;if(!l)beep(300,220)}},250);
const status=()=>{const e=$('#net');if(!e)return;const bad=!online?'Connecting…':!isHost()&&Date.now()-heard>10000?(got?'Can’t reach the main screen. Your card still works.':'Looking for the game. Check the main screen is open.'):'';e.textContent=bad;e.hidden=!bad};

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
line:()=>`<h1>The suspects</h1>${line()}<p class="tx">The murderer left traces behind. You can check these details on your phone under “Suspects”.</p>`,
cards:()=>`<h1>Check your phones</h1><p class="tx">Your phone shows whether you are innocent or the killer. Don’t let anyone see it.</p>${row(G.S.read)}`,
state:()=>`<h1>Where were you all?</h1><p class="tx">Go round the room. Say where you were and what you had with you. Every room had just one person in it.</p><p class="tx">The killer is allowed to lie.</p>`,
clue:(i)=>pap('Clue '+(i+1),G.S.z.cl[i]),
scene:i=>`<h1>Meanwhile…</h1><p class="tx tell">${E(CASES[G.S.c].s[i])}</p>`,
duel:(a,b,t)=>`<h1>${E(G.S.names[a])} and ${E(G.S.names[b])}, stand up</h1><div class="face">${mask(G.S.ms[a])}<p class="tm" id="t"></p>${mask(G.S.ms[b])}</div><p class="tx">${E(t)}</p>`,
odd:s=>pap('Something doesn’t add up',oddText(s)),
ask:s=>`<div class="hot"><div class="big">${mask(G.S.ms[s])}</div><div><h1>${E(G.S.names[s])}, ${E(ODD[G.S.odd[s]][1])}</h1><p class="tx">Talk your way out of it.</p></div></div><p class="tm" id="t"></p><div class="two">${[['ok','Convincing'],['no','Fishy']].map(([k,t])=>`<button data-a="feel" data-i="${k}" class="${G.S.feel[s]==k?'on':''}" aria-pressed="${G.S.feel[s]==k}">${t}</button>`).join('')}</div>`,
know:()=>`<h1>You’ve all remembered something</h1><p class="tx">Check your phones. Share it, or keep it quiet for now. If you’re the killer, make something up.</p>${row()}`,
talk:()=>`<h1>Time to argue</h1><p class="tx">Share what only you know. One of you has the evidence that settles it, and one of you is making it up.</p><p class="tm" id="t"></p>`,
vote:r=>{const S=G.S,t=tally(),N=S.names;
 if(S.at!=null)return `<h1>${E(N[S.at])}, who did it?</h1><div class="choice">${N.map((p,i)=>i==S.at?'':`<button data-a="castFor" data-i="${i}">${mask(S.ms[i])}<span>${E(p)}</span></button>`).join('')}${must()?'':'<button data-a="castFor" data-i="-1">Skip, keep playing</button>'}</div><button class="tiny" data-a="castFor" data-i="x">Cancel</button>`;
 const late=t.a.map((x,i)=>x==null||must()&&x<0?N[i]:'').filter(Boolean),people=late.length>1?late.slice(0,-1).join(', ')+' and '+late.at(-1):late[0];
 const head=S.force===r&&t.wait?'The majority has voted':must()?(t.wait?'Final vote':'All votes are in'):t.wait?'Vote or keep playing?':t.yes>t.skip?'Everyone has voted':'The story goes on';
 const info=S.force===r&&t.wait?`${people}, you skipped, but now you have to vote.`:t.wait?`Choose on your phone. Waiting for ${people}.`:must()||t.yes>t.skip?'Time to find out who did it.':`${t.yes} voted, ${t.skip} skipped. ${t.yes==t.skip?'It’s a tie, so you':'You'} keep playing.`;
 return `<h1>${head}</h1><p class="tx">${E(info)}</p>${row(t.a.map((x,i)=>!late.includes(N[i])),i=>`<small>${late.includes(N[i])?'Waiting':t.a[i]<0?'Skipped':'Voted'}</small>${late.includes(N[i])?`<button class="tiny" data-a="voteHere" data-i="${i}">Vote here</button>`:''}`)}${log()}`},
drum:()=>`<h1>The murderer is…</h1><p class="tx">Take one last look around the room.</p>`,
who:()=>{const z=G.S.z,N=G.S.names,f=G.S.feel[z.K];return `<div class="hot"><div class="big">${mask(G.S.ms[z.K])}</div><div><h1>${E(N[z.K])} did it, ${caught()?'and got caught!':'and got away with it!'}</h1><p class="tx">${cap(z.room)}, with ${E(z.item)}. ${E(z.mot)}${f?` You all thought their excuse was ${f=='ok'?'convincing':'fishy'}.`:''}</p><p class="tx" style="margin-top:.6em">${E(N[z.key])} had the evidence that settled it: “${E(z.proof)}” That ruled out ${E(N[z.d])}.</p></div></div>`},
score:()=>`<h1>${caught()?'The family wins':E(G.S.names[G.S.z.K])+' fooled you'}</h1><div class="rk">${scores().map(r=>`<div><span>${E(r[0])} <small>${r[2]?'accused '+E(r[2]):'didn’t vote'}</small></span><b>${r[1]}</b></div>`).join('')}</div>`};
const speak=()=>{if(!G?.S)return '';const S=G.S,[k,a]=S.st[S.i],C=CASES[S.c];return {intro:()=>C.t+'. '+C.i+' One of you did it.',line:()=>'Meet the suspects. '+S.names.join(', '),cards:()=>'Check your phones. Your secret role is ready.',state:()=>'Where were you all?',clue:()=>S.z.cl[a],scene:()=>'Meanwhile. '+C.s[a],duel:()=>S.names[a]+' and '+S.names[S.st[S.i][2]]+', stand up. '+S.st[S.i][3],odd:()=>oddText(a),ask:()=>S.names[a]+', '+ODD[S.odd[a]][1],know:()=>'You have all remembered something. Check your phones.',talk:()=>'Time to argue.',vote:()=>a==LAST?'Final vote. Choose on your phones.':'Vote on your phones, or skip to keep playing.',drum:()=>'The murderer is',who:()=>S.names[S.z.K]+' did it, '+(caught()?'and got caught!':'and got away with it!'),score:()=>''}[k]()};
const NEXT={intro:'Meet the suspects',line:'Send out the secret roles',cards:'Everyone’s ready',state:'First clue',clue:'Next',ask:'Next',scene:'Carry on',duel:'Next',know:'Carry on',talk:'Final vote',drum:'Unmask them',who:'See the scores',score:'Play again'};
const bar=()=>{if(!G.S){const l=G.players.length;return `<select id="case" aria-label="Choose a mystery"><option value="-1">Surprise mystery</option>${CASES.map((c,i)=>`<option value="${i}" ${i==G.ci?'selected':''}>${c.t}</option>`).join('')}</select><button class="go" data-a="begin" ${l<MIN?'disabled':''}>${l<MIN?`Need at least ${MIN} players`:'Start the mystery'}</button>`}
 const S=G.S,[k,a]=S.st[S.i],w=k=='cards'?S.ids.filter((_,s)=>!S.read[s]).length:k=='vote'?tally().wait:0,t=k=='vote'&&tally();
 return `${S.i?'<button data-a="back">Back</button>':''}<button class="go" data-a="next">${w&&k=='vote'?`Don’t wait (${w} to go)`:t?(must()||t.yes>t.skip?'Unmask the murderer':'Carry on playing'):w?`Skip waiting (${w} to go)`:k=='odd'?'Ask '+E(S.names[a]):NEXT[k]}</button>`};

// ---------- player's phone ----------
const names=a=>a.length>1?a.slice(0,-1).join(', ')+' and '+a.at(-1):a[0]||'';
const voted=c=>{const v=got.v,mine=act.gid==got.gid&&act.r===v.r?act.v:null,x=mine??(changing()?null:c.pick);return x!=null&&!(v.must&&x<0)?x:null};
const ballotHTML=c=>{const v=got.v,x=voted(c);
 if(x!=null){const w=(v.wait||[]).filter(i=>i!=c.self).map(i=>v.names[i]);return `<div class="big">${mask(v.ms[x<0?c.self:x])}</div><h1>${x<0?'You skipped':'You voted for '+E(v.names[x])}</h1><p class="tx">${w.length?`Waiting for ${E(names(w))}.`:'Everyone’s in. Look at the TV.'}</p><p class="tx">${x<0?'If most people vote, you’ll have to vote too.':'Your vote stays secret until the end.'}</p><button data-a="change">Change my mind</button>`}
 return `<h1>${v.forced?'You have to vote now':'Tap who did it'}</h1><p class="tx">${v.forced?'Most people have voted, so it’s time to choose.':v.must?'This is the final vote. Everyone has to choose.':'Vote now if you’re sure, or skip to hear more of the story.'}</p><div class="choice">${v.names.map((p,i)=>i==c.self?'':`<button data-a="pick" data-i="${i}">${mask(v.ms[i])}<span>${E(p)}${got.sus?`<small>${E(cap(got.sus.tags[i].join(', ')))}</small>`:''}</span></button>`).join('')}${v.must?'':'<button data-a="pick" data-i="-1" class="skip">Skip, keep playing</button>'}</div>`};
const changing=()=>act.change===got.gid+got.v.r;
// the killer builds a cover story; it never leaves this phone
const evidence=(c,X)=>[c.s,`I saw ${X} washing something off their hands.`,`I heard ${X} arguing with ${got.sus.victim}.`,`${X} asked me to keep quiet about where they were.`];
const blame=c=>lie.who!=null&&lie.who!=c.self?got.sus.names[lie.who]:null;
// one choice at a time: the options fold away once the killer has picked
const pickOne=(k,title,html,said,done)=>lie[k]==null||edit==k||done&&!lie[k+'Own'].trim()?`<div class="build"><h2>${title}</h2>${html}${done?'<button class="go" data-a="done" data-i="'+k+'">Done</button>':''}</div>`:`<div class="pap card said"><dl><dt>${title}</dt><dd>${said}</dd></dl><button class="tiny" data-a="edit" data-i="${k}">Change</button></div>`;
const opts=(k,list,label)=>{const own=lie[k]==list.length;return `<div class="choice lies">${[...list,'I’ll make up my own'].map((t,i)=>`<button data-a="lie" data-i="${k}:${i}" class="${lie[k]==i?'on':''}" aria-pressed="${lie[k]==i}">${E(t)}</button>`).join('')}</div>${own?`<label for="${k}Own">${label}<textarea id="${k}Own" rows="2" maxlength="200">${E(lie[k+'Own'])}</textarea></label>`:''}`};
const line_=(k,list)=>`“${E(lie[k]<list.length?list[lie[k]]:lie[k+'Own'])}”`;
const killer=c=>{const h=[];const B=blame(c);
 if(c.s){h.push(pickOne('who','Who will you blame?',`<div class="choice lies">${got.sus.names.map((p,i)=>i==c.self?'':`<button data-a="lie" data-i="who:${i}" class="${lie.who==i?'on':''}" aria-pressed="${lie.who==i}">${mask(got.sus.ms[i])}<span>${E(p)}</span></button>`).join('')}</div>`,E(B)));
  if(B){const L=evidence(c,B);h.push(pickOne('ev','What will you say you know?',opts('ev',L,'Your fake evidence'),line_('ev',L),lie.ev==L.length))}}
 if(c.odd)h.push(pickOne('ex',`Your excuse when the TV asks “${E(c.q)}”`,opts('ex',c.lies,'Your excuse'),line_('ex',c.lies),lie.ex==c.lies.length));
 const todo=h.filter(x=>x.startsWith('<div class="build')),set=h.filter(x=>!todo.includes(x));
 return `${todo.join('')}<div class="pap card"><h2>You are the killer</h2><p>Don’t tell anyone. Your job is to lie.</p><dl><dt>You were</dt><dd>${E(c.room)}</dd><dt>You had</dt><dd>${E(c.item)}</dd>${c.odd?`<dt>What happened there</dt><dd>${E(c.odd)}</dd>`:''}</dl><p class="tip">Be honest about where you were and what you had, because the TV can give that away.${c.odd?' Lie about everything else.':''}</p></div>${set.join('')}`};
const innocent=c=>`<div class="pap card"><h2>You are innocent</h2><p>One of the others did it. Find them.</p><dl>${c.s?`<dt>Only you know</dt><dd>${E(c.s)}</dd>`:''}<dt>You were</dt><dd>${E(c.room)}</dd><dt>You had</dt><dd>${E(c.item)}</dd>${c.odd?`<dt>What happened there</dt><dd>${E(c.odd)}</dd><dt>The real reason</dt><dd>${E(c.why)}</dd>`:''}</dl></div>`;
// what to do right now. Everyone sees the same kind of message, so it gives nothing away
const prompt=c=>{const [k,a,b]=got.now||[],N=got.sus?.names||[],mine=a===c.self||b===c.self;
 return {cards:['Your secret role is ready','Make sure nobody can see your phone.'],state:['Where were you?','Take turns to say where you were and what you had. It’s on your card.'],
 clue:['A new clue','Read it on the TV. You can check it again under “Clues”.'],scene:['Meanwhile…','Look at the TV.'],
 odd:mine?['This one’s about you','There’s something new on your card. Read it before you’re asked.']:[`Something’s up with ${N[a]}`,'Look at the TV, and get ready to hear their excuse.'],
 ask:mine?['Talk your way out of it','Your card can help you.']:[`Listen to ${N[a]}`,'Do you believe them?'],
 duel:mine?['Stand up!',`Say why it was ${N[a===c.self?b:a]}, not you.`]:[`${N[a]} against ${N[b]}`,'Who do you believe?'],
 know:['You remember something','There’s something new on your card.'],talk:['Time to argue','Tell everyone what’s on your card. The final vote is next.'],drum:['The murderer is…','Look at the TV.']}[k]||['Your secret role','Make sure nobody can see your phone.']};
const clues=()=>`<h1>Clues so far</h1>${got?.clues?.length?`<ol class="log">${got.clues.map((c,i)=>`<li><b>${i+1}</b>${E(c)}</li>`).join('')}</ol>`:'<p class="tx">Clues from the TV are saved here as the story goes on.</p>'}`;
// what everyone looked like that night, with private notes
const MARK=['No notes','Suspicious','Cleared'],suspects=c=>{const L=got?.sus||got?.pl;
 if(!L)return `<h1>The suspects</h1><p class="tx">${got?'Catching up with the TV…':'Looking for the game…'}</p>`;
 if(!got.sus)return `<h1>The suspects</h1><p class="tx">${L.names.length?'What they were wearing and drinking appears here when the mystery starts.':'Nobody has joined yet.'}</p><div class="list">${L.names.map((p,i)=>`<div class="who">${mask(L.ms[i])}<b>${E(p)}</b></div>`).join('')}</div>`;
 return `<h1>The suspects</h1><p class="tx">Tap someone to mark them. Only you can see your notes.</p><div class="list">${got.sus.names.map((p,i)=>{const k=notes.m[i]|0;return `<button data-a="mark" data-i="${i}" class="k${i==c?.self?0:k}" ${i==c?.self?'disabled':''}>${mask(got.sus.ms[i])}<span><b>${E(p)}${i==c?.self?' (you)':''}</b>${got.sus.tags[i].map(t=>E(cap(t))).join('<br>')}</span><em>${i==c?.self?'':MARK[k]}</em></button>`}).join('')}</div>`};
const voting=()=>!!(got?.v&&got.c?.[myId]&&!got.over);
const tabs=()=>watching()||voting()?'':`<div class="tabs" role="tablist">${[['main','My role'],['sus','Suspects'],['clues','Clues']].map(([k,t])=>`<button role="tab" data-a="tab" data-i="${k}" aria-selected="${tab==k}">${t}</button>`).join('')}</div>`;
const SEE='<button data-a="tab" data-i="sus">See the suspects</button>';
// if the main screen is on an older version it doesn't send the lie choices, so show the plain card
const basic=c=>`<div class="pap card"><h2>You are the killer</h2><p>Don’t tell anyone. Your job is to lie.</p><dl><dt>You were</dt><dd>${E(c.room)}, with ${E(c.item)}</dd><dt>What happened there</dt><dd>${E(c.odd)}</dd><dt>Your excuse</dt><dd>Make one up, and blame someone else.</dd></dl></div>`;
const player=()=>{const c=got?.c?.[myId];
 if(watching())return suspects()+'<button class="go" data-a="join">Back to joining</button>';
 if(voting())return ballotHTML(c);
 if(tab=='sus')return suspects(c);
 if(tab=='clues')return clues();
 if(!got)return '<h1>Joining…</h1>';
 if(c&&got.over)return '<h1>The secret is out</h1><p class="tx">Look at the TV. If you play again, your new role will appear here.</p>';
 if(c?.wait)return `<div class="big">${mask(me.m)}</div><h1>The story is starting</h1><p class="tx">Look at the TV. Your secret role is coming up.</p>${SEE}`;
 if(c){const [h,t]=got.now?prompt(c):prompt({}),warn=local()?'This phone also runs the main screen. Stop sharing it to the TV before you look.':'';
  return `<h1 class="now">${E(h)}</h1><p class="tx">${E(show?t:warn||t)}</p>`+(show?(c.imp?got.sus&&got.now?killer(c):basic(c):innocent(c))+'<button class="go" data-a="show">Hide my role</button>':`<button class="go" data-a="show">Show my role</button>${SEE}`)}
 if(got.on)return '<h1>A game is already going</h1><p class="tx">You can join when the next one starts.</p>';
 if(local()&&!got.in.includes(myId))return '<h1>Nearly there</h1><p class="tx">Go back to the main screen on this phone and you’ll be added. Then come back here for your role.</p>';
 if(got.in.includes(myId))return `<div class="big">${mask(me.m)}</div><h1>You’re in, ${E(me.name)}</h1><p class="tx">Your secret role will appear here when the game starts.</p>${SEE}`;
 return got.full?'<h1>This game is full</h1><p class="tx">Fourteen people have already joined.</p>':'<h1>Joining…</h1>'};

// ---------- pages ----------
const sky=`<div class="sky"><svg viewBox="0 0 1200 420" preserveAspectRatio="xMaxYMax meet" aria-hidden="true"><circle cx="1010" cy="92" r="58" fill="#f7e6d0"/><path d="M560 400V190h110v-70l60-60 60 60v50h170V90l50-55 50 55v310z" fill="#1b0b22"/><path d="M545 195l70-50 70 50zM780 175l90-55 95 55z" fill="#120617"/><path d="M835 400v-70q30-36 60 0v70z" fill="#4a2856"/>${[[590,220],[630,220],[590,290],[630,290],[715,140],[715,220],[715,300],[810,210],[860,210],[910,210],[990,120],[990,210],[990,300]].map(([x,y],i)=>`<path d="M${x} ${y+44}v-32q14-16 28 0v32z" fill="${i%4==1?'#4a2856':'#ffb46b'}"/>`).join('')}<path d="M0 392q300-22 600 0t600-4v32H0z" fill="#1b0b22"/></svg><h1>Family murder mystery</h1></div>`;
const landing=()=>`<div class="home">${sky}<section class="pick">${ADMIN?`<form id="host"><h2>Admin screen</h2><p class="tx" style="font-size:19px">Share this screen to the TV and move the story along from here. It never shows who the killer is until the end, so you can play too.</p><button class="go">Open the main screen</button></form>`
 :`<form id="join">${hashCode_().length==5?'':'<label for="code">Game code<input id="code" class="code" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>'}<label for="name">Your name<input id="name" maxlength="16" autocomplete="off" value="${E(ls('name')||'')}"></label><fieldset class="animals"><legend>Pick your disguise</legend>${MASK.map((_,i)=>`<label><input type="radio" name="m" value="${i}" aria-label="Disguise ${i+1}" ${i==(ls('m')??0)?'checked':''}>${mask(i)}</label>`).join('')}</fieldset><p id="err" role="alert" style="margin:0"></p><button class="go">Get my secret role</button><button type="button" data-a="peek">See the suspects</button></form>`}</section></div>`;
const draw=()=>{if(me&&Date.now()-held<1500){waiting=true;return}if(!me){shown='';app.innerHTML=landing();return}
 const h=isHost(),S=G?.S,[k,...a]=S?S.st[S.i]:['lobby'],f=document.activeElement?.dataset,key=f?.a&&`[data-a="${f.a}"]${f.i!=null?`[data-i="${f.i}"]`:''}`;
 const html=`<div class="play ${h?'master':'phone'}"><div><p class="warn" id="net" role="status" hidden></p><div class="row top"><span>${h&&S?E(CASES[S.c].t):'Family murder mystery'}</span><span class="sp"></span>${h?`<button data-a="voice">${voice?'Stop reading aloud':'Read aloud'}</button><button data-a="full">Full screen</button>`:''}${watching()?'':`<button data-a="leave">${h?'End game':'Leave'}</button>`}</div>${h?'':tabs()}</div><section class="st">${h?V[k](...a):player()}</section>${h?`<div class="row foot">${bar()}</div>`:'<div></div>'}</div>`;
 if(html==shown&&$('.play'))return status();shown=html;app.innerHTML=html;
 const t=$('#t');if(t){const l=Math.ceil((S.end-Date.now())/1000);t.textContent=l>0?l:'Time!'}if(key)$(key)?.focus({preventScroll:true});status()};
const A={begin,here(){location.reload()},join(){net?.close();net=null;me=got=null;draw()},
 peek(){const nm=$('#name').value.trim(),code=hashCode_().length==5?hashCode_():($('#code')?.value||'').toUpperCase().replace(/[^A-Z]/g,'');if(nm)ls('name',nm);ls('m',+(document.querySelector('[name=m]:checked')?.value||0));if(code.length!=5){$('#code').focus();return $('#err').textContent='Type the game code first.'}me={role:'watch',code};open()},tab(i){tab=i;show=false;draw();scrollTo(0,0)},
 lie(i){const [k,v]=i.split(':');lie[k]=+v;edit=lie[k]==(k=='ex'?3:k=='ev'?4:-1)?k:'';ls('lie',lie);draw();if(edit)$('#'+k+'Own')?.focus()},edit(i){edit=i;draw()},done(i){edit='';if(!lie[i+'Own'].trim())lie[i]=null;ls('lie',lie);draw()},mark(i){notes.m[i]=((notes.m[i]|0)+1)%3;ls('notes',notes);draw()},
 next(){const S=G.S,r=round();S.at=null;if(r>=0){const t=tally(),reveal=()=>{S.final=r;S.from=S.i;S.i=S.st.findIndex(x=>x[0]=='drum');enter()};
  if(must()||!t.wait&&t.yes>t.skip)return reveal();
  if(t.yes>t.skip){S.force=r;return save()}}
 if(++S.i>=S.st.length)G.S=null;enter()},
 back(){const S=G.S;S.at=null;S.i=S.st[S.i][0]=='drum'?S.from:S.i-1;enter()},
 voteHere(i){G.S.at=+i;save()},castFor(i){const s=G.S.at;G.S.at=null;if(i!='x'&&cast(s,+i))beep(440);save()},
 pick(i){if(!got?.v)return;act={gid:got.gid,r:got.v.r,v:+i};ls('act',act);tell();draw()},change(){if(!got?.v)return;act={change:got.gid+got.v.r};ls('act',act);draw()},
 full(){try{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{})}catch{}},kick(i){G.gone.push(i);G.players=G.players.filter(p=>p.id!=i);save()},
 feel(i){const s=G.S.st[G.S.i][1];G.S.feel[s]=G.S.feel[s]==i?undefined:i;save()},
 show(){show=!show;if(show&&readGid!=got.gid){readGid=got.gid;ls('read',readGid);tell()}draw()},
 mine(){const a=document.createElement('a');a.href=link();a.target='_blank';a.rel='noopener';a.click()},
 async share(){const url=link();try{if(navigator.share)await navigator.share({title:'Family murder mystery',text:'Tap to get your secret role',url});else{await navigator.clipboard.writeText(url);$('#copied').textContent='Link copied'}}catch(e){if(e.name!='AbortError')$('#copied').textContent=url}},
 leave(_,b){if(Date.now()-sure<4000)return leave();sure=Date.now();b.textContent='Tap again';shown=''},voice(){voice=!voice;draw();say(speak())}};
// never swap a button out from under a finger: hold the redraw until it lifts
document.addEventListener('pointerdown',()=>{held=Date.now()},true);
for(const k of ['pointerup','pointercancel'])document.addEventListener(k,()=>{held=0;setTimeout(()=>{if(waiting&&!typing()){waiting=false;draw()}},60)},true);
document.addEventListener('click',e=>{held=0;const b=e.target.closest('[data-a]');if(b&&!b.disabled)A[b.dataset.a](b.dataset.i,b)});
document.addEventListener('change',e=>{if(e.target.id=='case'){G.ci=+e.target.value;save()}});
document.addEventListener('input',e=>{const k=e.target.id;if(k=='exOwn'||k=='evOwn'){lie[k]=e.target.value;ls('lie',lie)}});
document.addEventListener('focusout',e=>{if(e.target.tagName=='TEXTAREA')setTimeout(()=>{if(me&&missed&&!typing()){missed=false;draw()}},250)});
document.addEventListener('submit',e=>{e.preventDefault();
 if(e.target.id=='host'){G={gid:'',rev:0,players:[],gone:[],seen:{},last:{},ci:-1,S:null};let code=ls('code');if(!code){code=newId(5);ls('code',code)}me={role:'host',code};beep(523);return open()}
 const name=$('#name').value.trim(),m=+(document.querySelector('[name=m]:checked')?.value||0);const code=hashCode_().length==5?hashCode_():($('#code')?.value||'').toUpperCase().replace(/[^A-Z]/g,'');if(code.length!=5){$('#code').focus();return $('#err').textContent='The game code is five letters.'}if(!name){$('#name').focus();return $('#err').textContent='Type your name first.'}ls('name',name);ls('m',m);me={role:'play',name,m,code};open()});
addEventListener('hashchange',()=>{const c=hashCode_();if(isHost())return history.replaceState(null,'','#'+me.code);if(c!=me?.code){net?.close();net=null;me=got=null;ls(ME,null);draw()}});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState=='hidden'){hid=Date.now();if(show){show=false;draw()}return}net?.wake(hid&&Date.now()-hid>4000);dialled=Date.now();awake();if(me&&net){if(isHost()){fromHere();send()}else tell()}});
// only one admin tab at a time: the newest takes over and the others step aside
const claim=()=>{if(ADMIN)ls('boss',BOOT)};
const stepAside=()=>{net?.close();net=me=G=null;app.innerHTML='<section class="pick"><h1>The game is open in another tab</h1><p>You can close this one.</p><button class="go" data-a="here">Use this tab instead</button></section>'};
// between games the admin page checks for a new version; players' phones then follow it
const fresh=()=>{if(ADMIN&&!G?.S&&document.visibilityState=='visible')fetch('app.js?now='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.text():'').then(t=>update(+(t.match(/VER=(\d+)/)||[])[1])).catch(()=>{})};
setInterval(fresh,60000);
addEventListener('storage',e=>{if(ADMIN&&e.key=='fmo-boss'&&me&&ls('boss')>BOOT)return stepAside();if(e.key=='fmo-post'&&isHost())fromHere();if(e.key=='fmo-save'&&local())readHere()});
// pick up where this phone left off
{const c=hashCode_();if(me?.role=='play'&&c!=me.code)me=null;claim();if(me?.role=='host'){G=ls('save')??ls('game');if(!G)me=null;else if(G.S&&!('force' in G.S))G.S=null}
 if(me)open();else draw();fresh()}
}
