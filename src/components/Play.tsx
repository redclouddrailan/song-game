import { canSkip, currentSong, getClueGiver } from '../game/state'
import type { GameState } from '../game/types'
import { Scoreboard } from './Scoreboard'

type Props = {
  state: GameState
  onCorrect: () => void
  onSkip: () => void
}

export function Play({ state, onCorrect, onSkip }: Props) {
  const song = currentSong(state)
  const clueGiver = getClueGiver(state)
  const skipsLeft = Math.max(0, state.settings.maxSkips - state.skipsUsedThisTurn)
  const urgent = state.remainingSec <= 10
  const skipEnabled = canSkip(state)

  return (
    <section className="screen play">
      <header className="play-top">
        <div className="play-meta">
          <div className={`timer ${urgent ? 'is-urgent' : ''}`} aria-live="polite">
            {formatTime(state.remainingSec)}
          </div>
          <p className="kicker">
            Round {state.currentRound} · Team {state.currentTeam}
          </p>
        </div>
        <Scoreboard scores={state.scores} highlight={state.currentTeam} />
      </header>

      <div className="song-stage">
        <p className="clue-giver">
          Clue-giver: <strong>{clueGiver?.name}</strong>
        </p>
        <h1 className="song-title">{song?.title ?? '—'}</h1>
        <p className="song-artist">{song?.artist}</p>
        <p className="skips">
          Skips left: <strong>{skipsLeft}</strong>
        </p>
      </div>

      <div className="gm-bar">
        <p className="gm-label">Game master only</p>
        <div className="gm-actions">
          <button type="button" className="btn correct" onClick={onCorrect}>
            Correct
          </button>
          <button
            type="button"
            className="btn skip"
            onClick={onSkip}
            disabled={!skipEnabled}
          >
            Skip
          </button>
        </div>
      </div>
    </section>
  )
}

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}
