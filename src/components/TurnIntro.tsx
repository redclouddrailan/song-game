import { getClueGiver } from '../game/state'
import type { GameState } from '../game/types'
import { Scoreboard, toneClass } from './Scoreboard'

type Props = {
  state: GameState
  onStartTurn: () => void
}

export function TurnIntro({ state, onStartTurn }: Props) {
  const clueGiver = getClueGiver(state)
  const team = state.currentTeam

  return (
    <section className="screen intro">
      <p className="kicker">
        Round {state.currentRound} of {state.settings.rounds}
      </p>
      <h1 className={`team-title ${toneClass(team)}`}>Team {team}</h1>
      <p className="lede">
        Show the phone to <strong>{clueGiver?.name ?? 'the clue-giver'}</strong>.
        Everyone else looks away until they start translating.
      </p>
      <div className="clue-card">
        <span className="muted">Next clue-giver</span>
        <strong>{clueGiver?.name}</strong>
      </div>
      <Scoreboard scores={state.scores} highlight={team} />
      <button type="button" className="btn primary xl" onClick={onStartTurn}>
        Start turn
      </button>
    </section>
  )
}
