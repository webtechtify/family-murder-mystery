// Passes messages between the phones. GitHub Pages only serves files, so devices meet on free public
// message relays (MQTT). Every device uses all of them at once, so one being down doesn't matter.
// Messages are encrypted with a key made from the game code.
const RELAYS=self.FMM_RELAYS||['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://test.mosquitto.org:8081/mqtt'];
const connect=async(code,isHost,onMessage,onStatus)=>{
  const enc=new TextEncoder,base=await crypto.subtle.importKey('raw',enc.encode(code),'PBKDF2',false,['deriveBits']);
  const bits=async salt=>new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode('family-mystery-'+salt),iterations:100000},base,256));
  const key=await crypto.subtle.importKey('raw',await bits('key'),'AES-GCM',false,['encrypt','decrypt']);
  const room='fmm/'+[...(await bits('room')).slice(0,12)].map(b=>b.toString(16).padStart(2,'0')).join('');
  const out=room+(isHost?'/host':'/players'),inn=room+(isHost?'/players':'/host');
  const links=RELAYS.map(url=>{const c=mqtt.connect(url,{clean:true,reconnectPeriod:1500,connectTimeout:8000,keepalive:20,clientId:'fmm'+Math.random().toString(36).slice(2,14)});
    const st=()=>onStatus(links.filter(l=>l.connected).length);
    c.on('connect',()=>{c.subscribe(inn);st()});c.on('close',()=>links&&st());c.on('error',()=>{});
    c.on('message',async(_,data)=>{try{const d=new Uint8Array(data),p=await crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(0,12)},key,d.slice(12));onMessage(JSON.parse(new TextDecoder().decode(p)))}catch{}});return c});
  return {async send(o){const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(o)))),m=new Uint8Array(12+c.length);m.set(iv);m.set(c,12);for(const l of links)if(l.connected)l.publish(out,mqtt.Buffer?mqtt.Buffer.from(m):m)},
    // A phone that slept can hold a dead connection that still claims to be open. force drops it and dials again.
    wake(force){for(const l of links){if(l.connected&&!force)continue;if(l.connected)l.stream?.destroy?.();setTimeout(()=>{if(!l.connected&&!l.disconnecting)l.reconnect()},120)}},close(){for(const l of links)l.end(true)}}};
