import { useState } from 'react'
import { splitPlayers } from '../game/state'
import type { Player, Settings } from '../game/types'

type Props = {
  initialPlayers: Player[]
  initialSettings: Settings
  onStart: (players: Player[], settings: Settings) => void
}

const DURATION_PRESETS = [30, 45, 60, 90]
const MIN_PLAYERS = 2
const MAX_PLAYERS = 30
const MIN_TEAMS = 2
const MAX_TEAMS = 10

export function Setup({ initialPlayers, initialSettings, onStart }: Props) {
  const [playerCountInput, setPlayerCountInput] = useState(
    String(initialPlayers.length >= MIN_PLAYERS ? initialPlayers.length : 6),
  )
  const [teamCountInput, setTeamCountInput] = useState(
    String(initialSettings.teamCount >= MIN_TEAMS ? initialSettings.teamCount : MIN_TEAMS),
  )
  const [durationInput, setDurationInput] = useState(
    String(initialSettings.turnDurationSec),
  )
  const [roundsInput, setRoundsInput] = useState(String(initialSettings.rounds))
  const [skipsInput, setSkipsInput] = useState(String(initialSettings.maxSkips))

  const playerCount = readCount(playerCountInput)
  const teamCount = readCount(teamCountInput)
  const countsReady =
    playerCount !== null &&
    teamCount !== null &&
    playerCount >= MIN_PLAYERS &&
    playerCount <= MAX_PLAYERS &&
    teamCount >= MIN_TEAMS &&
    teamCount <= MAX_TEAMS &&
    teamCount <= playerCount

  function handleStart() {
    if (playerCount === null || teamCount === null || !countsReady) return
    onStart(splitPlayers(Array.from({ length: playerCount }, () => ''), teamCount), {
      turnDurationSec: parseCount(durationInput, 1),
      rounds: parseCount(roundsInput, 1),
      maxSkips: parseCount(skipsInput, 0),
      teamCount,
    })
  }

  function setDuration(seconds: number) {
    setDurationInput(String(seconds))
  }

  return (
    <section className="screen setup">
      <header className="screen-head">
        <p className="kicker">Game master setup</p>
        <h1>Table settings</h1>
      </header>

      <div className="panel">
        <label className="field">
          <span>Total number of players</span>
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={playerCountInput}
            onChange={(event) => setPlayerCountInput(digitsOnly(event.target.value))}
            aria-label="Total number of players"
          />
        </label>
        <label className="field">
          <span>Number of teams</span>
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={teamCountInput}
            onChange={(event) => setTeamCountInput(digitsOnly(event.target.value))}
            aria-label="Number of teams"
          />
        </label>
        {!countsReady && <p className="hint">{countHint(playerCount, teamCount)}</p>}
      </div>

      <div className="panel">
        <h2>Turn duration</h2>
        <div className="chip-row">
          {DURATION_PRESETS.map((sec) => (
            <button
              key={sec}
              type="button"
              className={`chip ${Number(durationInput) === sec ? 'is-on' : ''}`}
              onClick={() => setDuration(sec)}
            >
              {sec}s
            </button>
          ))}
        </div>
        <label className="field">
          <span>Custom seconds</span>
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={durationInput}
            onChange={(event) => setDurationInput(digitsOnly(event.target.value))}
            aria-label="Custom seconds"
          />
        </label>
      </div>

      <div className="panel split">
        <label className="field">
          <span>Rounds</span>
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={roundsInput}
            onChange={(event) => setRoundsInput(digitsOnly(event.target.value))}
          />
        </label>
        <label className="field">
          <span>Max skips / turn</span>
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={skipsInput}
            onChange={(event) => setSkipsInput(digitsOnly(event.target.value))}
          />
        </label>
      </div>

      <button
        type="button"
        className="btn primary xl"
        disabled={!countsReady}
        onClick={handleStart}
      >
        Start game
      </button>
    </section>
  )
}

function digitsOnly(value: string) {
  return value.replace(/\D/g, '')
}

function readCount(value: string) {
  if (!/^\d+$/.test(value)) return null
  return Number(value)
}

function parseCount(value: string, fallback: number) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed < fallback) return fallback
  return Math.round(parsed)
}

function countHint(playerCount: number | null, teamCount: number | null) {
  if (
    playerCount !== null &&
    teamCount !== null &&
    playerCount >= MIN_PLAYERS &&
    teamCount >= MIN_TEAMS &&
    teamCount > playerCount
  ) {
    return 'Each team needs at least one player.'
  }
  if (
    (playerCount !== null && playerCount > MAX_PLAYERS) ||
    (teamCount !== null && teamCount > MAX_TEAMS)
  ) {
    return `Use at most ${MAX_PLAYERS} players and ${MAX_TEAMS} teams.`
  }
  return `Use at least ${MIN_PLAYERS} players and ${MIN_TEAMS} teams.`
}
