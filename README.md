# Music Steps — beginner music-learning app

A small interactive **Expo + React Native + TypeScript** starter for Android and iOS. It has three self-contained practice modes:

- **Read notes:** identify natural notes on a simple staff in treble or bass clef, including ledger-line positions.
- **Note names:** match a requested letter, accidental (natural, sharp, or flat) and octave to its standard written symbol.
- **Major scales:** recognise the correctly spelled ascending notes in C, G, D, A, F and B-flat major.

Each answer is checked against the exercise data; the app shows correct/incorrect feedback, the right answer, and a running score. Questions are generated locally. No account, API key, or secrets are needed.

## Run it

This project targets **Expo SDK 58**, React Native 0.88 and React 19.3. SDK 58 requires Node.js **22.13 or later**. Install Node/npm and the Android SDK or Xcode on your development machine, then from this folder:

```sh
npm install
npm test
npx expo run:android
# or, on macOS with Xcode:
npx expo run:ios
```

SDK 58 currently expects a development build; use `expo run:android` or `expo run:ios` rather than assuming the project opens in Expo Go. The first native run generates the platform project locally. You can also launch the bundler with `npx expo start` after a development client is installed.

For a TypeScript check after installing dependencies:

```sh
npm run typecheck
```

The quiz engine is dependency-free JavaScript in `src/music.js`, with TypeScript declarations in `src/music.d.ts`. Its tests use Node's built-in test runner and can run without installing app packages:

```sh
node --test tests/*.test.cjs
```

## Scope and limits

This is an initial learning app, not a score-analysis or composition tool. **Reading notes from score PDFs or photos is not implemented. Melody transcription and music composition are not implemented.** It does not record audio, play generated music, or claim to recognise a performance. The staff exercises cover natural notes only; note-name drills cover basic single-letter natural/sharp/flat spellings; the scale quiz covers the six listed major keys. There is no progress persistence, sign-in, or custom lesson editor.

## Project files

- `App.tsx` — accessible mobile practice screens, staff diagram, answer validation and score.
- `src/music.js` / `src/music.d.ts` — pure exercise generation and staff-position logic.
- `tests/music.test.cjs` — dependency-free correctness tests.
- `app.json`, `package.json`, `tsconfig.json` — Expo app configuration.
