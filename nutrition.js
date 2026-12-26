// Valori medi indicativi per 100 g: [kcal, proteine, carboidrati, grassi]. Per i pezzi c'è il peso di un pezzo.
const FOODS = [
 ['Yogurt greco',/yogurt/i,[70,10,3,2]],['Mirtilli',/mirtill/i,[57,.7,14,.3]],['Cioccolato fondente',/cioccolat/i,[600,12,12,52]],['Banana',/banan/i,[89,1.1,23,.3],100],
 ['Mandorle',/mandorl/i,[600,21,9,53]],['Miele',/miele|acero/i,[304,.3,82,0]],['Trofie fresche',/trofie/i,[280,9,56,2]],['Pasta (cruda)',/pasta|penne|spaghett|fusill/i,[355,12,72,1.5]],
 ['Olive',/olive/i,[180,1,4,18]],['Passata di pomodoro',/passata|sugo/i,[30,1.5,5,.2]],['Pomodorini',/pomodor[io](?!.*passata)/i,[20,1,3.5,.2]],['Tonno',/tonno/i,[190,25,0,10]],['Sgombro',/sgombro/i,[200,23,0,12]],
 ['Olio extravergine',/olio/i,[884,0,0,100]],['Wasa integrali',/wasa|azzimo/i,[340,10,62,3]],['Avocado',/avocado/i,[160,2,9,15],150],['Salmone affumicato',/salmone/i,[180,23,0,9]],
 ['Bistecca di manzo',/bistecca|manzo/i,[220,26,0,13]],['Pesce fresco',/pesce|orata|spigola|merluzzo/i,[110,20,0,3]],['Insalata mista',/insalat|lattuga/i,[17,1.3,2,.2]],['Aceto',/aceto/i,[20,0,1,0]],
 ['Crostini',/crostin/i,[410,11,70,9]],['Pancake',/pancake/i,[227,6,30,9]],['Pane integrale ai cereali',/pane/i,[250,10,44,4]],['Farro',/farro/i,[340,14,68,2.5]],['Mais',/mais/i,[90,3,17,1.3]],
 ['Zucchine',/zucchin/i,[17,1.2,2,.3]],['Petto di pollo',/pollo/i,[110,23,0,1.5]],['Tacchino',/tacchino/i,[110,24,0,1.5]],['Uova',/uov[ao]/i,[143,12.6,.7,9.5],55],
 ['Mozzarella di bufala',/mozzarella|bufala/i,[288,17,.7,24],125],['Peperoni',/peperon/i,[31,1,6,.3],150],["Fiocchi d'avena",/avena/i,[370,13,60,7]],['Datteri',/datter/i,[282,2.5,75,.4],8],
 ['Fagiolini',/fagiolini/i,[31,2,5,.2]],['Fagioli cannellini',/cannellin|fagioli/i,[100,7,14,.5]],['Cipolla rossa',/cipoll/i,[40,1,9,.1],80],['Burro di arachidi',/arachid/i,[600,25,14,50]],
 ['Cous cous',/cous/i,[360,12,73,1.5]],['Basilico',/basilico/i,[23,3,3,.6],5],['Riso',/\briso\b/i,[360,7,80,.6]],['Noci',/noci/i,[654,15,7,65]],['Anguria o melone',/anguria|melone/i,[32,.6,7,.2]],
 ['Frutta secca',/frutta secca/i,[600,18,15,52]],['Frutta di stagione',/frutta|\bmela\b|\bpera\b|arancia|kiwi|mandarin/i,[55,.7,13,.3],150],['Zero Bar',/zero bar|barretta/i,[380,30,34,14],50],
 ['Patate',/patat/i,[80,2,17,.1]],['Whey',/whey|proteine in polvere/i,[390,78,8,6]],['Latte',/latte/i,[50,3.4,5,1.6]],['Pizza margherita',/pizza/i,[260,11,33,9]],['Gelato',/gelato/i,[200,4,24,10]],
 ['Parmigiano',/parmigiano|\bgrana\b/i,[400,33,0,29]],['Biscotti',/biscott/i,[450,7,68,17]],['Cornetto',/cornetto|brioche/i,[400,8,45,21],70],['Birra',/birra/i,[43,.5,3.6,0]],['Vino',/vino/i,[85,0,2.6,0]]
];
const findFood = n => FOODS.find(f => f[1].test(n));
function nutri(n, q, u){
  const f = findFood(n); if (!f) return null;
  const g = u === 'pz' ? q * (f[3] || 100) : q;
  return f[2].map(v => v * g / 100);
}
