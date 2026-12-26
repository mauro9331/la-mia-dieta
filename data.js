// Piano dal PDF (inizio 20.4.26) e catalogo prodotti. Indici giorni: 0 = lunedì.
const MEALS = [
  {id:'col', name:'Colazione', time:'08:00'},
  {id:'sp1', name:'Spuntino', time:'10:30'},
  {id:'pra', name:'Pranzo', time:'13:00'},
  {id:'sp2', name:'Merenda', time:'16:30'},
  {id:'cen', name:'Cena', time:'20:15'}
];
const DEFAULT_PLAN = (() => {
  const i = (n,q,u,c) => ({n,q,u,c});
  const yogurtBowl = {t:"Yogurt Fage 100 g con un pugno di mirtilli, cioccolato fondente 100% 30 g, banana a fette, mandorle 30 g, 1 cucchiaio di miele o sciroppo d'acero",
    i:[i('Yogurt greco Fage',100,'g','Frigo'),i('Mirtilli',60,'g','Ortofrutta'),i('Cioccolato fondente 100%',30,'g','Dispensa'),i('Banane',1,'pz','Ortofrutta'),i('Mandorle',30,'g','Dispensa'),i('Miele',15,'g','Dispensa')]};
  const snack = {t:"1 Zero Bar, oppure 150 g di frutta fresca di stagione, oppure 80 g di frutta secca", snack:true, i:[]};
  const pancake = {t:"Pancake 150 g, banana a fette, 1 cucchiaio di burro di arachidi o marmellata",
    i:[i('Pancake',150,'g','Frigo'),i('Banane',1,'pz','Ortofrutta'),i('Burro di arachidi',15,'g','Dispensa')]};
  const d = [];
  d.push([yogurtBowl, snack,
    {t:"Pasta fredda 170 g con olive nere 70 g, pomodorini, tonno o sgombro 100 g, olio EVO", i:[i('Pasta corta',170,'g','Dispensa'),i('Olive nere',70,'g','Dispensa'),i('Pomodorini',100,'g','Ortofrutta'),i('Tonno',100,'g','Dispensa'),i('Olio extravergine',10,'g','Dispensa')]},
    {t:"Pane azzimo, Wasa o pane integrale ai cereali 50 g, avocado e salmone affumicato o pollo 100 g", i:[i('Wasa integrali',50,'g','Dispensa'),i('Avocado',1,'pz','Ortofrutta'),i('Salmone affumicato',100,'g','Frigo')]},
    {t:"Pesce fresco a piacere (fino a 400 g), insalata mista con olio EVO o aceto di vino o di mele", i:[i('Pesce fresco',350,'g','Banco fresco'),i('Insalata mista',150,'g','Ortofrutta'),i('Aceto di mele',10,'g','Dispensa')]}]);
  d.push([
    {t:"Pane integrale ai cereali a fette sottili tostato (80 g) con avocado, o burro di arachidi (fino a 2 cucchiai), o marmellata low sugar", i:[i('Pane integrale ai cereali',80,'g','Forno'),i('Avocado',1,'pz','Ortofrutta')]},
    snack,
    {t:"Farro 80 g con pomodori, mais 100 g, zucchine 150 g, pollo 150 g o tonno 100 g", i:[i('Farro',80,'g','Dispensa'),i('Pomodorini',100,'g','Ortofrutta'),i('Mais',100,'g','Dispensa'),i('Zucchine',150,'g','Ortofrutta'),i('Petto di pollo',150,'g','Banco fresco')]},
    {t:"Uova strapazzate 150 g con 1 pomodoro e 1 mozzarella di bufala", i:[i('Uova',3,'pz','Frigo'),i('Pomodorini',80,'g','Ortofrutta'),i('Mozzarella di bufala',1,'pz','Frigo')]},
    {t:"Insalata mista 200 g con 2 zucchine, pomodorini, peperone rosso a fettine, pollo bollito e sfilacciato 150 g", i:[i('Insalata mista',200,'g','Ortofrutta'),i('Zucchine',300,'g','Ortofrutta'),i('Pomodorini',80,'g','Ortofrutta'),i('Peperoni rossi',1,'pz','Ortofrutta'),i('Petto di pollo',150,'g','Banco fresco')]}]);
  d.push([
    {t:"Fiocchi d'avena 80 g con yogurt Fage 100 g, 4 datteri, cioccolato fondente 100% 30 g, 1 cucchiaio di miele o sciroppo d'acero", i:[i("Fiocchi d'avena",80,'g','Dispensa'),i('Yogurt greco Fage',100,'g','Frigo'),i('Datteri',4,'pz','Dispensa'),i('Cioccolato fondente 100%',30,'g','Dispensa'),i('Miele',15,'g','Dispensa')]},
    snack,
    {t:"Insalata di penne 150 g con tonno 100 g, fagiolini 100 g, pomodorini, olive taggiasche 60 g", i:[i('Penne',150,'g','Dispensa'),i('Tonno',100,'g','Dispensa'),i('Fagiolini',100,'g','Ortofrutta'),i('Pomodorini',100,'g','Ortofrutta'),i('Olive taggiasche',60,'g','Dispensa')]},
    {t:"Avocado toast al salmone: 1 avocado, pane integrale ai cereali 100 g, salmone affumicato 100 g, 1 cipolla rossa", i:[i('Avocado',1,'pz','Ortofrutta'),i('Pane integrale ai cereali',100,'g','Forno'),i('Salmone affumicato',100,'g','Frigo'),i('Cipolle rosse',1,'pz','Ortofrutta')]},
    {t:"Insalata mista 200 g, 3 uova sode, crostini 60 g, pomodorini, olio EVO", i:[i('Insalata mista',200,'g','Ortofrutta'),i('Uova',3,'pz','Frigo'),i('Crostini',60,'g','Dispensa'),i('Pomodorini',100,'g','Ortofrutta')]}]);
  d.push([pancake, snack,
    {t:"Cous cous 150 g, olive nere 80 g, pomodori, tonno o sgombro 100 g, basilico", i:[i('Cous cous',150,'g','Dispensa'),i('Olive nere',80,'g','Dispensa'),i('Pomodorini',150,'g','Ortofrutta'),i('Sgombro',100,'g','Dispensa'),i('Basilico',1,'pz','Ortofrutta')]},
    {t:"Anguria o melone, senza esagerare", melon:true, i:[]},
    {t:"Pesce 300 g con insalata mista e olio EVO", proposal:true, i:[i('Pesce fresco',300,'g','Banco fresco'),i('Insalata mista',150,'g','Ortofrutta')]}]);
  d.push([pancake, snack,
    {t:"Trofie fresche 150 g con sugo di pomodoro 150-200 g e tonno 100 g. Insalata mista 150 g con aceto di mele o di vino", i:[i('Trofie fresche',150,'g','Frigo'),i('Passata di pomodoro',180,'g','Dispensa'),i('Tonno',100,'g','Dispensa'),i('Insalata mista',150,'g','Ortofrutta')]},
    {t:"Frutta di stagione 150 g", i:[i('Frutta di stagione',150,'g','Ortofrutta')]},
    {t:"Pollo tagliuzzato 200 g, fagioli cannellini 150 g, 1 cipolla rossa, pomodorini, crostini 60 g", i:[i('Petto di pollo',200,'g','Banco fresco'),i('Fagioli cannellini',150,'g','Dispensa'),i('Cipolle rosse',1,'pz','Ortofrutta'),i('Pomodorini',100,'g','Ortofrutta'),i('Crostini',60,'g','Dispensa')]}]);
  d.push([yogurtBowl, snack,
    {t:"Riso 100 g, tacchino 150 g, pomodorini, noci 40 g. Insalatona mista 200 g con aceto di mele o di vino o olio EVO", i:[i('Riso',100,'g','Dispensa'),i('Tacchino',150,'g','Banco fresco'),i('Pomodorini',100,'g','Ortofrutta'),i('Noci',40,'g','Dispensa'),i('Insalata mista',200,'g','Ortofrutta')]},
    {t:"Anguria o melone", melon:true, i:[]},
    {t:"Bistecca di manzo (max 400 g) con patate, oppure Caesar salad. Ognuna al massimo 2 volte al mese", treat:true, i:[i('Bistecca di manzo',400,'g','Banco fresco'),i('Patate',250,'g','Ortofrutta')]}]);
  const clean = [
    {t:"Yogurt greco, frutta di stagione, fiocchi d'avena", i:[]}, {t:"Frutta fresca o una manciata di frutta secca", i:[]},
    {t:"Riso o pasta con pesce o carne bianca e verdure", i:[]}, {t:"Uno yogurt greco o un frutto", i:[]},
    {t:"Proteine magre, verdura, un filo d'olio EVO", i:[]}];
  d.push(clean);
  return {name:'Il mio piano', start:'2026-04-20', cheatDay:6,
    supplements:['Creatina (Creapure) 5 g, tutti i giorni','Carnipure 4 compresse (2 g) prima dell\'allenamento','Whey 30 g dopo l\'allenamento o a spuntino'],
    days:d.map(x=>x.map(m=>JSON.parse(JSON.stringify(m))))};
})();

// Prodotti. v = visto online (con fonte); gli altri sono indicazioni da controllare sullo scaffale.
const PIM = 'https://www.pimspesaonline.it/', P = s => PIM+'product/'+s;
const p = (n,url,pack,note) => ({n,url,pack,note});
const CATALOG = [
  {re:/yogurt/i, tip:'Yogurt greco bianco',
    pim:[p('Fage Yogurt Total 0% grassi 450 g',PIM+'category/latticini/yogurt-e-dessert/greco',450),p('Fage Yogurt Total 5% grassi 450 g',P('fage-yogurt-total-5-bianco-450-g'),450),p('Neogal yogurt greco alto proteico 0% 500 g',P('neogal-yoggreco-0-500-g-alto-proteico'),500)],
    todis:[p('Yogurt greco 0% bianco a marchio Todis','https://todisacasa.it/yogurt-e-probiotici_267')],
    elite:[p('Selex yogurt greco 0%','https://www.promoqui.it/roma/offerte/yogurt-greco')]},
  {re:/avena/i, tip:"Fiocchi d'avena integrali",
    pim:[p("Primae Natur Fiocchi d'avena integrale delicati 500 g",PIM+'category/primae-natur-1',500)],
    todis:[p("Fiocchi d'avena Todis",'https://it.nutrola.app/prodotti/todis/fiocchi-d-avena/')]},
  {re:/farro/i, tip:'Farro perlato', pim:[p('Consilia Farro perlato bio 300 g',PIM+'category/pasta-riso-e-farine/farro-e-cereali/farro',300),p('Farro Barilla 400 g',PIM+'category/pasta-riso-e-farine/farro-e-cereali/farro',400)]},
  {re:/^riso/i, tip:'Riso (parboiled per insalate)', pim:[p('Curtiriso Riso Parboiled non scuoce 1 kg',P('curtiriso-riso-parboiled-non-scuoce-1-kg'),1000)]},
  {re:/tonno/i, tip:"Tonno all'olio d'oliva o al naturale",
    pim:[p("Rio Mare tonno all'olio di oliva 2x160 g (sgocciolato 2x104 g)",P('riomare-tonno-olio-oliva-2x160-g'),208)],
    todis:[p("Tonno pinna gialla all'olio di oliva Todis 160 g",'https://www.todis.it/')]},
  {re:/wasa|azzimo/i, tip:'Wasa integrali', pim:[p('Wasa Crackers Integrali 270 g','https://www.supermercatipim.com/',270,'visto su un volantino Pim')]},
  {re:/pane/i, tip:'Pane integrale ai cereali a fette',
    pim:[p('Grande Impero Nostalgia Integrale 500 g',P('grande-impero-nostalgia-int-500-g-ca'),500),p('Primae Natur ciabattine integrali 400 g',PIM+'category/primae-natur-1',400)],
    todis:[p('Pane per tramezzini integrale senza crosta 400 g','https://www.todis.it/',400,'volantino Todis, marca non indicata')]},
  {re:/salmone/i, tip:'Salmone affumicato', pim:[p('Salmone affumicato norvegese o scozzese (reparto dedicato)',PIM+'category/pesce-e-salmone-affumicato/salmone-affumicato')]},
  {re:/pollo/i, tip:'Petto di pollo a fette, al banco carne', pim:[p('AIA Aequilibrium petto di pollo arrosto 130 g (già cotto)',P('aia-aequilibrium-pollo-130-g-fl-279'),130)]},
  {re:/tacchino/i, tip:'Fesa di tacchino, al banco carne', pim:[p('AIA Aequilibrium bresaola di tacchino 100 g (affettato)',P('aia-aequilibrium-bresaola-tacc-100-g'),100),p('Tritato di tacchino Italia 420 g',P('tritato-di-tacchino'),420)]},
  {re:/arachidi/i, tip:'Burro di arachidi senza zuccheri aggiunti', pim:[p('I Siciliani burro di arachidi crunchy 300 g',P('i-siciliani-burro-arachidi-cruncy-300-g-i-siciliani-burro-arachidi-cruncy-300-g'),300)]},
  {re:/cioccolato/i, tip:'Fondente 99-100% (controlla in etichetta)', pim:[p('Lindt Excellence 90% cacao 100 g',P('lindt-cioccexcellence-90-g-100'),100,"è al 90%, non al 100%: il più vicino che ho trovato")]},
  {re:/datteri/i, tip:'Datteri senza zuccheri aggiunti', pim:[p('Ventura datteri di Tunisia in ramo 500 g',P('ventura-datteri-ramati-500-g'))]},
  {re:/passata|sugo/i, tip:'Passata di pomodoro', pim:[p('Mutti passata 2 x 400 g',PIM+'category/volantino',800)]},
  {re:/pancake/i, tip:'Pancake proteici pronti', todis:[p('Pancakes proteico fresco Todis','https://todisacasa.it/yogurt-e-dessert_11')]},
  {re:/pesce/i, tip:'Orata, spigola o merluzzo al banco pescheria'},
  {re:/bistecca/i, tip:'Bistecca di manzo al banco carne'},
  {re:/mandorle/i, tip:'Mandorle sgusciate al naturale'},
  {re:/noci/i, tip:'Gherigli di noci'},
  {re:/uova/i, tip:'Uova fresche (confezione da 6 o 10)'},
  {re:/bufala/i, tip:'Mozzarella di bufala campana DOP'},
  {re:/trofie/i, tip:'Trofie fresche, banco frigo'},
  {re:/zero bar/i, tip:'Zero Bar (se non c\'è, barretta proteica senza zuccheri)'}
];
