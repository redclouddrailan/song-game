import { getWinner } from '../game/state'
import type { GameState } from '../game/types'
import { Scoreboard, toneClass } from './Scoreboard'

type Props = {
  state: GameState
  onPlayAgain: () => void
}

export function GameOver({ state, onPlayAgain }: Props) {
  const winner = getWinner(state)
  const headline =
    winner === 'tie'
      ? 'It’s a tie!'
      : winner
        ? `Team ${winner} wins`
        : 'Game over'

  return (
    <section className="screen over">
      <p className="kicker">Final score</p>
      <h1 className={winner && winner !== 'tie' ? `team-title ${toneClass(winner)}` : ''}>
        {headline}
      </h1>
      <Scoreboard scores={state.scores} />
      <button type="button" className="btn primary xl" onClick={onPlayAgain}>
        Play again
      </button>
    </section>
  )
}
