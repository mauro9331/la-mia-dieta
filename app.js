/* ---------- calorie ---------- */
const dayLog = d => S.log[iso(d)] || {};
function setLog(d, patch){ const k = iso(d); S.log[k] = {...dayLog(d), ...patch}; save('log'); }
const sum = l => l.reduce((a,v)=>a.map((x,i)=>x+(v?.[i]||0)),[0,0,0,0]);
function ingredients(m, d){
  if (!m) return [];
  if (m.snack) return [SNACK[S.settings.snack]];
  if (m.melon) return [d && (d.getMonth()<5||d.getMonth()>8) ? SNACK.frutta : {n:'Anguria o melone',q:200,u:'g'}];
  const l = [...(m.i||[])];
  if (/olio/i.test(m.t) && !l.some(g=>/^olio/i.test(g.n))) l.push({n:'Olio extravergine',q:10,u:'g'});
  return l;
}
function planned(m, d){
  const l = ingredients(m,d), v = l.map(g=>nutri(g.n,g.q,g.u));
  if (m?.k && (!l.length || v.some(x=>!x))) return [m.k.kcal,m.k.p,m.k.c,m.k.f];
  return sum(v);
}
const FACT = e => e.s==='ok'?1 : e.s==='meno'?(e.f||.5) : e.s==='diverso'?1 : 0;
function eaten(m, d, e){
  if (!e?.s) return [0,0,0,0];
  if (e.s==='diverso' && e.k) return [e.k.kcal,e.k.p||0,e.k.c||0,e.k.f||0];
  return planned(m,d).map(x=>x*FACT(e));
}
const meals = d => S.plan.days[dow(d)];
const free = d => isFree(d) && dayLog(d).mode!=='pulito';
function target(d){
  if (!isFree(d)) return sum(meals(d).map(m=>planned(m,d)));
  const o = [0,1,2,3,4,5,6].filter(i=>i!==S.plan.cheatDay);
  return sum(o.map(i=>sum(S.plan.days[i].map(m=>planned(m,addDays(monday(d),i)))))).map(x=>x/(o.length||1));
}
function consumed(d){
  const L = dayLog(d);
  return sum([...MEALS.map((m,i)=>eaten(free(d)?null:meals(d)[i],d,L[m.id])), ...(L.extra||[]).map(x=>[x.k,x.p,x.c,x.f])]);
}
const WEIGHT = {ok:1, meno:.75, diverso:.4, no:0};
function score(d){
  const L = dayLog(d), done = MEALS.map(m=>L[m.id]?.s).filter(Boolean);
  if (!done.length || free(d)) return null;
  return Math.round(done.reduce((a,s)=>a+WEIGHT[s],0)/done.length*100);
}
const color = s => s==null ? '' : s>=80 ? 'var(--g)' : s>=50 ? 'var(--yellow)' : 'var(--red)';
const n0 = x => Math.round(x).toLocaleString('it-IT');

/* ---------- foto e titoli ---------- */
const KINDS = [
 [/pancake/,'pancake','Pancake con banana'],[/avena/,'oat',"Porridge d'avena"],[/yogurt/,'yogurt','Yogurt bowl'],[/avocado toast/,'salmontoast','Avocado toast al salmone'],[/tostat|marmellata low/,'toast','Toast integrale'],
 [/wasa|azzimo|salmone/,'salmontoast','Crostini salmone e avocado'],[/pasta fredda/,'pastacold','Pasta fredda'],[/penne/,'penne','Insalata di penne'],[/trofie/,'pastared','Trofie al pomodoro'],[/farro/,'farro','Insalata di farro'],
 [/cous/,'couscous','Cous cous'],[/\briso\b/,'rice','Riso e tacchino'],[/strapazzat/,'scrambled','Uova strapazzate'],[/uova sode|3 uova/,'eggsalad','Insalata con uova'],[/bistecca/,'steak','Bistecca o Caesar'],
 [/pesce|salmone|orata/,'fish','Pesce fresco e insalata'],[/cannellini/,'chicken','Pollo e cannellini'],[/sfilacciato|bollito/,'chickensalad','Insalata di pollo'],[/pasta|sugo/,'pastared','Pasta'],[/pollo|tacchino|carne/,'chicken','Proteine e verdure'],
 [/anguria|melone/,'melon','Anguria o melone'],[/insalat|verdur/,'salad','Insalata mista'],[/frutta|frutto/,'fruit','Frutta di stagione']];
function look(m, d){
  if (m?.snack) return {frutta:['fruit','Frutta fresca'],secca:['nuts','Frutta secca'],zerobar:['nuts','Zero Bar']}[S.settings.snack];
  if (m?.melon && d && (d.getMonth()<5||d.getMonth()>8)) return ['fruit','Frutta di stagione'];
  const t = (m?.t||'').toLowerCase(), k = KINDS.find(k=>k[0].test(t));
  return k ? [k[1],k[2]] : ['salad', t?'Piatto del piano':'Niente in programma'];
}
const img = k => `img/${k}.jpg`;

/* ---------- icone ---------- */
const ICONS = {
 home:'<path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10"/>', plan:'<rect x="3" y="5" width="18" height="16" rx="4"/><path d="M3 10h18M8 3v4M16 3v4"/>', bag:'<path d="M5 8h14l-1.2 12H6.2zM9 9V7a3 3 0 0 1 6 0v2"/>', stats:'<path d="M5 20v-7M12 20V4M19 20v-10"/>',
 plus:'<path d="M12 5v14M5 12h14"/>', check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>', x:'<path d="M6 6l12 12M18 6L6 18"/>', half:'<circle cx="12" cy="12" r="8"/><path d="M12 4v16"/>', swap:'<path d="M4 8h14l-4-4M20 16H6l4 4"/>',
 back:'<path d="M15 5l-7 7 7 7"/>', next:'<path d="M9 5l7 7-7 7"/>', leaf:'<path d="M20 4C9 4 4 9 4 16v4c9 0 16-5 16-16zM4 20l9-9"/>', wheat:'<path d="M12 22V8M12 8c0-3 2-5 2-5s1 3-2 5zM12 13c-4 0-6-4-6-4s4-1 6 4zm0 0c4 0 6-4 6-4s-4-1-6 4zM12 19c-4 0-6-4-6-4s4-1 6 4zm0 0c4 0 6-4 6-4s-4-1-6 4z"/>',
 drop:'<path d="M12 3s7 7.5 7 12a7 7 0 0 1-14 0c0-4.500 7-12 7-12z"/>', fire:'<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2.500 1.500-4 2.500-5 0 2 1 3 2 3 0-3 0-6 1.500-9z"/>', bell:'<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>', edit:'<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/>'};
const ico = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>`;
function ring(pct, size, label, sub){
  const r = 42, C = 2*Math.PI*r;
  return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="${label} ${sub||''}"><circle cx="50" cy="50" r="${r}" fill="none" stroke="var(--line)" stroke-width="11"/><circle cx="50" cy="50" r="${r}" fill="none" stroke="var(--g)" stroke-width="11" stroke-linecap="round" stroke-dasharray="${Math.min(pct,1)*C} ${C}" transform="rotate(-90 50 50)" opacity="${pct>0?1:0}"/><text x="50" y="${sub?52:57}" text-anchor="middle" font-size="21">${label}</text>${sub?`<text x="50" y="66" text-anchor="middle" font-size="10" style="fill:var(--mute)">${sub}</text>`:''}</svg>`;
}
const macroTiles = (v,t) => `<div class="macros">${[['Proteine',1,'leaf','var(--g)'],['Carbo',2,'wheat','var(--orange)'],['Grassi',3,'drop','var(--blue)']].map(([n,i,k,c])=>`<div class="macro"><span style="color:${c}">${ico(k)}</span><small>${n}</small><b>${n0(v[i])} g</b>${t?`<small>di ${n0(t[i])}</small>`:''}</div>`).join('')}<div class="macro"><span style="color:var(--red)">${ico('fire')}</span><small>Kcal</small><b>${n0(v[0])}</b>${t?`<small>di ${n0(t[0])}</small>`:''}</div></div>`;

/* ---------- stato interfaccia ---------- */
let tab = 'home', sel = new Date(), sheet = null, planDay = dow(new Date()), statMode = 'week', editDay = null, openItem = null, installEvt = null;
const STATES = [['ok','Fatto','check'],['meno','Meno','half'],['diverso','Diverso','swap'],['no','Saltato','x']];
function currentMeal(){
  const hm = new Date().toTimeString().slice(0,5), L = dayLog(new Date());
  const open = MEALS.map((m,i)=>i).filter(i=>!L[MEALS[i].id]?.s);
  const due = open.filter(i=>S.settings.times[MEALS[i].id]<=hm).pop();
  return due ?? open.find(i=>S.settings.times[MEALS[i].id]>hm) ?? null;
}

/* ---------- schermate ---------- */
function mealRow(i, d){
  const m = MEALS[i], e = dayLog(d)[m.id]||{}, x = meals(d)[i], fr = free(d);
  const [k,title] = fr ? ['fruit','Libero'] : look(x,d);
  const kc = e.s ? eaten(fr?null:x,d,e)[0] : fr ? 0 : planned(x,d)[0];
  const st = STATES.find(s=>s[0]===e.s);
  return `<div class="meal ${e.s||''}"><button class="open" data-a="meal" data-v="${i}"><img src="${img(k)}" alt="" loading="lazy"><span class="grow"><small>${m.name} · ${S.settings.times[m.id]}</small><b>${title}</b><small>${fr&&!e.s?'quello che vuoi':n0(kc)+' kcal'}</small></span></button>
  <button class="check ${e.s||''}" data-a="quick" data-v="${i}" aria-label="${st?st[1]+': tocca per togliere':'Segna '+m.name+' come fatto'}">${ico(st?st[2]:'plus')}</button></div>`;
}
function weekStrip(){
  const w = Array.from({length:7},(_,i)=>addDays(monday(sel),i));
  return `<div class="row between nowrap"><button class="ib" data-a="week" data-v="-7" aria-label="Settimana precedente">${ico('back')}</button><button data-a="today">${iso(sel)===iso(new Date())?'Oggi, ':''}${DN[dow(sel)].slice(0,3)} ${fmt(sel)}</button><button class="ib" data-a="week" data-v="7" aria-label="Settimana successiva">${ico('next')}</button></div>
  <div class="days">${w.map(x=>`<button data-a="day" data-v="${iso(x)}" aria-pressed="${iso(x)===iso(sel)}"><small>${DN[dow(x)].slice(0,3)}</small><b>${x.getDate()}</b><span class="dot" style="background:${color(score(x))||'var(--line)'}"></span></button>`).join('')}</div>`;
}
function installCard(){
  const inst = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (window.claude || inst || S.profile.hideInstall) return '';
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  return `<div class="card"><div class="row between nowrap"><h2>Metti l'app sul telefono</h2><button data-a="hideinstall" aria-label="Chiudi">${ico('x')}</button></div>
  ${installEvt?'<button class="btn" data-a="install">Installa ora</button>':`<p class="mute">${ios?'In Safari tocca Condividi, poi "Aggiungi alla schermata Home".':'Apri il menu del browser e scegli "Installa app" o "Aggiungi a schermata Home".'}</p>`}</div>`;
}
function vHome(){
  const d = sel, today = iso(d)===iso(new Date()), T = target(d), C = consumed(d), left = T[0]-C[0], h = new Date().getHours();
  const hello = h<13?'Buongiorno':h<18?'Buon pomeriggio':'Buonasera', name = S.profile.name;
  const L = dayLog(d), cur = today && !free(d) ? currentMeal() : null, water = L.water||0;
  let hero = '';
  if (cur!=null){
    const x = meals(d)[cur], [k,title] = look(x,d), kc = planned(x,d)[0];
    hero = `<button class="hero" data-a="meal" data-v="${cur}"><img src="${img(k)}" alt=""><span><small>${S.settings.times[MEALS[cur].id]<=new Date().toTimeString().slice(0,5)?'È ora di':'Il prossimo'}: ${MEALS[cur].name.toLowerCase()} · ${S.settings.times[MEALS[cur].id]}</small><b>${title}</b><small>${n0(kc)} kcal · dopo ti restano ${n0(Math.max(0,left-kc))} kcal</small></span></button>`;
  }
  return `<header class="row between nowrap"><div class="grow"><h1>${hello}${name?', '+esc(name):''} 👋</h1><small>${today?'Ecco la tua giornata':DN[dow(d)]+' '+fmt(d)}</small></div><button class="ib avatar" data-a="tab" data-v="profile" aria-label="Profilo e impostazioni">${esc(name[0]?.toUpperCase()||'☰')}</button></header>
  ${weekStrip()}
  <section class="card"><div class="goal"><div class="grow"><small>${left>=0?'Ti mancano':'Sei sopra di'}</small><div class="big">${n0(Math.abs(left))} <small>kcal</small></div><small>Mangiate ${n0(C[0])} su ${n0(T[0])}</small></div>${ring(C[0]/(T[0]||1),104,Math.round(C[0]/(T[0]||1)*100)+'%')}</div><div class="bar"><i style="width:${Math.min(100,C[0]/(T[0]||1)*100)}%"></i></div></section>
  ${installCard()}${macroTiles(C,T)}${hero}
  ${isFree(d)?`<section class="card"><h2>Giorno di sgarro 🍕</h2><div class="seg"><button data-a="mode" data-v="pulito" aria-pressed="${L.mode==='pulito'}">Mangio pulito</button><button data-a="mode" data-v="libero" aria-pressed="${L.mode==='libero'}">Quello che mi pare</button></div></section>`:''}
  <div class="row between"><h2>I pasti</h2><small>Tocca il + per segnare "fatto"</small></div>
  ${MEALS.map((m,i)=>mealRow(i,d)).join('')}
  ${(L.extra||[]).length?`<section class="card"><h3>Extra</h3>${L.extra.map((x,i)=>`<div class="line"><div>${esc(x.n)}<br><small>${n0(x.k)} kcal</small></div><button data-a="delextra" data-v="${i}" aria-label="Togli ${esc(x.n)}">${ico('x')}</button></div>`).join('')}</section>`:''}
  <section class="card"><div class="row between"><h2>Acqua</h2><small>${water} di 8 bicchieri</small></div><div class="glasses">${Array.from({length:8},(_,i)=>`<button class="${i<water?'on':''}" data-a="water" data-v="${i+1}" aria-label="${i+1} bicchieri">${ico('drop')}</button>`).join('')}</div></section>
  <section class="card"><h2>Integratori</h2>${S.plan.supplements.map((s,i)=>`<div class="line"><div>${esc(s)}</div><button class="tick" data-a="sup" data-v="${i}" aria-pressed="${!!L.sup?.[i]}" aria-label="Preso">${ico('check')}</button></div>`).join('')||'<small>Nessuno nel piano.</small>'}</section>`;
}
function vPlan(){
  const di = planDay, d = addDays(monday(new Date()),di), v = sum(S.plan.days[di].map(m=>planned(m,d)));
  return `<header class="row between nowrap"><h1>Il tuo piano</h1><button class="ib" data-a="edit" aria-label="Modifica il giorno">${ico(editDay===di?'check':'edit')}</button></header>
  <div class="chips">${DN.map((n,i)=>`<button data-a="pday" data-v="${i}" aria-pressed="${i===di}">${n}${S.plan.cheatDay===i?' 🍕':''}</button>`).join('')}</div>
  ${S.plan.cheatDay===di?'<div class="note">Giorno di sgarro: mangia pulito seguendo la traccia qui sotto, oppure quello che ti pare.</div>':''}
  ${macroTiles(v)}
  ${MEALS.map((m,i)=>{const x=S.plan.days[di][i], [k,title]=look(x,d); return `<article class="card"><div class="row nowrap"><img src="${img(k)}" alt="" loading="lazy" style="width:76px;height:76px;border-radius:18px;object-fit:cover"><div class="grow"><small>${m.name}</small><h3>${title}</h3><small>${n0(planned(x,d)[0])} kcal</small></div></div>
    ${editDay===di?`<textarea rows="3" id="e${di}-${i}" data-edit="${di}.${i}">${esc(x.t)}</textarea>`:`<p>${esc(x.t)||'<span class="mute">—</span>'}</p>`}${x.proposal?'<div class="note">Nel PDF questa cena è vuota: è una mia proposta, confermala col nutrizionista.</div>':''}</article>`}).join('')}
  <label class="card">Giorno di sgarro<select id="cheat" data-cheat><option value="-1">Nessuno</option>${DN.map((n,i)=>`<option value="${i}" ${S.plan.cheatDay===i?'selected':''}>${n}</option>`).join('')}</select></label>
  <button class="btn ghost wide" data-a="tab" data-v="profile">Carica una nuova dieta (PDF)</button>`;
}
const CATS = {Ortofrutta:'🥑','Banco fresco':'🐟',Frigo:'🥛',Forno:'🍞',Dispensa:'🫙'};
function vShop(){
  const {start,from,items} = shopList(), ck = S.shop.checked[wkKey()]||{};
  const cats = {}; items.forEach(g=>(cats[g.c]||=[]).push(g));
  const done = items.filter(g=>ck[g.k]).length;
  const row = g => { const p = pickName(g), o = openItem===g.k; return `<div class="${ck[g.k]?'done':''}" style="border-top:1px solid var(--line)"><div class="line" style="border:0"><button class="tick" data-a="check" data-v="${esc(g.k)}" aria-pressed="${!!ck[g.k]}" aria-label="Preso: ${esc(g.n)}">${ico('check')}</button>
    <button class="grow" style="text-align:left" data-a="item" data-v="${esc(g.k)}" aria-expanded="${o}"><b class="name">${esc(p.name)}</b><br><small>${qty(g)}${p.packs?' · '+p.packs+' conf.':''} · ${esc(g.n)}</small></button>${p.how==='visto online'?'<span class="tag">online</span>':''}</div>
    ${o?`<div style="padding:0 0 12px 40px;display:flex;flex-direction:column;gap:8px"><small>${p.url?`<a href="${esc(p.url)}" target="_blank" rel="noopener">Dove l'ho visto</a>`:'Prodotto: '+p.how}${p.note?' · '+esc(p.note):''}</small>${p.alts?.length?`<small>Alternative: ${p.alts.map(a=>esc(a.n)).join('; ')}</small>`:''}<div class="row nowrap"><input id="custom-in" placeholder="Nome che trovi sullo scaffale" value="${esc(S.shop.custom[S.settings.store+'|'+g.k])}"><button class="btn" data-a="savecustom" data-v="${esc(g.k)}">Salva</button></div></div>`:''}</div>`; };
  return `<header><h1>La spesa</h1><small>Dal ${fmt(addDays(start,from))} al ${fmt(addDays(start,6))}, sgarro escluso</small></header>
  <div class="seg"><button data-a="sw" data-v="0" aria-pressed="${shopWeek===0}">Questa settimana</button><button data-a="sw" data-v="1" aria-pressed="${shopWeek===1}">La prossima</button></div>
  <div class="chips">${Object.entries(STORES).map(([k,v])=>`<button data-a="store" data-v="${k}" aria-pressed="${S.settings.store===k}">${v}</button>`).join('')}</div>
  <section class="card"><div class="row between"><h2>${done} di ${items.length} nel carrello</h2><button data-a="clearck">Azzera</button></div><div class="bar"><i style="width:${done/(items.length||1)*100}%"></i></div><button class="btn wide" data-a="copy">Copia la lista</button><textarea id="copybox" rows="8" hidden></textarea></section>
  ${Object.entries(cats).map(([c,l])=>`<section class="card" style="gap:0"><h2 style="padding-bottom:10px">${CATS[c]||'🛒'} ${esc(c)}</h2>${l.map(row).join('')}</section>`).join('')||'<section class="card">Niente da comprare per questi giorni. Guarda la prossima settimana.</section>'}
  <section class="card"><h2>Altro</h2>${S.shop.extra.map((e,i)=>`<div class="line"><div>${esc(e)}</div><button data-a="delx" data-v="${i}" aria-label="Togli">${ico('x')}</button></div>`).join('')}<div class="row nowrap"><input id="extra-in" placeholder="Es. whey, caffè"><button class="btn" data-a="addx">Aggiungi</button></div></section>
  <small>"online" significa che ho visto il prodotto in un catalogo o volantino, anche di mesi fa: verifica sullo scaffale. La spesa online di Pim consegna solo dentro il Raccordo.</small>`;
}
function barChart(days){
  const vals = days.map(d=>consumed(d)[0]), tg = days.map(d=>target(d)[0]), max = Math.max(...vals,...tg,1)*1.12;
  return `<svg class="chart" viewBox="0 0 320 170" role="img" aria-label="Calorie mangiate per giorno">${days.map((d,i)=>{const x=10+i*44, h=vals[i]/max*128, th=tg[i]/max*128, now=iso(d)===iso(new Date());
    return `<rect x="${x}" y="${142-th}" width="26" height="${th}" rx="9" fill="var(--soft)"/><rect x="${x}" y="${142-h}" width="26" height="${h}" rx="${Math.min(9,h/2)}" fill="${now?'var(--g2)':'var(--g)'}"/>${vals[i]?`<text x="${x+13}" y="${136-Math.max(h,th)}" text-anchor="middle" fill="var(--ink)">${n0(vals[i])}</text>`:''}<text x="${x+13}" y="160" text-anchor="middle" fill="var(--mute)">${DN[i].slice(0,3)}</text>`}).join('')}</svg>`;
}
function donut(v){
  const kc = [v[1]*4,v[2]*4,v[3]*9], tot = kc[0]+kc[1]+kc[2]; let off = 0; const C = 2*Math.PI*40, cols=['var(--g)','var(--yellow)','var(--red)'];
  return `<div class="row nowrap" style="gap:18px"><svg class="ring" width="130" height="130" viewBox="0 0 100 100" role="img" aria-label="Ripartizione dei macronutrienti"><circle cx="50" cy="50" r="40" fill="none" stroke="var(--line)" stroke-width="13"/>${tot?kc.map((k,i)=>{const l=k/tot*C, s=`<circle cx="50" cy="50" r="40" fill="none" stroke="${cols[i]}" stroke-width="13" stroke-dasharray="${l} ${C-l}" stroke-dashoffset="${-off}" transform="rotate(-90 50 50)"/>`; off+=l; return s;}).join(''):''}<text x="50" y="52" text-anchor="middle" font-size="17">${n0(v[0])}</text><text x="50" y="65" text-anchor="middle" font-size="9" style="fill:var(--mute)">kcal</text></svg>
  <div class="grow">${['Proteine','Carbo','Grassi'].map((n,i)=>`<div class="legend"><i style="background:${cols[i]}"></i><span>${n}</span><span>${tot?Math.round(kc[i]/tot*100):0}%</span></div>`).join('')}</div></div>`;
}
function weightChart(w){
  if (w.length<2) return '<small>Con due pesate compare il grafico.</small>';
  const ks=w.map(x=>x.kg), t=w.map(x=>+new Date(x.d)), goal=+S.settings.goal||null;
  const lo=Math.min(...ks,goal??Infinity)-.5, hi=Math.max(...ks,goal??-Infinity)+.5;
  const X=v=>36+(v-t[0])/((t.at(-1)-t[0])||1)*276, Y=v=>10+(hi-v)/(hi-lo)*130;
  return `<svg class="chart" viewBox="0 0 320 165" role="img" aria-label="Andamento del peso">${[lo+.5,(lo+hi)/2,hi-.5].map(v=>`<line x1="36" x2="312" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="0" y="${Y(v)+4}" fill="var(--mute)">${v.toFixed(1)}</text>`).join('')}${goal?`<line x1="36" x2="312" y1="${Y(goal)}" y2="${Y(goal)}" stroke="var(--orange)" stroke-dasharray="5 4"/>`:''}<polyline points="${w.map((x,i)=>X(t[i])+','+Y(x.kg)).join(' ')}" fill="none" stroke="var(--g)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(t.at(-1))}" cy="${Y(ks.at(-1))}" r="5" fill="var(--g)"/><text x="36" y="160" fill="var(--mute)">${fmt(new Date(w[0].d+'T12:00'))}</text><text x="312" y="160" text-anchor="end" fill="var(--mute)">${fmt(new Date(w.at(-1).d+'T12:00'))}</text></svg>`;
}
function vStats(){
  const now = new Date(), week = Array.from({length:7},(_,i)=>addDays(monday(now),i));
  const month = Array.from({length:35},(_,i)=>addDays(monday(now),i-28));
  const w = [...S.weights].sort((a,b)=>a.d.localeCompare(b.d));
  let body = '';
  if (statMode==='day') { const C=consumed(now), T=target(now);
    body = `<section class="card"><h2>Oggi</h2>${donut(C)}</section>${macroTiles(C,T)}<section class="card"><h3>Pasto per pasto</h3>${MEALS.map((m,i)=>`<div class="line"><div>${m.name}</div><b>${n0(eaten(free(now)?null:meals(now)[i],now,dayLog(now)[m.id])[0])} <small>/ ${n0(free(now)?0:planned(meals(now)[i],now)[0])}</small></b></div>`).join('')}</section>`; }
  if (statMode==='week') { const tot = sum(week.map(consumed)), sc = week.map(score).filter(x=>x!=null);
    body = `<section class="card"><div><small>Calorie di questa settimana</small><div class="big">${n0(tot[0])} <small>kcal</small></div></div>${barChart(week)}<small>La barra chiara è il piano, quella piena ciò che hai segnato.</small></section><section class="card"><h2>Macro della settimana</h2>${donut(tot)}</section><section class="card"><div class="row between"><h2>Aderenza</h2><h1>${sc.length?Math.round(sc.reduce((a,b)=>a+b)/sc.length)+'%':'—'}</h1></div></section>`; }
  if (statMode==='month') { const count={ok:0,meno:0,diverso:0,no:0}; month.forEach(d=>MEALS.forEach(m=>{const s=dayLog(d)[m.id]?.s; if(s) count[s]++;}));
    const notes = Object.keys(S.log).sort().reverse().flatMap(k=>MEALS.filter(m=>S.log[k][m.id]?.note).map(m=>`<div class="line"><div><small>${fmt(new Date(k+'T12:00'))} · ${m.name}</small><br>${esc(S.log[k][m.id].note)}</div></div>`)).slice(0,12);
    body = `<section class="card"><h2>Ultime 5 settimane</h2><div class="cal">${month.map(d=>{const s=score(d); return `<i style="${s!=null?'background:'+color(s)+';color:var(--on)':''}" title="${fmt(d)}${s!=null?': '+s+'%':''}">${d.getDate()}</i>`}).join('')}</div><small>Verde dall'80%, giallo dal 50%, rosso sotto.</small><div class="row">${STATES.map(([s,l])=>`<span class="tag">${l}: ${count[s]}</span>`).join('')}</div></section><section class="card"><h2>Le tue note</h2>${notes.join('')||'<small>Quello che scrivi sui pasti compare qui.</small>'}</section>`; }
  if (statMode==='weight') body = `<section class="card">${w.length?`<div class="row between"><div class="big">${w.at(-1).kg.toLocaleString('it-IT')} <small>kg</small></div>${w.length>1?`<span class="tag">${(w.at(-1).kg-w[0].kg>0?'+':'')+(w.at(-1).kg-w[0].kg).toFixed(1)} kg</span>`:''}</div>`:'<h2>Il tuo peso</h2>'}${weightChart(w)}</section>
    <section class="card"><h3>Nuova pesata</h3><div class="row nowrap"><input type="date" id="wd" value="${iso(now)}"><input id="wk" inputmode="decimal" placeholder="kg"></div><button class="btn wide" data-a="addw">Salva il peso</button><label>Obiettivo (kg)<input id="goal" data-set="goal" inputmode="decimal" value="${esc(S.settings.goal)}"></label></section>
    ${w.length?`<section class="card">${w.slice(-8).reverse().map(x=>`<div class="line"><div>${fmt(new Date(x.d+'T12:00'))}</div><div class="row"><b>${x.kg.toLocaleString('it-IT')} kg</b><button data-a="delw" data-v="${x.d}" aria-label="Elimina">${ico('x')}</button></div></div>`).join('')}</section>`:''}`;
  return `<header><h1>Statistiche</h1></header><div class="seg">${[['day','Giorno'],['week','Settimana'],['month','Mese'],['weight','Peso']].map(([k,l])=>`<button data-a="stat" data-v="${k}" aria-pressed="${statMode===k}">${l}</button>`).join('')}</div>${body}`;
}
function vProfile(){
  const t = S.settings.times;
  return `<header class="row nowrap"><button class="ib" data-a="tab" data-v="home" aria-label="Indietro">${ico('back')}</button><h1>Profilo</h1></header>
  <section class="card"><label>Come ti chiami<input id="name" data-prof="name" value="${esc(S.profile.name)}" autocomplete="given-name"></label><label>Tema<select id="theme" data-prof="theme"><option value="auto">Automatico</option><option value="light" ${S.profile.theme==='light'?'selected':''}>Chiaro</option><option value="dark" ${S.profile.theme==='dark'?'selected':''}>Scuro</option></select></label>
  <label>Il mio spuntino<select id="snack" data-set="snack">${[['frutta','Frutta fresca'],['zerobar','Zero Bar'],['secca','Frutta secca']].map(([k,l])=>`<option value="${k}" ${S.settings.snack===k?'selected':''}>${l}</option>`).join('')}</select></label></section>
  <section class="card"><h2>Promemoria pasti</h2>${MEALS.map(m=>`<label class="row between nowrap"><span>${m.name}</span><input type="time" id="t-${m.id}" data-time="${m.id}" value="${t[m.id]}" style="width:140px"></label>`).join('')}
  <button class="btn wide" data-a="ics">${ico('bell')} Aggiungi al calendario</button><small>Apri il file e scegli "Aggiungi tutti": il telefono suona anche ad app chiusa. Se cambi orari, cancella il vecchio calendario e rifallo.</small>
  ${'Notification' in window && !window.claude?`<button class="btn ghost wide" data-a="notify">${S.settings.notify?'Disattiva':'Attiva'} notifiche con app aperta</button>`:''}</section>
  <section class="card"><h2>Nuova dieta</h2><small>${cap.sample?"Scegli il PDF o la foto: Claude la legge e tu controlli l'anteprima.":"Scegli il PDF della dieta. Lo leggo sul tuo telefono, senza inviarlo a nessuno, e tu controlli l'anteprima. Le foto e le scansioni non le leggo."}</small><input type="file" id="diet-file" accept=".pdf,.json,application/pdf${cap.sample?',image/*,.txt':''}"><p id="diet-status" class="mute" role="status"></p>
  <div class="row"><button class="btn ghost" data-a="expplan">Esporta piano</button>${backup()?'<button class="btn ghost" data-a="undo">Piano precedente</button>':''}</div></section>
  <section class="card"><h2>I tuoi dati</h2><button class="btn ghost wide" data-a="expall">Scarica una copia</button><label>Ripristina da una copia<input type="file" id="restore" accept=".json"></label></section>
  <details class="card"><summary><b>Come calcolo le calorie · Foto</b></summary><small>Sono stime con valori medi per 100 g, pasta e cereali pesati crudi, 10 g d'olio dove il piano lo cita senza quantità. Non sostituiscono il nutrizionista.</small><small>Foto da Open Images, licenza <a href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noopener">CC BY 2.0</a>, ritagliate. Autori: ${Object.values(CREDITS).map(([a,u])=>/^https?:/.test(u)?`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(a)}</a>`:esc(a)).join(', ')}.</small></details>`;
}

const backup = () => { try { return JSON.parse(localStorage.getItem('dieta.prev')); } catch(e){ return null; } };
/* ---------- fogli dal basso ---------- */
function shMeal(i){
  const d = sel, m = MEALS[i], e = dayLog(d)[m.id]||{}, fr = free(d), x = meals(d)[i];
  const [k,title] = fr?['fruit','Libero']:look(x,d), v = fr?[0,0,0,0]:planned(x,d);
  const T = target(d)[0], C = consumed(d)[0], rest = T - C - (e.s?0:v[0]);
  return `<img class="photo" src="${img(k)}" alt="${title}"><div><small>${m.name} · ${DN[dow(d)]} alle ${S.settings.times[m.id]}</small><h1>${title}</h1><p>${fr?'Quello che vuoi. Se segni "Diverso" puoi scrivere cosa.':esc(x.t)}</p></div>
  <div class="states">${STATES.map(([s,l,c])=>`<button class="${s}" data-a="log" data-m="${i}" data-v="${s}" aria-pressed="${e.s===s}">${ico(c)}${l}</button>`).join('')}</div>
  ${e.s==='meno'?`<div class="seg">${[.25,.5,.75].map(f=>`<button data-a="frac" data-m="${i}" data-v="${f}" aria-pressed="${(e.f||.5)===f}">Circa ${f*100}%</button>`).join('')}</div>`:''}
  ${e.s&&e.s!=='ok'?`<input id="note" data-note="${m.id}" placeholder="${e.s==='diverso'?'Cosa hai mangiato?':'Nota (facoltativa)'}" value="${esc(e.note)}">`:''}
  ${e.s==='diverso'?`<div class="row nowrap"><input id="kcal" data-kcal="${m.id}" inputmode="numeric" placeholder="Calorie mangiate" value="${e.k?Math.round(e.k.kcal):''}">${cap.sample?`<button class="btn" data-a="estimate" data-v="${i}">Stima</button>`:''}</div><small id="est" role="status">${e.k?'Calorie inserite.':'Finché non le scrivi, conto quelle del piano.'}</small>`:''}
  ${x.treat&&!fr?`<button class="btn ghost" data-a="treat">${dayLog(d).treat?'✓ ':''}Ho mangiato bistecca o Caesar</button><small>Questo mese: ${Object.keys(S.log).filter(k=>k.startsWith(iso(d).slice(0,7))&&S.log[k].treat).length} volte (massimo 2 bistecche e 2 Caesar).</small>`:''}
  ${x.proposal&&!fr?'<div class="note">Nel PDF questa cena è vuota: è una mia proposta, confermala col nutrizionista.</div>':''}
  ${x.melon&&!fr&&(d.getMonth()<5||d.getMonth()>8)?'<div class="note">Il piano dice anguria o melone: fuori stagione, conto 150 g di altra frutta.</div>':''}
  ${fr?'':macroTiles(v)}
  <div class="note">${e.s?`Oggi hai mangiato ${n0(C)} kcal. Te ne ${T-C>=0?'restano '+n0(T-C):'avanzano in più '+n0(C-T)}.`:`Se lo mangi tutto arrivi a ${n0(C+v[0])} kcal e te ne restano ${n0(Math.max(0,rest))}.`}</div>
  ${fr||!ingredients(x,d).length?'':`<section class="card"><h3>Ingredienti</h3>${ingredients(x,d).map(g=>{const n=nutri(g.n,g.q,g.u); return `<div class="line"><div>${esc(g.n)}<br><small>${g.q} ${g.u}</small></div><b>${n?n0(n[0])+' kcal':'—'}</b></div>`}).join('')}</section>`}`;
}
function shAdd(){
  return `<h1>Aggiungi un extra</h1><small>Qualcosa fuori piano: lo conto nelle calorie di ${iso(sel)===iso(new Date())?'oggi':fmt(sel)}.</small>
  <label>Alimento<input id="food" list="foods" placeholder="Es. gelato, whey, cornetto"></label><datalist id="foods">${FOODS.map(f=>`<option value="${esc(f[0])}">`).join('')}</datalist>
  <div class="row nowrap"><label class="grow">Grammi<input id="grams" inputmode="numeric" placeholder="100"></label><label class="grow">Oppure kcal<input id="xk" inputmode="numeric" placeholder="auto"></label></div>
  <button class="btn wide" data-a="saveextra">Aggiungi</button><button class="btn ghost wide" data-a="whey">+ Whey 30 g</button>
  <h3>Oppure segna un pasto del piano</h3>${MEALS.map((m,i)=>mealRow(i,sel)).join('')}`;
}
function shPreview(){
  if (!pending) return '';
  const kc = m => sum(ingredients(m,new Date()).map(g=>nutri(g.n,g.q,g.u)))[0] || m.k?.kcal || 0;
  return `<h1>Controlla la tua dieta</h1><div class="note">Confronta pasti e quantità con il PDF. Le calorie sono stime. Se qualcosa non torna, dopo puoi correggere il testo in Piano.</div>${pending.repeated?`<div class="note">Nel PDF ho trovato solo ${pending.repeated===1?'un giorno':pending.repeated+' giorni'}: ${pending.repeated===1?'lo ripeto':'li ripeto a rotazione'} per tutta la settimana.</div>`:''}
  ${pending.days.map((d,i)=>`<details class="card" ${i===0?'open':''}><summary><b>${DN[i]}</b> <small>${i===pending.cheatDay?'sgarro · ':''}${n0(d.reduce((a,m)=>a+kc(m),0))} kcal</small></summary>${d.map((m,j)=>`<div class="line"><div><b>${MEALS[j].name}</b><br>${esc(m.t)||'<span class="mute">vuoto</span>'}<br><small>${m.i.map(g=>esc(g.n)+' '+g.q+' '+g.u).join(' · ')}</small></div></div>`).join('')}</details>`).join('')}
  ${pending.supplements.length?`<section class="card"><h3>Integratori</h3>${pending.supplements.map(x=>`<div class="line"><div>${esc(x)}</div></div>`).join('')}</section>`:''}
  <button class="btn wide" data-a="apply">Usa questa dieta</button><button class="btn ghost wide" data-a="close">Annulla</button>`;
}
const VIEWS = {home:vHome, plan:vPlan, shop:vShop, stats:vStats, profile:vProfile};
function render(){
  const y = scrollY;
  if (S.profile.theme!=='auto') document.documentElement.dataset.theme = S.profile.theme; else if (!window.claude) delete document.documentElement.dataset.theme;
  $('#app').innerHTML = VIEWS[tab]();
  const nb = (k,i,l) => `<button data-a="tab" data-v="${k}" ${tab===k?'aria-current="page"':''}>${ico(i)}${l}</button>`;
  $('nav').innerHTML = nb('home','home','Home')+nb('plan','plan','Piano')+`<button class="plus" data-a="add" aria-label="Aggiungi">${ico('plus')}</button>`+nb('shop','bag','Spesa')+nb('stats','stats','Statistiche');
  $('#welcome').innerHTML = S.profile.seen ? '' : `<div class="welcome"><img src="img/bowl.jpg" alt="Ciotola di frutta fresca"><div><h1>Mangia bene,<br>vivi meglio.</h1><p class="mute">Il tuo piano, le calorie, la spesa e i progressi in un posto solo.</p><label>Come ti chiami?<input id="wname" autocomplete="given-name"></label><button class="btn wide" data-a="start">Inizia</button></div></div>`;
  paintSheet(false);
  scrollTo(0,y);
}
function paintSheet(anim){
  const el = $('#sheet'), top = el.querySelector('.panel')?.scrollTop||0;
  if (!sheet){ el.innerHTML=''; document.body.style.overflow=''; return; }
  const body = sheet.t==='meal'?shMeal(sheet.i):sheet.t==='add'?shAdd():shPreview();
  el.innerHTML = `<div class="panel ${anim?'anim':''}" role="dialog" aria-modal="true"><div class="row between nowrap" style="justify-content:flex-end"><button class="ib" data-a="close" aria-label="Chiudi">${ico('x')}</button></div>${body}</div>`;
  document.body.style.overflow='hidden';
  el.querySelector('.panel').scrollTop = anim?0:top;
}
function openSheet(s){ const was = !!sheet; sheet = s; if (!was) try { history.pushState({sheet:1},''); } catch(e){} paintSheet(!was); }
function closeSheet(){ if (!sheet) return; sheet = null; if (history.state?.sheet) history.back(); render(); }
addEventListener('popstate', ()=>{ if (sheet){ sheet=null; render(); } });
addEventListener('keydown', e=>{ if (e.key==='Escape') closeSheet(); });

/* ---------- eventi ---------- */
const num = v => parseFloat(String(v).replace(',','.'));
const buzz = () => { try { navigator.vibrate?.(12); } catch(e){} };
const entry = i => dayLog(sel)[MEALS[i].id]||{};
document.addEventListener('click', async ev => {
  if (ev.target.id==='sheet'){ closeSheet(); return; }
  const b = ev.target.closest('[data-a]'); if (!b) return; const {a,v,m} = b.dataset;
  if (a==='tab'){ tab=v; editDay=openItem=null; if (sheet) closeSheet(); render(); scrollTo(0,0); return; }
  if (a==='meal'){ openSheet({t:'meal',i:+v}); return; }
  if (a==='add'){ openSheet({t:'add'}); return; }
  if (a==='close'){ closeSheet(); return; }
  if (a==='quick'){ buzz(); setLog(sel,{[MEALS[+v].id]:{...entry(+v), s:entry(+v).s?null:'ok'}}); }
  if (a==='log'){ buzz(); setLog(sel,{[MEALS[+m].id]:{...entry(+m), s:entry(+m).s===v?null:v}}); }
  if (a==='frac') setLog(sel,{[MEALS[+m].id]:{...entry(+m), f:+v}});
  if (a==='estimate'){
    const note = $('#note').value.trim(), out = $('#est'); if (!note){ out.textContent='Scrivi prima cosa hai mangiato.'; return; }
    b.disabled = true; out.textContent='Sto stimando…';
    try { const r = await cap.sample.json(`Stima calorie e macro di questo pasto (porzione da adulto se non indicata): ${JSON.stringify(note)}. Rispondi solo JSON {"kcal":n,"p":n,"c":n,"f":n}.`, {modelTier:'default'});
      if (!(+r.kcal>0)) throw 0; setLog(sel,{[MEALS[+v].id]:{...entry(+v), note, k:{kcal:+r.kcal,p:+r.p||0,c:+r.c||0,f:+r.f||0}}}); paintSheet(false); }
    catch(e){ out.textContent='Non riesco a stimare ora: scrivi le calorie a mano.'; b.disabled=false; }
    return;
  }
  if (a==='treat') setLog(sel,{treat:!dayLog(sel).treat});
  if (a==='day') sel = new Date(v+'T12:00');
  if (a==='week') sel = addDays(sel,+v);
  if (a==='today') sel = new Date();
  if (a==='mode') setLog(sel,{mode:v});
  if (a==='water'){ buzz(); setLog(sel,{water:dayLog(sel).water===+v ? +v-1 : +v}); }
  if (a==='sup'){ buzz(); setLog(sel,{sup:{...dayLog(sel).sup,[v]:!dayLog(sel).sup?.[v]}}); }
  if (a==='delextra') setLog(sel,{extra:dayLog(sel).extra.filter((_,i)=>i!==+v)});
  if (a==='saveextra' || a==='whey'){
    const n = a==='whey'?'Whey':$('#food').value.trim(), g = a==='whey'?30:num($('#grams').value)||100, kc = a==='whey'?0:num($('#xk').value);
    const est = nutri(n,g,'g');
    if (!n || (!(kc>0) && !est)){ toast(n?'Non conosco questo alimento: scrivi le kcal.':'Scrivi cosa hai mangiato.'); return; }
    const x = kc>0 ? {n,k:kc,p:0,c:0,f:0} : {n:n+' '+g+' g',k:est[0],p:est[1],c:est[2],f:est[3]};
    setLog(sel,{extra:[...(dayLog(sel).extra||[]),x]}); buzz(); closeSheet(); toast('Aggiunto: '+n+'.'); return;
  }
  if (a==='pday'){ planDay=+v; editDay=null; }
  if (a==='edit') editDay = editDay===planDay?null:planDay;
  if (a==='sw') shopWeek = +v;
  if (a==='store'){ S.settings.store=v; save('settings'); }
  if (a==='item') openItem = openItem===v?null:v;
  if (a==='check'){ buzz(); const k=wkKey(); (S.shop.checked[k]||={})[v]=!S.shop.checked[k]?.[v]; save('shop'); }
  if (a==='savecustom'){ const k=S.settings.store+'|'+v, val=$('#custom-in').value.trim(); if (val) S.shop.custom[k]=val; else delete S.shop.custom[k]; openItem=null; save('shop'); }
  if (a==='clearck'){ delete S.shop.checked[wkKey()]; save('shop'); }
  if (a==='addx'){ const t=$('#extra-in').value.trim(); if (t){ S.shop.extra.push(t); save('shop'); } }
  if (a==='delx'){ S.shop.extra.splice(+v,1); save('shop'); }
  if (a==='copy'){
    const txt='Spesa '+STORES[S.settings.store]+'\n'+shopList().items.sort((a,b)=>a.c.localeCompare(b.c)).map(g=>{const p=pickName(g);return `- ${p.name}${p.packs?' x'+p.packs:''} (${qty(g)})`}).concat(S.shop.extra.map(e=>'- '+e)).join('\n');
    try { await navigator.clipboard.writeText(txt); toast('Lista copiata.'); } catch(e){ const c=$('#copybox'); c.hidden=false; c.value=txt; c.select(); toast('Seleziona il testo e copialo.'); }
    return;
  }
  if (a==='stat') statMode=v;
  if (a==='addw'){ const kg=num($('#wk').value), d=$('#wd').value; if (!(kg>30&&kg<300)||!d){ toast('Scrivi un peso valido, per esempio 82,4.'); return; } S.weights=S.weights.filter(x=>x.d!==d).concat({d,kg}); save('weights'); toast('Peso salvato.'); }
  if (a==='delw'){ S.weights=S.weights.filter(x=>x.d!==v); save('weights'); }
  if (a==='ics'){ download('pasti.ics', ics()); return; }
  if (a==='notify'){ if (!S.settings.notify && await Notification.requestPermission()!=='granted'){ toast('Permesso negato dalle impostazioni del telefono.'); return; } S.settings.notify=!S.settings.notify; save('settings'); }
  if (a==='apply'){ try { localStorage.setItem('dieta.prev', JSON.stringify(S.plan)); } catch(e){} S.plan=pending; pending=null; save('plan'); closeSheet(); toast('Nuovo piano attivo. Rifai il calendario per i promemoria.'); }
  if (a==='undo'){ S.plan=backup(); localStorage.removeItem('dieta.prev'); save('plan'); toast('Piano precedente ripristinato.'); }
  if (a==='expplan'){ download('piano.json', JSON.stringify(S.plan,null,1)); return; }
  if (a==='expall'){ download('dieta-backup.json', JSON.stringify(S,null,1)); return; }
  if (a==='start'){ S.profile={...S.profile, seen:true, name:$('#wname').value.trim()||S.profile.name}; save('profile'); }
  if (a==='install'){ installEvt?.prompt(); installEvt=null; }
  if (a==='hideinstall'){ S.profile.hideInstall=true; save('profile'); }
  render();
});
document.addEventListener('change', ev => {
  const t = ev.target, ds = t.dataset;
  if (t.id==='diet-file'){ if (t.files[0]) importDiet(t.files[0]); return; }
  if (t.id==='restore'){ const f=t.files[0]; if (f) f.text().then(x=>{ const d=JSON.parse(x); if (!d.plan?.days) throw 0; for (const k in defaults) if (d[k]) { S[k]=d[k]; save(k); } toast('Dati ripristinati.'); render(); }).catch(()=>toast('Questo file non è una copia dell\'app.')); return; }
  // Salvo senza ridisegnare: un tocco successivo non deve perdere il bersaglio.
  if (ds.note){ const e=dayLog(sel)[ds.note]; setLog(sel,{[ds.note]:{...e, note:t.value.trim()}}); return; }
  if (ds.kcal){ const kc=num(t.value), e=dayLog(sel)[ds.kcal]; setLog(sel,{[ds.kcal]:{...e, k:kc>0?{kcal:kc}:null}}); $('#est').textContent=kc>0?'Calorie salvate.':'Conto quelle del piano.'; return; }
  if (ds.edit){ const [d,i]=ds.edit.split('.').map(Number); S.plan.days[d][i]={...makeMeal(t.value), t:t.value}; save('plan'); return; }
  if (ds.prof){ S.profile[ds.prof]=t.value.trim(); save('profile'); if (ds.prof==='name') return; }
  else if (ds.set){ S.settings[ds.set]=ds.set==='goal'?t.value.replace(',','.'):t.value; save('settings'); }
  else if (ds.time){ if (t.value){ S.settings.times[ds.time]=t.value; save('settings'); } return; }
  else if ('cheat' in ds){ S.plan.cheatDay=+t.value; save('plan'); }
  else return;
  render();
});
function tick(){
  const now = new Date(), hm = now.toTimeString().slice(0,5);
  const i = MEALS.findIndex(m=>S.settings.times[m.id]===hm);
  if (i>=0 && S.settings.notify && window.Notification?.permission==='granted' && window.lastN!==iso(now)+i){ window.lastN=iso(now)+i;
    navigator.serviceWorker?.ready.then(r=>r.showNotification('È ora: '+MEALS[i].name,{body:isFree(now)?'Giorno di sgarro':S.plan.days[dow(now)][i]?.t,icon:'icon-192.png'})); }
  if (tab==='home' && !sheet && S.profile.seen && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) render();
}
addEventListener('beforeinstallprompt', e=>{ e.preventDefault(); installEvt=e; if (tab==='home') render(); });
render(); connect(); setInterval(tick, 30000);
if (!window.claude && 'serviceWorker' in navigator && location.protocol==='https:') navigator.serviceWorker.register('sw.js').catch(()=>{});
