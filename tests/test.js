// ratargul-bd - node unit tests. Run: node tests/test.js
const D = require('../js/data.js');
const I18N = require('../js/i18n.js');
const L = require('../js/logic.js');
const assert = require('assert');
let n = 0, asserts = 0;
function check(name, fn) {
  n++;
  try { fn(); console.log('ok - ' + name); }
  catch (e) { console.log('FAIL - ' + name + ': ' + e.message); process.exitCode = 1; }
}
const eq = (a, b, m) => { asserts++; assert.strictEqual(a, b, m); };
const ok = (v, m) => { asserts++; assert.ok(v, m); };

// 1. i18n parity
check('i18n en/bn identical keys, all non-empty', () => {
  const ek = Object.keys(I18N.en).sort(), bk = Object.keys(I18N.bn).sort();
  assert.deepStrictEqual(ek, bk, 'key sets differ');
  eq(ek.length, 106, 'expected 106 i18n keys, got ' + ek.length);
  for (const k of ek) {
    for (const side of ['en', 'bn']) {
      ok(String(I18N[side][k]).trim().length > 0, side + ' empty: ' + k);
    }
  }
});

// 2. Facts: 6, verified numbers, sources present
check('facts: 6 with en/bn/source, verified numbers', () => {
  eq(D.facts.length, 6);
  for (const f of D.facts) {
    ok(f.en && f.bn && f.src, 'fact missing field: ' + f.id);
  }
  const all = D.facts.map(f => f.en).join(' ');
  ok(/only freshwater swamp forest/.test(all), 'facts name the only-freshwater claim');
  ok(/26 km/.test(all), 'facts give 26 km from Sylhet city');
  ok(/3,325\.61 acres/.test(all), 'facts give 3,325.61 acres');
  ok(/504 acres/.test(all), 'facts give 504-acre core');
  ok(/31 May 2015/.test(all), 'facts give 31 May 2015 declaration');
  ok(/6–9 m/.test(all), 'facts give 6–9 m monsoon depth');
  ok(/4,162 mm/.test(all), 'facts give 4,162 mm rainfall');
  ok(/Gowain/.test(all), 'facts name the Gowain River');
  ok(/Chengir Khal/.test(all), 'facts name Chengir Khal');
});

// 3. Area breakdown
check('area: 3,325.61 total vs 504 core, declared 31 May 2015', () => {
  eq(D.area.totalAcres, '3,325.61');
  eq(D.area.totalHa, '1,346');
  eq(D.area.coreAcres, '504');
  eq(D.area.coreHa, '204');
  eq(D.area.declared, '31 May 2015');
  ok(/4,162 mm/.test(D.flood.en), 'flood explainer cites 4,162 mm rainfall');
  ok(/Chengir Khal/.test(D.flood.en), 'flood explainer names Chengir Khal');
});

// 4. Ghats + reported costs
check('ghats: 3, Majher/Chourangi 750, Motor 850, entry 57.50 / student 30', () => {
  eq(D.ghats.length, 3);
  eq(D.ghats.map(g => g.id).join(','), 'majher,chourangi,motor');
  eq(D.ghats.find(g => g.id === 'majher').boat, 750);
  eq(D.ghats.find(g => g.id === 'chourangi').boat, 750);
  eq(D.ghats.find(g => g.id === 'motor').boat, 850);
  eq(D.entryFee, 57.50);
  eq(D.studentFee, 30);
  eq(D.boatCapacity, 5);
});

// 5. Months: 12, high Jul-Oct, low Mar-May, rising Jun, falling Nov-Feb
check('months: 12, high Jul-Oct, low Mar-May, rising Jun, falling Nov-Feb', () => {
  eq(D.months.length, 12);
  eq(D.months.filter(m => m.level === 3).map(m => m.m).join(','), '7,8,9,10', 'high months must be Jul-Oct');
  eq(D.months.filter(m => m.level === 0).map(m => m.m).join(','), '3,4,5', 'low months must be Mar-May');
  eq(D.months.filter(m => m.level === 1).map(m => m.m).join(','), '6', 'rising month must be Jun');
  eq(D.months.filter(m => m.level === 2).map(m => m.m).join(','), '1,2,11,12', 'falling months must be Nov-Feb');
  eq(L.seasonLevel(D.months, 1), 2, 'January falling');
  eq(L.seasonLevel(D.months, 3), 0, 'March low');
  eq(L.seasonLevel(D.months, 6), 1, 'June rising');
  eq(L.seasonLevel(D.months, 8), 3, 'August high');
  eq(L.seasonLevel(D.months, 12), 2, 'December falling');
});

// 6. Depth bands + access
check('depthBand/accessKind: Jul 6-9m boat, Mar ~3m boat+walk, Jun 3-6m', () => {
  eq(L.depthBand(D.months, 7), '6–9 m');
  eq(L.depthBand(D.months, 8), '6–9 m');
  eq(L.depthBand(D.months, 6), '3–6 m, rising');
  eq(L.depthBand(D.months, 3), '~3 m, lowest');
  eq(L.accessKind(D.months, 7), 'boat');
  eq(L.accessKind(D.months, 3), 'boatWalk');
  eq(L.accessKind(D.months, 4), 'boatWalk');
  eq(L.accessKind(D.months, 12), 'boat');
});

// 7. Countdown to high water from 2026-12-11 (verified by hand)
check('daysUntil/daysToHighWater from 2026-12-11', () => {
  const from = new Date(2026, 11, 11);
  eq(L.daysUntil(from, 7, 1), 202, 'Dec 11 -> Jul 1 = 202 days');
  eq(L.daysToHighWater(from), 202);
  eq(L.daysUntil(from, 12, 11), 0, 'same day = 0');
  eq(L.daysToHighWater(new Date(2026, 6, 15)), 0, 'inside high season = 0');
  eq(L.daysToHighWater(new Date(2026, 9, 31)), 0, 'October still high season');
  eq(L.daysToHighWater(new Date(2026, 10, 15)), 228, 'Nov 15 -> Jul 1 = 228 days');
});

// 8. Cost estimator — the hand-verified cases
check('estimateCost: 4 Majher = 980; 6 Motor 2 students = 1990; 8 Majher = 1960', () => {
  const r1 = L.estimateCost(D.ghats, 'majher', 4, 0);
  eq(r1.boats, 1); eq(r1.boatCost, 750); eq(r1.entryCost, 230); eq(r1.total, 980);
  const r2 = L.estimateCost(D.ghats, 'motor', 6, 2);
  eq(r2.boats, 2, '6 people need 2 boats'); eq(r2.boatCost, 1700); eq(r2.entryCost, 290); eq(r2.total, 1990);
  const r3 = L.estimateCost(D.ghats, 'majher', 8, 0);
  eq(r3.boats, 2); eq(r3.total, 1960);
  const r4 = L.estimateCost(D.ghats, 'chourangi', 5, 5);
  eq(r4.boats, 1, '5 people fit one boat'); eq(r4.total, 900);
  const r5 = L.estimateCost(D.ghats, 'motor', 1, 1);
  eq(r5.total, 880, '1 student Motor = 850 + 30');
  eq(L.estimateCost(D.ghats, 'nowhere', 4, 0).error, 'invalidGhat');
  eq(L.estimateCost(D.ghats, 'majher', 0, 0).error, 'invalidGroup');
  eq(L.estimateCost(D.ghats, 'majher', 9, 0).error, 'invalidGroup');
  eq(L.estimateCost(D.ghats, 'majher', 4, 5).error, 'invalidStudents');
});

// 9. Species: 8, the required set, types in range
check('species: 8, hijol/koroch/kadam/jarul/murta/monitor/monkeys/waterbirds', () => {
  eq(D.species.length, 8);
  const ids = D.species.map(s => s.id).sort();
  assert.deepStrictEqual(ids, ['hijol', 'jarul', 'kadam', 'koroch', 'monitor', 'monkeys', 'murta', 'waterbirds'].sort());
  const hijol = D.species.find(s => s.id === 'hijol');
  eq(hijol.sci, 'Barringtonia acutangula');
  const koroch = D.species.find(s => s.id === 'koroch');
  eq(koroch.sci, 'Pongamia pinnata');
  for (const s of D.species) {
    ok(['tree', 'plant', 'bird', 'mammal', 'reptile'].includes(s.type), 'bad type: ' + s.id);
    ok(s.en && s.bn && s.sci && s.whereEn && s.noteEn, 'species missing field: ' + s.id);
  }
  eq(D.species.filter(s => s.type === 'tree').length, 4, '4 trees');
  eq(D.species.filter(s => s.type === 'bird').length, 1);
  eq(D.species.filter(s => s.type === 'mammal').length, 1);
  eq(D.species.filter(s => s.type === 'reptile').length, 1);
});

// 10. Species search/filter
check('filterSpecies: search hijol -> 1, tree filter -> 4, bird -> 1, fav-only', () => {
  eq(L.filterSpecies(D.species, 'hijol', 'all', false, []).length, 1);
  eq(L.filterSpecies(D.species, 'hijol', 'all', false, [])[0].id, 'hijol');
  eq(L.filterSpecies(D.species, '', 'tree', false, []).length, 4);
  eq(L.filterSpecies(D.species, '', 'bird', false, []).length, 1);
  eq(L.filterSpecies(D.species, '', 'reptile', false, []).length, 1);
  eq(L.filterSpecies(D.species, '', 'all', true, ['koroch']).length, 1);
  eq(L.filterSpecies(D.species, 'zzz', 'all', false, []).length, 0);
  eq(L.filterSpecies(D.species, 'হিজল', 'all', false, []).length, 1, 'Bangla search works');
  eq(L.filterSpecies(D.species, 'Pongamia', 'all', false, []).length, 1, 'scientific search works');
});

// 11. Sighting validation
check('validateSighting: future date / bad species / bad ghat / long note', () => {
  const ids = D.species.map(s => s.id), gids = D.ghats.map(g => g.id);
  const good = { date: '2026-08-15', species: 'hijol', ghat: 'majher', note: '' };
  eq(L.validateSighting(good, '2026-12-11', ids, gids).length, 0);
  ok(L.validateSighting({ ...good, date: '2026-12-12' }, '2026-12-11', ids, gids).includes('invalidDate'));
  ok(L.validateSighting({ ...good, species: 'tiger' }, '2026-12-11', ids, gids).includes('invalidSpecies'));
  ok(L.validateSighting({ ...good, ghat: 'nowhere' }, '2026-12-11', ids, gids).includes('invalidGhat'));
  ok(L.validateSighting({ ...good, note: 'x'.repeat(201) }, '2026-12-11', ids, gids).includes('invalidNote'));
  eq(L.validateSighting({ ...good, note: 'x'.repeat(200) }, '2026-12-11', ids, gids).length, 0, '200-char note ok');
});

// 12. Import validation
check('validateImport: wrong app / bad shape / valid', () => {
  eq(L.validateImport({ app: 'shapla-bd', state: {} }), 'wrongApp');
  eq(L.validateImport({ state: {} }), 'importBad');
  eq(L.validateImport(null), 'importBad');
  eq(L.validateImport({ app: 'ratargul-bd', state: { favourites: [], sightings: [] } }), null);
  eq(L.validateImport({ app: 'ratargul-bd', state: { sightings: [{ date: 'x' }] } }), 'importBad');
  eq(L.validateImport({ app: 'ratargul-bd', state: { sightings: [{ date: '2026-08-01', species: 'hijol', ghat: 'majher' }] } }), null);
});

// 13. Checklist verdict bands
check('checklistVerdict: 8/8 ready, 5/8 almost, 2/8 plan', () => {
  eq(L.checklistVerdict(8, 8), 'ready');
  eq(L.checklistVerdict(5, 8), 'almost');
  eq(L.checklistVerdict(4, 8), 'plan');
  eq(L.checklistVerdict(2, 8), 'plan');
  eq(L.checklistVerdict(0, 8), 'plan');
});

// 14. Checklist: 8 items, includes life jacket + guide
check('checklist: 8 items, life jacket + local guide required', () => {
  eq(D.checklist.length, 8);
  const all = D.checklist.map(c => c.en).join(' ');
  ok(/life jacket/i.test(all), 'checklist has life jacket');
  ok(/local boatman/.test(all), 'checklist has local boatman/guide');
  ok(/water level/.test(all), 'checklist has water-level check');
  ok(/cash/i.test(all), 'checklist has cash');
});

// 15. Quiz: 10 questions, 4 options, valid answer index, facts present
check('quiz: 10 questions, 4 options each, answer in range, facts', () => {
  eq(D.quiz.length, 10);
  for (const q of D.quiz) {
    eq(q.optsEn.length, 4, '4 EN options');
    eq(q.optsBn.length, 4, '4 BN options');
    ok(q.a >= 0 && q.a < 4, 'answer index in range');
    ok(q.factEn && q.factBn, 'fact present');
    ok(q.qEn && q.qBn, 'question bilingual');
  }
  eq(D.quiz[0].optsEn[D.quiz[0].a], 'About 26 km');
  eq(D.quiz[2].optsEn[D.quiz[2].a], '3,325.61 acres');
  eq(D.quiz[3].optsEn[D.quiz[3].a], '31 May 2015');
  eq(D.quiz[4].optsEn[D.quiz[4].a], '6–9 m');
  eq(D.quiz[7].optsEn[D.quiz[7].a], 'Hijol and koroch');
  eq(D.quiz[8].optsEn[D.quiz[8].a], 'About Tk 850');
  eq(D.quiz[9].optsEn[D.quiz[9].a], 'Tk 57.50 (students Tk 30)');
});

// 16. Glossary: 8 terms, includes ghat / traller / Chengir Khal
check('glossary: 8 terms, ghat + traller + Chengir Khal explained', () => {
  eq(D.glossary.length, 8);
  const terms = D.glossary.map(g => g.termEn);
  ok(terms.includes('Ghat'), 'ghat term present');
  ok(terms.includes('Traller'), 'traller term present');
  ok(terms.includes('Chengir Khal'), 'Chengir Khal term present');
  ok(terms.includes('Special Biodiversity Conservation Area'), 'conservation-area term present');
});

// 17. No prices/phones/hours except the labelled reported costs
check('no unlabelled prices, phones or hours anywhere in data', () => {
  const text = JSON.stringify(D);
  ok(!/01[3-9]\d{8}/.test(text), 'no phone numbers');
  ok(!/opening hours|open [0-9]|AM –|am –/.test(text), 'no opening hours');
  // The only taka figures outside the quiz distractors are the labelled reported Nov-2025 costs
  // (they live in the planner note in i18n.js; data.js itself carries no prices)
  const noQuiz = Object.assign({}, D); delete noQuiz.quiz;
  const tk = (JSON.stringify(noQuiz) + ' ' + I18N.en.plannerNote).match(/Tk [0-9.]+/g) || [];
  ok(tk.length > 0, 'reported costs present');
  ok(tk.every(v => v === 'Tk 57.50' || v === 'Tk 30' || v === 'Tk 750' || v === 'Tk 850'), 'only the four reported figures appear: ' + tk.join(','));
});

// 18. Bengali digits
check('bnDigits: 123 -> ১২৩, fmtNum respects lang', () => {
  eq(L.bnDigits('123'), '১২৩');
  eq(L.bnDigits('6–9 m'), '৬–৯ m');
  eq(L.fmtNum(202, 'bn'), '২০২');
  eq(L.fmtNum(202, 'en'), '202');
});

// 19. Shuffle keeps all elements, returns a copy
check('shuffle: same elements, new array', () => {
  const a = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  const s = L.shuffle(a);
  eq(s.length, 10);
  assert.deepStrictEqual(s.slice().sort((x, y) => x - y), a);
  ok(s !== a, 'returns a copy');
});

// 20. Source disagreement is stated, not hidden
check('source disagreement: May note + seasons intro name the Jul-Oct vs May-Oct range', () => {
  const may = D.months.find(m => m.m === 5);
  ok(/Some sources count May/.test(may.noteEn), 'May note names the disagreement');
  ok(/July–October vs May–October/.test(I18N.en.seasonsIntro), 'seasons intro names both ranges');
  ok(/never one disputed figure/.test(I18N.en.disagreeNote), 'guide names the disagreement policy');
});

console.log('\n' + n + ' checks, ' + asserts + ' assertions, ' + (process.exitCode ? 'FAILURES' : 'ALL PASS'));
