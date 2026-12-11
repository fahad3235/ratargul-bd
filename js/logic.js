// ratargul-bd — pure logic (no DOM). Testable in Node; also used by app.js.
const LOGIC = {
  // Bengali digits 0-9
  bnDigits(s) {
    return String(s).replace(/[0-9]/g, d => '০১২৩৪৫৬৭৮৯'[+d]);
  },
  fmtNum(n, lang) {
    return lang === 'bn' ? LOGIC.bnDigits(n) : String(n);
  },
  // Water level for a 1-12 month: 0 low (Mar-May), 1 rising (Jun),
  // 2 falling (Nov-Feb), 3 high (Jul-Oct)
  seasonLevel(months, month) {
    const m = months.find(x => x.m === month);
    return m ? m.level : 0;
  },
  // Expected water depth band (EN string) for a month
  depthBand(months, month) {
    const m = months.find(x => x.m === month);
    return m ? m.depthEn : '~3 m';
  },
  // How you get around in a month: 'boat' or 'boatWalk'
  accessKind(months, month) {
    const m = months.find(x => x.m === month);
    if (!m) return 'boat';
    return /walk/i.test(m.accessEn) ? 'boatWalk' : 'boat';
  },
  // Whole days from `from` (Date) to the next occurrence of month/day.
  // Same-day => 0.
  daysUntil(from, month, day) {
    const f = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    let t = new Date(from.getFullYear(), month - 1, day);
    if (t < f) t = new Date(from.getFullYear() + 1, month - 1, day);
    return Math.round((t - f) / 86400000);
  },
  // Days to the next high-water season start: 1 July. Inside Jul-Oct => 0.
  daysToHighWater(from) {
    const m = from.getMonth() + 1;
    if (m >= 7 && m <= 10) return 0;
    return LOGIC.daysUntil(from, 7, 1);
  },
  // Boat cost estimate from the reported Nov 2025 figures.
  // ghat: {boat} cost per boat; group 1-8; students 0..group.
  // Small boats hold 3-5 people, so >5 needs a second boat.
  // Returns {boats, boatCost, entryCost, total} or {error} for bad input.
  estimateCost(ghats, ghatId, group, students) {
    const g = ghats.find(x => x.id === ghatId);
    if (!g) return { error: 'invalidGhat' };
    if (!Number.isInteger(group) || group < 1 || group > 8) return { error: 'invalidGroup' };
    if (!Number.isInteger(students) || students < 0 || students > group) return { error: 'invalidStudents' };
    const boats = Math.ceil(group / 5);
    const boatCost = boats * g.boat;
    const entryCost = Math.round(((group - students) * 57.5 + students * 30) * 100) / 100;
    const total = Math.round((boatCost + entryCost) * 100) / 100;
    return { boats, boatCost, entryCost, total };
  },
  // Shuffle a copy (Fisher-Yates)
  shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  },
  // Sighting validation. Returns an array of error keys (empty = valid).
  validateSighting(s, todayStr, speciesIds, ghatIds) {
    const errs = [];
    if (!s.date || s.date > todayStr) errs.push('invalidDate');
    if (!s.species || !speciesIds.includes(s.species)) errs.push('invalidSpecies');
    if (!s.ghat || !ghatIds.includes(s.ghat)) errs.push('invalidGhat');
    if (s.note && String(s.note).length > 200) errs.push('invalidNote');
    return errs;
  },
  // Strict import validation for ratargul-bd exports
  validateImport(obj) {
    if (!obj || typeof obj !== 'object') return 'importBad';
    if (obj.app !== 'ratargul-bd') return obj.app ? 'wrongApp' : 'importBad';
    const st = obj.state;
    if (!st || typeof st !== 'object') return 'importBad';
    if (st.favourites && !Array.isArray(st.favourites)) return 'importBad';
    if (st.sightings && !Array.isArray(st.sightings)) return 'importBad';
    if (st.checklist && typeof st.checklist !== 'object') return 'importBad';
    if (st.sightings) {
      for (const s of st.sightings) {
        if (!s || typeof s !== 'object' || !s.date || !s.species || !s.ghat) return 'importBad';
      }
    }
    return null;
  },
  // Search species in EN/BN/scientific, plus type filter + favourites-only
  filterSpecies(species, q, type, favOnly, favs) {
    const needle = (q || '').trim().toLowerCase();
    return species.filter(v => {
      if (type && type !== 'all' && v.type !== type) return false;
      if (favOnly && !favs.includes(v.id)) return false;
      if (!needle) return true;
      const hay = (v.en + ' ' + v.bn + ' ' + v.sci + ' ' + v.type).toLowerCase();
      return hay.includes(needle);
    });
  },
  // Checklist verdict bands
  checklistVerdict(done, total) {
    if (done === total) return 'ready';
    if (done >= Math.ceil(total * 0.6)) return 'almost';
    return 'plan';
  }
};
if (typeof module !== 'undefined') module.exports = LOGIC;
