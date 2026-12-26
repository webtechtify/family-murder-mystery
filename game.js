// The stories, animal portraits and puzzle maker. Every mystery is generated so the clues are true,
// leave two suspects standing, and one innocent player holds the evidence that settles it. Works for 3 to 14 players.
const R=n=>Math.random()*n|0,shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=R(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
// animal masks: [fur, muzzle, ears, jacket]
const MASK=[['#e07b39','#fff0df','tri','#2f6f73'],['#a9713f','#f4dcb8','tuft','#7b2d43'],['#f0e6e0','#fff','long','#5b6fb5'],['#8d8fa3','#eceaf2','tri','#c44a5e'],['#8a5a3c','#e3bd95','round','#365a78'],['#f2b84b','#fff2d6','tri','#6a3f8a'],['#4d4a5c','#f5f1f5','round','#b8573a'],['#c9a27e','#fbeedd','flop','#35706a'],['#f4f1ee','#fff','panda','#a63a4a'],['#6c7f94','#dfe8ee','tri','#c78a2c'],['#b9b3c4','#f7eef5','round','#3e6b9c'],['#7a5238','#f0d4b0','flop','#4a7a56'],['#d98f8f','#ffeceb','long','#3f4a7a'],['#7fa650','#dcecb5','frog','#8a3a62']];
const mask=n=>{const [f,m,e,j]=MASK[n|0]||MASK[0],D='#24102b',ear={tri:`<path d="M20 48L22 12 48 32zM80 48L78 12 52 32z" fill="${f}"/><path d="M26 36l1-14 12 10zM74 36l-1-14-12 10z" fill="${D}" opacity=".45"/>`,tuft:`<path d="M20 40L16 14 46 30zM80 40L84 14 54 30z" fill="${f}"/>`,long:`<ellipse cx="36" cy="20" rx="9" ry="24" fill="${f}"/><ellipse cx="64" cy="20" rx="9" ry="24" fill="${f}"/><ellipse cx="36" cy="22" rx="4" ry="16" fill="#e9a3a3"/><ellipse cx="64" cy="22" rx="4" ry="16" fill="#e9a3a3"/>`,round:`<circle cx="26" cy="30" r="13" fill="${f}"/><circle cx="74" cy="30" r="13" fill="${f}"/><circle cx="26" cy="30" r="6" fill="${D}" opacity=".4"/><circle cx="74" cy="30" r="6" fill="${D}" opacity=".4"/>`,panda:`<circle cx="26" cy="28" r="13" fill="${D}"/><circle cx="74" cy="28" r="13" fill="${D}"/>`,flop:'',frog:`<circle cx="33" cy="28" r="14" fill="${f}"/><circle cx="67" cy="28" r="14" fill="${f}"/>`}[e],y=e=='frog'?27:50;
return `<svg viewBox="0 0 100 120" aria-hidden="true"><path d="M8 120q2-30 34-34h16q32 4 34 34z" fill="${j}"/><path d="M38 86h24L50 118z" fill="#fff"/><path d="M50 95l-13-7v14zM50 95l13-7v14z" fill="${D}"/>${ear}<ellipse cx="50" cy="55" rx="33" ry="31" fill="${f}"/>${e=='flop'?`<path d="M20 34q-14 6-9 34 12 4 15-24zM80 34q14 6 9 34-12 4-15-24z" fill="${D}" opacity=".75"/>`:''}<path d="M50 24q33 0 33 31 0 27-26 31 14-30-7-62z" fill="#0001"/>${e=='panda'?`<ellipse cx="36" cy="51" rx="10" ry="12" fill="${D}"/><ellipse cx="64" cy="51" rx="10" ry="12" fill="${D}"/>`:''}<ellipse cx="50" cy="69" rx="${e=='frog'?25:17}" ry="13" fill="${m}"/><circle cx="36" cy="${y}" r="7" fill="#fff"/><circle cx="64" cy="${y}" r="7" fill="#fff"/><circle cx="38" cy="${y+1}" r="3.6" fill="${D}"/><circle cx="66" cy="${y+1}" r="3.6" fill="${D}"/>${e=='tuft'?'<path d="M44 58h12l-6 11z" fill="#f2a33a"/>':e=='frog'?'':`<path d="M44 61h12l-6 7z" fill="${D}"/>`}<path d="M40 73q10 7 20 0" fill="none" stroke="${D}" stroke-width="2.4" stroke-linecap="round"/></svg>`};
const CASES=[
{t:'Death at Gravy Grange',v:'Sir Reginald Gravy',i:'Boxing Day, eleven o’clock at night. The lights go out at Gravy Grange. There is a scream, a thud and a faint smell of sprouts. Sir Reginald Gravy is face down in the trifle.',
 r:['in the library','in the kitchen','in the conservatory','in the wine cellar','in the ballroom','in the attic','in the pantry','in the greenhouse','in the billiard room','in the boot room','in the music room','in the stables','on the balcony','in the dining room'],
 o:['a candlestick','a frozen turkey','a croquet mallet','a rolling pin','a bagpipe','a fire poker','a suit of armour’s glove','a silver tray','a garden gnome','a Christmas cake','a riding boot','a stuffed pheasant','a walking stick','a brass telescope'],
 m:['Sir Reginald had taken the last pig in blanket.','Sir Reginald was about to leave the whole Grange to his goldfish.','Sir Reginald had cheated at charades for nineteen years.'],
 w:['The butler','The cook','The gardener','Lady Gravy','The vicar','The chauffeur','Aunt Maud','The piano tuner'],
 s:['Snow has blocked the only road out of the Grange. Nobody can leave, and that includes the murderer.','The telephone rings once. A voice whispers “I know what you did”, and the line goes dead.','Blue lights flicker at the end of the drive. The police will be at the door in minutes.']},
{t:'Murder at Soggy Bottom Sands',v:'Barry Bingo',i:'The last night at Soggy Bottom Sands Holiday Park. Bingo caller Barry Bingo shouts “two fat ladies” and is never heard from again. He turns up in the ball pit.',
 r:['in the arcade','in the launderette','on the crazy golf course','in the chip shop','in the swimming pool','in the clubhouse','in the shower block','on the go-kart track','in the camp shop','at the boating lake','in the bingo hall','in the car park','at the barbecue area','in the sauna'],
 o:['a windbreak','a gas bottle','a giant inflatable flamingo','a golf club','a cool box','a tent pole','a bucket and spade','a karaoke microphone','a frying pan','a deckchair','a fishing rod','a bowling ball','a tin of beans','a canoe paddle'],
 m:['Barry had refused to call number 88 all week.','Barry had been letting down everyone’s airbeds.','Barry knew who had really won the talent show.'],
 w:['The lifeguard','The donkey man','The karaoke host','The lollipop lady','The park mascot','The ice cream man','The night warden','Mavis from caravan nine'],
 s:['The front gates are locked and chained. The murderer is still somewhere on the park.','The tannoy crackles on by itself. “Bingo,” whispers a voice. Barry’s voice.','The manager has found the CCTV tapes. They are being rewound right now.']},
{t:'The Captain’s last crumpet',v:'Captain Crumpet',i:'Day three aboard the SS Custard. At breakfast the captain’s chair is empty, and his crumpet is still warm. Captain Crumpet is found upside down in a lifeboat.',
 r:['in the casino','in the engine room','on the sun deck','in the buffet','in the ship’s theatre','on the bridge','in the spa','in the cargo hold','in the laundry','at the cocktail bar','in the gym','in the gift shop','on the helipad','in the kids’ club'],
 o:['an anchor','a pineapple','a shuffleboard cue','a silver teapot','a life ring','a flare gun','a rolled-up map','a lobster','a brass bell','a ship in a bottle','a mop','a pair of binoculars','a dumbbell','a ukulele'],
 m:['Captain Crumpet had closed the buffet early.','Captain Crumpet was steering the ship to Hull instead of Spain.','Captain Crumpet had been caught reserving every sunbed.'],
 w:['The first mate','The ship’s doctor','The magician','The head chef','The deck cleaner','The bingo caller','The cruise singer','The ship’s parrot'],
 s:['The radio is dead and there is no land for two hundred miles. The murderer is on this ship.','A storm hits. In a flash of lightning, someone is seen throwing something overboard.','The coastguard helicopter is overhead. It lands in ten minutes.']}];
const TAG=[['left-handed','right-handed'],['wearing wellies','wearing slippers'],['drinking tea','drinking sherry']];
const TAGC=[['The knot on the curtain rope was tied by a left-hander. The murderer is left-handed.','The scratch marks slope to the left. The murderer is right-handed.'],['Muddy wellie prints lead away from the body. The murderer was wearing wellies.','A tuft of slipper fluff was caught on the victim’s watch. The murderer was wearing slippers.'],['There is a warm tea stain on the victim’s collar. The murderer was drinking tea.','The victim’s sleeve smells strongly of sherry. The murderer was drinking sherry.']];
const ASK=['why is there trifle in your left pocket?','who were you whispering to on the phone at midnight?','why did you laugh when the lights went out?','why have you changed your shoes since dinner?','what exactly is in that locked suitcase?','why did you search “how to look innocent” this morning?','why were you hiding behind the curtain?','why is the victim’s watch on your wrist?','why did you ask everyone else to go to bed early?','why were you wearing a false moustache?','what was that splash we all heard?','why have you already written a sympathy card?','why were you the only one who wasn’t surprised?','why did the dog growl at you?','why is there a shovel under your bed?'];
// ---- puzzle. One player is the killer (K) and one innocent player (d) looks just as guilty: no clue ever
// rules d out. The clues clear everybody else, and a third player's phone holds the one fact that clears d.
const cap=s=>s[0].toUpperCase()+s.slice(1),the=s=>s.replace(/^an? /,'the '),place=s=>s.replace(/^\w+ /,'');
const make=(P,ci)=>{const n=P.length,C=CASES[ci],rm=shuf(C.r).slice(0,n),it=shuf(C.o).slice(0,n),[K,d,...rest]=shuf([...P.keys()]),wit=shuf(C.w);let wi=0;const W=()=>wit[wi++%wit.length];
 const [t1,t2,t3]=shuf([0,1,2]),T=P.map(()=>[R(2),R(2),R(2)]);T[d][t1]=T[K][t1];T[d][t2]=T[K][t2];T[d][t3]=1-T[K][t3];
 // "hard" players share the killer's traits, so they can only be cleared by where they were or what they had
 const hard=rest.slice(0,Math.min(2,rest.length)),easy=rest.slice(2);for(const s of hard){T[s][t1]=T[K][t1];T[s][t2]=T[K][t2]}
 // ...except the last one, who differs in one trait, so the suspects never all look the same
 const odd1=hard.at(-1);T[odd1][R(2)?t1:t2]^=1;
 for(const s of easy)if(T[s][t1]==T[K][t1]&&T[s][t2]==T[K][t2])T[s][R(2)?t1:t2]^=1;
 const saw=s=>`${W()} saw ${P[s]} ${rm[s]} just before the scream.`,had=s=>`${W()} noticed ${P[s]} carrying ${it[s]}.`;
 const pool=[[TAGC[t1][T[K][t1]],[t1]],[TAGC[t2][T[K][t2]],[t2]]];
 hard.forEach((s,i)=>pool.push(...(i?[[`${W()} was guarding ${place(rm[s])}. The murderer was not ${rm[s]}.`,null,s],[saw(s),null,s]]:[[`Forensics say ${the(it[s])} is spotless. The murderer was not carrying it.`,null,s],[had(s),null,s]]).slice(0,s==odd1?1:2)));
 const extra=shuf([()=>had(K),()=>had(d),()=>`${W()} is certain ${P[d]} never touched ${the(it[K])}.`,()=>`${W()} heard a clatter. Whoever was ${rm[K]} had ${it[K]}.`,()=>`${W()} swears ${P[K]} was never ${rm[d]}.`]);while(pool.length<8)pool.push([extra.pop()()]);
 const left=q=>P.map((_,s)=>s).filter(s=>s==K||s==d||!q.some(c=>c[1]&&T[s][c[1][0]]!=T[K][c[1][0]])&&q.filter(c=>c[2]===s).length<2).length;
 let q;for(let i=0;i<200;i++){q=shuf(pool);if(left(q.slice(0,7))>2&&left(q.slice(0,3))>Math.min(3,n-1))break}
 const key=shuf(rest)[0],proof=R(2)?`The murderer was not ${rm[d]}.`:`${cap(the(it[d]))} is spotless. The murderer was not carrying it.`;
 const card=P.map((_,p)=>{const o=shuf([...P.keys()].filter(x=>x!=p))[0];return {room:rm[p],item:it[p],s:p==K?`The murderer was not ${rm[K]}.`:p==key?proof:`You saw ${P[o]} `+(R(2)?rm[o]:`carrying ${it[o]}`)+'.'}});
 return {cl:q.map(c=>c[0]),K,T,card,key,d,proof,left:left(q),room:rm[K],item:it[K],mot:C.m[R(3)]}};
// Something odd happened wherever each suspect was. Innocent players are told the harmless reason on
// their phone. The impostor is only told what happened, and picks or invents a lie. The last list on
// each line holds ready-made lies.
const ODD=[
 ['A puddle of something red has been found {r}.','where did that red puddle come from?','You spilt a cherry slush and were too embarrassed to say.',
  ["A ketchup bottle exploded when I opened it.", "I dropped a whole jar of beetroot.", "It was nail varnish. I knocked the bottle over."]],
 ['The lights {r} went off at exactly the wrong moment.','why did the lights go off where you were?','You leaned on the switch while doing up your shoe.',
  ["The bulb blew and I was looking for a new one.", "I thought it was the switch for the fan.", "I was setting up a surprise and needed it dark."]],
 ['There was shouting {r} just before the scream.','who were you shouting at?','You were on the phone to a call centre about your broadband.',
  ["I was shouting at the football on my phone.", "I saw an absolutely massive spider.", "I was practising my karaoke."]],
 ['A torn note saying “tonight, eleven o’clock” was found {r}.','what does that note mean?','It was a reminder to take your pie out of the oven.',
  ["I was planning a midnight snack.", "I was meeting someone for a game of cards.", "It’s from a treasure hunt I was making."]],
 ['A pair of rubber gloves was found stuffed in a bin {r}.','why did you hide those gloves?','You’d done the washing up and didn’t want to be asked again.',
  ["I’d been dyeing my hair.", "I was unblocking a sink.", "They split, so I threw them away."]],
 ['There was a very loud thud {r}.','what made that thud?','You tried to do a handstand and fell over.',
  ["I dropped a big box of shopping.", "I was trying to swat a wasp.", "I was doing star jumps to keep warm."]],
 ['A big wall of stacked chairs was found {r}.','what were you hiding behind those chairs?','You were secretly eating the last of the chocolates.',
  ["I was wrapping a secret present.", "I was building a den.", "I was tidying up and got carried away."]],
 ['Muddy footprints go round and round in circles {r}.','why were you pacing up and down?','You were trying to reach ten thousand steps before midnight.',
  ["I’d lost my ring and was looking for it.", "I was trying to get a phone signal.", "I was practising a dance."]],
 ['The victim’s glasses were found {r}.','what were you doing with the victim’s glasses?','You found them on the floor and were going to hand them in.',
  ["I borrowed them to read the menu.", "I sat on them and was trying to fix them.", "I honestly thought they were mine."]],
 ['A mop was found {r}, still soaking wet.','what were you cleaning up?','You dropped a whole bowl of custard.',
  ["Someone’s drink had gone everywhere.", "There was a leaking pipe.", "A dog had an accident and I was being nice."]],
 ['A clock {r} has been stopped at two minutes to eleven.','why did you stop that clock?','The ticking was driving you mad.',
  ["I was changing the battery.", "I knocked it over by accident.", "I was trying to set the alarm."]],
 ['A walkie-talkie was found {r}, still switched on.','who were you talking to?','You were trying to order a pizza.',
  ["I was playing spies with the kids.", "I found it and pressed a button to see what it did.", "I was asking someone for the time."]],
 ['There is a fresh hole in the wall {r}.','what made that hole?','You tried to hang a picture and it went badly.',
  ["I was chasing a wasp with a broom.", "I slipped and put my elbow through it.", "I moved some furniture and misjudged it."]],
 ['A wig and a false moustache were found {r}.','why did you need a disguise?','You were practising for the talent show.',
  ["It was for a surprise birthday act.", "I lost a bet.", "I was cold and couldn’t find a hat."]]];
// two suspects face each other
const DUEL=['Ask each other one question. Whoever laughs first looks guilty.','Each of you has 20 seconds to say why it was the other one.','Look each other in the eye and say “it wasn’t me”. Everyone else, watch closely.','Tell everyone exactly where you were. Then point out what doesn’t add up in the other story.'];
// Up to six people are put on the spot. The killer is always one of them, mixed in at random.
const story=(P,z)=>{const all=shuf([...P.keys()]),inn=all.filter(s=>s!=z.K),o=shuf([z.K,...inn.slice(0,5)]),pairs=[shuf([z.K,inn[0]])];if(inn.length>2)pairs.push([inn[1],inn[2]]);const du=shuf(pairs),dt=shuf(DUEL),st=[['intro'],['line'],['cards'],['state']];let c=0,sc=0;
 const clue=()=>st.push(['clue',c++]),odd=()=>{if(o.length){const s=o.pop();st.push(['odd',s],['ask',s])}},scene=()=>st.push(['scene',sc++]),duel=()=>{if(du.length)st.push(['duel',...du.pop(),dt.pop()])};
 clue();clue();odd();scene();clue();odd();duel();clue();st.push(['vote',0]);scene();st.push(['know']);odd();clue();odd();duel();clue();st.push(['vote',1]);odd();scene();clue();odd();clue();st.push(['talk'],['vote',2],['drum'],['who'],['score']);return st};
