type Props = {
  onNewGame: () => void
}

export function Home({ onNewGame }: Props) {
  return (
    <section className="screen home">
      <p className="kicker">Same-room videoke party</p>
      <h1 className="wordmark">
        OPM
        <span>Translate &amp; Guess</span>
      </h1>
      <p className="lede">
        Game Master holds the phone. Show the Filipino title to the clue-giver.
        They translate it to English. Teammates shout the song.
      </p>
      <button type="button" className="btn primary xl" onClick={onNewGame}>
        New Game
      </button>
    </section>
  )
}
