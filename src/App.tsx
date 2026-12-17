import { useEffect, useMemo, useReducer } from 'react'
import { GameOver } from './components/GameOver'
import { Home } from './components/Home'
import { Play } from './components/Play'
import { Setup } from './components/Setup'
import { TurnIntro } from './components/TurnIntro'
import { TurnResult } from './components/TurnResult'
import { SONGS } from './data/songs'
import { createReducer, initialState } from './game/state'
import type { Player, Settings } from './game/types'
import './App.css'

function App() {
  const reduce = useMemo(() => createReducer(), [])
  const [state, dispatch] = useReducer(reduce, undefined, initialState)

  useEffect(() => {
    if (state.phase !== 'play') return
    const id = window.setInterval(() => {
      dispatch({ type: 'TICK' })
    }, 1000)
    return () => window.clearInterval(id)
  }, [state.phase])

  function startGame(players: Player[], settings: Settings) {
    dispatch({ type: 'START_GAME', players, settings, songs: SONGS })
  }

  return (
    <div className="app">
      {state.phase === 'home' && (
        <Home onNewGame={() => dispatch({ type: 'GO_SETUP' })} />
      )}
      {state.phase === 'setup' && (
        <Setup
          initialPlayers={state.players}
          initialSettings={state.settings}
          onStart={startGame}
        />
      )}
      {state.phase === 'turnIntro' && (
        <TurnIntro
          state={state}
          onStartTurn={() => dispatch({ type: 'START_TURN' })}
        />
      )}
      {state.phase === 'play' && (
        <Play
          state={state}
          onCorrect={() => dispatch({ type: 'CORRECT' })}
          onSkip={() => dispatch({ type: 'SKIP' })}
        />
      )}
      {state.phase === 'turnResult' && (
        <TurnResult state={state} onNext={() => dispatch({ type: 'NEXT' })} />
      )}
      {state.phase === 'gameOver' && (
        <GameOver
          state={state}
          onPlayAgain={() => dispatch({ type: 'PLAY_AGAIN' })}
        />
      )}
    </div>
  )
}

export default App
