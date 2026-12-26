// Shows how the app reads each word of a sentence: node tools/dict/try.js "Я жду тебя на вокзале."
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..', '..');
const ctx = {
  ACT: {},
  cap: s => s.charAt(0).toUpperCase() + s.slice(1),
  stripStress: s => String(s ?? '').replace(/\u0301/g, ''),
};
vm.createContext(ctx);
vm.runInContext(`${fs.readFileSync(path.join(root, 'dict.js'), 'utf8')};this.Dict=Dict;this.TOKEN_RE=TOKEN_RE;`, ctx);
const D = ctx.Dict;
D._init(JSON.parse(fs.readFileSync(path.join(root, 'data', 'dict.json'), 'utf8')));
for (const text of process.argv.slice(2)) {
  const parts = text.split(ctx.TOKEN_RE);
  const toks = parts.filter((_, i) => i % 2).map((w, k) => ({ w, brk: k > 0 && /[.,!?;:()«»"“”„…\n]|\s[—–-]\s/.test(parts[2 * k]) }));
  console.log(`\n${text}`);
  toks.forEach((t, i) => {
    const all = D.analyse(toks, i);
    const a = all[0];
    if (!a) return console.log(`  ${t.w.padEnd(16)}NOT FOUND`);
    const read = a.best.map(r => r.txt + (r.why ? ` [${r.why}]` : '')).join(' | ') || D.describe(a);
    console.log(`  ${t.w.padEnd(16)}${a.L.form} “${a.L.en}” ${read}  <${D.gloss(toks, i)}>${all[1] ? `  also: ${all[1].L.word}` : ''}`);
  });
}
