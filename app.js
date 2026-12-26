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
  shop: {checked:{}, custom:{}, extra:[]}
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

/* ---------- logica ---------- */
let tab = 'oggi', sel = new Date(), shopWeek = 0, pending = null;
const SNACK = {zerobar:{n:'Zero Bar',q:1,u:'pz',c:'Dispensa'}, frutta:{n:'Frutta di stagione',q:150,u:'g',c:'Ortofrutta'}, secca:{n:'Frutta secca mista',q:80,u:'g',c:'Dispensa'}};
const isFree = d => dow(d) === S.plan.cheatDay;
const dayLog = d => S.log[iso(d)] || {};
function setLog(d, patch){ const k = iso(d); S.log[k] = {...dayLog(d), ...patch}; save('log'); }
const WEIGHT = {ok:1, meno:.75, diverso:.4, no:0};
function score(d){
  const L = dayLog(d); const done = MEALS.map(m=>L[m.id]?.s).filter(Boolean);
  if (!done.length || (isFree(d) && L.mode !== 'pulito')) return null;
  return Math.round(done.reduce((a,s)=>a+WEIGHT[s],0)/done.length*100);
}
const color = s => s==null ? '' : s>=80 ? 'var(--basil)' : s>=50 ? 'var(--yolk)' : 'var(--tomato)';
function mealText(m, d){
  const notes = [];
  if (m.proposal) notes.push('Nel PDF questa cena è vuota: proposta mia, confermala col nutrizionista.');
  if (m.melon && (d.getMonth()<5 || d.getMonth()>8)) notes.push('Fuori stagione: meglio 150 g di frutta di stagione (kiwi, mandarini, pera).');
  if (m.treat) { const n = Object.keys(S.log).filter(k=>k.startsWith(iso(d).slice(0,7)) && S.log[k].treat).length; notes.push(`Questo mese: ${n} volte bistecca o Caesar (massimo 2 + 2).`); }
  return notes;
}
const STATES = [['ok','Fatto'],['meno','Meno'],['diverso','Diverso'],['no','Saltato']];

function ring(d){
  const L = dayLog(d), C = 2*Math.PI*52, seg = C/5;
  const col = {ok:'var(--basil)',meno:'var(--yolk)',diverso:'var(--plum)',no:'var(--tomato)'};
  const n = MEALS.filter(m=>L[m.id]?.s).length;
  return `<svg viewBox="0 0 132 132" role="img" aria-label="${n} pasti su 5 registrati">${MEALS.map((m,i)=>`<circle cx="66" cy="66" r="52" fill="none" stroke="${col[L[m.id]?.s]||'var(--line)'}" stroke-width="18" stroke-dasharray="${seg-4} ${C-seg+4}" stroke-dashoffset="${-i*seg}" transform="rotate(-90 66 66)"/>`).join('')}<text x="66" y="68" text-anchor="middle" fill="var(--ink)" style="font:800 30px var(--fd)">${n}/5</text><text x="66" y="86" text-anchor="middle" fill="var(--mute)" style="font:12px var(--fb)">pasti</text></svg>`;
}
function nextMeal(){
  const now = new Date(), hm = now.toTimeString().slice(0,5), L = dayLog(now);
  const late = MEALS.filter(m => S.settings.times[m.id] <= hm && !L[m.id]?.s).pop();
  return {late, next: MEALS.find(m => S.settings.times[m.id] > hm)};
}

function vOggi(){
  const d = sel, today = iso(d)===iso(new Date()), L = dayLog(d), free = isFree(d), mode = L.mode;
  const meals = S.plan.days[dow(d)], nm = today ? nextMeal() : {};
  const wk = Array.from({length:7},(_,i)=>addDays(monday(d),i));
  let h = `<header><h1>${today?'Oggi si mangia così':DN[dow(d)]}</h1><p class="sub">${DN[dow(d)]} ${fmt(d)}</p></header>
  <div class="row between"><button data-a="week" data-v="-7" aria-label="Settimana precedente">←</button><button data-a="today">Vai a oggi</button><button data-a="week" data-v="7" aria-label="Settimana successiva">→</button></div>
  <div class="days">${wk.map(x=>`<button data-a="day" data-v="${iso(x)}" aria-pressed="${iso(x)===iso(d)}"><small style="color:inherit">${DN[dow(x)].slice(0,3)}</small><b>${x.getDate()}</b><span class="dot" style="background:${color(score(x))||'var(--line)'}"></span></button>`).join('')}</div>`;
  if (nm.late) h += `<div class="banner">È l'ora di: ${nm.late.name.toLowerCase()} (${S.settings.times[nm.late.id]}). Segna com'è andata.</div>`;
  h += `<section class="card hero">${ring(d)}<div><h3>${score(d)==null?'Segna i pasti':'Aderenza '+score(d)+'%'}</h3><p class="sub">${nm.next?`Prossimo: ${nm.next.name.toLowerCase()} alle ${S.settings.times[nm.next.id]}`:'Tocca Fatto, Meno, Diverso o Saltato sotto ogni pasto.'}</p></div></section>`;
  if (free) h += `<section class="card"><h3>Giorno di sgarro</h3><div class="row"><button data-a="mode" data-v="pulito" class="${mode==='pulito'?'primary':''}">Mangio pulito</button><button data-a="mode" data-v="libero" class="${mode==='libero'?'primary':''}">Mangio quello che mi pare</button></div>
    <p class="sub">${mode==='libero'?'Goditela. Oggi non conta nella percentuale: scrivi cosa mangi, se ti va.':mode==='pulito'?'Ottimo. Qui sotto trovi una traccia leggera.':'Scegli come vivere la giornata.'}</p></section>`;
  MEALS.forEach((m,i) => {
    const x = meals[i]||{t:''}, e = L[m.id]||{};
    const text = free && mode!=='pulito' ? 'Libero: quello che vuoi.' : x.t;
    h += `<article class="card meal ${e.s||''} ${nm.late?.id===m.id?'now':''}"><div class="row between"><h3>${m.name}</h3><small>${S.settings.times[m.id]}</small></div><p>${esc(text)||'<span class="sub">Nessun pasto previsto</span>'}</p>
    ${(free?[]:mealText(x,d)).map(n=>`<small><span class="tag warn">Nota</span> ${esc(n)}</small>`).join('')}
    <div class="states">${STATES.map(([s,l])=>`<button class="${s}" data-a="log" data-m="${m.id}" data-v="${s}" aria-pressed="${e.s===s}">${l}</button>`).join('')}</div>
    ${e.s&&e.s!=='ok'?`<input id="note-${m.id}" data-note="${m.id}" placeholder="${e.s==='diverso'?'Cosa hai mangiato?':'Nota (facoltativa)'}" value="${esc(e.note)}">`:''}
    ${x.treat&&!free?`<label class="row"><input type="checkbox" id="treat" data-treat ${L.treat?'checked':''}> Ho mangiato bistecca o Caesar</label>`:''}</article>`;
  });
  h += `<h2>Integratori</h2><section class="card">${S.plan.supplements.map((s,i)=>`<label class="row" style="flex-wrap:nowrap"><input type="checkbox" id="sup${i}" data-sup="${i}" ${L.sup?.[i]?'checked':''}><span>${esc(s)}</span></label>`).join('')||'<p class="sub">Nessun integratore nel piano.</p>'}</section>`;
  return h;
}

function vSettimana(){
  return `<header><h1>La tua settimana</h1><p class="sub">${esc(S.plan.name)}</p></header>
  <label class="row"><span>Giorno di sgarro</span><select id="cheat" data-cheat><option value="-1">Nessuno</option>${DN.map((n,i)=>`<option value="${i}" ${S.plan.cheatDay===i?'selected':''}>${n}</option>`).join('')}</select></label>
  ${DN.map((n,di)=>`<section class="card"><div class="row between"><h2 style="margin:0">${n}</h2>${S.plan.cheatDay===di?'<span class="tag warn">Sgarro o pulito</span>':''}<button data-a="edit" data-v="${di}">${editDay===di?'Chiudi':'Modifica'}</button></div>
  ${MEALS.map((m,i)=>{const x=S.plan.days[di][i]||{t:''};return `<div><b>${m.name}</b>${x.proposal?' <span class="tag warn">proposta mia</span>':''}${editDay===di?`<textarea rows="3" id="e${di}-${i}" data-edit="${di}.${i}">${esc(x.t)}</textarea>`:`<p>${esc(x.t)||'<span class="sub">—</span>'}</p>`}</div>`}).join('')}</section>`).join('')}`;
}
let editDay = null;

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
function vSpesa(){
  const {start,from,items} = shopList(), ck = S.shop.checked[wkKey()]||{};
  const cats = {}; items.forEach(g=>(cats[g.c]||=[]).push(g));
  const row = g => { const p = pickName(g); return `<div class="item ${ck[g.k]?'done':''}"><input type="checkbox" id="c-${esc(g.k)}" data-check="${esc(g.k)}" ${ck[g.k]?'checked':''} aria-label="Preso: ${esc(g.n)}"><div>
    <b>${esc(p.name)}</b>${p.packs?` <span class="tag">${p.packs} conf.</span>`:''}<br><small>${esc(g.n)} · ti servono ${qty(g)} · ${p.url?`<a href="${esc(p.url)}" target="_blank" rel="noopener">visto online</a>`:p.how}${p.note?' · '+esc(p.note):''}</small>
    ${p.alts?.length?`<br><small>In alternativa: ${p.alts.map(a=>esc(a.n)).join('; ')}</small>`:''}</div><button data-a="custom" data-v="${esc(g.k)}" aria-label="Scrivi il prodotto che compri">✎</button></div>
    ${editItem===g.k?`<div class="row" style="flex-wrap:nowrap"><input id="custom-in" placeholder="Nome preciso del prodotto" value="${esc(S.shop.custom[S.settings.store+'|'+g.k])}"><button class="primary" data-a="savecustom" data-v="${esc(g.k)}">Salva</button></div>`:''}`; };
  return `<header><h1>Fai la spesa</h1><p class="sub">Dal ${fmt(addDays(start,from))} al ${fmt(addDays(start,6))}, sgarro escluso</p></header>
  <div class="row"><button data-a="sw" data-v="0" class="${shopWeek===0?'primary':''}">Questa settimana</button><button data-a="sw" data-v="1" class="${shopWeek===1?'primary':''}">La prossima</button></div>
  <label>Supermercato<select id="store" data-set="store">${Object.entries(STORES).map(([k,v])=>`<option value="${k}" ${S.settings.store===k?'selected':''}>${v}</option>`).join('')}</select></label>
  <label>Al tuo spuntino compri<select id="snack" data-set="snack"><option value="frutta" ${S.settings.snack==='frutta'?'selected':''}>Frutta fresca</option><option value="zerobar" ${S.settings.snack==='zerobar'?'selected':''}>Zero Bar</option><option value="secca" ${S.settings.snack==='secca'?'selected':''}>Frutta secca</option></select></label>
  <p class="sub">"Visto online" vuol dire che ho trovato il prodotto in un catalogo, volantino o sito (alcuni di mesi fa), non che sia sullo scaffale oggi. La spesa online di Pim consegna solo dentro il Raccordo: controlla il tuo indirizzo. Con ✎ scrivi il nome di quello che trovi e l'app lo ricorda.</p>
  <div class="row"><button class="primary" data-a="copy">Copia la lista</button><button data-a="clearck">Azzera spunte</button></div>
  <textarea id="copybox" rows="8" hidden></textarea>
  ${Object.entries(cats).map(([c,l])=>`<section class="card"><h3>${esc(c)}</h3>${l.map(row).join('')}</section>`).join('')||'<section class="card"><p>Niente da comprare per questi giorni. Passa alla prossima settimana.</p></section>'}
  <section class="card"><h3>Altro da prendere</h3>${S.shop.extra.map((e,i)=>`<div class="item"><div>${esc(e)}</div><button data-a="delx" data-v="${i}">Togli</button></div>`).join('')}<div class="row" style="flex-wrap:nowrap"><input id="extra-in" placeholder="Es. whey, acqua, caffè"><button data-a="addx">Aggiungi</button></div></section>`;
}
let editItem = null;

function chart(w){
  if (w.length<2) return '<p class="sub">Con due pesate compare il grafico.</p>';
  const ks = w.map(x=>x.kg), t = w.map(x=>+new Date(x.d)), goal = +S.settings.goal||null;
  let lo = Math.min(...ks, goal??Infinity), hi = Math.max(...ks, goal??-Infinity); lo-=.5; hi+=.5;
  const X = v => 36+(v-t[0])/((t.at(-1)-t[0])||1)*288, Y = v => 10+(hi-v)/(hi-lo)*140;
  const pts = w.map((x,i)=>X(t[i])+','+Y(x.kg)).join(' ');
  return `<svg class="chart" viewBox="0 0 340 178" role="img" aria-label="Andamento del peso">${[lo+.5,(lo+hi)/2,hi-.5].map(v=>`<line x1="36" x2="324" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="0" y="${Y(v)+4}" fill="var(--mute)" font-size="11">${v.toFixed(1)}</text>`).join('')}
  ${goal?`<line x1="36" x2="324" y1="${Y(goal)}" y2="${Y(goal)}" stroke="var(--tomato)" stroke-dasharray="5 4"/>`:''}<polyline points="${pts}" fill="none" stroke="var(--basil)" stroke-width="3" stroke-linejoin="round"/><circle cx="${X(t.at(-1))}" cy="${Y(ks.at(-1))}" r="5" fill="var(--basil)"/>
  <text x="36" y="172" fill="var(--mute)" font-size="11">${fmt(new Date(w[0].d+'T12:00'))}</text><text x="324" y="172" text-anchor="end" fill="var(--mute)" font-size="11">${fmt(new Date(w.at(-1).d+'T12:00'))}</text></svg>`;
}
function vProgressi(){
  const w = [...S.weights].sort((a,b)=>a.d.localeCompare(b.d)), now = new Date();
  const days = Array.from({length:28},(_,i)=>addDays(monday(now),i-21));
  const count = {ok:0,meno:0,diverso:0,no:0}; days.forEach(d=>MEALS.forEach(m=>{const s=dayLog(d)[m.id]?.s; if(s) count[s]++;}));
  const wsc = Array.from({length:7},(_,i)=>score(addDays(monday(now),i))).filter(x=>x!=null);
  const notes = Object.keys(S.log).sort().reverse().flatMap(k=>MEALS.filter(m=>S.log[k][m.id]?.note).map(m=>`<div class="item"><div><b>${fmt(new Date(k+'T12:00'))} · ${m.name}</b><br>${esc(S.log[k][m.id].note)}</div></div>`)).slice(0,10);
  return `<header><h1>I tuoi progressi</h1><p class="sub">Questa settimana: ${wsc.length?Math.round(wsc.reduce((a,b)=>a+b)/wsc.length)+'% di aderenza':'ancora nessun pasto registrato'}</p></header>
  <section class="card"><h3>Peso</h3>${w.length?`<div class="row between"><h1>${w.at(-1).kg.toLocaleString('it-IT')} kg</h1>${w.length>1?`<span class="tag">${(w.at(-1).kg-w[0].kg>0?'+':'')+(w.at(-1).kg-w[0].kg).toFixed(1)} kg dall'inizio</span>`:''}</div>`:''}${chart(w)}
  <div class="row" style="flex-wrap:nowrap"><input type="date" id="wd" value="${iso(now)}"><input id="wk" inputmode="decimal" placeholder="kg"><button class="primary" data-a="addw">Salva</button></div>
  <label>Peso obiettivo (kg)<input id="goal" data-set="goal" inputmode="decimal" value="${esc(S.settings.goal)}"></label>
  ${w.slice(-5).reverse().map(x=>`<div class="item"><div>${fmt(new Date(x.d+'T12:00'))}: <b>${x.kg.toLocaleString('it-IT')} kg</b></div><button data-a="delw" data-v="${x.d}">Elimina</button></div>`).join('')}</section>
  <section class="card"><h3>Ultime 4 settimane</h3><div class="cal">${days.map(d=>{const s=score(d);return `<i style="${s!=null?'background:'+color(s)+';color:var(--card);font-weight:700':''}" title="${fmt(d)}${s!=null?': '+s+'%':''}">${d.getDate()}</i>`}).join('')}</div>
  <p class="sub">Verde dall'80%, giallo dal 50%, rosso sotto.</p><div class="row">${STATES.map(([s,l])=>`<span class="tag">${l}: ${count[s]}</span>`).join('')}</div></section>
  <section class="card"><h3>Cosa hai mangiato di diverso</h3>${notes.join('')||'<p class="sub">Le note che scrivi sui pasti compaiono qui.</p>'}</section>`;
}

function vAltro(){
  const t = S.settings.times;
  return `<header><h1>Promemoria e dieta</h1></header>${!window.claude && !matchMedia('(display-mode: standalone)').matches && !navigator.standalone?'<section class="card"><h3>Installa l\'app</h3><p><b>iPhone:</b> in Safari tocca Condividi, poi "Aggiungi alla schermata Home".</p><p><b>Android:</b> in Chrome apri il menu ⋮, poi "Installa app".</p></section>':''}
  <section class="card"><h3>Orari dei pasti</h3>${MEALS.map(m=>`<label class="row between" style="flex-wrap:nowrap"><span>${m.name}</span><input type="time" id="t-${m.id}" data-time="${m.id}" value="${t[m.id]}" style="width:140px"></label>`).join('')}</section>
  <section class="card"><h3>Promemoria sul telefono</h3><p>Aggiungi i pasti al calendario: l'avviso suona anche ad app chiusa. Trovi anche la spesa del sabato e la pesata del lunedì.</p>
  <button class="primary" data-a="ics">Scarica il calendario dei pasti</button><p class="sub">Apri il file .ics scaricato e conferma "Aggiungi tutti". Se cambi orari o dieta, cancella il vecchio calendario e scaricalo di nuovo.</p>
  ${'Notification' in window && !window.claude?`<button data-a="notify">${S.settings.notify?'Disattiva':'Attiva'} notifiche con app aperta</button>`:''}</section>
  <section class="card"><h3>Carica una nuova dieta</h3>${cap.sample?`<p>Scegli il PDF o la foto del nuovo piano. Claude lo legge, tu controlli l'anteprima e poi confermi.</p><input type="file" id="diet-file" accept=".pdf,image/*,.txt,.json">`:`<p>La lettura automatica di PDF e foto funziona nella versione aperta dentro Claude. Qui puoi importare un piano .json o modificare i pasti in Settimana.</p><input type="file" id="diet-file" accept=".json">`}
  <p id="diet-status" class="sub" role="status"></p>${pending?preview():''}
  <div class="row"><button data-a="expplan">Esporta piano</button>${backup()?'<button data-a="undo">Torna al piano precedente</button>':''}</div></section>
  <section class="card"><h3>I tuoi dati</h3><p class="sub">Piano, pasti, peso e spesa si salvano da soli.</p><button data-a="expall">Scarica una copia di tutto</button><label>Ripristina da una copia<input type="file" id="restore" accept=".json"></label></section>`;
}
const backup = () => { try { return JSON.parse(localStorage.getItem('dieta.prev')); } catch(e){ return null; } };
function preview(){
  return `<div class="card"><h3>Anteprima: ${esc(pending.name)}</h3>${pending.days.map((d,i)=>`<details><summary><b>${DN[i]}</b></summary>${d.map((m,j)=>`<p><b>${MEALS[j].name}:</b> ${esc(m.t)||'—'}</p>`).join('')}</details>`).join('')}
  <div class="row"><button class="primary" data-a="apply">Usa questo piano</button><button data-a="discard">Annulla</button></div></div>`;
}

/* ---------- nuova dieta ---------- */
function normalize(x){
  if (!x || !Array.isArray(x.days) || x.days.length<1) throw new Error('nel file non ho trovato i giorni');
  const days = DN.map((_,i)=>MEALS.map((_,j)=>{ const m = x.days[i]?.[j]||{}; return {t:String(m.t||''), snack:!!m.snack, melon:!!m.melon, treat:!!m.treat, proposal:!!m.proposal,
    i:(Array.isArray(m.i)?m.i:[]).filter(g=>g&&g.n).map(g=>({n:String(g.n),q:+g.q||0,u:g.u==='pz'?'pz':'g',c:String(g.c||'Altro')}))}; }));
  const cheat = Number.isInteger(x.cheatDay) && x.cheatDay>=-1 && x.cheatDay<7 ? x.cheatDay : 6;
  return {name:String(x.name||'Nuovo piano'), start:iso(new Date()), cheatDay:cheat, supplements:(Array.isArray(x.supplements)?x.supplements:[]).map(String), days};
}
async function pdfContent(file){
  const lib = await import('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.min.mjs');
  lib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs';
  const doc = await lib.getDocument({data:await file.arrayBuffer()}).promise;
  let text = '';
  for (let n=1;n<=doc.numPages;n++){ const c = await (await doc.getPage(n)).getTextContent(); text += c.items.map(i=>i.str+(i.hasEOL?'\n':' ')).join('')+'\n'; }
  if (text.replace(/\s/g,'').length > 200) return {text, images:[]};
  const images = [];
  for (let n=1;n<=Math.min(doc.numPages,4);n++){ const pg = await doc.getPage(n), vp = pg.getViewport({scale:1.6}), cv = document.createElement('canvas'); cv.width=vp.width; cv.height=vp.height;
    await pg.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise; images.push(await new Promise(r=>cv.toBlob(r,'image/jpeg',.85))); }
  return {text:'', images};
}
async function importDiet(file){
  const st = m => { const e = $('#diet-status'); if (e) e.textContent = m; };
  try {
    if (/\.json$/i.test(file.name)) { pending = normalize(JSON.parse(await file.text())); render(); return; }
    if (!cap.sample) throw new Error('qui posso leggere solo file .json');
    st('Leggo il file…');
    let text = '', images = [];
    if (/\.pdf$/i.test(file.name)) ({text,images} = await pdfContent(file));
    else if (file.type.startsWith('image/')) images = [file]; else text = await file.text();
    st('Claude sta preparando il piano, ci vuole fino a un minuto…');
    const prompt = `Trasforma questa dieta in JSON. Rispondi SOLO con JSON.
Schema: {"name":string,"cheatDay":0-6 oppure -1,"supplements":[string],"days":[7 giorni da lunedì; ogni giorno è un array di 5 pasti in quest'ordine: colazione, spuntino, pranzo, merenda, cena; ogni pasto: {"t":testo del pasto,"i":[{"n":ingrediente,"q":numero,"u":"g" o "pz","c":"Ortofrutta"|"Banco fresco"|"Frigo"|"Forno"|"Dispensa"}],"snack":true se è a scelta tra barretta, frutta o frutta secca (allora "i":[]),"proposal":true se il pasto mancava e lo hai proposto tu}]}
Riporta fedelmente quantità e alimenti; non inventare. Un pasto mancante ha "t":"" salvo un giorno intero assente, che è il giorno di sgarro (cheatDay, con pasti leggeri e "i":[]). Tra alternative metti in "i" la prima.
DIETA:
${text||'(vedi immagini allegate)'}`;
    const opts = {modelTier:'default', cache:false};
    if (images.length) { if (!(await cap.sample.limits()).images) throw new Error('da qui non posso leggere immagini: usa un PDF con testo'); opts.images = images; }
    pending = normalize(await cap.sample.json(prompt, opts)); render();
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
function tick(){
  const now = new Date(), hm = now.toTimeString().slice(0,5);
  const m = MEALS.find(m=>S.settings.times[m.id]===hm);
  if (m && S.settings.notify && window.Notification?.permission==='granted' && window.lastN!==iso(now)+m.id){ window.lastN = iso(now)+m.id;
    const x = S.plan.days[dow(now)][MEALS.indexOf(m)]; navigator.serviceWorker?.ready.then(r=>r.showNotification('È ora: '+m.name,{body:isFree(now)?'Giorno di sgarro':x?.t,icon:'icon-192.png'})); }
  if (tab==='oggi' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) render();
}

/* ---------- rendering ed eventi ---------- */
const ICON = {oggi:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>', settimana:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>', spesa:'<path d="M5 8h14l-1.5 12h-11zM9 8a3 4 0 0 1 6 0"/>', progressi:'<path d="M3 20h18M4 16l5-6 4 3 7-8"/>', altro:'<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>'};
const VIEWS = {oggi:vOggi, settimana:vSettimana, spesa:vSpesa, progressi:vProgressi, altro:vAltro};
const LABEL = {oggi:'Oggi', settimana:'Settimana', spesa:'Spesa', progressi:'Progressi', altro:'Avvisi'};
function render(){
  const y = scrollY;
  $('#app').innerHTML = VIEWS[tab]();
  $('nav').innerHTML = Object.keys(VIEWS).map(k=>`<button data-a="tab" data-v="${k}" ${k===tab?'aria-current="page"':''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>${LABEL[k]}</button>`).join('');
  scrollTo(0,y);
}
document.addEventListener('click', async ev => {
  const b = ev.target.closest('[data-a]'); if (!b) return; const {a,v,m} = b.dataset;
  if (a==='tab'){ tab=v; editDay=editItem=null; render(); scrollTo(0,0); return; }
  if (a==='day') sel = new Date(v+'T12:00');
  if (a==='week') sel = addDays(sel,+v);
  if (a==='today') sel = new Date();
  if (a==='log'){ const e = dayLog(sel)[m]||{}; setLog(sel,{[m]:{...e, s:e.s===v?null:v}}); }
  if (a==='mode') setLog(sel,{mode:v});
  if (a==='edit') editDay = editDay===+v?null:+v;
  if (a==='sw') shopWeek = +v;
  if (a==='custom') editItem = editItem===v?null:v;
  if (a==='savecustom'){ const k = S.settings.store+'|'+v, val = $('#custom-in').value.trim(); if (val) S.shop.custom[k]=val; else delete S.shop.custom[k]; editItem=null; save('shop'); }
  if (a==='clearck'){ delete S.shop.checked[wkKey()]; save('shop'); }
  if (a==='addx'){ const t = $('#extra-in').value.trim(); if (t){ S.shop.extra.push(t); save('shop'); } }
  if (a==='delx'){ S.shop.extra.splice(+v,1); save('shop'); }
  if (a==='copy'){
    const txt = 'Spesa '+STORES[S.settings.store]+'\n'+shopList().items.sort((a,b)=>a.c.localeCompare(b.c)).map(g=>{const p=pickName(g);return `- ${p.name}${p.packs?' x'+p.packs:''} (${qty(g)})`}).concat(S.shop.extra.map(e=>'- '+e)).join('\n');
    try { await navigator.clipboard.writeText(txt); toast('Lista copiata. Incollala su WhatsApp o nelle note.'); }
    catch(e){ const c = $('#copybox'); c.hidden=false; c.value=txt; c.select(); toast('Seleziona il testo e copialo.'); }
    return;
  }
  if (a==='addw'){ const kg = parseFloat($('#wk').value.replace(',','.')), d = $('#wd').value; if (!(kg>30&&kg<300) || !d){ toast('Scrivi un peso valido, per esempio 82,4.'); return; } S.weights = S.weights.filter(x=>x.d!==d).concat({d,kg}); save('weights'); toast('Peso salvato.'); }
  if (a==='delw'){ S.weights = S.weights.filter(x=>x.d!==v); save('weights'); }
  if (a==='ics'){ download('pasti.ics', ics()); return; }
  if (a==='notify'){ if (!S.settings.notify && await Notification.requestPermission()!=='granted'){ toast('Permesso negato dalle impostazioni del telefono.'); return; } S.settings.notify=!S.settings.notify; save('settings'); }
  if (a==='apply'){ try { localStorage.setItem('dieta.prev', JSON.stringify(S.plan)); } catch(e){} S.plan = pending; pending=null; save('plan'); toast('Nuovo piano attivo. Riscarica il calendario per aggiornare i promemoria.'); }
  if (a==='discard') pending=null;
  if (a==='undo'){ S.plan = backup(); localStorage.removeItem('dieta.prev'); save('plan'); toast('Piano precedente ripristinato.'); }
  if (a==='expplan'){ download('piano.json', JSON.stringify(S.plan,null,1)); return; }
  if (a==='expall'){ download('dieta-backup.json', JSON.stringify(S,null,1)); return; }
  render();
});
document.addEventListener('change', ev => {
  const t = ev.target, ds = t.dataset;
  if (t.id==='restore'){ const f=t.files[0]; if (f) f.text().then(x=>{ const d=JSON.parse(x); if (!d.plan?.days) throw 0;
    for (const k in defaults) if (d[k]) { S[k]=d[k]; save(k); } toast('Dati ripristinati.'); render(); }).catch(()=>toast('Questo file non è una copia dell\'app.')); return; }
  if (t.id==='diet-file'){ if (t.files[0]) importDiet(t.files[0]); return; }
  if (ds.note){ setLog(sel,{[ds.note]:{...dayLog(sel)[ds.note], note:t.value.trim()}}); return; }
  if (ds.sup){ setLog(sel,{sup:{...dayLog(sel).sup,[ds.sup]:t.checked}}); return; }
  if ('treat' in ds){ setLog(sel,{treat:t.checked}); }
  else if (ds.check){ const k=wkKey(); (S.shop.checked[k]||={})[ds.check]=t.checked; save('shop'); }
  else if (ds.set){ S.settings[ds.set]=t.value.replace(ds.set==='goal'?',':'§','.'); save('settings'); }
  else if (ds.time){ if (t.value){ S.settings.times[ds.time]=t.value; save('settings'); } return; }
  else if ('cheat' in ds){ S.plan.cheatDay=+t.value; save('plan'); }
  else if (ds.edit){ const [d,i]=ds.edit.split('.').map(Number); const old=S.plan.days[d][i]; S.plan.days[d][i]={...old, t:t.value, proposal:false}; save('plan'); return; }
  else return;
  render();
});
render(); connect(); setInterval(tick, 30000);
if (!window.claude && 'serviceWorker' in navigator && location.protocol==='https:') navigator.serviceWorker.register('sw.js').catch(()=>{});
