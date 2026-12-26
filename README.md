# Russian Coach

Stephan's personal Russian trainer: a small offline-capable web app (PWA) plus a tutor workflow with Claude.

**App:** https://stephanhq.github.io/russian-coach/ (open it on your phone, then "Add to Home Screen").

## What's in the app

- **Songs**: famous Russian music videos. Read what the song is about, catch words while you listen, and tap any word for its meaning and grammar. Lyrics aren't included; paste them once and they stay on your phone, with translation and a word-by-word view.
- **Story**: «Ночной поезд», where you type what the hero says, in Russian, and decide what happens next.
- **Missions**: role-plays for Claude's voice mode with three goals and a secret twist.
- **Cards**: spaced repetition with sentence cards. You fill gaps, translate into Russian (typed), or recall meanings. Cards made from your own mistakes come first.
- **Grammar**: grammar sheets with a test for each, plus a placement test (A1–B2).
- **Read & listen**: graded texts. Tap words for meaning and grammar, save words, answer questions. "Listen first" hides the text for a listening test.
- **Writing and speaking**: writing prompts (copy your text to Claude for correction), speaking topics for Claude's voice mode, and shadowing with recording.
- **Report for Claude**: one tap copies your results (scores by topic, errors, free answers, story lines, saved words) to paste into a Claude chat.

Your progress is stored on your phone. If you connect it once (Settings → Save it online), the app also saves it by itself to a private repository in your GitHub account, so a new phone or a second device has everything too, and Claude can read it without a copied report. Without GitHub, "Save a copy" makes a file for iCloud Drive or Google Drive. Your assessed level and weak points live in `data/profile.json`, which Claude updates after each session.

## How a session with Claude works

1. Practice in the app.
2. Copy the report and paste it into a chat with Claude, or ask Claude for a lesson, writing task, speaking session or test.
3. Claude grades, assesses honestly (CEFR / ТРКИ), updates `data/profile.json`, adds cards for your mistakes and pushes. The app picks up the new version the next time it opens online.

Rules and data formats for Claude: [CLAUDE.md](CLAUDE.md). After any data change run `python3 tools/build.py`.

## Credits

Dictionary (`data/dict.json`, built with `tools/dict/`): meanings, stress and forms from [OpenRussian.org](https://en.openrussian.org) ([data](https://github.com/Badestrand/russian-dictionary), CC BY-SA 4.0), checked against [OpenCorpora](https://opencorpora.org) via pymorphy3 (CC BY-SA 3.0), word frequency from [wordfreq](https://github.com/rspeer/wordfreq) (CC BY-SA 4.0). `data/dict.json` is shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Videos play from YouTube and belong to their owners.
