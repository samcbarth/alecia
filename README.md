# Alecia

Spanish learning PWA for talking with a Venezuelan speaker. Duolingo-style path, Quizlet-style flashcards, games, XP, challenges, push reminders.
Live: https://samcbarth.github.io/alecia/ (install from Chrome on Android: menu > Add to Home screen).

No build step. Plain JS, served as static files.

## Layout
- `content/` lesson data: `units1.js`, `units2.js` (10 units x 5 lessons: items, sentences, cloze), `slang.js`, `chats.js`, `stories.js`, generated `wotd.json`
- `js/core.js` state, audio, XP/streak/coins, challenges, badges, GitHub sync, push
- `js/lesson.js` exercise types + session player (lessons, unit tests, session games)
- `js/games.js` flashcards/SRS, match, falling words, true/false, chats, stories
- `js/ui.js` screens, icons, turpial mascot, init
- `audio/` one MP3 per spoken string, named by FNV-1a hash of the text
- `sw.js` offline cache + push handler

## Adding content
1. Edit `content/*.js`.
2. `node tools/build_content.js` (validates, writes audio job list + wotd.json)
3. `python tools/gen_audio.py` (edge-tts >= 7.4; only new strings are generated)
4. `python tests/run_tests.py`
5. Bump `CACHE` in `sw.js`, commit, push.

Progress syncs to the private repo samcbarth/alecia-data (see its README for reminders).
