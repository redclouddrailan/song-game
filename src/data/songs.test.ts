import { describe, expect, test } from 'vitest'
import { SONGS } from './songs'

describe('song catalog', () => {
  test('has 500 unique Filipino-titled songs across classic, 2010s, and 2020s', () => {
    const ids = SONGS.map((song) => song.id)
    expect(new Set(ids).size).toBe(SONGS.length)
    expect(SONGS.length).toBe(500)
    expect(SONGS.some((song) => song.era === 'classic')).toBe(true)
    expect(SONGS.some((song) => song.era === '2010s')).toBe(true)
    expect(SONGS.some((song) => song.era === '2020s')).toBe(true)
    expect(
      SONGS.some((song) =>
        /^(Same Ground|Time In|Maybe The Night|Ride Home|Leaves|Lifetime|First Day High|RomCom|Jeepney|Gemini)$/i.test(
          song.title,
        ),
      ),
    ).toBe(false)
  })
})
