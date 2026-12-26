#!/usr/bin/env python3
"""Build data/dict.json: an offline Russian dictionary with every word form (used by dict.js).

Only needed when a word is wrong or missing. Put corrections into fixes.py (FIX, EXTRA_NOUNS, EXTRA_VERBS, NAMES_LIST...) first.

  git clone --depth 1 https://github.com/Badestrand/russian-dictionary /tmp/openrussian
  pip install pymorphy3 pymorphy3-dicts-ru wordfreq
  python3 tools/dict/build_dict.py /tmp/openrussian data/dict.json
  node tools/dict/try.js "Я жду тебя на вокзале."      # shows what the app would say about each word

Sources: OpenRussian.org (CC BY-SA 4.0) for meanings, stress, gender, aspect and forms;
         OpenCorpora via pymorphy3 (CC BY-SA 3.0) for checking forms and for participles and gerunds;
         wordfreq (CC BY-SA 4.0) for how common a word is.
"""
import collections, csv, json, os, re, sys
import pymorphy3, wordfreq
import closed

SRC, OUT = sys.argv[1].rstrip('/') + '/', sys.argv[2]
csv.field_size_limit(10**9)
M = pymorphy3.MorphAnalyzer()
VOW = 'аеёиоуыэюя'
SLOT = 'abcdefghijklmnopqrstuvwxyzABCDEFGH'

def rows(name):
    return list(csv.DictReader(open(SRC + name + '.csv', encoding='utf-8'), delimiter='\t'))

def clean(cell):
    out = []
    for p in re.split(r'[,;/|]', cell or ''):
        p = p.replace('\u0301', "'")
        p = re.sub(r"[*()\[\]?!.]", '', p).strip().lower().replace('`', "'")
        p = p.replace("ё'", 'ё')
        if re.fullmatch(r"[а-яё'\-]+", p) and p.strip("-'") and p not in out:
            out.append(p)
    return out

bare = lambda s: s.replace("'", '')
key = lambda s: s.replace("'", '').replace('ё', 'е')
nv = lambda s: sum(c in VOW for c in s)

def tidy(f):
    """Stress only where it says something: not on one-syllable words, not next to ё."""
    b = bare(f)
    if nv(b) <= 1 or 'ё' in b: return b
    i = f.find("'")
    return b[:i] + "'" + b[i:] if i > 0 and b[i-1] in VOW else b

def en_text(r, limit=42):
    t = (r.get('translations_en') or '').strip()
    lang = ''
    if not t or t in ('-', 'n/a', '#'):
        t = (r.get('translations_de') or '').strip()
        lang = 'de: '
        if not t or t in ('-', 'n/a', '#'): return ''
    t = re.sub(r'\s+', ' ', t.replace('\t', ' ').replace('\n', ' '))
    parts = []
    for p in re.split(r'\s*[;,]\s*', t):
        if p and p not in parts: parts.append(p)
    s = ''
    for p in parts:
        n = s + (', ' if s else '') + p
        if len(n) > limit and s: break
        s = n
    return lang + s[:70]

def zipf(forms):
    f = sum(wordfreq.word_frequency(w, 'ru', wordlist='large') for w in {bare(x) for x in forms})
    return max(0, min(79, round(10 * wordfreq.freq_to_zipf(f)))) if f > 0 else 0

# ---------- paradigm store ----------
PAR, PIDX, LEM, FORMS, NAMES = [], {}, [], [], []
SEEN = collections.defaultdict(list)

def add(kind, lemma_form, slots, freq, meta, en, proper=False):
    """slots: list of (slot letter, [accented forms])."""
    items = []
    for s, fs in slots:
        for f in fs:
            f = tidy(f)
            if f: items.append((f, s))
    if not items: return
    lemma_form = tidy(lemma_form)
    forms = [lemma_form] + [f for f, _ in items]
    # common stem on real letters
    stem = bare(forms[0])
    for f in forms:
        b = bare(f)
        n = 0
        while n < min(len(stem), len(b)) and stem[n] == b[n]: n += 1
        stem = stem[:n]
    base = None
    cnt = collections.Counter()
    for f in forms:
        i = f.find("'")
        if 0 < i <= len(stem): cnt[i-1] += 1
    if cnt: base = cnt.most_common(1)[0][0]
    def enc(f):
        i = f.find("'")
        suf = bare(f)[len(stem):]
        if i < 0: return suf + ('' if nv(bare(f)) <= 1 or 'ё' in f or base is None else '?')
        p = i - 1
        if p >= len(stem): return suf + str(p - len(stem))
        return suf if p == base else suf + '^' + str(p)
    order, slotmap = [], {}
    e0 = enc(lemma_form); order.append(e0); slotmap[e0] = ''
    for f, s in items:
        e = enc(f)
        if e not in slotmap: order.append(e); slotmap[e] = ''
        if s not in slotmap[e]: slotmap[e] += s
    pat = kind + ':' + '|'.join(e + '#' + slotmap[e] for e in order)
    if pat not in PIDX: PIDX[pat] = len(PAR); PAR.append(pat)
    SEEN[key(lemma_form)].append(kind)
    LEM.append([stem[:1].upper() + stem[1:] if proper else stem, PIDX[pat], '' if base is None else base, freq, meta, en])
    FORMS.append({key(f) for f in forms}); NAMES.append(bare(lemma_form))

# ---------- morphology helpers ----------
CASE = ['nom', 'gen', 'dat', 'acc', 'inst', 'prep']
OC = {'nomn': 0, 'gent': 1, 'datv': 2, 'accs': 3, 'ablt': 4, 'loct': 5}

def lexemes(lemma, poses):
    out, seen = [], set()
    for p in M.parse(lemma):
        if p.is_known and p.tag.POS in poses and key(p.normal_form) == key(lemma) and p.word == p.normal_form:
            sig = str(p.tag)
            if sig not in seen: seen.add(sig); out.append(p)
    return out

def merge(or_forms, pm_forms, all_or, extra_ok=False):
    """OpenRussian forms the checker knows, plus the checker's own forms (with stress copied when we have it)."""
    if not pm_forms: return or_forms
    pk = {key(x) for x in pm_forms}
    keep = [f for f in or_forms if key(f) in pk]
    have = {key(f) for f in keep}
    stress = {key(f): f for f in all_or}
    full = bool(keep)
    for x in pm_forms:
        k = key(x)
        if k in have: continue
        if full and not (extra_ok and wordfreq.zipf_frequency(x, 'ru', wordlist='large') >= 3.2): continue
        have.add(k); keep.append(stress.get(k, x))
    return keep

MINF = 12
KEEP_RARE = {'любимка', 'краш', 'вайб', 'кайфовать', 'залипнуть', 'девчата', 'прайм', 'рейв', 'мессенджер'}
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fixes.py'), encoding='utf-8').read())

# ---------- nouns ----------
seen_noun = {}
NCOL = [f'{n}_{c}' for n in ('sg', 'pl') for c in CASE]
groups = collections.OrderedDict(); BYBARE = {}
for r in rows('nouns'):
    if clean(r['accented'] or r['bare']) and ' ' not in r['bare']:
        a = clean(r['accented'] or r['bare'])[0]
        if a in DROP_ACC: continue
        b = bare(a)
        first = lambda x: re.split(r'[;, ]', (x['translations_en'] or '').strip().lower())[0]
        # за'мок (castle) and замо'к (lock) stay apart; rows that repeat a word are merged
        gk = next((k for k in BYBARE.get(b, []) if clean(groups[k][0]['accented'] or groups[k][0]['bare'])[0] == a or not first(r) or first(r) == first(groups[k][0])), None)
        if gk is None:
            gk = (b, len(BYBARE.setdefault(b, []))); BYBARE[b].append(gk)
        groups.setdefault(gk, []).append(r)
def nmerge(rs):
    best = max(rs, key=lambda r: sum(("'" in r[c] or 'ё' in r[c]) for c in NCOL))
    out = dict(rs[0])
    if len(rs) > 1 and ("'" in (best['accented'] or '') or 'ё' in (best['accented'] or '')): out['accented'] = best['accented']
    for c in NCOL: out[c] = best[c] or next((r[c] for r in rs if r[c]), '')
    for c in ('gender', 'animate', 'translations_en', 'translations_de'):
        out[c] = next((r[c] for r in rs if (r[c] or '').strip() not in ('', '0', '-')), rs[0][c])
    if len(rs) > 1:
        ens = [r['translations_en'] for r in rs if (r['translations_en'] or '').strip()]
        out['translations_en'] = '; '.join(dict.fromkeys(ens))
    return out
for r in (nmerge(rs) for rs in groups.values()):
    lemma = clean(r['accented'] or r['bare'])
    if not lemma or ' ' in r['bare']: continue
    lemma = lemma[0]; k = bare(lemma)
    en = FIX.get(('n', k)) or en_text(r)
    if not en or k in DROP_NOUN or k in EXTRA_NOUNS or k in closed.PRON or k in closed.DET: continue
    if (lemma, en) in seen_noun or (k in seen_noun and ('n', k) in FIX): continue
    seen_noun[(lemma, en)] = 1
    all_or = [f for c in CASE for n in ('sg', 'pl') for f in clean(r[f'{n}_{c}'])]
    pm = collections.defaultdict(list); gend = None; anim = False
    lx = [p for p in lexemes(k, {'NOUN'}) if not ({'Name', 'Surn', 'Patr', 'Abbr'} & set(p.tag.grammemes)) or k[0:1].isupper()]
    lx = lx or lexemes(k, {'NOUN'})
    for p in lx:
        gend = gend or p.tag.gender; anim = anim or p.tag.animacy == 'anim'
        for x in p.lexeme:
            t = x.tag; g = t.grammemes
            if not t.case or 'V-oy' in g or 'V-ey' in g: continue
            n = 0 if t.number == 'sing' else 6
            c = str(t.case)
            if c == 'loc2': pm['m'].append(x.word)
            elif c == 'gen2': pm['n'].append(x.word)
            elif c == 'voct': pm['o'].append(x.word)
            elif c in OC: pm[SLOT[n + OC[c]]].append(x.word)
            elif c == 'gen1': pm[SLOT[n + 1]].append(x.word)
            elif c == 'loc1': pm[SLOT[n + 5]].append(x.word)
    slots = []
    for ni, n in enumerate(('sg', 'pl')):
        for ci, c in enumerate(CASE):
            s = SLOT[ni * 6 + ci]
            of = clean(r[f'{n}_{c}'])
            if s == 'f' and pm.get('m'):   # в лесу, в году: second prepositional
                l2 = {key(x) for x in pm['m']}
                slots.append(('m', [f for f in of if key(f) in l2] or pm['m']))
                of = [f for f in of if key(f) not in l2]
            slots.append((s, merge(of, pm.get(s, []), all_or, extra_ok=(s != 'a' and c != 'acc') or (c == 'acc' and s != 'd'))))
    if pm.get('o'): slots.append(('o', pm['o']))
    if pm.get('n'): slots.append(('n', [x for x in pm['n']]))
    if (k in NOUN_FORMS): slots = [(s, v.split(',')) for s, v in NOUN_FORMS[k].items()]
    forms = [f for _, fs in slots for f in fs]
    if not forms: slots, forms = [('a', [lemma])], [lemma]
    g = (r['gender'] or '').strip()[:1]
    g = g if g in 'mfn' and g else {'masc': 'm', 'femn': 'f', 'neut': 'n'}.get(str(gend), '')
    if r['pl_only'] == '1' or (lx and 'Pltm' in lx[0].tag.grammemes): g = 'l'
    a = 'a' if r['animate'] == '1' or anim else ''
    lem = lemma
    if r['indeclinable'] == '1' or (lx and 'Fixd' in lx[0].tag.grammemes): g += '0'
    geo = any({'Geox', 'Name', 'Surn', 'Patr'} & set(p.tag.grammemes) for p in lx) and k not in COMMON
    add('N', lem, slots, zipf(forms), g + a, en, proper=geo or r['bare'][:1].isupper())
    seen_noun[k] = 1

# ---------- adjectives and determiners ----------
for k, (en, *cells) in closed.DET.items():
    slots = []
    for gi, cell in enumerate(cells):
        for ci, c in enumerate(cell.split(',')):
            slots.append((SLOT[gi * 6 + ci], [x for x in c.split('|') if x]))
    add('A', {'многие': "мно'гие"}.get(k) or slots[0][1][0], slots, zipf([f for _, fs in slots for f in fs]), 'p', en)
done_adj = set(closed.DET)
skip_adj = set(closed.X) | set(closed.PRON)
GN = {'masc': 0, 'femn': 6, 'neut': 12}
for r in rows('adjectives'):
    lemma = clean(r['accented'] or r['bare'])
    if not lemma: continue
    lemma = lemma[0]; k = bare(lemma)
    if k in done_adj or k in skip_adj or k in DROP_ADJ or not r['decl_m_nom']: continue
    en = FIX.get(('a', k)) or en_text(r)
    if not en: continue
    done_adj.add(k)
    pm = collections.defaultdict(list); pro = False; num = False
    for p in lexemes(k, {'ADJF', 'PRTF'})[:1]:
        pro = 'Apro' in p.tag.grammemes; num = 'Anum' in p.tag.grammemes
        for x in p.lexeme:
            t = x.tag; g = t.grammemes
            if t.POS == 'ADJF' and t.case and not ({'V-oy', 'V-ey', 'Supr'} & set(g)) and str(t.case) in OC:
                o = 18 if t.number == 'plur' else GN[str(t.gender)]
                if t.number == 'sing' and t.gender == 'masc' and t.case == 'accs' and t.animacy == 'anim': continue
                if t.number == 'plur' and t.case == 'accs' and t.animacy == 'anim': continue
                pm[SLOT[o + OC[str(t.case)]]].append(x.word)
            elif t.POS == 'ADJS':
                pm['B' if t.number == 'plur' else {'masc': 'y', 'femn': 'z', 'neut': 'A'}[str(t.gender)]].append(x.word)
            elif t.POS == 'COMP' and 'V-ej' not in g and 'Cmp2' not in g:
                pm['C'].append(x.word)
    slots = []; allf = [f for c in r if c.startswith(('decl_', 'short_', 'comp')) for f in clean(r[c])]
    for gi, g in enumerate(('m', 'f', 'n', 'pl')):
        for ci, c in enumerate(CASE):
            s = SLOT[gi * 6 + ci]
            of = clean(r[f'decl_{g}_{c}'])
            if c == 'acc' and g in ('m', 'pl'):
                gen = {key(x) for x in clean(r[f'decl_{g}_gen'])}
                of = [f for f in of if key(f) not in gen] or of   # animate accusative = genitive, handled in the app
            if c == 'inst' and g == 'f':
                of = of[:1]                                       # -ою is handled in the app
            slots.append((s, merge(of, pm.get(s, []), allf)))
    for s, c in (('y', 'short_m'), ('z', 'short_f'), ('A', 'short_n'), ('B', 'short_pl')):
        of = clean(r[c])
        slots.append((s, merge(of, pm.get(s, []), allf) if pm.get(s) else (of if k in KEEP_SHORT or not pm else [])))
    cm = clean(r['comparative'])
    slots.append(('C', [f for f in cm if not f.endswith('ей')] or cm or pm.get('C', [])[:2]))
    slots.append(('D', clean(r['superlative'])[:1]))
    forms = [f for _, fs in slots for f in fs]
    add('A', lemma, slots, zipf([f for s, fs in slots for f in fs]), 'p' if pro else 'o' if num else 'q', en)

# ---------- verbs ----------
VS = [('a', None), ('b', 'past_m'), ('c', 'past_f'), ('d', 'past_n'), ('e', 'past_pl'), ('f', 'presfut_sg1'), ('g', 'presfut_sg2'),
      ('h', 'presfut_sg3'), ('i', 'presfut_pl1'), ('j', 'presfut_pl2'), ('k', 'presfut_pl3'), ('l', 'imperative_sg'), ('m', 'imperative_pl')]
seen_verb = set()
def vslot(t):
    g = t.grammemes
    if t.POS == 'INFN': return 'a'
    if t.POS == 'GRND': return 'n'
    if t.POS == 'VERB':
        if t.mood == 'impr':
            if 'incl' in g: return None
            return 'l' if t.number == 'sing' else 'm'
        if t.tense == 'past': return 'e' if t.number == 'plur' else {'masc': 'b', 'femn': 'c', 'neut': 'd'}[str(t.gender)]
        if not t.person: return None
        return 'fghijk'[(3 if t.number == 'plur' else 0) + int(str(t.person)[0]) - 1]
    if t.POS == 'PRTF' and t.case == 'nomn' and t.gender == 'masc': return {('pres', 'actv'): 'o', ('past', 'actv'): 'p', ('pres', 'pssv'): 'q', ('past', 'pssv'): 'r'}.get((str(t.tense), str(t.voice)))
    if t.POS == 'PRTS' and t.tense == 'past': return 'v' if t.number == 'plur' else {'masc': 's', 'femn': 't', 'neut': 'u'}[str(t.gender)]
    return None
for r in rows('verbs'):
    lemma = clean(r['accented'] or r['bare'])
    if not lemma: continue
    lemma = lemma[0]; k = bare(lemma)
    if k in seen_verb or k in EXTRA_VERBS or k in DROP_VERB or ' ' in r['bare'] or not re.search(r'(ть|ти|чь)(ся|сь)?$', k): continue
    en = FIX.get(('v', k)) or en_text(r)
    if not en: continue
    seen_verb.add(k)
    pm = collections.defaultdict(list); asp = None; tran = set()
    for p in lexemes(k, {'INFN'})[:2]:
        asp = asp or str(p.tag.aspect); tran.add(str(p.tag.transitivity))
        for x in p.lexeme:
            s = vslot(x.tag)
            if s and x.word not in pm[s]: pm[s].append(x.word)
    allf = [f for _, c in VS if c for f in clean(r[c])] + [lemma]
    slots = [('a', [lemma])]
    for s, c in VS[1:]:
        of = clean(r[c])
        if k in VERB_FORMS and s in VERB_FORMS[k]: slots.append((s, VERB_FORMS[k][s].split(','))); continue
        slots.append((s, merge(of, pm.get(s, []), allf)))
    for s in 'nopqrstuv':
        slots.append((s, pm.get(s, [])[:2]))
    a = {'imperfective': 'i', 'perfective': 'p'}.get((r['aspect'] or '').strip(), {'impf': 'i', 'perf': 'p'}.get(asp or '', ''))
    if 'both' in (r['aspect'] or ''): a = 'b'
    if tran == {'intr'}: a = (a or '-') + 'n'   # never has an accusative object
    partners = [x for x in re.split(r'[;,/ ]+', (r['partner'] or '').lower()) if re.fullmatch(r'[а-яё]{3,}', x)][:3]
    if k in PARTNER: partners = PARTNER[k]
    add('V', lemma, slots, zipf([f for s, fs in slots if s < 'o' for f in fs]), a + (':' + ','.join(partners) if partners else ''), en)
for k, (en, meta, forms) in EXTRA_VERBS.items():
    slots = [(s, v.split(',')) for s, v in forms.items()]
    add('V', forms['a'], slots, zipf([f for _, fs in slots for f in fs]), meta, en)

# ---------- pronouns and numbers ----------
for k, (en, cells, gl) in closed.PRON.items():
    slots = [(SLOT[i], [x for x in c.split(',') if x]) for i, c in enumerate(cells)]
    lem = next((fs[0] for _, fs in slots if fs), k)
    lf = k if k in ('себя', 'некого', 'нечего') else lem
    lf = {'себя': "себя'", 'некого': "не'кого", 'нечего': "не'чего"}.get(k, lf)
    num = k in ('двое', 'трое') or k in closed.SOFTNUM or k in closed.STEEN or k in ('два', 'три', 'четыре', 'оба', 'сорок', 'сто', 'двести', 'несколько', 'сколько', 'столько')
    add('P', lf, slots, zipf([f for _, fs in slots for f in fs]), ('n' if num else 'p') + ('=' + '/'.join(gl) if gl else ''), en)

# ---------- everything that never changes ----------
other = {bare(clean(r['accented'] or r['bare'])[0]): r for r in rows('others') if clean(r['accented'] or r['bare'])}
for k, (t, en) in closed.X.items():
    acc = clean(other[k]['accented'])[0] if k in other else STRESS_X.get(k, k)
    acc = STRESS_X.get(k, acc)
    add('X', acc, [('a', [acc])], zipf([k]), t, en)
POSX = {'ADVB': 'd', 'PREP': 'r', 'CONJ': 'c', 'PRCL': 't', 'INTJ': 'i', 'PRED': 's', 'COMP': 'k', 'NUMR': 'n', 'NOUN': 'x', 'GRND': 'g'}
formset = {bare(x) for v in closed.PRON.values() for c in v[1] for x in c.split(',')}
for k, r in other.items():
    if k in closed.X or k in formset or ' ' in k: continue
    en = FIX.get(('x', k)) or en_text(r)
    if not en or re.search(r'(genitive|genetive|dative|accusative|instrumental|prepositional|plural|form) of', en): continue
    ps = [p for p in M.parse(k) if p.is_known]
    if not ps and wordfreq.zipf_frequency(k, 'ru') < 2.2: continue
    pos = next((POSX[p.tag.POS] for p in ps if p.tag.POS in POSX), 'x' if not ps else None)
    if pos is None: continue
    add('X', clean(r['accented'] or r['bare'])[0], [('a', [clean(r['accented'] or r['bare'])[0]])], zipf([k]), pos, en)
for k, (t, en) in EXTRA_X.items():
    add('X', k, [('a', [k])], zipf([bare(k)]), t, en)
for k, (forms, meta, en) in EXTRA_NOUNS.items():
    slots = [(SLOT[i], v.split(',')) for i, v in enumerate(forms.split('|')) if v]
    add('N', slots[0][1][0], slots, zipf([f for _, fs in slots for f in fs]), meta, en, proper=k in PROPER)

# ---------- a few extra adjectives in -ский ----------
for st, eng in EXTRA_SKI.items():
    E_ = "ий,ого,ому,ий,им,ом,ая,ой,ой,ую,ой,ой,ое,ого,ому,ое,им,ом,ие,их,им,ие,ими,их".split(',')
    add('A', st + 'ий', [(SLOT[i], [st + e]) for i, e in enumerate(E_)], 25, 'q', eng, proper=True)
    KEEP_NAMES.add(bare(st) + 'ий')

# рад has short forms only
add('A', 'рад', [('y', ['рад']), ('z', ["ра'да"]), ('A', ["ра'до"]), ('B', ["ра'ды"])], 50, 's', 'glad, happy (to …)')
KEEP_NAMES.add('рад')

# ---------- first names (declined by the checker, stress stays on the stem) ----------
for line in NAMES_LIST.strip().splitlines():
    nm, eng = [x.strip() for x in line.split('=')]
    b = bare(nm).lower(); at = nm.find("'") - 1
    lx = [p for p in M.parse(b) if 'Name' in p.tag.grammemes and p.word == p.normal_form]
    if not lx or b in seen_noun: continue
    got = collections.OrderedDict()
    for x in lx[0].lexeme:
        t = x.tag
        if t.number != 'sing' or str(t.case) not in OC or {'V-oy', 'V-ey'} & set(t.grammemes): continue
        w = x.word
        got.setdefault(SLOT[OC[str(t.case)]], []).append(w[:at+1] + "'" + w[at+1:] if at >= 0 and at < len(w) else w)
    add('N', nm.lower(), list(got.items()), 30, ('m' if lx[0].tag.gender == 'masc' else 'f') + 'a', eng, proper=True)
    KEEP_NAMES.add(b)

# ---------- how common is each word? ----------
# A form can belong to several words (том = 'volume' or a form of тот). Count each word by the forms only it has.
owners = collections.Counter(f for fs in FORMS for f in fs)
def wf(f): return min(wordfreq.word_frequency(x, 'ru', wordlist='large') for x in f.split('-') if x) * (0.01 if '-' in f else 1)
def estimate(fs, kind):
    tot = sum(wf(f) for f in fs)
    own = [f for f in fs if owners[f] == 1]
    if not own: return tot * (0.5 if kind in 'XP' else 0.15)
    return min(tot, sum(wf(f) for f in own) * len(fs) / len(own))
keep = []
for t, fs, n in zip(LEM, FORMS, NAMES):
    k = PAR[t[1]][0]
    e = sum(wf(f) for f in fs) if (k in 'XP' or t[4] == 'p' and n in closed.DET) else estimate(fs, k)
    t[3] = max(0, min(79, round(10 * wordfreq.freq_to_zipf(e)))) if e > 0 else 0
    # an unchanging entry that only repeats a form of a real noun, adjective or verb says nothing new
    if k == 'X' and n not in closed.X and n not in EXTRA_X and owners[key(n)] > 1 and n not in ('боже', 'словом', 'силой', 'родом', 'годами', 'местами', 'начиная', 'включая') \
            and (t[4] in 'xgk' or t[5].startswith('de: ')): continue
    if t[3] >= MINF or n in KEEP_RARE or n in KEEP_NAMES: keep.append(t)
LEM = keep
used = sorted({t[1] for t in LEM}); remap = {o: i for i, o in enumerate(used)}
PAR = [PAR[i] for i in used]
for t in LEM: t[1] = remap[t[1]]
for t in LEM:
    assert '\t' not in t[5] and '\n' not in t[5], t
lines = '\n'.join('\t'.join(str(x) for x in t) for t in LEM)
data = {'v': 1,
        'credits': 'Meanings, stress and forms: OpenRussian.org (CC BY-SA 4.0). Checked against OpenCorpora via pymorphy3 (CC BY-SA 3.0). Word frequency: wordfreq (CC BY-SA 4.0). This file is shared under CC BY-SA 4.0.',
        'par': PAR, 'lem': lines}
open(OUT, 'w', encoding='utf-8').write(json.dumps(data, ensure_ascii=False, separators=(',', ':')))
kinds = collections.Counter(PAR[t[1]][0] for t in LEM)
print('lemmas', len(LEM), dict(kinds), 'paradigms', len(PAR), 'bytes', len(open(OUT, 'rb').read()))
