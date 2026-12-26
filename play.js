'use strict';
/*
 * Play: music videos, the story, speaking missions and the home screen.
 * Content: data/songs.json, data/story.json, data/missions.json. Uses helpers from app.js and dict.js.
 * Song lyrics are never part of the app: Stephan pastes them, they stay in localStorage (rc:lyrics).
 */

const GLYPH = {
  song: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg>',
  story: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M12 3v8M8 21l2-4M16 21l-2-4"/><path d="M8.5 14h.01M15.5 14h.01"/></svg>',
  mission: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-8 8H4l2.2-2.6A8 8 0 1 1 21 12z"/><path d="M9 10.5h7M9 14h4"/></svg>',
};
const KIND = {
  story: { name: 'Story', go: 'Read on', first: 'Start the story' },
  song: { name: 'Music video', go: 'Open the song', first: 'Open the song' },
  mission: { name: 'Speaking mission', go: 'Take the mission', first: 'Take the mission' },
};
const back = (hash, label) => `<p class="small" style="margin:4px 2px 10px"><a href="#${hash}">← ${esc(label)}</a></p>`;
const loadSongs = () => fetchJSON('data/songs.json').then(d => d.songs);
const loadMissions = () => fetchJSON('data/missions.json').then(d => d.missions);
const loadStory = () => fetchJSON('data/story.json');

/* ======================================================================
   Home
   ====================================================================== */
const storyState = id => (LS.get('story', {})[id] || { hist: [], done: false });
function nextOf(kind) {
  const ix = S.index;
  if (kind === 'story') {
    const e = (ix.episodes || []).find(x => !storyState(x.id).done);
    return e && { kind, href: `episode/${e.id}`, title: e.title, sub: `Episode ${e.n}: ${e.title_en}`, started: storyState(e.id).hist.length > 0 };
  }
  if (kind === 'song') {
    const seen = LS.get('songs', {});
    const list = ix.songs || [];
    const s = list.find(x => !seen[x.id]) || list[dayNo() % Math.max(1, list.length)];
    return s && { kind, href: `song/${s.id}`, title: s.title, sub: `${s.artist}, ${s.year}` };
  }
  const done = new Set(LS.get('missions', []).filter(m => m.won).map(m => m.id));
  const list = ix.missions || [];
  const m = list.find(x => !done.has(x.id)) || list[dayNo() % Math.max(1, list.length)];
  return m && { kind, href: `mission/${m.id}`, title: m.title_ru, sub: m.title };
}
const dayNo = () => Math.floor(Date.parse(today() + 'T12:00:00Z') / 86400000);
let pickShift = 0;
function todaysPick() {
  const order = ['story', 'song', 'mission'];
  for (let k = 0; k < 3; k++) {
    const p = nextOf(order[(dayNo() + pickShift + k) % 3]);
    if (p) return p;
  }
  return null;
}
ACT['pick-next'] = () => {
  pickShift++;
  viewHome();
};
const tiles = () => `<div class="tiles">
    <a class="tile" href="#songs">${GLYPH.song}<b>Songs</b><span>${(S.index.songs || []).length} videos</span></a>
    <a class="tile" href="#story">${GLYPH.story}<b>Story</b><span>${(S.index.episodes || []).length} episodes</span></a>
    <a class="tile" href="#missions">${GLYPH.mission}<b>Missions</b><span>${(S.index.missions || []).length} role-plays</span></a>
  </div>`;

function viewHome() {
  const q = buildQueue();
  const dueN = q.due.length;
  const newN = q.fresh.length;
  const st = streakInfo();
  const p = todaysPick();
  const lvl = S.profile.assessed && S.profile.overall && S.profile.overall.cefr;
  main.innerHTML = `
    ${p ? `<section class="hero">
      <div class="row between"><span class="eyebrow">Today · ${esc(KIND[p.kind].name)}</span><span class="streak" title="Days in a row">🔥 ${st.n}</span></div>
      <div class="hero-main"><span class="hero-ico">${GLYPH[p.kind]}</span><div><div class="hero-title">${esc(p.title)}</div><div class="hero-sub">${esc(p.sub)}</div></div></div>
      <a class="btn block hero-btn" href="#${esc(p.href)}">${p.started ? KIND[p.kind].go : KIND[p.kind].first}</a>
      <button class="hero-alt" data-act="pick-next">Something else</button>
    </section>` : ''}
    <section class="card">
      <div class="row between">
        <div><div class="eyebrow">Cards</div><div class="stat">${dueN + newN ? `${dueN} due · ${newN} new` : 'Done for today'}</div></div>
        <a class="btn ${dueN + newN ? 'primary' : ''}" href="#cards">${dueN + newN ? 'Start' : 'More'}</a>
      </div>
      <p class="small muted" style="margin:8px 0 0">One card or one line keeps the streak. ${st.pass ? `Your free day this week was ${fmtDay(st.pass)}.` : 'You also have one free day a week.'}</p>
    </section>
    ${tiles()}
    ${typeof saveNote === 'function' ? saveNote() : ''}
    <a class="list-item" href="#report"><div><div class="title">Your level and weak points</div><div class="sub">${lvl ? `${esc(lvl)} · what to work on, and Claude's plan` : 'Not assessed yet'}</div></div><div class="right">${lvl ? `<span class="lvl">${esc(lvl)}</span>` : ''}</div></a>
    <section class="card" style="margin-top:12px">
      <div class="eyebrow">Report for Claude</div>
      <p class="small muted" style="margin:4px 0 10px">${esc(reportBlurb())}</p>
      <div class="row gap"><button class="btn" data-act="copy-report">Copy report</button><a class="btn ghost" href="#report">View it</a></div>
    </section>
    <p class="foot muted tiny">${typeof saveStatus === 'function' && saveStatus().on ? `<span class="save-state">${esc(saveStatus().text)}</span><br>` : ''}Content ${esc(S.index.version)} · updated ${esc(S.index.built.slice(0, 10))}</p>`;
}

/* ======================================================================
   Songs
   ====================================================================== */
const mySongs = () => LS.get('mysongs', []);
const songState = id => LS.get('songs', {})[id] || {};
function saveSong(id, patch) {
  const all = LS.get('songs', {});
  all[id] = { ...(all[id] || {}), ...patch, ts: Date.now() };
  LS.set('songs', all);
}
async function viewSongs() {
  const songs = await loadSongs();
  const seen = LS.get('songs', {});
  const lyr = LS.get('lyrics', {});
  const item = s => {
    const st = seen[s.id];
    const marks = `${lyr[s.id] ? '<span class="badge ok">text</span>' : ''}${st && st.heard ? `<span class="badge">${st.heard.length}/${st.of || 9}</span>` : ''}`;
    return `<li><a class="list-item" href="#song/${esc(s.id)}"><div><div class="title ru">${esc(s.title)}</div><div class="sub">${esc([s.artist, s.year].filter(Boolean).join(' · '))}</div></div><div class="right">${marks}${s.level ? `<span class="lvl">${esc(s.level)}</span>` : ''}</div></a></li>`;
  };
  main.innerHTML = `${back('practice', 'Play')}<h1 class="page">Music videos</h1>
    <p class="small muted" style="margin:-6px 4px 12px">Watch, catch words, and tap any word to see what it means and what grammar it is.</p>
    <ul class="list">${songs.map(item).join('')}</ul>
    ${mySongs().length ? `<h2 class="section">Added by you</h2><ul class="list">${mySongs().map(item).join('')}</ul>` : ''}
    <details class="card more" id="addsong"><summary>Add another video</summary>
      <input id="as-url" class="field" inputmode="url" autocapitalize="off" autocorrect="off" placeholder="YouTube link">
      <input id="as-title" class="field" placeholder="Song title">
      <input id="as-artist" class="field" placeholder="Artist">
      <button class="btn primary block" data-act="song-add">Add it</button>
      <p class="small muted">Saved on this phone only.</p>
    </details>`;
}
function youtubeId(s) {
  const m = String(s).match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/) || String(s).trim().match(/^([\w-]{11})$/);
  return m ? m[1] : null;
}
ACT['song-add'] = () => {
  const val = id => document.getElementById(id).value.trim();
  const yt = youtubeId(val('as-url'));
  if (!yt) return toast('That doesn’t look like a YouTube link.');
  const id = `my-${yt}`;
  const list = mySongs().filter(s => s.id !== id);
  list.push({ id, youtube: yt, title: val('as-title') || 'Песня', artist: val('as-artist') });
  LS.set('mysongs', list);
  location.hash = `#song/${id}`;
};
ACT['song-remove'] = el => {
  if (el.dataset.confirm !== '1') {
    el.dataset.confirm = '1';
    el.textContent = 'Tap again to remove it';
    return;
  }
  LS.set('mysongs', mySongs().filter(s => s.id !== el.dataset.id));
  const lyr = LS.get('lyrics', {});
  delete lyr[el.dataset.id];
  LS.set('lyrics', lyr);
  location.hash = '#songs';
};

let SG = null; // current song
async function viewSong(id) {
  const s = (await loadSongs()).find(x => x.id === id) || mySongs().find(x => x.id === id);
  if (!s) throw new Error(`Unknown song "${id}"`);
  const st = songState(id);
  SG = { s, mine: !s.about, en: true, view: LS.get('lyricView', 'tr'), heard: new Set(st.heard || []), words: s.words || [], meanings: false, editing: false, hl: null };
  saveSong(id, { opened: true });
  const ask = s.ask || { ru: 'О чём эта песня? Она вам понравилась?', en: 'What is this song about? Did you like it?' };
  main.innerHTML = `${back('songs', 'Music videos')}
    <div class="row between" style="margin:0 4px 10px;align-items:flex-start"><div><h1 class="ru song-title">${esc(s.title)}</h1><div class="muted small">${esc([s.title_en && s.title_en !== s.title ? s.title_en : '', s.artist, s.year].filter(Boolean).join(' · '))}</div></div>${s.level ? `<span class="lvl">${esc(s.level)}</span>` : ''}</div>
    <div id="video" class="video"><button class="video-go" data-act="song-play" aria-label="Play the video">${ICON.play}<span>Play the video</span></button></div>
    <p class="tiny muted" id="videonote" style="margin:6px 4px 14px">Plays from YouTube. If it doesn’t start here, <a href="https://www.youtube.com/watch?v=${esc(s.youtube)}" target="_blank" rel="noopener">open it on YouTube</a>.</p>
    ${s.about ? `<section class="card" id="aboutcard"><div class="row between"><div class="eyebrow" style="margin:0">What it’s about</div><button class="say" data-act="song-read" aria-label="Listen">${ICON.speaker}</button></div>
      <div id="about" class="text" data-src="song:${esc(id)}">${s.about.map(l => `<div class="ln" data-line><div>${tapWords(l.ru)}</div><div class="tr">${esc(l.en)}</div></div>`).join('')}</div>
      <div class="row between" style="margin-top:8px;gap:10px"><span class="small muted">Tap any word for its meaning and grammar.</span><button class="btn sm ghost" data-act="song-en" style="flex:none">Hide English</button></div></section>` : ''}
    <section class="card" id="lyrics" data-src="song:${esc(id)}" data-private="1"></section>
    <section class="card" id="bingo"></section>
    ${s.grammar ? `<section class="card"><div class="eyebrow">Grammar in this song</div>${s.grammar.map(g => `<div class="gram"><b class="ru">${esc(g.title)}</b><p class="small">${esc(g.text)}</p>${tagChip(g.tag)}</div>`).join('')}</section>` : ''}
    <section class="card"><div class="eyebrow">Your turn</div>
      <div class="big-ru" style="font-size:1.2rem" data-src="song:${esc(id)}">${tapWords(ask.ru)}</div><div class="en small">${esc(ask.en)}</div>
      <textarea id="song-ans" class="answer" lang="ru" rows="3" autocapitalize="sentences" placeholder="Напишите 1–3 предложения…">${esc(st.answer || '')}</textarea>
      <p class="small muted" style="margin:0">Goes into your next report, and Claude corrects it.</p></section>
    ${SG.mine ? `<button class="btn danger block" data-act="song-remove" data-id="${esc(id)}">Remove this song</button>` : ''}`;
  renderBingo();
  renderLyrics();
  loadPlayer().catch(() => {});
  document.getElementById('song-ans').addEventListener('input', e => {
    saveSong(id, { answer: e.target.value, answerTs: Date.now(), ask: ask.ru });
    if (e.target.value.trim().length > 10) markActive();
  });
  Dict.load().then(() => SG && SG.s.id === id && LS.get('lyrics', {})[id] && !SG.editing && renderLyrics()).catch(() => {});
}
/** YouTube's own player script. With it one tap starts the video on a phone too, and we hear about errors. */
let ytApi = null;
const loadPlayer = () =>
  ytApi ||
  (ytApi = new Promise((done, fail) => {
    window.onYouTubeIframeAPIReady = () => done(window.YT);
    const el = document.createElement('script');
    el.src = 'https://www.youtube.com/iframe_api';
    el.onerror = () => {
      ytApi = null;
      fail(new Error('YouTube is not reachable'));
    };
    document.head.append(el);
  }));
ACT['song-play'] = () => {
  const v = document.getElementById('video');
  const { youtube, title } = SG.s;
  const vars = { autoplay: 1, playsinline: 1, rel: 0, cc_load_policy: 1, cc_lang_pref: 'ru', hl: 'en' };
  if (window.YT && window.YT.Player) {
    v.innerHTML = '<div id="yt"></div>';
    new window.YT.Player('yt', {
      host: 'https://www.youtube-nocookie.com',
      videoId: youtube,
      playerVars: { ...vars, origin: location.origin },
      events: {
        onReady: e => e.target.playVideo(),
        onStateChange: e => v.classList.toggle('on', e.data !== 0 && !v.dataset.dead), // stays in view until the song ends
        onError: () => {
          v.dataset.dead = '1';
          v.classList.remove('on');
          document.getElementById('videonote').innerHTML = `<b>YouTube doesn’t play this video here.</b> <a href="https://www.youtube.com/watch?v=${esc(youtube)}" target="_blank" rel="noopener">Open it on YouTube</a>, and if it’s missing there too, tell Claude to swap the song.`;
        },
      },
    });
  } else {
    v.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtube)}?${new URLSearchParams(vars)}" title="${esc(title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  }
  v.classList.add('on');
  TTS.stop();
  markActive();
};
ACT['song-en'] = el => {
  const box = document.getElementById('about');
  const off = box.classList.toggle('no-en');
  el.textContent = off ? 'Show English' : 'Hide English';
};
ACT['song-read'] = () => TTS.speak(SG.s.about.map(l => l.ru).join(' '));

/* ---------- catch the words ---------- */
function renderBingo() {
  const box = document.getElementById('bingo');
  if (!box) return;
  if (!SG.words.length) {
    const has = LS.get('lyrics', {})[SG.s.id];
    box.innerHTML = `<div class="eyebrow">Catch the words</div><p class="small" style="margin:4px 0 0">${has ? 'Make a listening game from the words of this song.' : 'Add the lyrics first, and the app makes a listening game from them.'}</p>${has ? '<button class="btn block" data-act="bingo-new">Make the game</button>' : ''}`;
    return;
  }
  const n = SG.words.filter(w => SG.heard.has(w.w)).length;
  const all = n === SG.words.length;
  box.innerHTML = `<div class="row between"><div class="eyebrow">Catch the words</div><b class="small">${n} of ${SG.words.length}</b></div>
    <p class="small" style="margin:4px 0 10px">${all ? 'You caught them all. Отлично!' : 'Play the video and tap a word when you hear it.'}</p>
    <div class="bingo">${SG.words.map(w => `<button class="${SG.heard.has(w.w) ? 'on' : ''}" data-act="bingo" data-w="${esc(w.w)}"><span class="ru">${esc(w.w)}</span>${SG.meanings ? `<small>${esc(w.en)}</small>` : ''}</button>`).join('')}</div>
    <div class="row gap" style="margin-top:10px"><button class="btn sm" data-act="bingo-mean">${SG.meanings ? 'Hide' : 'Show'} meanings</button><button class="btn sm ghost" data-act="bingo-reset">Start over</button>${LS.get('lyrics', {})[SG.s.id] ? '<button class="btn sm ghost" data-act="bingo-new">New words</button>' : ''}</div>`;
}
ACT.bingo = el => {
  const w = el.dataset.w;
  if (SG.heard.has(w)) SG.heard.delete(w);
  else SG.heard.add(w);
  saveSong(SG.s.id, { heard: SG.words.map(x => x.w).filter(x => SG.heard.has(x)), of: SG.words.length, heardTs: Date.now() });
  markActive();
  renderBingo();
};
ACT['bingo-mean'] = () => {
  SG.meanings = !SG.meanings;
  renderBingo();
};
ACT['bingo-reset'] = () => {
  SG.heard = new Set();
  saveSong(SG.s.id, { heard: [], of: SG.words.length });
  renderBingo();
};
ACT['bingo-new'] = async () => {
  try {
    await Dict.load();
  } catch {
    return toast('The dictionary needs a connection the first time.');
  }
  const pool = new Map();
  parseLyrics(LS.get('lyrics', {})[SG.s.id]).filter(l => l.ru && !l.head).forEach(l => {
    const toks = toksOf(l.ru);
    toks.forEach((t, i) => {
      const a = Dict.analyse(toks, i)[0];
      if (a && 'NVA'.includes(a.L.kind) && t.w.length > 3) pool.set(norm(t.w), { w: t.w.toLowerCase(), en: Dict.gloss(toks, i) });
    });
  });
  if (pool.size < 4) return toast('Not enough Russian words in the text.');
  SG.words = shuffle([...pool.values()]).slice(0, 9).sort((a, b) => a.w.localeCompare(b.w, 'ru'));
  SG.heard = new Set();
  SG.meanings = false;
  renderBingo();
};
const toksOf = text => {
  const parts = String(text).split(TOKEN_RE);
  return parts.filter((_, i) => i % 2).map((w, k) => ({ w, brk: k > 0 && /[.,!?;:()«»"“”„…\n]|\s[—–-]\s/.test(parts[2 * k]) }));
};

/* ---------- lyrics: pasted by Stephan, kept on the phone ---------- */
const isHead = l => /^\s*[[(].*[\])]\s*:?\s*$/.test(l) || /^(припев|куплет|бридж|интро|аутро|предприпев|chorus|verse|bridge|intro|outro|pre-chorus)[\s\d:.]*$/i.test(l.trim());
const isJunk = l => /^(текст песни.*|слова песни.*|перевод песни.*|embed|\d*embed|you might also like.*|original lyrics|english translation|translations?|lyrics|click to see.*|прослушать.*)$/i.test(l.trim());
/** One paste can hold both languages. If at least a third of the lines are Latin, they are the translation. */
function splitPaste(text) {
  const lines = String(text).replace(/\r/g, '').split('\n').map(l => l.trim()).filter(l => !isJunk(l));
  const cyr = l => /[а-яё]/i.test(l);
  const lat = l => /[a-z]/i.test(l) && !cyr(l);
  const nC = lines.filter(cyr).length;
  const nL = lines.filter(l => lat(l) && !isHead(l)).length;
  const tidy = a => a.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  if (nC && nL >= (nC + nL) / 3) return { ru: tidy(lines.filter(l => !lat(l))), en: tidy(lines.filter(l => !cyr(l))) };
  return { ru: tidy(lines), en: '' };
}
function parseLyrics(d) {
  if (!d || !d.ru) return [];
  const stanzas = t => t.split(/\n\s*\n/).map(x => x.split('\n').map(y => y.trim()).filter(Boolean)).filter(x => x.length);
  const ru = stanzas(d.ru);
  const en = d.en ? stanzas(d.en).map(x => x.filter(l => !isHead(l))).filter(x => x.length) : [];
  const ruBody = ru.map(x => x.filter(l => !isHead(l))).filter(x => x.length);
  const same = en.length === ruBody.length && en.every((x, i) => Math.abs(x.length - ruBody[i].length) <= 1);
  const flat = en.flat();
  const out = [];
  let k = 0;
  let b = 0;
  ru.forEach((st, i) => {
    if (i) out.push({ gap: true });
    let j = 0;
    let had = false;
    st.forEach(l => {
      if (isHead(l)) return out.push({ head: true, ru: l.replace(/[[\]]/g, '') });
      had = true;
      out.push({ ru: l, en: same ? en[b][j] || '' : flat[k] || '' });
      j++;
      k++;
    });
    if (had) b++;
  });
  return out;
}
const search = q => `https://www.google.com/search?q=${encodeURIComponent(q)}`;
function renderLyrics() {
  const box = document.getElementById('lyrics');
  if (!box) return;
  const d = LS.get('lyrics', {})[SG.s.id];
  const name = `${SG.s.artist || ''} ${SG.s.title}`.trim();
  // With the text saved, it belongs right under the video. Without it, the ready-made summary comes first.
  const after = document.getElementById(d || !SG.s.about ? 'videonote' : 'aboutcard');
  if (after && after.nextElementSibling !== box) after.after(box);
  if (!d && !SG.editing) {
    box.innerHTML = `<div class="eyebrow">Lyrics with translation</div>
      <p class="small" style="margin:4px 0 0">Add the text once. Then you see it line by line with the translation, and every word can be tapped.</p>
      <button class="btn block" data-act="ly-edit">Add the lyrics</button>`;
    return;
  }
  if (SG.editing) {
    box.innerHTML = `<div class="eyebrow">Lyrics with translation</div>
      <ol class="steps small"><li>Find the text: <a href="${esc(search(`${name} lyrics English translation lyricstranslate`))}" target="_blank" rel="noopener">Russian with English</a> or <a href="${esc(search(`${name} текст песни`))}" target="_blank" rel="noopener">only Russian</a>.</li><li>Copy it there, both languages if you can.</li><li>Paste it here. The app sorts the languages and lines them up.</li></ol>
      <textarea id="ly-ru" class="answer small-ru" rows="5" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Paste the lyrics here">${esc(d ? d.ru : '')}</textarea>
      ${d ? `<textarea id="ly-en" class="answer small-ru" rows="4" spellcheck="false" placeholder="English translation (optional)">${esc(d.en || '')}</textarea>` : ''}
      <div class="row gap"><button class="btn primary" data-act="ly-save">Save</button><button class="btn" data-act="ly-paste">Paste</button><button class="btn ghost" data-act="ly-cancel">Cancel</button>${d ? '<button class="btn ghost" data-act="ly-delete">Delete</button>' : ''}</div>
      <p class="small muted" style="margin:10px 0 0">The text stays on this phone. It is never uploaded or sent in a report.</p>`;
    return;
  }
  const lines = parseLyrics(d);
  const hasEn = lines.some(l => l.en);
  const view = SG.view === 'tr' && !hasEn ? 'ww' : SG.view;
  const unknown = new Set(Object.keys(LS.get('unknown', {})));
  const seg = (v, t) => `<button class="${view === v ? 'on' : ''}" data-act="ly-view" data-v="${v}">${t}</button>`;
  box.innerHTML = `<div class="row between"><div class="eyebrow">Lyrics</div><button class="btn sm ghost" data-act="ly-edit">Edit</button></div>
    <div class="seg fit">${seg('ru', 'Russian')}${hasEn ? seg('tr', 'English') : ''}${seg('ww', 'Word by word')}</div>
    <div id="ly-hl" class="hlbar"></div>
    <div class="text lyr" id="ly-text">${lines
      .map(l => (l.gap ? '<div class="gap"></div>' : l.head ? `<div class="lh">${esc(l.ru)}</div>` : `<div class="ln" data-line><div class="${view === 'ww' ? 'ww' : ''}">${tapWords(l.ru, { unknown, gloss: view === 'ww' })}</div>${view === 'tr' && l.en ? `<div class="tr">${esc(l.en)}</div>` : ''}</div>`))
      .join('')}</div>
    <p class="small muted" style="margin:10px 0 0">${Dict.ready() ? 'Tap a word for its meaning and grammar. Word by word is automatic, so read it as a rough guide.' : 'Loading the dictionary…'}</p>`;
  highlightBar(document.getElementById('ly-text'), document.getElementById('ly-hl'));
}
ACT['ly-view'] = el => {
  SG.view = el.dataset.v;
  LS.set('lyricView', SG.view);
  renderLyrics();
};
ACT['ly-edit'] = () => {
  SG.editing = true;
  renderLyrics();
};
ACT['ly-cancel'] = () => {
  SG.editing = false;
  renderLyrics();
};
ACT['ly-paste'] = async () => {
  const ta = document.getElementById('ly-ru');
  try {
    const clip = await navigator.clipboard.readText();
    // A second paste is added below the first, so the text and its translation can come from two places.
    ta.value = ta.value.trim() && !ta.value.includes(clip.trim()) ? `${ta.value.trim()}\n\n${clip}` : clip;
  } catch {
    ta.focus();
    toast('Hold your finger in the box and choose Paste.');
  }
};
ACT['ly-save'] = () => {
  const raw = document.getElementById('ly-ru').value;
  const enBox = document.getElementById('ly-en');
  const d = splitPaste(raw);
  if (enBox && enBox.value.trim()) d.en = enBox.value.trim();
  if (!/[а-яё]/i.test(d.ru)) return toast('No Russian text found in the box.');
  const all = LS.get('lyrics', {});
  all[SG.s.id] = { ...d, ts: Date.now() };
  LS.set('lyrics', all);
  SG.editing = false;
  if (d.en) SG.view = 'tr';
  markActive();
  renderLyrics();
  renderBingo();
  toast(d.en ? 'Saved: Russian and English.' : 'Saved.');
};
ACT['ly-delete'] = () => {
  const all = LS.get('lyrics', {});
  delete all[SG.s.id];
  LS.set('lyrics', all);
  SG.editing = false;
  renderLyrics();
  renderBingo();
};

/* ---------- show me one kind of grammar in a text ---------- */
const HL_ORDER = ['case:acc', 'case:gen', 'case:dat', 'case:inst', 'case:prep', 'case:nom', 'verb:past', 'verb:conj', 'verb:future', 'verb:imperative', 'verb:participle'];
const HL_NAME = { 'verb:conj': 'Present', 'verb:past': 'Past', 'verb:future': 'Future', 'verb:imperative': 'Commands', 'verb:participle': 'Participles' };
function highlightBar(box, bar) {
  if (!box || !bar) return;
  if (!Dict.ready()) {
    bar.innerHTML = '';
    return;
  }
  const count = {};
  box.querySelectorAll('[data-line], p').forEach(line => {
    const spans = [...line.querySelectorAll('.w')];
    const toks = spans.map(s => ({ w: s.dataset.w, brk: s.dataset.b === '1' }));
    spans.forEach((s, i) => {
      const a = Dict.analyse(toks, i)[0];
      const t = a && a.best[0].tag;
      if (t && a.best.every(r => r.tag === t)) {
        s.dataset.tag = t;
        count[t] = (count[t] || 0) + 1;
      }
    });
  });
  const tags = HL_ORDER.filter(t => count[t]);
  bar.innerHTML = tags.length ? `<span class="tiny muted">Show me:</span>${tags.map(t => `<button class="chip" data-act="hl" data-t="${t}">${esc(HL_NAME[t] || tagLabel(t))} <small>${count[t]}</small></button>`).join('')}` : '';
}
ACT.hl = el => {
  const bar = el.parentElement;
  const box = bar.parentElement.querySelector('.text');
  const on = !el.classList.contains('on');
  bar.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === el && on));
  box.querySelectorAll('.w').forEach(w => w.classList.toggle('hl', on && w.dataset.tag === el.dataset.t));
};

/* ======================================================================
   Story
   ====================================================================== */
async function viewStory() {
  const st = await loadStory();
  main.innerHTML = `${back('practice', 'Play')}<h1 class="page ru">${esc(st.series)}</h1>
    <p class="small muted" style="margin:-6px 4px 12px">${esc(st.series_en)}. You decide what Thomas says and does, and you type it in Russian.</p>
    <ul class="list">
      <li><a class="list-item" href="#reading/a2-train"><div><div class="title ru">Соседка по купе</div><div class="sub">How it began: a short text to read first</div></div><div class="right"><span class="lvl">A2</span></div></a></li>
      ${st.episodes.map(e => {
        const s = storyState(e.id);
        return `<li><a class="list-item" href="#episode/${esc(e.id)}"><div><div class="title ru">${e.n}. ${esc(e.title)}</div><div class="sub">${esc(e.title_en)}</div></div><div class="right">${s.done ? '<span class="badge ok">done</span>' : s.hist.length ? '<span class="badge warn">reading</span>' : ''}<span class="lvl">${esc(e.level)}</span></div></a></li>`;
      }).join('')}
    </ul>
    <p class="small muted center">Want a different turn in the story? Tell Claude, and it writes the next episode.</p>`;
}

let EP = null; // {e, hist, scene, pick, tries, first, fb}
async function viewEpisode(id) {
  const st = await loadStory();
  const e = st.episodes.find(x => x.id === id);
  if (!e) throw new Error(`Unknown episode "${id}"`);
  const s = storyState(id);
  const last = s.hist[s.hist.length - 1];
  const nxt = last ? last.next : e.start;
  EP = { e, st, hist: s.hist.slice(), scene: e.scenes[nxt] ? nxt : nxt === 'end' ? 'end' : e.start, pick: null, tries: 0, first: null, fb: null };
  if (!e.scenes[EP.scene] && EP.scene !== 'end') EP.hist = [];
  renderEpisode();
  Dict.load().catch(() => {});
}
/** hist = where he is in the episode; log = every line he typed, kept for the report even after a restart. */
function saveEpisode(done, line) {
  const all = LS.get('story', {});
  const old = all[EP.e.id] || {};
  const log = [...(old.log || []), ...(line ? [line] : [])].slice(-120);
  all[EP.e.id] = { hist: EP.hist, log, done: !!done || old.done || false, ts: Date.now() };
  LS.set('story', all);
}
const para = t => `<p>${tapWords(t)}</p>`;
function sceneText(sc, id) {
  return `<div class="scene" data-src="story:${esc(EP.e.id)}"><div class="text">${sc.text.map(para).join('')}</div><button class="say scene-say" data-act="scene-say" data-id="${esc(id)}" aria-label="Listen">${ICON.speaker}</button></div>`;
}
const optOf = (sc, k) => (sc.say ? sc.say : sc.choice[k]);
const bubble = (h, o) => `<div class="me"><span class="ru">${esc(o.answer.find(a => norm(a) === norm(h.given)) || o.answer[0])}</span></div>${o.reply ? `<div class="scene" data-src="story:${esc(EP.e.id)}"><div class="text">${o.reply.map(para).join('')}</div></div>` : ''}`;
function renderEpisode() {
  const { e } = EP;
  const past = EP.hist.map(h => {
    const sc = e.scenes[h.scene];
    if (!sc) return '';
    return sceneText(sc, h.scene) + (sc.go ? '' : bubble(h, optOf(sc, h.opt)));
  });
  let now = '';
  if (EP.scene === 'end') {
    const nx = EP.st.episodes.find(x => x.n === e.n + 1);
    now = `<section class="card center" id="now"><div class="big" style="margin:8px 0;font-size:1.6rem">${esc(e.end.ru)}</div><p class="small muted">${esc(e.end.en)}</p>
      ${nx ? `<a class="btn primary block" href="#episode/${esc(nx.id)}">Episode ${nx.n}: ${esc(nx.title)}</a>` : `<button class="btn primary block" data-act="ep-idea">Copy a request for episode ${e.n + 1}</button>`}
      <button class="btn ghost block" data-act="ep-restart">Read it again, choose differently</button></section>`;
  } else {
    const sc = e.scenes[EP.scene];
    now = `<div id="now">${sceneText(sc, EP.scene)}</div>${sc.go ? `<button class="btn primary block" data-act="ep-go">Go on</button>` : `<section class="card turn" id="turn">${turnHtml(sc)}</section>`}`;
  }
  main.innerHTML = `${back('story', EP.st.series_en)}
    <div class="row between" style="margin:0 4px 10px"><div><div class="eyebrow">Episode ${e.n}</div><h1 class="ru song-title">${esc(e.title)}</h1></div><span class="lvl">${esc(e.level)}</span></div>
    ${EP.hist.length ? '' : `<p class="small muted" style="margin:0 4px 12px">${esc(e.intro)}</p>`}
    ${past.join('')}${now}`;
  wireTurn();
  if (EP.hist.length) setTimeout(() => document.getElementById('now')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
}
function turnHtml(sc) {
  if (sc.choice && EP.pick == null)
    return `<div class="eyebrow">What does Thomas do?</div><div class="options">${sc.choice.map((c, k) => `<button class="opt en-opt" data-act="ep-pick" data-k="${k}">${esc(c.en)}</button>`).join('')}</div>`;
  const o = optOf(sc, EP.pick);
  const fb = EP.fb;
  const over = fb && (fb.ok || fb.shown);
  return `<div class="eyebrow">${sc.choice ? 'Say it in Russian' : 'Thomas says, in Russian'}</div><div class="big-en">${esc(o.en)}</div>
    ${over ? '' : `<textarea id="ans" class="answer" lang="ru" rows="2" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="done" placeholder="По-русски…">${esc(fb ? fb.given : '')}</textarea>`}
    ${EP.hint && !over ? `<p class="hint ru">${esc(o.hint)}</p>` : ''}
    ${fb ? turnFb(o, fb) : ''}
    <div class="row gap">${over ? '<button class="btn primary" data-act="ep-next">Go on</button>' : `<button class="btn primary" data-act="ep-check">${fb ? 'Check again' : 'Say it'}</button>${EP.hint ? '' : '<button class="btn" data-act="ep-hint">Hint</button>'}<button class="btn ghost" data-act="ep-show">Show me</button>${sc.choice && !fb ? '<button class="btn ghost" data-act="ep-unpick">Other choice</button>' : ''}`}</div>`;
}
function turnFb(o, fb) {
  const note = `<div class="note">${esc(o.note)}</div>`;
  if (fb.ok) return `<div class="fb ok"><b class="head">✓ ${fb.tries > 1 ? 'Now it’s right' : 'Exactly right'}</b><div class="model">${ruText(fb.match)} ${sayBtn(fb.match)}</div>${note}</div>`;
  const best = o.answer.map(t => ({ t, d: wordDiff(fb.given, t) })).sort((a, b) => b.d.score - a.d.score)[0];
  const yours = fb.given ? `<div class="diff"><span class="muted small">You: </span>${best.d.a.map(w => (w.ok ? esc(w.w) : `<span class="x">${esc(w.w)}</span>`)).join(' ')}</div>` : '';
  if (!fb.shown) return `<div class="fb mid"><b class="head">Almost. Look at the marked words</b>${yours}${best.d.a.every(w => w.ok) ? '<div class="small">A word is missing.</div>' : ''}${note}</div>`;
  return `<div class="fb ${fb.given ? 'mid' : 'bad'}"><b class="head">${fb.given ? 'Compare' : 'Answer'}</b>${yours}<div class="model">${ruText(best.t)} ${sayBtn(best.t)}</div>${note}</div>`;
}
function wireTurn() {
  const inp = document.getElementById('ans');
  if (!inp) return;
  inp.addEventListener('keydown', ev => {
    if (ev.key === 'Enter' && !ev.shiftKey) {
      ev.preventDefault();
      ACT['ep-check']();
    }
  });
}
function redrawTurn() {
  const box = document.getElementById('turn');
  if (!box) return;
  box.innerHTML = turnHtml(EP.e.scenes[EP.scene]);
  wireTurn();
}
ACT['scene-say'] = el => TTS.speak(EP.e.scenes[el.dataset.id].text.join(' '));
ACT['ep-pick'] = el => {
  EP.pick = Number(el.dataset.k);
  EP.hint = false;
  redrawTurn();
  document.getElementById('ans')?.focus();
};
ACT['ep-unpick'] = () => {
  EP.pick = null;
  redrawTurn();
};
ACT['ep-hint'] = () => {
  const v = document.getElementById('ans')?.value || '';
  EP.hint = true;
  redrawTurn();
  const inp = document.getElementById('ans');
  if (inp) {
    inp.value = v;
    inp.focus();
  }
};
ACT['ep-check'] = () => {
  const o = optOf(EP.e.scenes[EP.scene], EP.pick);
  const given = (document.getElementById('ans')?.value || '').trim();
  if (!given) return toast('Type it in Russian first, or tap Hint.');
  EP.tries++;
  const match = o.answer.find(a => norm(a) === norm(given));
  if (EP.first == null) EP.first = { given, ok: !!match };
  EP.fb = { given, ok: !!match, match, tries: EP.tries, shown: !match && EP.tries > 1 };
  redrawTurn();
  if (match && settings().autoplay) TTS.speak(match);
};
ACT['ep-show'] = () => {
  const given = (document.getElementById('ans')?.value || '').trim();
  if (EP.first == null) EP.first = { given, ok: false };
  EP.fb = { given, ok: false, shown: true, tries: EP.tries };
  redrawTurn();
};
function advance(h, next) {
  const line = { ...h, scene: EP.scene, next, ts: Date.now() };
  EP.hist.push(line);
  Object.assign(EP, { scene: next, pick: null, tries: 0, first: null, fb: null, hint: false });
  saveEpisode(next === 'end', h.go ? null : line);
  markActive();
  renderEpisode();
}
ACT['ep-next'] = () => {
  const sc = EP.e.scenes[EP.scene];
  const o = optOf(sc, EP.pick);
  advance({ opt: sc.say ? 0 : EP.pick, given: EP.first.given, ok: EP.first.ok, tries: EP.tries }, o.next);
};
ACT['ep-go'] = () => advance({ opt: 0, go: true }, EP.e.scenes[EP.scene].go);
ACT['ep-restart'] = () => {
  EP.hist = [];
  Object.assign(EP, { scene: EP.e.start, pick: null, tries: 0, first: null, fb: null, hint: false });
  saveEpisode();
  renderEpisode();
  window.scrollTo(0, 0);
};
ACT['ep-idea'] = () =>
  copyText(`Russian Coach: please write episode ${EP.e.n + 1} of my story «${EP.st.series}» at my level and add it to the app.\nMy idea for what happens next: \n`, 'Copied. Paste it into Claude and add your idea.');

/* ======================================================================
   Speaking missions
   ====================================================================== */
const missionWon = id => LS.get('missions', []).some(m => m.id === id && m.won);
async function viewMissions() {
  const ms = await loadMissions();
  main.innerHTML = `${back('practice', 'Play')}<h1 class="page">Speaking missions</h1>
    <p class="small muted" style="margin:-6px 4px 12px">A role-play with Claude in voice mode. You have a goal, Claude has a secret, and you win in Russian.</p>
    <ul class="list">${ms.map(m => `<li><a class="list-item" href="#mission/${esc(m.id)}"><div><div class="title">${esc(m.title)}</div><div class="sub ru">${esc(m.title_ru)}</div></div><div class="right">${missionWon(m.id) ? '<span class="badge ok">won</span>' : ''}<span class="lvl">${esc(m.level)}</span></div></a></li>`).join('')}</ul>`;
}
async function viewMission(id) {
  const m = (await loadMissions()).find(x => x.id === id);
  if (!m) throw new Error(`Unknown mission "${id}"`);
  main.innerHTML = `${back('missions', 'Speaking missions')}
    <section class="card">
      <div class="row between"><div class="eyebrow">Mission</div><span class="lvl">${esc(m.level)}</span></div>
      <h1 class="ru song-title">${esc(m.title_ru)}</h1><div class="muted small">${esc(m.title)}</div>
      <p>${esc(m.scene)}</p>
      <div class="eyebrow">Your goals</div>
      <ol class="goals">${m.goals.map(g => `<li>${esc(g)}</li>`).join('')}</ol>
      <p class="small muted">There is a twist. Claude secretly picks one of three, so it can go differently next time.</p>
      <button class="btn primary block" data-act="ms-copy" data-id="${esc(id)}">Copy the mission for Claude</button>
      <p class="small muted" style="margin-bottom:0">Open Claude, start a new chat, paste and send it, then switch to voice.</p>
    </section>
    <section class="card"><div class="eyebrow">Phrases that help</div>
      <div data-src="mission:${esc(id)}">${m.phrases.map(p => `<div class="phrase"><div><div class="ru" data-line>${tapWords(p.ru)}</div><div class="small muted">${esc(p.en)}</div></div>${sayBtn(p.ru)}</div>`).join('')}</div>
      <div style="margin-top:10px">${m.focus.map(t => tagChip(t)).join('')}</div>
    </section>
    <section class="card" id="ms-done">${missionDone(id)}</section>`;
}
function missionDone(id) {
  const log = LS.get('missions', []).filter(m => m.id === id);
  const last = log[log.length - 1];
  return `<div class="eyebrow">After the talk</div>${last ? `<p class="small" style="margin:4px 0 8px">Last time, ${fmtDay(last.date)}: ${last.won ? 'all goals reached.' : 'not all goals yet.'}</p>` : '<p class="small" style="margin:4px 0 8px">Did you reach all three goals?</p>'}
    <div class="row gap"><button class="btn" data-act="ms-log" data-id="${esc(id)}" data-won="1">Yes, all three</button><button class="btn ghost" data-act="ms-log" data-id="${esc(id)}" data-won="0">Not yet</button></div>`;
}
ACT['ms-log'] = el => {
  const all = LS.get('missions', []);
  const won = el.dataset.won === '1';
  all.push({ id: el.dataset.id, won, date: today(), ts: Date.now() });
  LS.set('missions', all.slice(-200));
  markActive();
  document.getElementById('ms-done').innerHTML = missionDone(el.dataset.id);
  toast(won ? 'Mission won. Молодец!' : 'Noted. The twist changes next time.');
};
ACT['ms-copy'] = async el => {
  const m = (await loadMissions()).find(x => x.id === el.dataset.id);
  copyText(
    `Russian Coach, speaking mission ${m.id} «${m.title_ru}» (${m.level}). Let's play it as a spoken role-play in Russian.

You are ${m.role}. I play myself.
Scene: ${m.scene}

My goals:
${m.goals.map((g, i) => `${i + 1}. ${g}`).join('\n')}

Your rules:
- Speak only Russian at level ${m.level}, one or two short sentences at a time. You start.
- Secretly pick one of these twists at random and don't tell me which: ${m.twists.map((t, i) => `(${'abc'[i]}) ${t}`).join(' ')}
- Don't make it easy. A goal counts only when I have said it in Russian myself.
- If I get stuck, give me one small hint in Russian. Don't correct me during the game.
- Stop when I reach all three goals, or after about 10 minutes.

Afterwards, in English: tell me which goals I reached and which twist you had. Then give my three most useful mistakes as "wrong → right" with a one-line reason, and quote one sentence I said well and say why it was good. If you can open my russian-coach repo, assess the talk with the Russian Coach rubric and save it.`,
    'Copied. Paste it into Claude, then switch to voice.'
  );
};

/* ======================================================================
   What goes into the report
   ====================================================================== */
const heardSince = (x, s) => !!(x.heard && x.heard.length && (x.heardTs || 0) > s);
function playSince(s) {
  const songs = Object.entries(LS.get('songs', {})).filter(([, x]) => heardSince(x, s) || (x.answer && x.answer.trim() && (x.answerTs || 0) > s));
  const story = Object.entries(LS.get('story', {})).filter(([, x]) => (x.log || []).some(h => h.ts > s));
  const missions = LS.get('missions', []).filter(m => m.ts > s);
  return { songs, story, missions, n: songs.length + story.length + missions.length };
}
function playReport(s) {
  const p = playSince(s);
  const out = [];
  if (p.songs.length) {
    out.push('', 'SONGS');
    p.songs.forEach(([id, x]) => {
      const meta = (S.index.songs || []).find(q => q.id === id) || mySongs().find(q => q.id === id) || { title: id, artist: '' };
      out.push(`${id} «${meta.title}» (${meta.artist})${heardSince(x, s) ? `: caught ${x.heard.length}/${x.of || 9} words` : ''}`);
      if (x.answer && x.answer.trim() && (x.answerTs || 0) > s) out.push(`  - open "${x.ask || ''}" → «${x.answer.trim()}»`);
    });
  }
  if (p.story.length) {
    const st = S.cache.get('data/story.json');
    out.push('', 'STORY (sentences typed in Russian; first try)');
    p.story.forEach(([id, x]) => {
      const e = st && st.episodes.find(q => q.id === id);
      out.push(`${id}${e ? ` «${e.title}»` : ''}: ${x.done ? 'finished' : 'in progress'}`);
      x.log.filter(h => h.ts > s).forEach(h => {
        const o = e && e.scenes[h.scene] && optOf(e.scenes[h.scene], h.opt);
        if (o) out.push(`  - "${o.en}" (${o.tag}) → «${h.given || '(no answer)'}» ${h.ok ? '✓' : `✗, model «${o.answer[0]}»`}`);
      });
    });
  }
  if (p.missions.length) {
    out.push('', 'SPEAKING MISSIONS');
    p.missions.forEach(m => out.push(`${m.date} ${m.id}: ${m.won ? 'reached all goals (self-reported)' : 'not all goals'}`));
  }
  return out;
}

/* ======================================================================
   Routes & start
   ====================================================================== */
Object.assign(ROUTES, { home: viewHome, songs: viewSongs, song: viewSong, story: viewStory, episode: viewEpisode, missions: viewMissions, mission: viewMission });
Object.assign(TAB_OF, { songs: 'practice', song: 'practice', story: 'practice', episode: 'practice', missions: 'practice', mission: 'practice' });
boot();
