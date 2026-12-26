'use strict';
/*
 * Dictionary: any Russian word form → meaning, dictionary form and grammar, offline.
 * Data: data/dict.json, built by tools/dict/build_dict.py (OpenRussian + OpenCorpora, CC BY-SA).
 * Uses helpers from app.js (esc, norm, ruText, sayBtn, openSheet, LS…).
 *
 * dict.json: par = paradigms, "KIND:suffix#slots|suffix#slots…"; lem = one word per line:
 *   stem ⇥ paradigm ⇥ stress index in the stem ⇥ frequency (Zipf × 10) ⇥ meta ⇥ meaning
 * Stress after a suffix: a digit = stressed letter of the suffix, ^n = letter n of the word, ? = unknown, nothing = the stem's.
 */
const Dict = (() => {
  let loading = null;
  let PAR = [];
  let LINES = [];
  let STEMS = null;
  const parCache = [];
  const lemCache = new Map();

  const CASES = ['nom', 'gen', 'dat', 'acc', 'inst', 'prep'];
  const CASE_NAME = { nom: 'nominative', gen: 'genitive', dat: 'dative', acc: 'accusative', inst: 'instrumental', prep: 'prepositional' };
  const CASE_Q = { nom: 'кто? что?', gen: 'кого? чего?', dat: 'кому? чему?', acc: 'кого? что?', inst: 'кем? чем?', prep: 'о ком? о чём?' };
  const PERSON = ['я', 'ты', 'он / она', 'мы', 'вы', 'они'];
  const PERSON_EN = ['I', 'you', 'he, she', 'we', 'you', 'they'];
  const MOTION = new Set('идти ходить ехать ездить пойти поехать прийти приходить приехать приезжать уйти уходить уехать уезжать выйти выходить войти входить зайти заходить дойти доходить доехать подойти подходить пройти проходить проехать перейти переходить переехать бежать бегать лететь летать полететь прилететь улететь плыть плавать везти возить нести носить вести водить принести приносить привезти привозить'.split(' '));
  const PREP = {};
  const reg = (list, cases) => list.split(' ').forEach(p => (PREP[p] = cases));
  reg('без безо для до из изо из-за из-под от ото у около вокруг после кроме среди против ради вместо возле мимо вдоль внутри напротив насчет близ посреди', ['gen']);
  reg('к ко благодаря навстречу вопреки согласно', ['dat']);
  reg('через сквозь про', ['acc']);
  reg('в во на', ['prep', 'acc']);
  reg('о об обо при', ['prep']);
  reg('за под подо', ['inst', 'acc']);
  reg('между над надо перед передо', ['inst']);
  reg('с со', ['inst', 'gen']);
  reg('по', ['dat']);
  const COUNT_GEN = new Set('нет много мало немного сколько столько несколько больше меньше нету полно никаких'.split(' '));
  const TWO_FOUR = new Set('два две три четыре оба обе'.split(' '));
  // Verbs that want one particular case: helps to choose between equal forms, and tells him why.
  const TAKES = {};
  const takes = (cs, list) => list.split(' ').forEach(v => (TAKES[v] = cs));
  takes('inst', 'заниматься заняться работать интересоваться пользоваться воспользоваться стать становиться наслаждаться гордиться управлять владеть увлекаться увлечься казаться показаться оказаться являться рисковать делиться поделиться дышать восхищаться любоваться');
  takes('dat', 'помогать помочь звонить позвонить нравиться понравиться верить поверить отвечать ответить советовать посоветовать мешать помешать разрешать разрешить доверять принадлежать радоваться удивляться удивиться завидовать улыбаться улыбнуться сниться присниться');
  takes('gen', 'бояться избегать касаться коснуться достигать достигнуть хватать хватить');
  const GIVES = new Set('писать написать говорить сказать рассказывать рассказать давать дать отдавать отдать дарить подарить показывать показать покупать купить объяснять объяснить обещать пообещать приносить принести посылать послать отправлять отправить передавать передать предлагать предложить готовить приготовить петь спеть'.split(' '));
  const TIME = new Set('день ночь неделя месяц год час минута секунда утро вечер раз лето зима весна осень понедельник вторник среда четверг пятница суббота воскресенье век'.split(' '));
  const LONG = new Set([...TIME, 'жизнь', 'время', 'дорога', 'путь']);
  const EVERY = /^(каждый|каждую|каждое|весь|всю|все|целый|целую|целое)$/;
  const SUBJ = { я: 'f', ты: 'g', он: 'h', она: 'h', оно: 'h', мы: 'i', вы: 'j', они: 'k', кто: 'h', это: 'h' };
  const PAST_OF = { он: 'b', она: 'c', оно: 'd', они: 'e', мы: 'e', вы: 'e' };
  const PREFER = { плачу: 'плакать', стали: 'стать', мой: 'мой', моя: 'мой', моей: 'мой', пой: 'петь', дали: 'дать', трачу: 'тратить', душу: 'душа', лечу: 'лететь', вожу: 'водить', хватит: 'хватить', три: 'три', дорогой: 'дорогой', пара: 'пара', был: 'быть', были: 'быть', есть: 'есть', уже: 'уже', потом: 'потом', том: 'тот', тем: 'тот', стоит: 'стоить', мне: 'я', ли: 'ли', для: 'для', начала: 'начать', утром: 'утром', днем: 'днём', вечером: 'вечером', ночью: 'ночью', весной: 'весной', летом: 'летом', осенью: 'осенью', зимой: 'зимой', начало: 'начало', белого: 'белый', слова: 'слово', хотя: 'хотя', данных: 'данные', свете: 'свет', выборы: 'выборы', мае: 'май', моем: 'мой', порой: 'порой', зале: 'зал', зала: 'зал', пола: 'пол', ком: 'кто', вину: 'вина', банке: 'банк', кругом: 'кругом', тепло: 'тепло', добра: 'добро', долга: 'долг', еду: 'ехать', пути: 'путь', ней: 'она', им: 'они', стоя: 'стоять', боже: 'бог', песен: 'песня', роз: 'роза', сел: 'сесть', села: 'сесть', дело: 'дело', дела: 'дело', вина: 'вина', стала: 'стать', стало: 'стать', стал: 'стать', шел: 'идти', шла: 'идти', смог: 'смочь', мог: 'мочь', жил: 'жить', жила: 'жить', пила: 'пить', пили: 'пить', поле: 'поле', поли: 'поле', волос: 'волос', ноте: 'нота', стекла: 'стекло', уходи: 'уходить', верь: 'верить', верю: 'верить', мечу: 'метить', тону: 'тонуть', вижу: 'видеть', слышу: 'слышать', дыши: 'дышать', лети: 'лететь', мести: 'месть', течет: 'течь', веди: 'вести', веду: 'вести', веки: 'веко', судьбой: 'судьба', надела: 'надеть', рады: 'рад', рада: 'рад', очки: 'очки' };

  const key = s => stripStress(s).toLowerCase().replace(/ё/g, 'е');
  const vowels = s => (s.match(/[аеёиоуыэюя]/gi) || []).length;

  function load() {
    if (!loading)
      loading = fetch('data/dict.json', { cache: 'no-cache' })
        .then(r => {
          if (!r.ok) throw new Error(`Dictionary: HTTP ${r.status}`);
          return r.json();
        })
        .then(init)
        .catch(e => {
          loading = null;
          throw e;
        });
    return loading;
  }
  function init(d) {
    PAR = d.par;
    LINES = d.lem.split('\n');
    STEMS = new Map();
    for (let i = 0; i < LINES.length; i++) {
      const st = LINES[i].slice(0, LINES[i].indexOf('\t')).toLowerCase().replace(/ё/g, 'е');
      const a = STEMS.get(st);
      if (a) a.push(i);
      else STEMS.set(st, [i]);
    }
    return true;
  }
  const ready = () => !!STEMS;

  function par(n) {
    if (parCache[n]) return parCache[n];
    const kind = PAR[n][0];
    const map = new Map();
    const items = PAR[n].slice(2).split('|').map(t => {
      const [f, slots] = t.split('#');
      const m = f.match(/^([а-яё-]*)(\d+|\?|\^\d+)?$/);
      const it = { suf: m[1], st: m[2] || '', slots };
      const k = m[1].replace(/ё/g, 'е');
      (map.get(k) || map.set(k, []).get(k)).push(it);
      return it;
    });
    return (parCache[n] = { kind, items, map, parts: kind === 'V' ? items.filter(it => /[opqr]/.test(it.slots)) : [] });
  }
  function lem(i) {
    if (lemCache.has(i)) return lemCache.get(i);
    const [stem, p, base, freq, meta, en] = LINES[i].split('\t');
    const P = par(Number(p));
    const L = { i, stem, P, kind: P.kind, base: base === '' ? null : Number(base), freq: Number(freq), meta, en };
    L.form = accent(L, P.items[0]);
    L.word = stripStress(L.form);
    L.key = L.word.toLowerCase();
    lemCache.set(i, L);
    return L;
  }
  /** Full form with a stress mark where it is known. */
  function accent(L, it, sufOverride) {
    const w = L.stem + (sufOverride ?? it.suf);
    if (vowels(w) < 2 || /ё/.test(w)) return w;
    let p = null;
    if (it.st === '') p = L.base;
    else if (/^\d/.test(it.st)) p = L.stem.length + Number(it.st);
    else if (it.st[0] === '^') p = Number(it.st.slice(1));
    return p == null || p >= w.length ? w : w.slice(0, p + 1) + '\u0301' + w.slice(p + 1);
  }

  /* ---------- participles are declined here, not in the data ---------- */
  const HARD = { ый: 'a', ой: 'hikl', ого: 'bn', ому: 'co', ым: 'equ', ом: 'fr', ая: 'g', ую: 'j', ою: 'k', ое: 'mp', ые: 'sv', ых: 'tx', ыми: 'w' };
  const SOFT = { ий: 'a', его: 'bn', ему: 'co', им: 'equ', ем: 'fr', ая: 'g', ей: 'hikl', ую: 'j', ею: 'k', ее: 'mp', ие: 'sv', их: 'tx', ими: 'w' };
  function participle(P, suf) {
    for (const it of P.parts) {
      const refl = it.suf.endsWith('ся');
      const full = refl ? it.suf.slice(0, -2) : it.suf;
      const b = full.slice(0, -2).replace(/ё/g, 'е');
      let s = suf;
      if (refl) {
        if (!s.endsWith('ся')) continue;
        s = s.slice(0, -2);
      }
      if (!s.startsWith(b)) continue;
      const slots = (full.endsWith('ий') ? SOFT : HARD)[s.slice(b.length)];
      if (slots) return { it, type: it.slots.match(/[opqr]/)[0], slots: slots.includes('a') ? slots + 'd' : slots };
    }
    return null;
  }

  /** All dictionary words that can have this form. */
  function lookup(raw) {
    const w = key(raw);
    const yo = /ё/i.test(raw);
    const out = [];
    if (!STEMS || !w) return out;
    for (let c = 0; c <= w.length; c++) {
      const ids = STEMS.get(w.slice(0, c));
      if (!ids) continue;
      const suf = w.slice(c);
      for (const i of ids) {
        const P = par(Number(LINES[i].split('\t', 2)[1]));
        const its = P.map.get(suf);
        if (its) {
          const L = lem(i);
          const good = its.filter(it => !yo || /ё/.test(L.stem + it.suf));
          if (good.length) out.push({ L, its: good, note: '' });
          continue;
        }
        if (P.kind === 'V' && suf.length > 3 && P.parts.length) {
          const p = participle(P, suf);
          if (p) out.push({ L: lem(i), its: [{ suf, st: '?', slots: p.slots }], part: p.type, note: '' });
        } else if (P.kind === 'A' && /[ое]ю$/.test(suf)) {
          const alt = P.map.get(suf.slice(0, -1) + 'й');
          if (alt && alt.some(it => it.slots.includes('k'))) out.push({ L: lem(i), its: [{ suf, st: '?', slots: 'k' }], note: 'poetic ending -ою for -ой' });
        }
      }
    }
    if (out.length) return out;
    return fallback(w);
  }
  function fallback(w) {
    const again = (x, note) => {
      const r = x.length > 1 ? lookup(x) : [];
      return r.length ? r.map(c => ({ ...c, note: c.note || note })) : null;
    };
    let m;
    if ((m = w.match(/^(.+)-(то|ка|таки|либо|нибудь)$/))) {
      const r = again(m[1], { то: '-то: some…, a certain (kto-to = someone)', ка: '-ка softens a request', таки: '-таки: after all', либо: '-либо: any…', нибудь: '-нибудь: any…, some… or other' }[m[2]].replace('kto-to', 'кто-то'));
      if (r) return r;
    }
    if ((m = w.match(/^по-(.+)ски$/))) {
      const r = again(m[1] + 'ский', 'по-…ски: in that language, or in that way');
      if (r) return r.slice(0, 1).map(c => ({ ...c, adv: true }));
    }
    if (/^кое-/.test(w)) return again(w.slice(4), 'кое-: some (I know which, but I am not saying)') || [];
    if (/(ся|сь)$/.test(w)) {
      const r = again(w.slice(0, -2), '-ся makes it reflexive: oneself, each other, or “is done”');
      if (r) return r.filter(c => c.L.kind === 'V');
    }
    if (/^по(.{3,})(е|ей|ше)$/.test(w)) {
      const r = (again(w.slice(2), 'по- softens it: a bit more…') || []).filter(c => c.its.some(it => it.slots.includes('C')));
      if (r.length) return r;
    }
    if (/^наи/.test(w)) return again(w.slice(3), 'наи- makes it stronger: the very …') || [];
    if (/^не.{4,}/.test(w)) {
      const r = again(w.slice(2), 'не- means not, un-');
      if (r) return r.filter(c => c.L.kind === 'A' || c.part || (c.L.kind === 'X' && c.L.meta === 'd'));
    }
    if (/^(по|пере|при|за|на|вы|до|у|от|под|про|раз|рас|с|об|в|из|ис)/.test(w)) return [];
    return [];
  }

  /* ---------- describing one reading ---------- */
  function reading(c, slot) {
    const { L } = c;
    const k = L.kind;
    if (k === 'X') return { txt: '', tag: null };
    if (k === 'N') {
      const i = 'abcdefghijkl'.indexOf(slot);
      if (i >= 0) {
        const cs = CASES[i % 6];
        const pl = i >= 6;
        const g = L.meta[0];
        return { cs, num: pl ? 'pl' : 'sg', gen: pl ? 'pl' : g, txt: `${CASE_NAME[cs]} ${pl ? 'plural' : 'singular'}`, tag: `case:${cs}`, q: CASE_Q[cs] };
      }
      if (slot === 'm') return { cs: 'prep', num: 'sg', gen: L.meta[0], txt: 'prepositional singular (special form after в / на)', tag: 'case:prep', q: 'где?' };
      if (slot === 'n') return { cs: 'gen', num: 'sg', gen: L.meta[0], txt: 'genitive singular (some of it)', tag: 'case:gen', q: 'чего?' };
      return { txt: 'form for calling someone', tag: null };
    }
    if (k === 'P') {
      const cs = CASES['abcdef'.indexOf(slot)];
      return { cs, num: null, gen: null, txt: CASE_NAME[cs], tag: `case:${cs}`, q: CASE_Q[cs] };
    }
    if (k === 'A' || c.part) {
      const i = 'abcdefghijklmnopqrstuvwx'.indexOf(slot);
      if (i >= 0) {
        const cs = CASES[i % 6];
        const gen = ['m', 'f', 'n', 'pl'][Math.floor(i / 6)];
        return { cs, num: gen === 'pl' ? 'pl' : 'sg', gen, txt: `${CASE_NAME[cs]}, ${{ m: 'masculine', f: 'feminine', n: 'neuter', pl: 'plural' }[gen]}`, tag: `case:${cs}`, q: { nom: 'какой?', gen: 'какого?', dat: 'какому?', acc: 'какой? какого?', inst: 'каким?', prep: 'о каком?' }[cs] };
      }
      const short = { y: 'short form, masculine', z: 'short form, feminine', A: 'adverb (how?), or short form, neuter', B: 'short form, plural', C: 'comparative: more …', D: 'superlative: the most …' }[slot];
      return { txt: short, tag: 'adj', gen: { y: 'm', z: 'f', A: 'n', B: 'pl' }[slot] };
    }
    // verbs
    const fut = L.meta[0] === 'p' || L.key === 'быть';
    if (slot === 'a') return { txt: 'infinitive (dictionary form)', tag: 'verb:aspect' };
    if ('bcde'.includes(slot)) return { txt: `past, ${{ b: 'masculine (he)', c: 'feminine (she)', d: 'neuter (it)', e: 'plural (they, we, you)' }[slot]}`, tag: 'verb:past', past: 1 };
    const p = 'fghijk'.indexOf(slot);
    if (p >= 0) return { txt: `${fut ? 'future' : 'present'}, ${PERSON[p]} (${PERSON_EN[p]})`, tag: fut ? 'verb:future' : 'verb:conj', p };
    if (slot === 'l') return { txt: 'command to one person (ты)', tag: 'verb:imperative' };
    if (slot === 'm') return { txt: 'command to вы', tag: 'verb:imperative' };
    if (slot === 'n') return { txt: L.meta[0] === 'p' ? 'verbal adverb: having done it' : 'verbal adverb: while doing it', tag: 'verb:participle' };
    if ('stuv'.includes(slot)) return { txt: `short passive participle (is done), ${{ s: 'masculine', t: 'feminine', u: 'neuter', v: 'plural' }[slot]}`, tag: 'verb:participle' };
    return { txt: 'participle', tag: 'verb:participle' };
  }
  const PART_NAME = { o: 'active participle, present (who is doing it)', p: 'active participle, past (who did it)', q: 'passive participle, present (being done)', r: 'passive participle, past (done)' };

  const cand = t => t.cand || (t.cand = lookup(t.w));
  const isAdj = t => cand(t).some(c => c.L.kind === 'A' || c.part);

  const FIVE_UP = /^(пять|шесть|семь|восемь|девять|десять|.*(надцать|дцать)|сорок|сто|двести)$/;
  /** The number in front of a noun, if it decides the noun's case. */
  function counter(toks, i) {
    if (!cand(toks[i]).some(c => c.L.kind === 'N')) return null;
    for (let j = i - 1; j >= 0 && j > i - 4 && !toks[j + 1].brk; j--) {
      const q = key(toks[j].w);
      if (TWO_FOUR.has(q)) return { j, w: toks[j].w.toLowerCase(), num: 'sg' };
      if (FIVE_UP.test(q)) return { j, w: toks[j].w.toLowerCase(), num: 'pl' };
      if (COUNT_GEN.has(q)) return { j, w: toks[j].w.toLowerCase(), num: '' };
      if (!isAdj(toks[j])) return null;
    }
    return null;
  }
  /** The preposition that governs word i: directly before it, or before its adjectives and numbers. */
  function governor(toks, i) {
    for (let j = i - 1, n = 0; j >= 0 && n < 4; j--, n++) {
      if (toks[j + 1].brk) return null;
      const k = key(toks[j].w);
      if (PREP[k] && !(k === 'про' && toks[j].w.length > 3)) return { p: toks[j].w.toLowerCase(), cases: k === 'по' ? ['dat', 'acc', 'prep'] : PREP[k], strong: PREP[k] };
      if (!isAdj(toks[j]) && !(cand(toks[j])[0] && cand(toks[j])[0].L.kind === 'P' && cand(toks[j])[0].L.meta[0] === 'n') && !['не', 'очень', 'самом'].includes(k)) return null;
    }
    return null;
  }

  /** Rank the readings of word i in its line. Returns [{L, best:[reading], rest:[reading], why}]. */
  function analyse(toks, i) {
    const t = toks[i];
    if (t.done) return t.done;
    const k = key(t.w);
    // «через две недели»: the number takes the case of the preposition, the noun follows the number
    const cnt = counter(toks, i);
    const gov = cnt ? null : governor(toks, i);
    const prev = i > 0 && !t.brk ? toks[i - 1] : null;
    const next = i + 1 < toks.length && !toks[i + 1].brk ? toks[i + 1] : null;
    const pk = prev ? key(prev.w) : '';
    const nk = next ? key(next.w) : '';
    const named = cand(t).some(c => c.L.kind !== 'V' && c.L.kind !== 'X');
    const vb = named && !gov ? verbBefore(toks, i) : null;
    const va = named && !gov ? verbAfter(next) : null;
    const vc = named && !gov ? verbNear(toks, i) : null;
    let nv = null; // the next verb, skipping small words
    for (let j = i + 1; named && j < toks.length && j <= i + 3 && !toks[j].brk; j++) {
      const c = cand(toks[j])[0];
      if (c && c.L.kind === 'X' && c.L.meta !== 'c') continue;
      if (cand(toks[j]).some(o => o.L.kind === 'V' && !o.part)) nv = toks[j];
      break;
    }
    const front = named && !gov && !vb ? fronted(toks, i) : null;
    const res = [];
    for (const c of cand(t)) {
      const { L } = c;
      if (c.adv) {
        res.push({ L, c, s: L.freq / 10, best: [{ txt: 'adverb', tag: null, s: 0, why: '', form: t.w, slot: '' }], rest: [], note: c.note });
        continue;
      }
      const nominal = L.kind === 'N' || L.kind === 'A' || L.kind === 'P' || c.part;
      const seen = new Map();
      for (const it of c.its) {
        for (const sl of it.slots) {
          const r = reading(c, sl);
          let s = L.freq / 10;
          let why = '';
          if (PREFER[k]) s += PREFER[k] === L.key ? 2.5 : 0;
          if (L.en.startsWith('de: ')) s -= 1.5;
          // adverb before short adjective: он говорит тихо
          if (L.kind === 'X' && L.meta === 'd' && cand(t).some(o => o.L.kind === 'A' && o.its.some(x => x.slots.includes('A')))) s += 1.6;
          if (L.kind === 'X') s += smallWord(k, toks, i, gov, vb, nv);
          if (r.num === 'pl' && L.kind === 'N' && L.meta.includes('0')) s -= 0.5; // кофе, метро: one line is enough
          if (sl === 'm' && L.kind === 'N' && c.its.some(x => x.slots.includes('f'))) s -= 0.4;
          // его дом: possessive before a noun
          if (L.kind === 'X' && L.meta === 'o') s += next && cand(next).some(o => o.L.kind === 'N' || o.L.kind === 'A') && !(cand(next)[0] && cand(next)[0].L.kind === 'V') && !gov0(prev, toks, i) ? 2 : -1;
          if (c.part) s -= cand(t).some(o => o.L.kind === 'A') ? 2.5 : 1;
          if (gov) {
            if (nominal && r.cs) {
              if (gov.strong.includes(r.cs)) {
                s += 4;
                why = `after «${gov.p}»`;
                if (r.cs !== gov.strong[0] && gov.p.length < 3 && /^[сз]/.test(gov.p)) s -= 0.4;
                if (r.cs === 'acc' && r.num === 'pl' && /^(в|во|на)$/.test(gov.p) && c.its.some(x => /[fm]/.test(x.slots)) && L.kind === 'N') s -= 0.5; // в жизни
              } else s -= gov.cases.includes(r.cs) ? 1 : 3;
            } else if (prev && PREP[pk]) s -= 4;
          } else if (nominal && r.cs) {
            if (r.cs === 'prep') s -= 3; // never without a preposition
            if (r.cs === 'nom') s += L.kind !== 'P' && !vb && !(va && va.own) ? 0.7 : 0.25;
            if (k === 'года' && r.cs === 'gen') s += 1.5;
            if (r.cs === 'acc' && L.kind === 'N' && !nv && listed(toks, i)) s += 1.4;
            if (k === 'сам' && r.cs === 'nom') s += 1.5;
            if (/^(утра|вечера|ночи|дня)$/.test(k) && r.cs === 'gen' && r.num === 'sg' && prev && cand(prev).some(o => o.L.kind === 'P' && o.L.meta[0] === 'n')) s += 5; // в восемь утра
            if (k === 'раз') s += r.cs === 'acc' ? 1.5 : r.cs === 'nom' ? -1.5 : 0;
            if (k === 'году' && sl === 'm') s += 6; // в две тысячи двадцатом году
            // «Какие языки вы знаете?», «Первые месяцы я была счастлива»
            if (front && r.cs === 'acc' && L.kind === 'N' && (front.tr || TIME.has(L.key))) {
              s += 1.6;
              why = TIME.has(L.key) ? 'time: how long or when' : `object of «${front.word}»`;
            }
            // «фильм, который мы смотрели»: the clause has its own subject
            if (L.key === 'который' && r.cs === 'acc' && t.brk && !gov && ownSubject(toks, i)) {
              s += 1.6;
              why = 'the thing the verb acts on: the clause has its own subject';
            }
            // «важнее денег»
            if (r.cs === 'gen' && prev && cand(prev).some(o => (o.L.kind === 'X' && o.L.meta === 'k') || o.its.some(x => o.L.kind === 'A' && x.slots.includes('C')))) {
              s += 2;
              why = 'after a comparative: than …';
            }
            if (L.kind === 'N' && /^(очень|так|слишком|довольно|совсем|как)$/.test(pk)) s -= pk === 'как' ? 0 : 1.5;
          }
          // agreement between adjectives and nouns
          if (r.cs && r.gen && L.kind !== 'P') {
            const near = [];
            if (L.kind === 'N') for (let j = i - 1; j >= 0 && j >= i - 3 && !toks[j + 1].brk; j--) near.push(toks[j]);
            else for (let j = i + 1; j < toks.length && j <= i + 3 && !toks[j].brk; j++) near.push(toks[j]);
            for (const o of near) {
              const hit = cand(o).some(oc => (L.kind === 'N' ? oc.L.kind === 'A' || oc.part : oc.L.kind === 'N') && oc.its.some(x => [...x.slots].some(y => {
                const q = reading(oc, y);
                if (!q.cs || !agree(r, q, L.kind === 'N' ? L : oc.L)) return false;
                return true;
              })));
              if (hit) {
                s += 1.5;
                break;
              }
            }
          }
          // counting and "there is no"
          if (cnt && L.kind === 'N' && r.cs === 'gen' && (!cnt.num || cnt.num === r.num)) {
            s += cnt.num ? 4 : 2.5;
            why = `after «${cnt.w}»`;
          } else if (L.kind === 'A' && r.cs === 'gen' && r.num === 'pl' && (TWO_FOUR.has(pk) || FIVE_UP.test(pk) || COUNT_GEN.has(pk))) {
            s += 2.5;
            why = `after «${prev.w.toLowerCase()}»`;
          }
          // verb and subject
          if (L.kind === 'V' && !c.part) {
            const subj = [toks[i - 1], toks[i - 2], toks[i - 3], toks[i + 1]].filter(Boolean).map(x => key(x.w));
            if (subj.some(x => SUBJ[x] === sl || PAST_OF[x] === sl)) s += 1.8;
            if (pk === 'не') s += 0.8;
            if (sl === 'l' || sl === 'm') s -= 0.3;
          }
          if (L.kind === 'N') {
            const before = prev && analyse(toks, i - 1)[0];
            const nounBefore = before && before.L.kind === 'N' && !SUBJ[pk];
            if (r.cs === 'gen' && !gov && nounBefore && !L.meta.includes('0')) s += before.best[0].cs === 'dat' && !(vb && vb.obj) ? 0.5 : 1.8;
            else if (r.cs === 'gen' && r.num === 'sg' && vb && vb.not && vb.tr) s += 1.1;
            else if (!gov && vb) {
              // Is the noun after the verb its subject or its object? «горит свет», «вижу свет»
              const sg3 = (r.num === 'pl' ? 'ke' : r.gen === 'm' ? 'hb' : r.gen === 'f' ? 'hc' : 'hd').includes(vb.slot);
              if (r.cs === 'acc' && vb.tr && !vb.obj) s += vb.own || vb.subj ? 1.2 : 0.6;
              if (r.cs === 'acc' && !vb.tr && !TIME.has(L.key)) s -= 0.6;
              if (r.cs === 'nom' && sg3 && !vb.subj) s += vb.tr && !vb.obj ? 0.5 : 1.2;
            } else if (r.cs === 'acc' && !gov && va && va.own) s += 0.8;
            if (r.cs === 'nom' && nv && cand(nv).some(o => o.L.kind === 'V' && !o.part && o.its.some(x => (r.num === 'pl' ? /[ke]/ : r.gen === 'm' ? /[hb]/ : r.gen === 'f' ? /[hc]/ : /[hd]/).test(x.slots)))) s += 0.8;
            if (sl === 'o') s -= 1.5;
            if (sl === 'n') s -= 1;
          }
          if (nominal && r.cs && !gov) {
            // «тебя нет», «времени не было»
            if (r.cs === 'gen' && L.kind !== 'A' && (nk === 'нет' || (nk === 'не' && /^(было|будет|стало)$/.test(key((toks[i + 2] || { w: '' }).w))) || (L.kind === 'P' && pk === 'нет'))) {
              s += 2.8;
              why = 'with «нет»: what is missing is in the genitive';
            }
            // каждый день, всю ночь
            if (r.cs === 'acc' && ((L.kind === 'N' && LONG.has(L.key) && EVERY.test(pk)) || (L.kind === 'A' && EVERY.test(k) && next && cand(next).some(o => LONG.has(o.L.key))))) {
              s += 2.6;
              why = 'time: how long or how often';
            }
            if (vc && L.kind !== 'A' && r.cs === TAKES[vc.L.key] && (vc.before || r.cs !== 'inst')) {
              if (vc.before || L.kind === 'P') s += 1.2;
              why = why || `«${vc.L.word}» takes the ${CASE_NAME[r.cs]}`;
            } else if (vc && L.kind !== 'A' && r.cs === 'dat' && GIVES.has(vc.L.key)) {
              if (vc.before) s += 0.3;
              why = why || `«${vc.L.word}» кому? The person who gets it`;
            }
            if (r.cs === 'acc' && L.kind !== 'A' && !why && !(L.kind === 'N' && TIME.has(L.key))) {
              if (vb && vb.tr && !vb.obj) why = `object of «${vb.word}»`;
              else if (va) why = `object of «${va.word}»`;
            }
          }
          if (L.kind === 'A' && !gov && r.cs === 'acc' && ((vb && vb.tr && !vb.obj) || (va && va.own))) s += 0.8;
          if (L.kind === 'P' && !gov && r.cs === 'acc') s += 0.5;
          if (L.kind === 'P' && !gov && r.cs === 'dat') s += 0.4;
          if (L.kind === 'P' && gov && gov.p === 'у' && r.cs === 'gen') s += 1;
          const form = accent(L, it);
          if (!/ё/i.test(t.w) && /ё/.test(form)) s -= 0.4;
          const id = r.txt + (c.part || '');
          if (!seen.has(id) || seen.get(id).s < s) seen.set(id, { ...r, slot: sl, s, why, form });
        }
      }
      const all = [...seen.values()].sort((a, b) => b.s - a.s);
      if (!all.length) continue;
      const top = all[0].s;
      res.push({ L, c, s: top, best: all.filter(r => top - r.s < 0.3), rest: all.filter(r => top - r.s >= 0.3), part: c.part, note: c.note });
    }
    res.sort((a, b) => b.s - a.s);
    t.done = res;
    followNoun(toks, i);
    return res;
  }
  /** «Она ждала его у дома»: straight after a verb it is more likely him than his. */
  function gov0(prev, toks, i) {
    const nx = toks[i + 1];
    if (!prev || !nx) return false;
    const v = cand(prev)[0];
    return !!(v && v.L.kind === 'V' && !v.part && cand(nx).every(o => o.L.kind === 'X' || (o.L.kind === 'N' && !o.its.some(x => /[dj]/.test(x.slots)))));
  }
  function agree(a, b, noun) {
    if (a.cs !== b.cs) {
      // живого человека: the animate accusative looks like the genitive
      return a.gen === b.gen && noun.meta.includes('a') && [a.cs, b.cs].sort().join() === 'acc,gen';
    }
    return a.gen === b.gen || (a.num === 'pl' && b.num === 'pl');
  }
  const transitive = L => L.meta[1] !== 'n' && !/с[яь]$/.test(L.word);
  /** The verb before word i in its clause. own = its subject can't be a noun (вижу, видишь, смотри, видеть). */
  function verbBefore(toks, i) {
    for (let j = i - 1; j >= 0 && j >= i - 5; j--) {
      if (toks[j + 1].brk) return null;
      const a = analyse(toks, j)[0];
      if (!a || a.L.kind !== 'V' || a.part) continue;
      const slot = a.best[0].slot;
      let subj = false; // something before the verb is already its subject
      let obj = false; // ... or its object
      let near = true;
      for (let k = j - 1; k >= 0 && k >= j - 6 && !toks[k + 1].brk; k--) {
        const b = analyse(toks, k)[0];
        if (!b) continue;
        if (b.L.kind === 'V') near = false;
        if ('NPA'.includes(b.L.kind) && b.best.some(r => r.cs === 'nom')) subj = true;
        else if (near && b.L.kind === 'P' && b.best[0].cs === 'acc' && !governor(toks, k)) obj = true;
      }
      for (let k = j + 1; k < i; k++) {
        const b = analyse(toks, k)[0];
        if (b && (b.L.kind === 'N' || b.L.kind === 'P') && b.best[0].cs === 'acc' && !TIME.has(b.L.key) && !governor(toks, k)) obj = true;
        if (key(toks[k].w) === 'и') obj = false; // купил хлеб и молоко
      }
      return { word: a.L.word, slot, subj, obj, not: j > 0 && key(toks[j - 1].w) === 'не', own: 'fgijalmn'.includes(slot), tr: transitive(a.L) };
    }
    return null;
  }
  /** «Опишите место, еду и обслуживание»: the next thing in a list has the case of the one before. */
  function listed(toks, i) {
    const j = i > 1 && /^(и|или)$/.test(key(toks[i - 1].w)) ? i - 2 : toks[i].brk ? i - 1 : -1;
    const a = j >= 0 && analyse(toks, j)[0];
    return !!a && a.L.kind === 'N' && a.best.every(r => r.cs === 'acc') && !governor(toks, j) && !TIME.has(a.L.key);
  }
  function ownSubject(toks, i) {
    let subj = false;
    for (let j = i + 1; j < toks.length && j <= i + 6 && !toks[j].brk; j++) {
      const c = cand(toks[j]);
      if (/^(я|ты|он|она|мы|вы|они)$/.test(key(toks[j].w))) subj = true;
      else if (c[0] && c[0].L.kind === 'X') continue;
      else {
        const v = c.find(o => o.L.kind === 'V' && !o.part);
        if (v) return subj && transitive(v.L);
        if (c.some(o => o.L.kind === 'N' && o.its.some(x => /[ag]/.test(x.slots))) && !governor(toks, j)) subj = true;
      }
    }
    return false;
  }
  /** Small words that share their form with a bigger one: «рядом» (nearby, or a form of ряд), «что» (that, or what). */
  const ADVERBS = new Set('рядом следом разом толком даром бегом верхом временами годами местами чудом родом прям эх'.split(' '));
  function smallWord(k, toks, i, gov, vb, nv) {
    const t = toks[i];
    const prev = i > 0 && !t.brk ? toks[i - 1] : null;
    const next = i + 1 < toks.length && !toks[i + 1].brk ? toks[i + 1] : null;
    const pk = prev ? key(prev.w) : '';
    const nk = next ? key(next.w) : '';
    const first = !prev;
    const nextIs = f => !!next && cand(next).some(f);
    const last = !toks[i + 2] || toks[i + 2].brk;
    switch (k) {
      case 'что':
        if (/^(потому|так|хотя)$/.test(pk)) return 4;
        return i > 0 && t.brk && !(last && nextIs(o => o.L.kind === 'V' && o.its.some(x => /[dh]/.test(x.slots)))) ? 3 : -2;
      case 'то':
        return nk !== 'что' && toks.slice(0, i).some(x => /^(если|когда|раз)$/.test(key(x.w))) ? 3 : -1;
      case 'это':
        return gov || (vb && vb.tr && !vb.obj) || nextIs(o => (o.L.kind === 'N' && o.L.meta[0] === 'n' && o.its.some(x => /[ad]/.test(x.slots))) || ((o.L.kind === 'A' || o.part) && o.its.some(x => x.slots.includes('m')))) ? -2 : 2.5;
      case 'давай':
      case 'давайте':
        return nextIs(o => o.L.kind === 'P' && o.its.some(x => /[cd]/.test(x.slots))) ? -1 : 3;
      case 'пора':
        return !next || nextIs(o => o.L.kind === 'V' && o.its.some(x => x.slots.includes('a'))) || (prev && cand(prev).some(o => o.L.kind === 'P' && o.its.some(x => x.slots.includes('c')))) ? 3 : 0;
      case 'может':
        return (nk === 'быть' && (first || /^(а|но|и)$/.test(pk))) || (first && !next) ? 3 : -2;
      case 'всего':
        return nextIs(o => o.L.kind === 'P' && o.L.meta[0] === 'n') ? 3 : -1;
      case 'тем':
        return /^(более|менее|не|лучше|больше|хуже)$/.test(nk) ? 3 : -2;
      case 'скажем':
      case 'допустим':
        return first && !next ? 3 : -2;
      case 'дома':
        return gov || (prev && isAdj(prev)) || (nv && cand(nv).some(o => o.its.some(x => /[ke]/.test(x.slots)))) ? -1 : 3;
    }
    if (ADVERBS.has(k)) return gov || (prev && isAdj(prev)) ? -2 : 3;
    return 0;
  }
  /** A noun in front of «я / вы / он … + verb» is usually the object: «Этот город я люблю». */
  function fronted(toks, i) {
    let who = '';
    for (let j = i + 1; j < toks.length && j <= i + 8 && !toks[j].brk; j++) {
      const k = key(toks[j].w);
      const v = cand(toks[j])[0] && cand(toks[j])[0].L.kind !== 'X' && cand(toks[j]).find(o => o.L.kind === 'V' && !o.part);
      if (!who) {
        if (/^(я|ты|он|она|мы|вы|они)$/.test(k)) who = k;
        else if (v) return null;
      } else if (v) return { word: v.L.word, tr: transitive(v.L) };
    }
    return null;
  }
  /** «я тебя люблю», «голос слышу»: an object can also stand right before its verb. */
  function verbAfter(next) {
    if (!next) return null;
    const c = cand(next).find(o => o.L.kind === 'V' && !o.part);
    if (!c || cand(next).some(o => o.L.kind !== 'V' && o.L.freq > c.L.freq) || !transitive(c.L)) return null;
    return { word: c.L.word, own: c.its.some(x => /[fgij]/.test(x.slots)) };
  }
  /** The nearest verb in the clause, before the word or (failing that) after it. */
  function verbNear(toks, i) {
    const hit = t => (cand(t)[0] && cand(t)[0].L.kind !== 'X' && cand(t).find(o => o.L.kind === 'V' && !o.part)) || null;
    for (let j = i - 1; j >= 0 && j >= i - 5 && !toks[j + 1].brk; j--) {
      const c = hit(toks[j]);
      if (c) return { L: c.L, before: true };
    }
    for (let j = i + 1; j < toks.length && j <= i + 3 && !toks[j].brk; j++) {
      const c = hit(toks[j]);
      if (c) return { L: c.L, before: false };
    }
    return null;
  }
  /** An adjective has the case of its noun: «мой любимый праздник», «живого человека». */
  function followNoun(toks, i) {
    const a = toks[i].done[0];
    if (!a || !(a.L.kind === 'A' || a.part)) return;
    for (let j = i + 1; j < toks.length && j <= i + 3 && !toks[j].brk; j++) {
      const n = analyse(toks, j)[0];
      if (!n) return;
      if (n.L.kind === 'A' || n.part) continue;
      if (n.L.kind !== 'N') return;
      const all = [...a.best, ...a.rest];
      const fit = [];
      n.best.forEach(q => {
        const same = all.find(r => r.cs === q.cs && (r.gen === q.gen || (r.num === 'pl' && q.num === 'pl')));
        const anim = !same && q.cs === 'acc' && n.L.meta.includes('a') && all.find(r => r.cs === 'gen' && r.gen === q.gen && r.gen !== 'f');
        if (same) fit.push(same);
        else if (anim) fit.push({ ...anim, cs: 'acc', txt: anim.txt.replace('genitive', 'accusative'), tag: 'case:acc', q: 'какого?', why: 'person or animal: the accusative looks like the genitive' });
      });
      if (!fit.length) return;
      const why = n.best[0].why;
      a.best = fit.map(r => (r.why ? r : { ...r, why: why || `goes with «${toks[j].w}»` }));
      a.rest = all.filter(r => !fit.includes(r) && !fit.some(f => f.txt === r.txt));
      return;
    }
  }

  /* ---------- short glosses for the word-by-word line ---------- */
  const IRR = { person: 'people', man: 'men', woman: 'women', child: 'children', foot: 'feet', leg: 'legs', tooth: 'teeth', life: 'lives', wife: 'wives', money: 'money', news: 'news', people: 'people', hair: 'hair', information: 'information', girls: 'girls' };
  const plur = g => IRR[g] || (/\s/.test(g) ? g : /(s|x|ch|sh)$/.test(g) ? g + 'es' : /[^aeiou]y$/.test(g) ? g.slice(0, -1) + 'ies' : g + 's');
  const third = g => {
    if (g === 'be') return 'is';
    if (g === 'have') return 'has';
    if (g === 'can') return g;
    const [v, ...rest] = g.split(' ');
    const t = /(s|x|ch|sh|o)$/.test(v) ? v + 'es' : /[^aeiou]y$/.test(v) ? v.slice(0, -1) + 'ies' : v + 's';
    return [t, ...rest].join(' ');
  };
  const AS_VERBS = new Set('быть стать становиться работать являться считать считаться казаться показаться называть остаться оказаться быть'.split(' '));
  const PREP_EN = { в: { acc: 'into', prep: 'in' }, во: { acc: 'into', prep: 'in' }, на: { acc: 'onto, to', prep: 'on, at' }, с: { gen: 'from', inst: 'with' }, со: { gen: 'from', inst: 'with' }, за: { acc: 'for', inst: 'behind' }, под: { acc: 'under', inst: 'under' } };
  function gloss(toks, i) {
    const a = analyse(toks, i)[0];
    if (!a) return '';
    const { L } = a;
    const r = a.best[0];
    if (L.kind === 'P' && L.meta.includes('=')) {
      const g = L.meta.slice(L.meta.indexOf('=') + 1).split('/')['abcdef'.indexOf(r.slot)] || '';
      return (governor(toks, i) ? g.replace(/^\((with|about)\) /, '').split(', ').pop() : g.replace(/^\((with|about)\) /, '$1 ').split(', ')[0]).trim();
    }
    let g = L.en.replace(/^de: /, '').split(/[;,(:=]/)[0].trim();
    if (L.kind === 'X') {
      const pe = PREP_EN[key(toks[i].w)];
      if (pe && L.meta === 'r')
        for (let j = i + 1; j < toks.length && j <= i + 3 && !toks[j].brk; j++) {
          const n = analyse(toks, j)[0];
          const cs = n && n.best[0].cs;
          if (cs && pe[cs]) return pe[cs];
        }
      return g;
    }
    if (L.kind === 'N') {
      if (r.num === 'pl' && L.meta[0] !== 'l') g = plur(g);
      if (governor(toks, i) || /^after/.test(r.why)) return g;
      if (r.cs === 'gen' && a.best.length === 1) return `of ${g}`;
      if (r.cs === 'dat' && a.best.length === 1) return `to ${g}`;
      if (r.cs === 'inst') return [toks[i - 1], toks[i - 2], toks[i - 3]].some(x => x && cand(x).some(o => o.L.kind === 'V' && (AS_VERBS.has(o.L.key) || /instrumental/.test(o.L.en)))) ? g : `with ${g}`;
      return g;
    }
    if (L.kind === 'V' && !a.part) {
      const pr = [toks[i - 1], toks[i - 2]].filter(Boolean).map(x => key(x.w));
      if (r.p != null) {
        const who = ['I', 'you', '', 'we', 'you', 'they'][r.p];
        const has = pr.some(x => SUBJ[x]);
        const will = r.tag === 'verb:future' ? 'will ' : '';
        return `${!has && who ? who + ' ' : ''}${will}${r.p === 2 && !will ? third(g) : g}`;
      }
      if (r.past) return `${g} (past)`;
      if (r.tag === 'verb:imperative') return `${g}!`;
    }
    return g;
  }

  /* ---------- all forms ---------- */
  function forms(L) {
    const at = s => {
      const it = L.P.items.find(x => x.slots.includes(s));
      return it ? accent(L, it) : '';
    };
    const rows = [];
    if (L.kind === 'N') {
      CASES.forEach((c, i) => rows.push([cap(CASE_NAME[c]), at('abcdef'[i]), at('ghijkl'[i])]));
      const m = at('m');
      if (m) rows.push(['After в / на', m, '']);
      return { head: ['', 'singular', 'plural'], rows: rows.filter(r => r[1] || r[2]) };
    }
    if (L.kind === 'P') {
      CASES.forEach((c, i) => rows.push([cap(CASE_NAME[c]), at('abcdef'[i])]));
      return { head: ['', ''], rows: rows.filter(r => r[1]) };
    }
    if (L.kind === 'A') {
      CASES.forEach((c, i) => rows.push([cap(CASE_NAME[c]), at('abcdef'[i]), at('ghijkl'[i]), at('mnopqr'[i]), at('stuvwx'[i])]));
      if (!at('a') && !at('b')) rows.length = 0;
      const sh = ['y', 'z', 'A', 'B'].map(at);
      if (sh.some(Boolean)) rows.push(['Short', ...sh]);
      const cmp = at('C');
      if (cmp) rows.push(['More', cmp, '', '', '']);
      return { head: ['', 'он', 'она', 'оно', 'они'], rows };
    }
    if (L.kind === 'V') {
      const fut = L.meta[0] === 'p' || L.key === 'быть';
      PERSON.forEach((p, i) => rows.push([p, at('fghijk'[i])]));
      rows.push(['past: он', at('b')], ['past: она', at('c')], ['past: они', at('e')], ['command: ты', at('l')], ['command: вы', at('m')]);
      return { head: ['', fut ? 'future' : 'present'], rows: rows.filter(r => r[1]) };
    }
    return null;
  }

  function describe(a) {
    const { L } = a;
    const G = { m: 'masculine', f: 'feminine', n: 'neuter', l: 'plural only' };
    if (L.kind === 'N') return `noun${G[L.meta[0]] ? `, ${G[L.meta[0]]}` : ''}${L.meta.includes('0') ? ', never changes' : ''}`;
    if (L.kind === 'A') return L.meta === 'p' ? 'pronoun, changes like an adjective' : L.meta === 'o' ? 'ordinal number' : L.meta === 's' ? 'adjective, only short forms' : 'adjective';
    if (L.kind === 'P') return L.meta[0] === 'n' ? 'number' : 'pronoun';
    if (L.kind === 'V') {
      const [asp, pt] = L.meta.split(':');
      const pair = (pt || '').split(',').filter(Boolean);
      return `verb${{ i: ', imperfective (process, habit)', p: ', perfective (one result)', b: ', both aspects' }[asp[0]] || ''}${pair.length ? `; pair: ${pair.join(', ')}` : ''}`;
    }
    return { d: 'adverb', r: 'preposition', c: 'conjunction', t: 'particle', i: 'interjection', s: 'predicate word', o: 'possessive', n: 'number', k: 'comparative', g: 'verbal adverb', x: 'word that never changes' }[L.meta] || 'word that never changes';
  }

  return { load, ready, lookup, analyse, gloss, forms, describe, key, PREP, MOTION, PART_NAME, CASE_NAME, _init: init };
})();

/* ======================================================================
   Tappable text
   ====================================================================== */
const TOKEN_RE = /([А-Яа-яЁё\u0301]+(?:-[А-Яа-яЁё\u0301]+)*)/;
/** Text with every Russian word tappable. data-b marks a word that starts a new clause or sentence. */
function tapWords(text, { unknown = new Set(), gloss = false } = {}) {
  const parts = String(text).split(TOKEN_RE);
  const toks = parts.filter((_, i) => i % 2).map((w, k) => ({ w, brk: k > 0 && /[.,!?;:()«»"“”„…\n]|\s[—–-]\s/.test(parts[2 * k]) }));
  const wbw = gloss && Dict.ready();
  return parts
    .map((p, i) => {
      if (i % 2 === 0) return wbw ? (p.trim() ? `<span class="gp">${esc(p.trim())}</span>` : '') : esc(p);
      const k = (i - 1) / 2;
      const cls = `w${unknown.has(norm(p)) ? ' unk' : ''}`;
      const attr = `data-act="word" data-w="${esc(p)}"${toks[k].brk ? ' data-b="1"' : ''}`;
      return wbw ? `<span class="gw"><span class="${cls}" ${attr}>${ruText(p)}</span><small>${esc(Dict.gloss(toks, k)) || '·'}</small></span>` : `<span class="${cls}" ${attr}>${ruText(p)}</span>`;
    })
    .join('');
}
function tokensAround(el) {
  const block = el.closest('[data-line], .text p, p, .big-ru') || el.parentElement;
  const spans = [...block.querySelectorAll('.w')];
  return { toks: spans.map(s => ({ w: s.dataset.w, brk: s.dataset.b === '1' })), i: spans.indexOf(el), block };
}

/* ---------- the word sheet ---------- */
let WS = null; // the word being shown: {el, raw, entry, src, ctx}
ACT.word = el => showWord(el);

async function showWord(el) {
  const raw = el.dataset.w;
  document.querySelectorAll('.w.sel').forEach(x => x.classList.remove('sel'));
  el.classList.add('sel');
  const host = el.closest('[data-src]');
  WS = { el, raw, src: host ? host.dataset.src : '', noctx: !!(host && host.dataset.private), entry: typeof readingGloss === 'function' ? readingGloss(raw, host) : null };
  if (!Dict.ready()) {
    openSheet(`<div class="row between"><div class="sheet-word">${ruText(raw)}</div>${sayBtn(raw)}</div>${WS.entry ? glossaryHtml(WS.entry, raw) : ''}<p class="muted small">Loading the dictionary…</p>`);
    try {
      await Dict.load();
    } catch {
      if (WS && WS.el === el) openSheet(wordSheetHtml(null));
      return;
    }
    if (!WS || WS.el !== el || document.getElementById('sheet').hidden) return;
  }
  const { toks, i } = tokensAround(el);
  WS.res = Dict.analyse(toks, i);
  openSheet(wordSheetHtml(WS.res));
}
const glossaryHtml = (entry, raw) =>
  `<div class="big-en" style="margin:6px 0 2px">${esc(entry.en)}</div>${entry.note ? `<div class="note">${esc(entry.note)}</div>` : ''}${norm(entry.key) !== norm(raw) ? `<div class="small muted">in: <span class="ru">${esc(entry.key)}</span></div>` : ''}`;

const meaning = en => (en.startsWith('de: ') ? `${esc(en.slice(4))} <span class="tiny muted">(German)</span>` : esc(en));

function readingLine(a, r) {
  const part = a.part ? `${esc(Dict.PART_NAME[a.part])}: ` : '';
  const chip = r.tag && sheetForTag(r.tag) ? `<a class="chip" href="#sheet/${esc(sheetForTag(r.tag).id)}" data-act="close-go">${esc(tagLabel(r.tag))} sheet</a>` : '';
  return { txt: part + esc(r.txt), chip, tag: r.tag };
}
function wordSheetHtml(res) {
  const { raw, entry } = WS;
  const unknown = LS.get('unknown', {});
  const isUnk = !!unknown[norm(raw)];
  const a = res && res[0];
  const head = f => `<div class="row between"><div class="sheet-word">${ruText(f || raw)}</div>${sayBtn(raw)}</div>`;
  let body;
  if (!a) {
    body = `${head()}${entry ? glossaryHtml(entry, raw) : `<p class="muted small">${res ? 'Not in the dictionary. It may be a name, slang or a typo.' : 'The dictionary needs a connection the first time. Try again when you are online.'}</p>`}`;
  } else {
    const r = a.best[0];
    const lines = a.best.map(x => readingLine(a, x));
    const chips = [...new Set([...lines.map(l => l.chip), a.L.kind === 'V' && Dict.MOTION.has(a.L.key) ? tagSheetChip('verb:motion') : '', a.L.kind === 'V' ? tagSheetChip('verb:aspect') : ''].filter(Boolean))];
    const why = a.best.find(x => x.why);
    const same = Dict.key(raw) === Dict.key(a.L.word);
    const others = res.slice(1).filter(o => a.s - o.s < 4.5).slice(0, 3);
    body = `${head(r.form)}
      <div class="big-en" style="margin:4px 0 2px">${meaning(entry ? entry.en : a.L.en)}</div>
      ${entry && entry.note ? `<div class="note" style="margin-top:0">${esc(entry.note)}</div>` : ''}
      <div class="small muted">${same ? '' : `from <b class="ru">${ruText(a.L.form)}</b> · `}${esc(Dict.describe(a))}</div>
      ${r.txt ? `<div class="here"><div class="eyebrow">${a.best.length > 1 ? 'One of these' : 'Grammar here'}</div>
        ${lines.map((l, k) => `<div class="hr1"><b>${cap(l.txt)}</b>${a.best[k].q ? ` <span class="ru muted">${esc(a.best[k].q)}</span>` : ''}</div>`).join('')}
        ${why ? `<div class="small muted">${esc(why.why)}</div>` : ''}</div>` : ''}
      ${a.note ? `<div class="note">${esc(a.note)}</div>` : ''}
      ${a.rest.length ? `<details class="more"><summary>The same form can also be…</summary><div class="small">${a.rest.slice(0, 6).map(x => cap(readingLine(a, x).txt)).join('<br>')}</div></details>` : ''}
      ${others.length ? `<details class="more"><summary>Another word with this form</summary>${others.map(o => `<div class="small"><b class="ru">${ruText(o.L.form)}</b> ${meaning(o.L.en)} · ${o.best.slice(0, 2).map(x => readingLine(o, x).txt).join(' / ') || esc(Dict.describe(o))}</div>`).join('')}</details>` : ''}
      ${formsHtml(a.L, r.slot)}
      ${chips.length ? `<div style="margin-top:12px">${chips.join('')}</div>` : ''}`;
  }
  const wiki = `https://en.wiktionary.org/wiki/${encodeURIComponent(a ? a.L.word : stripStress(raw).toLowerCase())}#Russian`;
  return `${body}
    <div class="row gap sheet-btns">
      <button class="btn ${isUnk ? '' : 'primary'}" data-act="w-unk" data-w="${esc(raw)}">${isUnk ? 'Saved ✓ (undo)' : 'Save this word'}</button>
      <a class="btn" href="${wiki}" target="_blank" rel="noopener">Wiktionary</a>
      <button class="btn ghost" data-act="close-sheet">Close</button>
    </div>`;
}
const tagSheetChip = t => (sheetForTag(t) ? `<a class="chip" href="#sheet/${esc(sheetForTag(t).id)}" data-act="close-go">${esc(tagLabel(t))} sheet</a>` : '');
function formsHtml(L) {
  const f = Dict.forms(L);
  if (!f || !f.rows.length) return '';
  const cur = Dict.key(WS.raw);
  return `<details class="more"><summary>All forms</summary><div class="table-wrap"><table class="forms"><thead><tr>${f.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${f.rows
    .map(r => `<tr>${r.map((c, i) => `<td class="${i ? 'ru' : ''}${i && Dict.key(c) === cur ? ' cur' : ''}">${i ? ruText(c) : esc(c)}</td>`).join('')}</tr>`)
    .join('')}</tbody></table></div></details>`;
}
ACT['close-go'] = el => {
  closeSheet();
  location.hash = el.getAttribute('href');
};
ACT['w-unk'] = el => {
  const raw = el.dataset.w;
  const k = norm(raw);
  const unknown = LS.get('unknown', {});
  const src = (WS && WS.src) || '';
  if (unknown[k]) delete unknown[k];
  else {
    let ctx = '';
    // Song lyrics never leave the phone, so words saved from them carry no sentence.
    if (WS && WS.el && !WS.noctx) {
      const { block } = tokensAround(WS.el);
      ctx = (splitSentences(block.textContent).find(s => norm(s).split(' ').includes(k)) || '').slice(0, 160);
    }
    const a = WS && WS.res && WS.res[0];
    unknown[k] = { w: raw, ctx, src, ts: Date.now(), ...(a ? { lemma: a.L.word, en: a.L.en.slice(0, 60) } : {}) };
  }
  LS.set('unknown', unknown);
  document.querySelectorAll('.w').forEach(w => w.classList.toggle('unk', !!unknown[norm(w.dataset.w)]));
  if (unknown[k]) toast('Saved. It goes into your next report.');
  closeSheet();
};
