# OPM Translate & Guess

Same-room pass-and-play party game. The game master holds one phone, shows the Filipino title to a rotating clue-giver, and taps **Correct** or **Skip**. The clue-giver translates the title into English. Teammates guess the song.

## Play

```bash
npm install
npm run dev
```

1. Game master sets player count, names, teams, turn duration, rounds, and max skips.
2. Each round is Team A’s timed turn, then Team B’s.
3. After every song (correct or skip), the clue-giver rotates to the next teammate.
4. Highest score wins. Ties stay ties.

## Scripts

- `npm run dev` — local server
- `npm test` — game-state and catalog tests
- `npm run build` — production build
