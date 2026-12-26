// Legge una dieta da un PDF di testo direttamente sul dispositivo: giorni, pasti, ingredienti e quantità.
const DAY_RE = [/^luned/i,/^marted/i,/^mercoled/i,/^gioved/i,/^venerd/i,/^sabato/i,/^domenica/i];
const MEAL_RE = /^\s*(colazione|spuntino|merenda|pranzo|cena)\b\s*(?:(?:di )?(?:met[aà] )?(?:mattina|mattutino|pomeriggio|pomeridiano|serale))?\s*[:\-–]?\s*/i;
const CAT = [[/yogurt|uova|mozzarella|pancake|salmone|trofie|latte|parmigiano/i,'Frigo'],[/pollo|tacchino|pesce|bistecca/i,'Banco fresco'],[/pane |cornetto/i,'Forno'],
  [/mirtill|banana|pomodorini|insalata|zucchine|avocado|peperoni|fagiolini|cipolla|basilico|anguria|frutta di|patate/i,'Ortofrutta']];
const PORTION = {'Insalata mista':150,'Pomodorini':100,'Olio extravergine':10,'Aceto':10,'Pesce fresco':300,'Mirtilli':60,'Miele':15,'Basilico':5,'Frutta di stagione':150,'Burro di arachidi':15,
  'Petto di pollo':150,'Tacchino':150,'Tonno':100,'Sgombro':100,'Salmone affumicato':100,'Yogurt greco':150,'Passata di pomodoro':150,'Patate':250,'Bistecca di manzo':250,'Anguria o melone':200};
const BY_PIECE = ['Banana','Avocado','Datteri','Mozzarella di bufala','Cipolla rossa','Peperoni','Zero Bar','Cornetto','Uova'];

function foodIn(seg){
  let best = null;
  FOODS.forEach(f => { const m = f[1].exec(seg); if (m && (!best || m.index < best.at)) best = {f, at:m.index, word:m[0]}; });
  return best;
}
function extract(text){
  const t = text.toLowerCase().replace(/ciocc\w*\.?\s*fond\w*\.?/g,'cioccolato fondente').replace(/\baff\./g,'affumicato').replace(/(\d),(\d)/g,'$1.$2').replace(/sugo di pomodoro/g,'passata')
    .replace(/\d+\s*%\s*,?/g,'').replace(/\(?[^()]*\/\s*mese[^()]*\)?/g,'').replace(/insalat(?:ona|a) di (?=penne|pasta|riso|farro|cous)/g,'');
  const out = [];
  for (const seg of t.split(/[,;+\n]|\.(?=\s|$)|\bcon\b|\s+e\s+|\s+al\s+|(?<=\d\s?g)\s+(?=insalat)/)){
    const hit = foodIn(seg); if (!hit) continue;
    let name = /^(penne|fusilli|spaghett)/.test(hit.word) ? hit.word[0].toUpperCase()+hit.word.slice(1) : hit.f[0];
    if (name === 'Pasta (cruda)') name = 'Pasta';
    const key = hit.f[0]; let q, u = 'g', m;
    const before = seg.slice(0, hit.at);
    if ((m = seg.match(/(\d+(?:\.\d+)?)\s*(?:-\s*(\d+)\s*)?(kg|gr?|ml)\b/))) q = m[2] ? (+m[1] + +m[2]) / 2 : +m[1] * (m[3]==='kg' ? 1000 : 1);
    else if (!BY_PIECE.includes(key) && (m = seg.match(/(\d+)?\s*cucchiai(o|ni|no)?\b/))) q = (+m[1] || 1) * 15;
    else if (/\bpugno\b/.test(seg)) q = 60;
    else {
      m = seg.match(/\bx\s*(\d+)/) || before.match(/(\d+)\s*$/);
      const n = m ? +m[1] : 1;
      if (BY_PIECE.includes(key)) { q = n; u = 'pz'; } else q = (PORTION[key] || 100) * n;
    }
    if (key === 'Uova' && u === 'g') { q = Math.max(1, Math.round(q / 55)); u = 'pz'; }
    if (key === 'Olio extravergine' && /aceto/.test(seg)) q = 10;
    if (!out.some(g => g.n === name)) out.push({n:name, q:Math.round(q), u, c:(CAT.find(c => c[0].test(name+' ')) || [0,'Dispensa'])[1]});
  }
  return out;
}
const shouting = s => { const l = s.replace(/[^\p{L}]/gu,''); return l.length > 3 && l.replace(/\p{Lu}/gu,'').length / l.length < .2; };
function makeMeal(text){
  const raw = text.replace(/\s+/g,' ').replace(/\(\s+/g,'(').replace(/\s+\)/g,')').trim();
  const t = shouting(raw) ? raw.toLowerCase().replace(/(^|[.!?]\s+)(\p{L})/gu,(a,b,c)=>b+c.toUpperCase()).replace(/\bevo\b/g,'EVO') : raw;
  const snack = /zero bar|barretta/i.test(t) && /oppure/i.test(t) && /frutta/i.test(t);
  const melon = !snack && /anguria|melone/i.test(t) && !/\d\s*g/i.test(t);
  return {t, snack, melon, treat:/bistecca|c[ae]+sar/i.test(t) && /mese/i.test(t), i:snack||melon ? [] : extract(t)};
}
// lines: [{text, parts:[{s,x}]}] in ordine di lettura
function parseDiet(lines, fileName){
  const days = DAY_RE.map(()=>null), supplements = [];
  let day = -1, meal = -1, inSup = false, labelX = null, lunch = false, found = 0;
  for (const line of lines){
    const s = line.text.trim(); if (!s) continue;
    const g = s.length < 30 && s.match(/^giorno\s*([1-7])\b/i);
    const d = g ? g[1] - 1 : s.length < 30 ? DAY_RE.findIndex(r => r.test(s)) : -1;
    if (d >= 0){ day = d; days[d] ||= ['','','','','']; meal = -1; lunch = false; inSup = false; continue; }
    const m = s.match(MEAL_RE);
    if (m && (labelX === null || line.parts[0].x <= labelX + 30)){
      if (day < 0){ day = 0; days[0] = ['','','','','']; }
      labelX = line.parts[0].x;
      const w = m[1].toLowerCase();
      meal = w==='colazione' ? 0 : w==='pranzo' ? 2 : w==='cena' ? 4 : lunch ? 3 : 1;
      if (w==='pranzo') lunch = true;
      days[day][meal] += ' ' + s.slice(m[0].length); found++; continue;
    }
    if (day < 0){
      if (/integrazione|integratori/i.test(s)) inSup = true;
      else if (/nutrizional|alimentar/i.test(s)) inSup = false;
      else if (inSup) { const x = s.replace(/^[\s\-•·]+/,''); supplements.push(shouting(x) ? x[0] + x.slice(1).toLowerCase() : x); }
      continue;
    }
    if (meal >= 0) days[day][meal] += ' ' + s;
  }
  if (!found) throw new Error('non riconosco pasti come "Colazione", "Pranzo" o "Cena"');
  const have = days.filter(Boolean).length;
  // Con 6 giorni quello che manca è lo sgarro; con meno, ripeto quelli che ci sono.
  const repeat = have < 6, found_ = days.filter(Boolean);
  const missing = days.findIndex(x => !x);
  const clean = DEFAULT_PLAN.days[6];
  return {name:'Dieta caricata il ' + new Date().toLocaleDateString('it-IT'), cheatDay: repeat ? -1 : missing, repeated: repeat ? have : 0, supplements,
    days: days.map((x,i) => { const src = x || (repeat ? found_[i % have] : null); return src ? src.map(makeMeal) : clean.map(m => ({...m})); })};
}
async function pdfLines(file){
  const lib = await import('./vendor/pdf.min.mjs');
  lib.GlobalWorkerOptions.workerSrc = new URL('vendor/pdf.worker.min.mjs', document.baseURI).href;
  const doc = await lib.getDocument({data:await file.arrayBuffer()}).promise;
  const lines = [];
  for (let n = 1; n <= Math.min(doc.numPages, 30); n++){
    const items = (await (await doc.getPage(n)).getTextContent()).items.filter(i => i.str.trim()).map(i => ({s:i.str, x:i.transform[4], y:i.transform[5]}));
    items.sort((a,b) => b.y - a.y || a.x - b.x);
    const rows = [];
    items.forEach(i => { const r = rows.at(-1); if (r && Math.abs(r.y - i.y) < 4) r.parts.push(i); else rows.push({y:i.y, parts:[i]}); });
    rows.forEach(r => { r.parts.sort((a,b)=>a.x-b.x); lines.push({text:r.parts.map(p=>p.s).join(' ').replace(/\s+/g,' '), parts:r.parts}); });
  }
  return lines;
}
