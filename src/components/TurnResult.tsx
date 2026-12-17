import type { GameState } from '../game/types'
import { Scoreboard, toneClass } from './Scoreboard'

type Props = {
  state: GameState
  onNext: () => void
}

export function TurnResult({ state, onNext }: Props) {
  const justPlayed = state.currentTeam
  const nextTeam = justPlayed + 1
  const hasNextTeam = nextTeam <= state.settings.teamCount
  const lastRound = state.currentRound >= state.settings.rounds
  const nextLabel = hasNextTeam
    ? `Team ${nextTeam} is next`
    : lastRound
      ? 'See final scores'
      : `Round ${state.currentRound + 1} · Team 1`

  return (
    <section className="screen result">
      <p className="kicker">Time’s up</p>
      <h1 className={`team-title ${toneClass(justPlayed)}`}>Team {justPlayed}</h1>
      <p className="lede">
        This turn: <strong>{state.turnScore}</strong>{' '}
        {state.turnScore === 1 ? 'point' : 'points'}
      </p>
      <Scoreboard scores={state.scores} highlight={justPlayed} />
      <button type="button" className="btn primary xl" onClick={onNext}>
        {nextLabel}
      </button>
    </section>
  )
}
