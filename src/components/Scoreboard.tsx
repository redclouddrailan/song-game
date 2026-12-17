import type { GameState, TeamId } from '../game/types'

type Props = {
  scores: GameState['scores']
  highlight?: TeamId | null
}

export function Scoreboard({ scores, highlight = null }: Props) {
  const teams = Object.keys(scores)
    .map(Number)
    .sort((a, b) => a - b)

  return (
    <div className="scoreboard" role="group" aria-label="Scores">
      {teams.map((team) => (
        <div
          key={team}
          className={`score-card ${toneClass(team)} ${highlight === team ? 'is-hot' : ''}`}
        >
          <span className="score-team">Team {team}</span>
          <span className="score-num">{scores[team] ?? 0}</span>
        </div>
      ))}
    </div>
  )
}

export function toneClass(team: number) {
  return `tone-${(team - 1) % 6}`
}
