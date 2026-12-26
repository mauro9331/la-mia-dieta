const $ = s => document.querySelector(s);
const esc = s => String(s??'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DN = ['Lunedì','Martedì','Mercoledì','Giovedì','Venerdì','Sabato','Domenica'];
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const dow = d => (d.getDay()+6)%7;
const addDays = (d,n) => new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,12);
const monday = d => addDays(d,-dow(d));
const fmt = d => d.toLocaleDateString('it-IT',{day:'numeric',month:'long'});

/* ---------- salvataggio: telefono sempre, account Claude se disponibile ---------- */
const defaults = {
  plan: DEFAULT_PLAN, log: {}, weights: [],
  settings: {times:Object.fromEntries(MEALS.map(m=>[m.id,m.time])), store:'pim', snack:'frutta', goal:'', notify:false},
  shop: {checked:{}, custom:{}, extra:[]},
  profile: {name:'', seen:false, theme:'auto', hideInstall:false}
};
const S = {}, stamp = {};
let remote = null; const dirty = new Set(), timers = {};
for (const k in defaults) {
  let v = null; try { v = JSON.parse(localStorage.getItem('dieta.'+k)); } catch(e){}
  S[k] = v ? v.v : JSON.parse(JSON.stringify(defaults[k])); stamp[k] = v ? v.t : 0;
}
function save(k){
  stamp[k] = Date.now();
  try { localStorage.setItem('dieta.'+k, JSON.stringify({t:stamp[k],v:S[k]})); } catch(e){ toast('Memoria del telefono piena o bloccata.'); }
  dirty.add(k); push(k);
}
function push(k){
  if (!remote) return;
  clearTimeout(timers[k]);
  timers[k] = setTimeout(async () => {
    try { await remote.doc(k).set({t:stamp[k], json:JSON.stringify(S[k])}); dirty.delete(k); }
    catch(e){ toast('Non sono riuscito a sincronizzare: il dato resta su questo dispositivo.'); }
  }, 800);
}
const cap = {sample:null, downloads:null};
async function connect(){
  if (!window.claude?.use) return;
  cap.downloads = await claude.use('downloads');
  cap.sample = await claude.use('sample');
  render();
  const [db,user] = await Promise.all([claude.use('db'), claude.use('user')]);
  if (!db || !user) return;
  try {
    const id = await user.id(); if (!id) return;
    const col = db.collection('data/users/'+id);
    const snap = await col.get();
    snap.docs.forEach(d => { const k = d.id, v = d.data(); if (k in defaults && v.t > stamp[k]) { S[k] = JSON.parse(v.json); stamp[k] = v.t;
      try { localStorage.setItem('dieta.'+k, JSON.stringify({t:v.t,v:S[k]})); } catch(e){} dirty.delete(k); } });
    remote = {doc:k => db.doc('data/users/'+id+'/'+k)};
    Object.keys(defaults).filter(k => stamp[k] && (dirty.has(k) || !snap.docs.some(d=>d.id===k))).forEach(push);
    render();
  } catch(e){ toast('Sincronizzazione non disponibile: salvo solo su questo dispositivo.'); }
}

let toastT;
function toast(m){ $('#toast').textContent = m; clearTimeout(toastT); toastT = setTimeout(()=>$('#toast').textContent='', 4500); }

/* ---------- spesa ---------- */
let shopWeek = 0, pending = null;
const SNACK = {zerobar:{n:'Zero Bar',q:1,u:'pz',c:'Dispensa'}, frutta:{n:'Frutta di stagione',q:150,u:'g',c:'Ortofrutta'}, secca:{n:'Frutta secca mista',q:80,u:'g',c:'Dispensa'}};
const isFree = d => dow(d) === S.plan.cheatDay;
function shopList(){
  const start = addDays(monday(new Date()), shopWeek*7), map = {};
  const add = g => { if (!g?.n) return; const u = g.u||'g', k = g.n.toLowerCase()+'|'+u; (map[k] ||= {k,n:g.n,u,c:g.c||'Altro',q:0}).q += +g.q||0; };
  const from = shopWeek===0 ? dow(new Date()) : 0;
  for (let i=from;i<7;i++){ const d = addDays(start,i); if (isFree(d)) continue;
    S.plan.days[i].forEach(m => { if (!m) return; if (m.snack) add(SNACK[S.settings.snack]); else if (m.melon && (d.getMonth()<5||d.getMonth()>8)) add(SNACK.frutta); else if (m.melon) add({n:'Anguria o melone',q:200,u:'g',c:'Ortofrutta'}); else (m.i||[]).forEach(add); }); }
  return {start, from, items:Object.values(map)};
}
const STORES = {pim:'Pim · Iperfamily · Agorà', todis:'Todis', elite:'Elite'};
function product(n){
  const c = CATALOG.find(x=>x.re.test(n)); const s = S.settings.store;
  return {tip:c?.tip||n, list:c?.[s]||[]};
}
const qty = g => g.u==='pz' ? `${Math.ceil(g.q)} pz` : g.q>=1000 ? `${(g.q/1000).toLocaleString('it-IT',{maximumFractionDigits:2})} kg` : `${Math.round(g.q)} g`;
function pickName(g){
  const s = S.settings.store, mine = S.shop.custom[s+'|'+g.k];
  if (mine) return {name:mine, how:'scelto da te'};
  const pr = product(g.n), a = pr.list[0];
  if (!a) return {name:pr.tip, how:'nome generico', alts:[]};
  const packs = a.pack && g.u==='g' ? Math.max(1,Math.ceil(g.q/a.pack)) : 0;
  return {name:a.n, how:'visto online', url:a.url, note:a.note, packs, alts:pr.list.slice(1)};
}
const wkKey = () => iso(addDays(monday(new Date()),shopWeek*7))+'|'+S.settings.store;
/* ---------- nuova dieta ---------- */
function normalize(x){
  if (!x || !Array.isArray(x.days) || x.days.length<1) throw new Error('nel file non ho trovato i giorni');
  const days = DN.map((_,i)=>MEALS.map((_,j)=>{ const m = x.days[i]?.[j]||{}; return {t:String(m.t||''), k:m.k&&+m.k.kcal?{kcal:+m.k.kcal,p:+m.k.p||0,c:+m.k.c||0,f:+m.k.f||0}:undefined, snack:!!m.snack, melon:!!m.melon, treat:!!m.treat, proposal:!!m.proposal,
    i:(Array.isArray(m.i)?m.i:[]).filter(g=>g&&g.n).map(g=>({n:String(g.n),q:+g.q||0,u:g.u==='pz'?'pz':'g',c:String(g.c||'Altro')}))}; }));
  const cheat = Number.isInteger(x.cheatDay) && x.cheatDay>=-1 && x.cheatDay<7 ? x.cheatDay : 6;
  return {name:String(x.name||'Nuovo piano'), repeated:+x.repeated||0, start:iso(new Date()), cheatDay:cheat, supplements:(Array.isArray(x.supplements)?x.supplements:[]).map(String), days};
}
async function pdfImages(file){
  const lib = await import('./vendor/pdf.min.mjs');
  lib.GlobalWorkerOptions.workerSrc = new URL('vendor/pdf.worker.min.mjs', document.baseURI).href;
  const doc = await lib.getDocument({data:await file.arrayBuffer()}).promise, images = [];
  for (let n=1;n<=Math.min(doc.numPages,4);n++){ const pg = await doc.getPage(n), vp = pg.getViewport({scale:1.6}), cv = document.createElement('canvas'); cv.width=vp.width; cv.height=vp.height;
    await pg.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise; images.push(await new Promise(r=>cv.toBlob(r,'image/jpeg',.85))); }
  return images;
}
async function askClaude(text, images){
  const prompt = `Trasforma questa dieta in JSON. Rispondi SOLO con JSON.
Schema: {"name":string,"cheatDay":0-6 oppure -1,"supplements":[string],"days":[7 giorni da lunedì; ogni giorno è un array di 5 pasti in quest'ordine: colazione, spuntino, pranzo, merenda, cena; ogni pasto: {"t":testo del pasto,"i":[{"n":ingrediente,"q":numero,"u":"g" o "pz","c":"Ortofrutta"|"Banco fresco"|"Frigo"|"Forno"|"Dispensa"}],"snack":true se è a scelta tra barretta, frutta o frutta secca (allora "i":[]),"k":{"kcal":numero,"p":g,"c":g,"f":g} stima dei valori del pasto}]}
Riporta fedelmente quantità e alimenti; non inventare. Un pasto mancante ha "t":"" salvo un giorno intero assente, che è il giorno di sgarro (cheatDay, con pasti leggeri e "i":[]). Tra alternative metti in "i" la prima.
DIETA:
${text||'(vedi immagini allegate)'}`;
  const opts = {modelTier:'default', cache:false};
  if (images.length) { if (!(await cap.sample.limits()).images) throw new Error('da qui non posso leggere immagini'); opts.images = images; }
  return normalize(await cap.sample.json(prompt, opts));
}
async function importDiet(file){
  const st = m => { const e = $('#diet-status'); if (e) e.textContent = m; };
  try {
    st('Leggo il file…'); let result;
    if (/\.json$/i.test(file.name)) result = normalize(JSON.parse(await file.text()));
    else if (/\.pdf$/i.test(file.name)) {
      const lines = await pdfLines(file), text = lines.map(l=>l.text).join('\n'), scanned = text.replace(/\s/g,'').length < 100;
      let local, why;
      try { if (scanned) throw new Error('è una scansione, senza testo da leggere'); local = normalize(parseDiet(lines, file.name)); } catch(e){ why = e; }
      if (cap.sample) { st('Claude sta preparando il piano, ci vuole fino a un minuto…');
        try { result = await askClaude(scanned?'':text, scanned?await pdfImages(file):[]); } catch(e){ if (!local) throw e; result = local; } }
      else if (local) result = local; else throw why;
    }
    else if (cap.sample) { st('Claude sta preparando il piano…'); result = await askClaude(file.type.startsWith('image/')?'':await file.text(), file.type.startsWith('image/')?[file]:[]); }
    else throw new Error('qui leggo file PDF con testo, non foto');
    pending = result; st(''); openSheet({t:'preview'});
  } catch(e){ st('Non sono riuscito a leggere la dieta: '+(e.message||e.code||'errore')+'. Il piano attuale non è cambiato.'); }
}

/* ---------- file e promemoria ---------- */
async function download(filename, data){
  try {
    if (cap.downloads) { await cap.downloads.save({filename, data}); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data],{type:filename.endsWith('.ics')?'text/calendar':'application/json'})); a.download = filename; document.body.append(a); a.click(); a.remove();
  } catch(e){ toast('Download non riuscito o annullato.'); }
}
function ics(){
  const e = s => String(s).replace(/\\/g,'\\\\').replace(/[,;]/g,'\\$&').replace(/\n/g,'\\n');
  const fold = l => { const out=[]; let c=''; for (const ch of l){ if (new TextEncoder().encode(c+ch).length>72){ out.push(c); c=' '; } c+=ch; } out.push(c); return out.join('\r\n'); };
  const now = new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z', mon = monday(new Date()), R=['MO','TU','WE','TH','FR','SA','SU'];
  const L = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Dieta//IT','CALSCALE:GREGORIAN'];
  const ev = (uid,di,time,title,desc) => L.push('BEGIN:VEVENT','UID:'+uid+'@dieta','DTSTAMP:'+now,'DTSTART:'+iso(addDays(mon,di)).replace(/-/g,'')+'T'+time.replace(':','')+'00','DURATION:PT15M','RRULE:FREQ=WEEKLY;BYDAY='+R[di],'SUMMARY:'+e(title),'DESCRIPTION:'+e(desc),'BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY','DESCRIPTION:'+e(title),'END:VALARM','END:VEVENT');
  S.plan.days.forEach((day,di)=>MEALS.forEach((m,j)=>{ const t = di===S.plan.cheatDay ? 'Giorno di sgarro: mangia pulito o quello che ti pare.' : day[j]?.t; if (t) ev(m.id+di, di, S.settings.times[m.id], '🍽 '+m.name, t); }));
  ev('spesa',5,'09:30','🛒 Fai la spesa','Apri la lista della spesa della prossima settimana.');
  ev('peso',0,'07:30','⚖️ Pesati','Registra il peso nell\'app.');
  L.push('END:VCALENDAR'); return L.map(fold).join('\r\n')+'\r\n';
}
