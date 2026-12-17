import type {
  Action,
  GameState,
  Player,
  Settings,
  Song,
  TeamId,
} from './types'

export const DEFAULT_SETTINGS: Settings = {
  turnDurationSec: 60,
  rounds: 1,
  maxSkips: 3,
  teamCount: 2,
}

export function initialState(): GameState {
  return {
    phase: 'home',
    settings: DEFAULT_SETTINGS,
    players: [],
    songs: [],
    deck: [],
    discard: [],
    scores: zeroByTeam(DEFAULT_SETTINGS.teamCount),
    currentRound: 1,
    currentTeam: 1,
    clueGiverIndexByTeam: zeroByTeam(DEFAULT_SETTINGS.teamCount),
    skipsUsedThisTurn: 0,
    turnScore: 0,
    currentSongId: null,
    remainingSec: DEFAULT_SETTINGS.turnDurationSec,
  }
}

export function splitPlayers(names: string[], teamCount = 2): Player[] {
  const teams = Math.max(1, teamCount)
  const base = Math.floor(names.length / teams)
  const extra = names.length % teams
  const players: Player[] = []
  let index = 0
  for (let team = 1; team <= teams; team++) {
    const size = base + (team <= extra ? 1 : 0)
    for (let i = 0; i < size; i++) {
      const raw = names[index] ?? ''
      players.push({
        id: `p${index + 1}`,
        name: raw.trim() || `Player ${index + 1}`,
        team,
      })
      index += 1
    }
  }
  return players
}

export function teamPlayers(players: Player[], team: TeamId): Player[] {
  return players.filter((player) => player.team === team)
}

export function getClueGiver(state: GameState): Player | undefined {
  const members = teamPlayers(state.players, state.currentTeam)
  if (members.length === 0) return undefined
  const index = state.clueGiverIndexByTeam[state.currentTeam] % members.length
  return members[index]
}

export function currentSong(state: GameState): Song | undefined {
  if (!state.currentSongId) return undefined
  return state.songs.find((song) => song.id === state.currentSongId)
}

export function canSkip(state: GameState): boolean {
  return (
    state.phase === 'play' &&
    state.skipsUsedThisTurn < state.settings.maxSkips
  )
}

export function getWinner(state: GameState): TeamId | 'tie' | null {
  if (state.phase !== 'gameOver') return null
  const totals = Object.entries(state.scores).map(([team, score]) => ({
    team: Number(team),
    score,
  }))
  if (totals.length === 0) return 'tie'
  const best = Math.max(...totals.map((entry) => entry.score))
  const leaders = totals.filter((entry) => entry.score === best)
  if (leaders.length !== 1) return 'tie'
  return leaders[0]?.team ?? 'tie'
}

export function shuffle<T>(items: T[], rng: () => number): T[] {
  const next = [...items]
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const a = next[i]
    const b = next[j]
    if (a === undefined || b === undefined) continue
    next[i] = b
    next[j] = a
  }
  return next
}

export function createReducer(rng: () => number = Math.random) {
  return function reduce(state: GameState, action: Action): GameState {
    switch (action.type) {
      case 'GO_SETUP':
        return { ...state, phase: 'setup' }

      case 'START_GAME':
        return startGame(state, action.players, action.settings, action.songs, rng)

      case 'START_TURN':
        return startTurn(state)

      case 'TICK':
        return tick(state)

      case 'CORRECT':
        return markCorrect(state)

      case 'SKIP':
        return markSkip(state)

      case 'NEXT':
        return advanceAfterTurn(state)

      case 'PLAY_AGAIN':
        return playAgain(state)

      default:
        return state
    }
  }
}

function startGame(
  state: GameState,
  players: Player[],
  settings: Settings,
  songs: Song[],
  rng: () => number,
): GameState {
  return {
    ...state,
    phase: 'turnIntro',
    players,
    settings,
    songs,
    deck: shuffle(
      songs.map((song) => song.id),
      rng,
    ),
    discard: [],
    scores: zeroByTeam(settings.teamCount),
    currentRound: 1,
    currentTeam: 1,
    clueGiverIndexByTeam: zeroByTeam(settings.teamCount),
    skipsUsedThisTurn: 0,
    turnScore: 0,
    currentSongId: null,
    remainingSec: settings.turnDurationSec,
  }
}

function startTurn(state: GameState): GameState {
  if (state.phase !== 'turnIntro' && state.phase !== 'play') return state
  const drawn = drawNext(state, null)
  if (!drawn.currentSongId) {
    return {
      ...state,
      ...drawn,
      phase: 'gameOver',
      turnScore: 0,
      skipsUsedThisTurn: 0,
    }
  }
  return {
    ...state,
    ...drawn,
    phase: 'play',
    remainingSec: state.settings.turnDurationSec,
    skipsUsedThisTurn: 0,
    turnScore: 0,
  }
}

function tick(state: GameState): GameState {
  if (state.phase !== 'play') return state
  const remainingSec = state.remainingSec - 1
  if (remainingSec > 0) {
    return { ...state, remainingSec }
  }
  return endTurn({ ...state, remainingSec: 0 })
}

function markCorrect(state: GameState): GameState {
  if (state.phase !== 'play' || !state.currentSongId) return state
  const team = state.currentTeam
  const next: GameState = {
    ...rotateClueGiver(state),
    ...drawNext(state, state.currentSongId),
    scores: { ...state.scores, [team]: (state.scores[team] ?? 0) + 1 },
    turnScore: state.turnScore + 1,
  }
  return next.currentSongId ? next : endTurn(next)
}

function markSkip(state: GameState): GameState {
  if (!canSkip(state) || !state.currentSongId) return state
  const next: GameState = {
    ...rotateClueGiver(state),
    ...drawNext(state, state.currentSongId),
    skipsUsedThisTurn: state.skipsUsedThisTurn + 1,
  }
  return next.currentSongId ? next : endTurn(next)
}

function endTurn(state: GameState): GameState {
  const discard = state.currentSongId
    ? [...state.discard, state.currentSongId]
    : state.discard
  return {
    ...state,
    phase: 'turnResult',
    discard,
    currentSongId: null,
    remainingSec: 0,
  }
}

function advanceAfterTurn(state: GameState): GameState {
  if (state.phase !== 'turnResult') return state
  const order = teamOrder(state.settings.teamCount)
  const nextTeam = order[order.indexOf(state.currentTeam) + 1]
  if (nextTeam !== undefined) {
    return {
      ...state,
      phase: 'turnIntro',
      currentTeam: nextTeam,
      turnScore: 0,
      skipsUsedThisTurn: 0,
    }
  }
  if (state.currentRound >= state.settings.rounds) {
    return {
      ...state,
      phase: 'gameOver',
      turnScore: 0,
      skipsUsedThisTurn: 0,
    }
  }
  return {
    ...state,
    phase: 'turnIntro',
    currentTeam: order[0] ?? 1,
    currentRound: state.currentRound + 1,
    turnScore: 0,
    skipsUsedThisTurn: 0,
  }
}

function playAgain(state: GameState): GameState {
  return {
    ...state,
    phase: 'setup',
    deck: [],
    discard: [],
    scores: zeroByTeam(state.settings.teamCount),
    currentRound: 1,
    currentTeam: 1,
    clueGiverIndexByTeam: zeroByTeam(state.settings.teamCount),
    skipsUsedThisTurn: 0,
    turnScore: 0,
    currentSongId: null,
    remainingSec: state.settings.turnDurationSec,
  }
}

function teamOrder(teamCount: number): TeamId[] {
  const count = Math.max(1, Math.round(teamCount))
  return Array.from({ length: count }, (_, index) => index + 1)
}

function zeroByTeam(teamCount: number): Record<number, number> {
  const values: Record<number, number> = {}
  for (const team of teamOrder(teamCount)) values[team] = 0
  return values
}

function rotateClueGiver(state: GameState): GameState {
  const members = teamPlayers(state.players, state.currentTeam)
  if (members.length === 0) return state
  const nextIndex =
    (state.clueGiverIndexByTeam[state.currentTeam] + 1) % members.length
  return {
    ...state,
    clueGiverIndexByTeam: {
      ...state.clueGiverIndexByTeam,
      [state.currentTeam]: nextIndex,
    },
  }
}

function drawNext(
  state: GameState,
  justPlayedId: string | null,
): Pick<GameState, 'deck' | 'discard' | 'currentSongId'> {
  const deck = [...state.deck]
  const discard = justPlayedId ? [...state.discard, justPlayedId] : [...state.discard]
  const currentSongId = deck[0] ?? null
  return {
    deck: currentSongId ? deck.slice(1) : deck,
    discard,
    currentSongId,
  }
}
