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
// The characters people pick from when they join: a name and a picture.
const CHARS=[
['Egg',`<svg class="fruit" viewBox="0 0 220 220" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><path d="M110 14c46 0 76 92 76 128 0 42-34 68-76 68s-76-26-76-68c0-36 30-128 76-128z" fill="#c67a4a"/><path d="M110 14c46 0 76 92 76 128 0 42-34 68-76 68 60-30 50-150 0-196z" fill="#a65f34"/><path d="M58 116q8-34 24-54" fill="none" stroke="#eab48e" stroke-width="10" stroke-linecap="round"/>${face(106,130,'#260b2c')}</svg>`],
['Bright spark',`<svg class="fruit" viewBox="0 0 220 220" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><path d="M82 160h56v36q0 14-14 14H96q-14 0-14-14z" fill="#b9c3cc"/><path d="M116 160h22v36q0 14-14 14h-8z" fill="#8d99a5"/><path d="M80 178h60" stroke="#6d7884" stroke-width="6" stroke-linecap="round"/><path d="M110 10c42 0 72 30 72 70 0 38-30 48-36 82H74C68 128 38 118 38 80c0-40 30-70 72-70z" fill="#ffd84d"/><path d="M110 10c42 0 72 30 72 70 0 38-30 48-36 82h-26c30-50 32-116-10-152z" fill="#f0b52a"/><path d="M58 78q2-28 26-42" fill="none" stroke="#fff3c4" stroke-width="10" stroke-linecap="round"/>${face(108,92,'#260b2c',1)}</svg>`],
['Cuppa',`<svg class="fruit" viewBox="0 0 220 220" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><path d="M158 92h16q36 0 36 38t-40 40h-14" fill="none" stroke="#c9e4e2" stroke-width="16"/><path d="M22 66h146v96q0 46-46 46H68q-46 0-46-46z" fill="#fff"/><path d="M128 66h40v96q0 46-46 46h-18q24-14 24-52z" fill="#c9e4e2"/><ellipse cx="95" cy="66" rx="73" ry="17" fill="#fff"/><ellipse cx="95" cy="67" rx="62" ry="11" fill="#a85a2a"/><path d="M70 42q-12-12 0-22t0-18M112 42q-12-12 0-22t0-18" fill="none" stroke="#fff3e8" stroke-width="8" stroke-linecap="round"/>${face(88,126,'#260b2c')}</svg>`],
['Pint',`<svg class="fruit" viewBox="0 0 220 220" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><path d="M46 44h128l-14 156q-1 10-11 10H71q-10 0-11-10z" fill="#f5a623"/><path d="M134 44h40l-14 156q-1 10-11 10h-29z" fill="#d98512"/><path d="M66 92l7 84" stroke="#ffd98a" stroke-width="9" stroke-linecap="round"/><path d="M38 58q-8-26 18-30 8-24 34-16 20-16 40 0 28-8 34 16 26 6 18 30-4 14-20 10-8 24-24 14-6-10-14-12-10 10-24 0-10 8-24 0-32 8-38-12z" fill="#fff3e8"/>${face(110,128,'#260b2c',1)}</svg>`],
['Robot',`<svg class="fruit" viewBox="0 0 220 220" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><path d="M110 34V14" stroke="#6d7884" stroke-width="8"/><circle cx="110" cy="13" r="11" fill="#ff5d5d"/><path d="M26 92h18v44H26zM176 92h18v44h-18z" fill="#6d7884"/><rect x="40" y="34" width="140" height="128" rx="24" fill="#aebccb"/><path d="M144 34h12q24 0 24 24v80q0 24-24 24h-22q14-60 10-128z" fill="#8797a8"/><rect x="58" y="62" width="104" height="70" rx="16" fill="#e8fbff"/><path d="M74 162h72l12 48H62z" fill="#8797a8"/><circle cx="96" cy="186" r="7" fill="#ffd84d"/><circle cx="122" cy="186" r="7" fill="#ff5d5d"/>${face(110,86,'#260b2c')}</svg>`],
['Ghost',`<svg class="fruit" viewBox="0 0 220 220" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><path d="M110 14c50 0 78 38 78 90v106l-26-20-26 20-26-20-26 20-26-20-26 20V104c0-52 28-90 78-90z" fill="#dfe6ff"/><path d="M110 14c50 0 78 38 78 90v106l-26-20-14 11c14-70 6-160-38-187z" fill="#b6c2f0"/><path d="M50 104q2-36 24-54" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"/>${face(106,98,'#260b2c')}</svg>`],
['Alien',`<svg class="fruit" viewBox="0 0 220 220" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><path d="M78 40L58 12M142 40l20-28" stroke="#5f9a2c" stroke-width="8" stroke-linecap="round"/><circle cx="57" cy="12" r="10" fill="#b6e86a"/><circle cx="163" cy="12" r="10" fill="#b6e86a"/><path d="M84 168h52l22 42H62z" fill="#7b4fd0"/><path d="M110 28c52 0 82 30 82 66 0 46-46 86-82 86s-82-40-82-86c0-36 30-66 82-66z" fill="#8ed047"/><path d="M110 28c52 0 82 30 82 66 0 46-46 86-82 86 46-34 46-118 0-152z" fill="#6fb033"/><ellipse cx="76" cy="94" rx="24" ry="30" fill="#260b2c" transform="rotate(-18 76 94)"/><ellipse cx="144" cy="94" rx="24" ry="30" fill="#260b2c" transform="rotate(18 144 94)"/><circle cx="82" cy="82" r="7" fill="#fff"/><circle cx="148" cy="82" r="7" fill="#fff"/><path d="M92 144q18 16 36 0" fill="none" stroke="#260b2c" stroke-width="6" stroke-linecap="round"/></svg>`],
['Cat',`<svg class="fruit" viewBox="0 0 220 220" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><path d="M36 100L34 22l48 30zM184 100l2-78-48 30z" fill="#4d4a5e"/><path d="M46 72l-2-32 24 16zM174 72l2-32-24 16z" fill="#f4a6b8"/><path d="M62 160h96l14 50H48z" fill="#4d4a5e"/><path d="M110 42c50 0 78 28 78 68 0 42-36 66-78 66s-78-24-78-66c0-40 28-68 78-68z" fill="#5f5b73"/><path d="M110 42c50 0 78 28 78 68 0 42-36 66-78 66 48-30 46-104 0-134z" fill="#4d4a5e"/><ellipse cx="78" cy="104" rx="16" ry="18" fill="#ffd84d"/><ellipse cx="142" cy="104" rx="16" ry="18" fill="#ffd84d"/><ellipse cx="78" cy="104" rx="5" ry="15" fill="#260b2c"/><ellipse cx="142" cy="104" rx="5" ry="15" fill="#260b2c"/><path d="M102 126h16l-8 9z" fill="#f4a6b8"/><path d="M90 144q10 10 20-6 10 16 20 6" fill="none" stroke="#fff3e8" stroke-width="5" stroke-linecap="round"/><path d="M18 122l34 4M18 146l34-6M202 122l-34 4M202 146l-34-6" stroke="#fff3e8" stroke-width="4" stroke-linecap="round"/></svg>`],
['Frog',`<svg class="fruit" viewBox="0 0 220 220" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><path d="M58 170h104l20 40H38z" fill="#2f8f62"/><circle cx="66" cy="56" r="34" fill="#44b27d"/><circle cx="154" cy="56" r="34" fill="#349a69"/><path d="M110 56c56 0 90 24 90 62s-40 66-90 66-90-28-90-66 34-62 90-62z" fill="#44b27d"/><path d="M110 56c56 0 90 24 90 62s-40 66-90 66c56-30 54-98 0-128z" fill="#349a69"/><circle cx="66" cy="54" r="21" fill="#fff"/><circle cx="154" cy="54" r="21" fill="#fff"/><circle cx="71" cy="56" r="10" fill="#260b2c"/><circle cx="149" cy="56" r="10" fill="#260b2c"/><path d="M58 124q52 42 104 0" fill="none" stroke="#260b2c" stroke-width="7" stroke-linecap="round"/><circle cx="50" cy="120" r="10" fill="#ff9e78"/><circle cx="170" cy="120" r="10" fill="#ff9e78"/></svg>`],
['Cactus',`<svg class="fruit" viewBox="0 0 220 220" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><path d="M52 128q-26 0-26-26V84M168 112q26 0 26-26V66" fill="none" stroke="#3f9150" stroke-width="26" stroke-linecap="round"/><path d="M66 172V66q0-44 44-44t44 44v106z" fill="#54ad63"/><path d="M110 22q44 0 44 44v106h-26q12-90-18-150z" fill="#3f9150"/><path d="M86 44v10M86 150v10M130 150v10M110 36v8" stroke="#d9f5c0" stroke-width="5" stroke-linecap="round"/><circle cx="110" cy="20" r="14" fill="#ff7fa8"/><circle cx="110" cy="20" r="5" fill="#ffd84d"/><path d="M48 164h124l-12 46H60z" fill="#e07a4a"/><path d="M130 164h42l-12 46h-34z" fill="#c1602f"/>${face(110,92,'#260b2c')}</svg>`],
['Toast',`<svg class="fruit" viewBox="0 0 220 220" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><path d="M50 206q-14 0-14-14V104Q12 88 20 58 30 22 110 22t90 36q8 30-16 46v88q0 14-14 14z" fill="#a8652f"/><path d="M58 192q-8 0-8-8V98q-24-12-16-36 10-26 76-26t76 26q8 24-16 36v86q0 8-8 8z" fill="#f3c98b"/><path d="M118 62h42q8 0 8 8v30q0 8-8 8h-42q-8 0-8-8V70q0-8 8-8z" fill="#ffe680" transform="rotate(10 138 84)"/>${face(100,132,'#260b2c',1)}</svg>`],
['Pineapple',`<svg class="fruit" viewBox="0 0 220 220" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><path d="M110 78Q66 60 62 22q28 6 40 26Q100 18 110 4q10 14 8 44 12-20 40-26-4 38-48 56z" fill="#4fa354"/><path d="M110 78q-6-40 0-74 10 14 8 44 12-20 40-26-4 38-48 56z" fill="#3b8641"/><path d="M110 66c44 0 64 34 64 74s-26 70-64 70-64-30-64-70 20-74 64-74z" fill="#f7b733"/><path d="M110 66c44 0 64 34 64 74s-26 70-64 70c38-34 38-110 0-144z" fill="#dc9620"/><path d="M58 104l22-18M52 140l14-14M64 180l22 22M156 184l-22 20M166 128l-12-14M160 104l-20-20" stroke="#b87410" stroke-width="5" stroke-linecap="round"/>${face(108,132,'#260b2c')}</svg>`]];
const pic=c=>(CHARS[c]||CHARS[0])[1];
const picker=(c,id)=>`<fieldset class="cast"><legend>Pick your character</legend>${CHARS.map(([n,v],i)=>`<label title="${n}"><input type="radio" name="char" id="${id}${i}" value="${i}" aria-label="${n}" ${i==c?'checked':''}>${v}</label>`).join('')}</fieldset>`;
const chosen=f=>+(f.querySelector('[name=char]:checked')?.value||0);
const anyChar=()=>{const c=ls('char');return CHARS[c]?c:Math.floor(Math.random()*CHARS.length)};

// ---------- main screen: the game ----------
let G=null,code='';
const on=id=>id==HOST||Date.now()-(G.seen[id]||0)<12000;
const round=()=>G.S&&{q:G.S.q[G.S.i],v:G.S.votes[G.S.i],key:G.gid+':'+G.S.i};
const packet=()=>{const S=G.S,p={rev:G.rev,in:G.players.map(x=>x.id),gone:G.gone.slice(-60),full:G.players.length>=MAX,ph:S?S.ph:'lobby'};
 if(S&&S.ph!='end'){const r=round();Object.assign(p,{key:r.key,q:r.q.q,a:r.q.a,v:r.v,left:Math.max(0,S.end-Date.now())});if(S.ph=='show'){p.right=r.q.right;p.why=r.q.why}}
 if(S&&S.ph!='vote')p.pts=points();return p};
const send=()=>net?.send(packet());
const save=()=>{G.rev=Math.max((G.rev||0)+1,Date.now());send();draw()};
// One point for each right answer. People level on points are split by who took less time over all their answers.
const points=()=>{const o={};for(const p of G.players)o[p.id]=G.S.votes.filter((v,i)=>v[p.id]===G.S.q[i].right).length;return o};
const took=id=>Math.round(G.S.times.reduce((t,x,i)=>t+(Object.keys(G.S.votes[i]).length?x[id]??SECS*1000:0),0)/100)/10;
const ranked=()=>{const o=points();return G.players.map(p=>({p,pts:o[p.id],secs:took(p.id)})).sort((a,b)=>b.pts-a.pts||a.secs-b.secs)};
// The answer shows when the minute is up, or as soon as everyone has answered.
const allIn=()=>{const S=G.S;if(S?.ph=='vote'&&G.players.length&&G.players.every(p=>S.votes[S.i][p.id]!=null))reveal()};
const vote=(id,s)=>{const S=G.S;if(S?.ph!='vote'||![0,1,2,3].includes(s))return false;const v=S.votes[S.i];if(v[id]===s)return false;v[id]=s;S.times[S.i][id]=Date.now()-S.end+SECS*1000;allIn();return true};
const reveal=()=>{const S=G.S;S.ph='show';beep(330,415,494,659)};
const char=c=>CHARS[c]?+c:0;
const fromPlayer=m=>{if(!G||!m||!/^[A-Z]{12}$/.test(m.id)||!(m.n>(G.last[m.id]||0)))return;G.last[m.id]=m.n;
 if(m.bye){if(G.players.some(p=>p.id==m.id))A.kick(m.id);return}
 let ch=!on(m.id);G.seen[m.id]=Date.now();if(G.gone.includes(m.id))return;
 if(!G.players.some(x=>x.id==m.id)){const base=String(m.name||'').trim().slice(0,16)||'Someone',same=x=>x.name.toLowerCase()==base.toLowerCase();
  // the same name coming back, from the same phone or after the old one went quiet, keeps its votes
  const old=G.players.find(x=>x.id!=HOST&&same(x)&&(!on(x.id)||m.dev&&x.dev==m.dev));
  if(old){G.S&&[...G.S.votes,...G.S.times].forEach(v=>{if(old.id in v){v[m.id]=v[old.id];delete v[old.id]}});G.gone.push(old.id);old.id=m.id;old.dev=m.dev;old.c=char(m.c)}
  else if(G.players.length<MAX){let nm=base,i=2;while(G.players.some(x=>x.name.toLowerCase()==nm.toLowerCase()))nm=base+' '+i++;G.players.push({id:m.id,dev:m.dev,name:nm,c:char(m.c)});beep(523,659)}
  else return;ch=true}
 if(G.S&&m.key==round().key&&vote(m.id,m.v))ch=true;
 if(ch)save()};
const ask=()=>{const S=G.S;S.ph='vote';S.votes[S.i]={};S.times[S.i]={};S.end=Date.now()+SECS*1000;beep(392,523);save()};

const A={
 begin(){G.gid=newId(6);G.S=null;G.S={q:ALL,i:0,votes:[{}],times:[{}],ph:'vote',end:0};ask()},
 reveal(){reveal();save()},
 next(){const S=G.S;if(S.i+1>=S.q.length){S.ph='end';S.endAt=Date.now();called='';return save()}S.i++;ask()},
 skip(){G.S.votes[G.S.i]={};A.next()},
 again(){G.S=null;save()},
 kick(id){G.gone.push(id);G.players=G.players.filter(p=>p.id!=id);G.S?.votes.forEach(v=>delete v[id]);allIn();save()},
 pick(s){if(ADMIN){if(vote(HOST,+s)){beep(440);save()}return}
  if(got?.ph!='vote')return;mine={key:got.key,v:+s};ss('mine',mine);try{navigator.vibrate?.(30)}catch{}tell();draw()},
 self(){const d=$('#invite');d.innerHTML=`<form id="self">${picker(anyChar(),'s')}<label for="selfname">Your name<input id="selfname" maxlength="16" autocomplete="off"></label><button class="go">Join the game</button><button type="button" class="tiny" data-a="shut">Cancel</button></form>`;d.showModal()},shut(){$('#invite').close()},
 invite(){const d=$('#invite');d.innerHTML=`${qr()}<p>Scan to join. You can jump in at any time.</p><form method="dialog"><button class="go">Close</button></form>`;d.showModal()},
 async share(_,b){const url=link();try{if(navigator.share)await navigator.share({title:'Brain teasers',text:'Tap to join the quiz',url});else{await navigator.clipboard.writeText(url);b.textContent='Link copied'}}catch(e){if(e.name!='AbortError')prompt('Copy this link',url)}},
 leave(_,b){if(Date.now()-sure>4000){sure=Date.now();b.textContent='Tap again';setTimeout(()=>{if(b.isConnected)b.textContent=ADMIN?'End game':'Leave'},4000);return}
  const c=net;net=null;if(ADMIN){c?.send({rev:Date.now(),ended:1});setTimeout(()=>c?.close(),800);return start()}else{c?.send({id:myId,n:Date.now()+1,bye:1});quit()}
  setTimeout(()=>c?.close(),800);draw()}};

// ---------- main screen: what the TV shows ----------
const link=()=>new URL('./',location.href).href+'#'+code;
const qr=()=>{const q=qrcode(0,'M');q.addData(link());q.make();return `<div class="qr">${q.createSvgTag({cellSize:4,margin:0,scalable:true})}</div>`};
const chip=(p,c='')=>`<li class="${c} ${on(p.id)?'':'off'}">${pic(p.c)}${E(p.name)}</li>`;
const verdict=()=>{const {q,v}=round(),R=G.players.filter(p=>v[p.id]===q.right),n=Object.keys(v).length;
 return !n?'Nobody answered. Hello?':!R.length?'Nobody got it. Shameful.':R.length==G.players.length&&n>1?'Everyone got it. Too easy.':R.length<4?`Only ${names(R.map(p=>p.name))} got it.`:`${R.length} of you got it.`};
// The final show. The spotlight wanders the stage, stops, and lights up third, then second, then first.
// AT is when each place lights up, winner first, in milliseconds. BEAM is where the light is and when, in columns from the left.
const AT={1:[6000],2:[15000,6000],3:[22500,13500,5500]},HOLD=3000;
const BEAM={1:[[0,0]],2:[[0,.5],[1600,1],[3400,.1],[5000,0],[9000,0],[10600,1],[11900,0],[13900,1]],3:[[0,1],[1600,0],[3400,1.4],[4700,2],[8500,2],[10000,.8],[11200,1.6],[12700,0],[16500,0],[17900,2],[19400,.1],[21300,1]]};
const podium=()=>{const l=ranked();return l[0]?.pts?l.slice(0,3):[]};
let called='';
const callOut=()=>{const e=$('#call');if(!e)return;const pl=podium(),at=AT[pl.length],t=Date.now()-G.S.endAt;
 // which place is up now: count the ones already lit and finished with
 let n=pl.length-1;while(n>0&&t>=at[n]+HOLD)n--;const lit=t>=at[n]+900,name=pl[n].p.name;
 const c=lit?[`${name} wins!`,`Second place: ${name}`,`Third place: ${name}`][n]:['And the winner is…','In second place…','In third place…'][n];
 if(e.textContent!=c)e.textContent=c;
 if(called!=c){called=c;if(lit){if(t<at[n]+2500)n?beep(392,523,659):beep(523,659,784,1047,784,1047)}else beep(...Array.from({length:Math.max(0,Math.floor((at[n]-t)/130))},(_,i)=>i%2?150:130))}};
const sweep=()=>{const b=$('.beam');if(!b)return;const n=podium().length,still=matchMedia('(prefers-reduced-motion:reduce)').matches,end=AT[n][0],f=BEAM[n].map(([t,x])=>({offset:t/end,transform:`translateX(${x*100}%)`,easing:still?'step-start':'ease-in-out'}));
 if(f.at(-1).offset<1)f.push({...f.at(-1),offset:1});b.animate(f,{duration:end,fill:'both'}).currentTime=Math.max(0,Date.now()-G.S.endAt)};
const board=(q,a,cell,extra='')=>`<section class="quiz ${extra?'told':''}"><div class="ask"><h2>${E(q)}</h2>${extra}</div><div class="opts">${a.map(cell).join('')}</div></section>`;
const TV={
lobby:()=>{const me=G.players.find(p=>p.id==HOST);return `<section class="mid"><div class="lobby"><div>${qr()}</div><div><h1>Scan to play</h1><p>You get one minute for each question. Tap your answer on your own phone. Once everyone’s in, the answer shows.</p>
<ul class="crew">${G.players.map(p=>`<li class="${on(p.id)?'':'off'}">${pic(p.c)}<b>${E(p.name)}</b><button class="tiny" data-a="kick" data-i="${E(p.id)}" aria-label="Remove ${E(p.name)}">Remove</button></li>`).join('')||'<li>Nobody’s in yet</li>'}</ul>
<div class="row"><button data-a="share">Share the link</button><span>Code ${E(code)}</span></div>
${me?'<p>You’ll answer by tapping this screen.</p>':'<div><button data-a="self">I’ll answer on this screen</button></div>'}</div></div></section>`},
vote:()=>{const {q}=round(),me=G.players.some(p=>p.id==HOST),t=me?'button':'div';return board(q.q,q.a,(x,s)=>`<${t} class="opt" ${me?`data-a="pick" data-i="${s}"`:''}><h3>${E(x)}</h3></${t}>`)},
show:()=>{const {q,v}=round();return board(q.q,q.a,(x,s)=>`<div class="opt ${s==q.right?'yes':'lose'}"><h3>${E(x)}${s==q.right?TICK:''}</h3><ul class="chips">${G.players.filter(p=>v[p.id]===s).map(p=>chip(p)).join('')}</ul></div>`,`<p>${E(q.why)}</p>`)},
end:()=>{const l=ranked(),pl=podium(),n=pl.length,up=G.S.endAt-Date.now(),at=AT[n],tied=x=>l.some(y=>y!=x&&y.pts==x.pts);
 if(!n)return '<section class="mid"><h1>Nobody scored a thing</h1><p>Not one right answer between you. Impressive, really.</p></section>';
 const col=k=>{const x=l[k],d=ms=>`animation-delay:${up+at[k]+ms}ms`;return `<div class="place p${k+1}"><div class="lit" style="${d(0)}">${pic(x.p.c)}</div><div class="step"><i style="${d(0)}"></i><div style="${d(900)}"><b>${['1st','2nd','3rd'][k]}</b><h2>${E(x.p.name)}</h2><span>${x.pts} ${x.pts==1?'point':'points'}${tied(x)?` in ${x.secs}s`:''}</span></div></div></div>`};
 return `<section class="podium"><h1 id="call" role="status"></h1><div class="stage n${n}"><div class="beam"></div>${(n==3?[1,0,2]:n==2?[1,0]:[0]).map(col).join('')}</div><ul class="chips rest" style="animation-delay:${up+at[0]+4000}ms">${l.slice(n).map(x=>`<li>${pic(x.p.c)}${E(x.p.name)}: ${x.pts}</li>`).join('')}</ul><div class="confetti" aria-hidden="true">${Array.from({length:60},(_,i)=>`<i style="left:${i*37%100}%;animation-delay:${up+at[0]+900+i*83%1700}ms;animation-duration:${2600+i*53%1600}ms"></i>`).join('')}</div></section>`}};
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
const tell=()=>net?.send({id:myId,dev,n:n=Math.max(n+1,Date.now()),name:me.name,c:me.c,key:mine?.key,v:mine?.v});
let lastKey='',due=0;
const receive=m=>{if(!me||typeof m?.rev!='number'||m.rev<(got?.rev||0))return;heard=Date.now();
 if(m.ended||m.gone.includes(myId)){net?.close();net=null;note=m.ended?'That game has finished. Scan the code on the TV to join the next one.':'You’ve left this game. Type your name to join again.';if(m.ended)history.replaceState(null,'',location.pathname);quit();return draw()}
 const f=m.rev!=got?.rev;got=m;if(m.key!=lastKey){lastKey=m.key;due=Date.now()+m.left}if(f)draw();status()};
const phone=()=>{if(!got||!got.full&&!got.in.includes(myId))return '<section class="mid"><h1>Joining…</h1></section>';
 if(!got.in.includes(myId))return '<section class="mid"><h1>It’s full</h1><p>Forty people have already joined. You’ll get in if someone leaves.</p></section>';
 if(got.ph=='lobby')return `<section class="mid">${pic(me.c)}<h1>You’re in, ${E(me.name)}</h1><p>The first question will appear here.</p></section>`;
 const pts=got.pts?.[myId]||0,total=`${pts} ${pts==1?'point':'points'}`;
 if(got.ph=='end')return `<section class="mid">${pic(me.c)}<h1>You scored ${pts} out of ${ALL.length}</h1><p>Look at the TV to see who won.</p></section>`;
 const v=mine?.key==got.key&&got.ph=='vote'?mine.v:got.v?.[myId];
 if(got.ph=='vote')return board(got.q,got.a,(x,s)=>`<button class="opt ${v!=null&&v!=s?'no':''}" data-a="pick" data-i="${s}" aria-pressed="${v===s}"><h3>${E(x)}</h3>${v===s?'<span>Your answer</span>':''}</button>`);
 return `<section class="mid">${pic(me.c)}<h1>${v==null?'Too slow':v===got.right?'You got it':'Wrong'}</h1><p>The answer is</p><h2>${E(got.a[got.right])}</h2><p>${E(got.why)}</p><p><b>You have ${total}</b></p></section>`};

// ---------- drawing ----------
const home=()=>{const c=anyChar();return `<div class="home"><div class="poster"><div id="look">${pic(c)}</div></div><section class="pick"><h1>Brain teasers</h1><form id="join">${hashCode().length==5?'':'<label for="code">Game code<input id="code" class="code" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>'}<label for="name">Your name<input id="name" maxlength="16" autocomplete="off" value="${E(ls('name')||'')}"></label>${picker(c,'c')}<p class="err" id="err" role="alert">${E(note)}</p><button class="go">Let me play</button></form></section></div>`};
const draw=()=>{if(ADMIN?!G:!me){if(!ADMIN)app.innerHTML=home();return}
 const S=G?.S,a=document.activeElement,key=a?.id?'#'+a.id:a?.dataset?.a&&`[data-a="${a.dataset.a}"]${a.dataset.i!=null?`[data-i="${a.dataset.i}"]`:''}`;
 app.innerHTML=`<div class="play ${ADMIN?'tv':'phone'}"><div><p class="warn" id="net" role="status" hidden></p><div class="bar"><b>${ADMIN&&S&&S.ph!='end'?`Question ${S.i+1} of ${S.q.length}`:'Brain teasers'}</b><span class="sp"></span>${(ADMIN?S:got)?.ph=='vote'?'<span class="tm" id="t"></span>':''}${ADMIN&&S?'<button class="tiny" data-a="invite">Invite</button>':''}<button class="tiny" data-a="leave">${ADMIN?'End game':'Leave'}</button></div></div>${ADMIN?TV[S?S.ph:'lobby']():phone()}${ADMIN?foot():'<div></div>'}</div>`;
 if(key)$(key)?.focus({preventScroll:true});
 if(S?.ph=='end')sweep();tick();status()};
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
document.addEventListener('change',e=>{if(e.target.name=='char'&&$('#look'))$('#look').innerHTML=pic(e.target.value)});
document.addEventListener('submit',e=>{if(e.target.method=='dialog')return;e.preventDefault();
 if(e.target.id=='self'){const name=$('#selfname').value.trim();if(!name)return $('#selfname').focus();let nm=name,i=2;while(G.players.some(p=>p.name.toLowerCase()==nm.toLowerCase()))nm=name+' '+i++;G.players.push({id:HOST,name:nm,c:chosen(e.target)});ls('char',chosen(e.target));$('#invite').close();return save()}
 const name=$('#name').value.trim(),c=hashCode().length==5?hashCode():$('#code').value.toUpperCase().replace(/[^A-Z]/g,'');
 if(c.length!=5){$('#code').focus();return $('#err').textContent='The game code is five letters.'}if(!name){$('#name').focus();return $('#err').textContent='Type your name first.'}
 code=c;note='';myId=newId(12);me={name,code,c:chosen(e.target)};ls('char',me.c);mine=null;ss('id',myId);ss('me',me);ss('mine',null);ls('name',name);open()});
addEventListener('hashchange',()=>{if(ADMIN){if(G)history.replaceState(null,'','#'+code);return}if(hashCode()!=me?.code){net?.close();net=null;quit();draw()}});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState=='hidden'){hid=Date.now();return}net?.wake(hid&&Date.now()-hid>4000);dialled=Date.now();awake();if(net)ADMIN?send():tell()});
// Only one main screen at a time: the newest tab takes over.
addEventListener('storage',e=>{if(ADMIN&&e.key=='bt-boss'&&G&&ls('boss')>BOOT){net?.close();net=G=null;app.innerHTML='<section class="pick"><h1>The game is open in another tab</h1><p>You can close this one.</p></section>'}});

// The main screen always opens on a new joining screen. A voter who refreshes stays in.
if(ADMIN){const old=ls('code');start();if(old)goodbye(old)}
else if(me&&me.code==hashCode()){code=me.code;open()}else{me=null;draw()}
}
