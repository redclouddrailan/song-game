export type Era = 'classic' | '2010s' | '2020s'

export type Song = {
  id: string
  title: string
  artist: string
  year: number
  era: Era
}

export type TeamId = number

export type Player = {
  id: string
  name: string
  team: TeamId
}

export type Phase =
  | 'home'
  | 'setup'
  | 'turnIntro'
  | 'play'
  | 'turnResult'
  | 'gameOver'

export type Settings = {
  turnDurationSec: number
  rounds: number
  maxSkips: number
  teamCount: number
}

export type GameState = {
  phase: Phase
  settings: Settings
  players: Player[]
  songs: Song[]
  deck: string[]
  discard: string[]
  scores: Record<number, number>
  currentRound: number
  currentTeam: TeamId
  clueGiverIndexByTeam: Record<number, number>
  skipsUsedThisTurn: number
  turnScore: number
  currentSongId: string | null
  remainingSec: number
}

export type Action =
  | { type: 'GO_SETUP' }
  | {
      type: 'START_GAME'
      players: Player[]
      settings: Settings
      songs: Song[]
    }
  | { type: 'START_TURN' }
  | { type: 'TICK' }
  | { type: 'CORRECT' }
  | { type: 'SKIP' }
  | { type: 'NEXT' }
  | { type: 'PLAY_AGAIN' }
