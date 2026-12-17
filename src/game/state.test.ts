import { describe, expect, test } from 'vitest'
import {
  canSkip,
  createReducer,
  currentSong,
  DEFAULT_SETTINGS,
  getClueGiver,
  getWinner,
  initialState,
  splitPlayers,
  teamPlayers,
} from './state'
import type { GameState, Player, Settings, Song } from './types'

const songs: Song[] = [
  { id: 's1', title: 'Buwan', artist: 'Juan Karlos', year: 2018, era: '2010s' },
  { id: 's2', title: 'Tadhana', artist: 'Up Dharma Down', year: 2012, era: '2010s' },
  { id: 's3', title: 'Anak', artist: 'Freddie Aguilar', year: 1978, era: 'classic' },
  { id: 's4', title: 'Pasilyo', artist: 'SunKissed Lola', year: 2022, era: '2020s' },
]

/** Identity shuffle: floor(0.999 * (i + 1)) === i */
const identityRng = () => 0.999

const reduce = createReducer(identityRng)

const settings: Settings = {
  turnDurationSec: 10,
  rounds: 2,
  maxSkips: 2,
  teamCount: 2,
}

function playersFor(names: string[]): Player[] {
  return splitPlayers(names)
}

function started(extra?: Partial<{ players: Player[]; settings: Settings; songs: Song[] }>): GameState {
  return reduce(initialState(), {
    type: 'START_GAME',
    players: extra?.players ?? playersFor(['Ana', 'Ben', 'Cara', 'Dan']),
    settings: extra?.settings ?? settings,
    songs: extra?.songs ?? songs,
  })
}

function inPlay(state = started()): GameState {
  return reduce(state, { type: 'START_TURN' })
}

describe('splitPlayers', () => {
  test('splits even counts half and half, team 1 first', () => {
    const players = splitPlayers(['A1', 'A2', 'B1', 'B2'])
    expect(players.map((p) => p.team)).toEqual([1, 1, 2, 2])
    expect(players[0]?.name).toBe('A1')
  })

  test('gives the earlier teams the extra players', () => {
    const players = splitPlayers(['A1', 'A2', 'A3', 'B1', 'B2'])
    expect(players.filter((p) => p.team === 1)).toHaveLength(3)
    expect(players.filter((p) => p.team === 2)).toHaveLength(2)
  })

  test('splits across more than two teams', () => {
    const players = splitPlayers(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], 3)
    expect(players.filter((p) => p.team === 1)).toHaveLength(4)
    expect(players.filter((p) => p.team === 2)).toHaveLength(3)
    expect(players.filter((p) => p.team === 3)).toHaveLength(3)
  })

  test('fills blank names with Player N', () => {
    expect(splitPlayers(['', '  ']).map((p) => p.name)).toEqual(['Player 1', 'Player 2'])
  })
})

describe('start game', () => {
  test('home state uses defaults', () => {
    const state = initialState()
    expect(state.phase).toBe('home')
    expect(state.settings).toEqual(DEFAULT_SETTINGS)
    expect(state.scores).toEqual({ 1: 0, 2: 0 })
  })

  test('GO_SETUP moves to setup', () => {
    expect(reduce(initialState(), { type: 'GO_SETUP' }).phase).toBe('setup')
  })

  test('START_GAME opens round 1 Team A intro with a shuffled deck', () => {
    const state = started()
    expect(state.phase).toBe('turnIntro')
    expect(state.currentRound).toBe(1)
    expect(state.currentTeam).toBe(1)
    expect(state.deck).toEqual(['s1', 's2', 's3', 's4'])
    expect(getClueGiver(state)?.name).toBe('Ana')
  })
})

describe('timed turn', () => {
  test('START_TURN draws a song and starts the timer', () => {
    const state = inPlay()
    expect(state.phase).toBe('play')
    expect(state.remainingSec).toBe(10)
    expect(state.currentSongId).toBe('s1')
    expect(currentSong(state)?.title).toBe('Buwan')
    expect(state.turnScore).toBe(0)
    expect(state.skipsUsedThisTurn).toBe(0)
  })

  test('CORRECT scores a point, rotates clue-giver, and draws the next song', () => {
    const after = reduce(inPlay(), { type: 'CORRECT' })
    expect(after.scores[1]).toBe(1)
    expect(after.turnScore).toBe(1)
    expect(after.currentSongId).toBe('s2')
    expect(after.discard).toEqual(['s1'])
    expect(getClueGiver(after)?.name).toBe('Ben')
  })

  test('SKIP uses quota without scoring and still rotates', () => {
    const after = reduce(inPlay(), { type: 'SKIP' })
    expect(after.scores[1]).toBe(0)
    expect(after.skipsUsedThisTurn).toBe(1)
    expect(after.currentSongId).toBe('s2')
    expect(getClueGiver(after)?.name).toBe('Ben')
    expect(canSkip(after)).toBe(true)
  })

  test('SKIP is a no-op once the skip quota is gone', () => {
    let state = inPlay()
    state = reduce(state, { type: 'SKIP' })
    state = reduce(state, { type: 'SKIP' })
    const blocked = reduce(state, { type: 'SKIP' })
    expect(blocked.skipsUsedThisTurn).toBe(2)
    expect(blocked.currentSongId).toBe(state.currentSongId)
    expect(canSkip(blocked)).toBe(false)
  })

  test('TICK ends the turn at zero without scoring the open song', () => {
    let state = inPlay()
    for (let i = 0; i < 9; i++) state = reduce(state, { type: 'TICK' })
    expect(state.phase).toBe('play')
    expect(state.remainingSec).toBe(1)

    state = reduce(state, { type: 'TICK' })
    expect(state.phase).toBe('turnResult')
    expect(state.remainingSec).toBe(0)
    expect(state.scores[1]).toBe(0)
    expect(state.discard).toContain('s1')
    expect(state.currentSongId).toBeNull()
  })
})

describe('rounds', () => {
  test('NEXT after team 1 goes to team 2 in the same round', () => {
    let state = inPlay()
    while (state.phase === 'play') state = reduce(state, { type: 'TICK' })
    state = reduce(state, { type: 'NEXT' })
    expect(state.phase).toBe('turnIntro')
    expect(state.currentTeam).toBe(2)
    expect(state.currentRound).toBe(1)
    expect(getClueGiver(state)?.name).toBe('Cara')
  })

  test('after both teams play, NEXT starts the next round on team 1', () => {
    let state = started({ settings: { ...settings, rounds: 2, turnDurationSec: 1 } })
    // A turn
    state = reduce(state, { type: 'START_TURN' })
    state = reduce(state, { type: 'TICK' })
    state = reduce(state, { type: 'NEXT' })
    // B turn
    state = reduce(state, { type: 'START_TURN' })
    state = reduce(state, { type: 'TICK' })
    state = reduce(state, { type: 'NEXT' })
    expect(state.phase).toBe('turnIntro')
    expect(state.currentRound).toBe(2)
    expect(state.currentTeam).toBe(1)
  })

  test('after the last team of the last round, NEXT ends the game', () => {
    let state = started({ settings: { ...settings, rounds: 1, turnDurationSec: 1 } })
    state = reduce(state, { type: 'START_TURN' })
    state = reduce(state, { type: 'CORRECT' })
    state = reduce(state, { type: 'TICK' })
    state = reduce(state, { type: 'NEXT' })
    state = reduce(state, { type: 'START_TURN' })
    state = reduce(state, { type: 'TICK' })
    state = reduce(state, { type: 'NEXT' })
    expect(state.phase).toBe('gameOver')
    expect(getWinner(state)).toBe(1)
  })

  test('NEXT walks every team before the next round', () => {
    let state = started({
      players: splitPlayers(['A', 'B', 'C', 'D', 'E', 'F'], 3),
      settings: { ...settings, rounds: 1, turnDurationSec: 1, teamCount: 3 },
    })
    for (const team of [1, 2, 3]) {
      expect(state.phase).toBe('turnIntro')
      expect(state.currentTeam).toBe(team)
      state = reduce(state, { type: 'START_TURN' })
      state = reduce(state, { type: 'TICK' })
      state = reduce(state, { type: 'NEXT' })
    }
    expect(state.phase).toBe('gameOver')
    expect(Object.keys(state.scores).map(Number).sort()).toEqual([1, 2, 3])
  })

  test('tie is declared when scores match', () => {
    let state = started({ settings: { ...settings, rounds: 1, turnDurationSec: 1 } })
    state = reduce(state, { type: 'START_TURN' })
    state = reduce(state, { type: 'TICK' })
    state = reduce(state, { type: 'NEXT' })
    state = reduce(state, { type: 'START_TURN' })
    state = reduce(state, { type: 'TICK' })
    state = reduce(state, { type: 'NEXT' })
    expect(getWinner(state)).toBe('tie')
  })
})

describe('deck and play again', () => {
  test('guessing the last unused song ends the turn and does not draw it again', () => {
    let state = started({ songs: songs.slice(0, 2) })
    state = reduce(state, { type: 'START_TURN' })
    expect(state.currentSongId).toBe('s1')
    state = reduce(state, { type: 'CORRECT' })
    expect(state.currentSongId).toBe('s2')
    state = reduce(state, { type: 'CORRECT' })
    expect(state.phase).toBe('turnResult')
    expect(state.currentSongId).toBeNull()
    expect(state.discard).toEqual(['s1', 's2'])
    expect(state.scores[1]).toBe(2)
  })

  test('skipped and timed-out songs stay out for the next team', () => {
    let state = started({
      songs: songs.slice(0, 3),
      settings: { ...settings, turnDurationSec: 1 },
    })
    state = reduce(state, { type: 'START_TURN' })
    expect(state.currentSongId).toBe('s1')
    state = reduce(state, { type: 'SKIP' })
    expect(state.currentSongId).toBe('s2')
    state = reduce(state, { type: 'TICK' })
    expect(state.phase).toBe('turnResult')
    expect(state.discard).toEqual(['s1', 's2'])
    expect(state.currentSongId).toBeNull()
    state = reduce(state, { type: 'NEXT' })
    state = reduce(state, { type: 'START_TURN' })
    expect(state.currentSongId).toBe('s3')
    expect(state.discard).toEqual(['s1', 's2'])
  })

  test('starting a turn with no unused songs ends the game', () => {
    let state = started({
      songs: songs.slice(0, 2),
      settings: { ...settings, turnDurationSec: 1 },
    })
    state = reduce(state, { type: 'START_TURN' })
    state = reduce(state, { type: 'SKIP' })
    state = reduce(state, { type: 'TICK' })
    expect(state.discard).toEqual(['s1', 's2'])
    state = reduce(state, { type: 'NEXT' })
    state = reduce(state, { type: 'START_TURN' })
    expect(state.phase).toBe('gameOver')
    expect(state.currentSongId).toBeNull()
  })

  test('PLAY_AGAIN returns to setup with the same players and settings', () => {
    let state = started()
    state = reduce(state, { type: 'PLAY_AGAIN' })
    expect(state.phase).toBe('setup')
    expect(state.players).toHaveLength(4)
    expect(state.settings).toEqual(settings)
    expect(state.scores).toEqual({ 1: 0, 2: 0 })
    expect(state.currentRound).toBe(1)
  })
})

describe('helpers', () => {
  test('teamPlayers filters by team', () => {
    const players = playersFor(['Ana', 'Ben', 'Cara', 'Dan'])
    expect(teamPlayers(players, 2).map((p) => p.name)).toEqual(['Cara', 'Dan'])
  })
})
