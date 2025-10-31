'use client'

import { useState, useEffect, useCallback } from 'react'
import styles from './page.module.css'

type Difficulty = 'easy' | 'medium' | 'hard'

interface GameState {
  tiles: number[]
  emptyIndex: number
  moves: number
  time: number
  isRunning: boolean
  isComplete: boolean
  difficulty: Difficulty
}

const GRID_SIZES = {
  easy: 3,
  medium: 4,
  hard: 5,
}

export default function Home() {
  const [showHowToPlay, setShowHowToPlay] = useState(false)
  const [showComplete, setShowComplete] = useState(false)
  const [gameState, setGameState] = useState<GameState>({
    tiles: [],
    emptyIndex: 0,
    moves: 0,
    time: 0,
    isRunning: false,
    isComplete: false,
    difficulty: 'easy',
  })

  const gridSize = GRID_SIZES[gameState.difficulty]
  const totalTiles = gridSize * gridSize

  const createSolvedPuzzle = useCallback((size: number): number[] => {
    return Array.from({ length: size * size }, (_, i) => i)
  }, [])

  const isSolvable = useCallback((tiles: number[], size: number): boolean => {
    let inversions = 0
    const arr = tiles.filter(tile => tile !== 0)

    for (let i = 0; i < arr.length - 1; i++) {
      for (let j = i + 1; j < arr.length; j++) {
        if (arr[i] > arr[j]) inversions++
      }
    }

    if (size % 2 === 1) {
      return inversions % 2 === 0
    } else {
      const emptyRow = Math.floor(tiles.indexOf(0) / size)
      return (inversions + emptyRow) % 2 === 1
    }
  }, [])

  const shufflePuzzle = useCallback((size: number): number[] => {
    let tiles: number[]
    do {
      tiles = createSolvedPuzzle(size)
      for (let i = tiles.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[tiles[i], tiles[j]] = [tiles[j], tiles[i]]
      }
    } while (!isSolvable(tiles, size) || isAlreadySolved(tiles))

    return tiles
  }, [createSolvedPuzzle, isSolvable])

  const isAlreadySolved = (tiles: number[]): boolean => {
    for (let i = 0; i < tiles.length - 1; i++) {
      if (tiles[i] !== i) return false
    }
    return true
  }

  const initGame = useCallback((difficulty: Difficulty) => {
    const size = GRID_SIZES[difficulty]
    const tiles = shufflePuzzle(size)
    setGameState({
      tiles,
      emptyIndex: tiles.indexOf(0),
      moves: 0,
      time: 0,
      isRunning: true,
      isComplete: false,
      difficulty,
    })
    setShowComplete(false)
  }, [shufflePuzzle])

  useEffect(() => {
    initGame('easy')
  }, [initGame])

  useEffect(() => {
    let interval: NodeJS.Timeout
    if (gameState.isRunning && !gameState.isComplete) {
      interval = setInterval(() => {
        setGameState(prev => ({ ...prev, time: prev.time + 1 }))
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [gameState.isRunning, gameState.isComplete])

  const checkWin = useCallback((tiles: number[]): boolean => {
    for (let i = 0; i < tiles.length - 1; i++) {
      if (tiles[i] !== i) return false
    }
    return true
  }, [])

  const canMove = (index: number, emptyIndex: number): boolean => {
    const row = Math.floor(index / gridSize)
    const col = index % gridSize
    const emptyRow = Math.floor(emptyIndex / gridSize)
    const emptyCol = emptyIndex % gridSize

    return (
      (row === emptyRow && Math.abs(col - emptyCol) === 1) ||
      (col === emptyCol && Math.abs(row - emptyRow) === 1)
    )
  }

  const moveTile = (index: number) => {
    if (gameState.isComplete || !canMove(index, gameState.emptyIndex)) return

    const newTiles = [...gameState.tiles]
    ;[newTiles[index], newTiles[gameState.emptyIndex]] =
      [newTiles[gameState.emptyIndex], newTiles[index]]

    const isWin = checkWin(newTiles)

    setGameState(prev => ({
      ...prev,
      tiles: newTiles,
      emptyIndex: index,
      moves: prev.moves + 1,
      isComplete: isWin,
      isRunning: !isWin,
    }))

    if (isWin) {
      setTimeout(() => setShowComplete(true), 300)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      moveTile(index)
    }

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault()
      const emptyRow = Math.floor(gameState.emptyIndex / gridSize)
      const emptyCol = gameState.emptyIndex % gridSize
      let targetIndex = -1

      switch (e.key) {
        case 'ArrowUp':
          if (emptyRow < gridSize - 1) targetIndex = gameState.emptyIndex + gridSize
          break
        case 'ArrowDown':
          if (emptyRow > 0) targetIndex = gameState.emptyIndex - gridSize
          break
        case 'ArrowLeft':
          if (emptyCol < gridSize - 1) targetIndex = gameState.emptyIndex + 1
          break
        case 'ArrowRight':
          if (emptyCol > 0) targetIndex = gameState.emptyIndex - 1
          break
      }

      if (targetIndex >= 0 && targetIndex < totalTiles) {
        moveTile(targetIndex)
      }
    }
  }

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <main className={styles.container}>
      <div className={styles.gameWrapper}>
        <header className={styles.header}>
          <h1 className={styles.title}>Sliding Tile Puzzle</h1>
          <button
            className={styles.howToPlayBtn}
            onClick={() => setShowHowToPlay(true)}
            aria-label="How to play"
          >
            ?
          </button>
        </header>

        <div className={styles.stats}>
          <div className={styles.statItem}>
            <span className={styles.statLabel}>Time</span>
            <span className={styles.statValue} aria-live="polite">
              {formatTime(gameState.time)}
            </span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statLabel}>Moves</span>
            <span className={styles.statValue} aria-live="polite">
              {gameState.moves}
            </span>
          </div>
        </div>

        <div className={styles.difficultySelector}>
          <label htmlFor="difficulty" className={styles.difficultyLabel}>
            Difficulty:
          </label>
          <div className={styles.difficultyButtons} role="group" aria-label="Difficulty selection">
            {(['easy', 'medium', 'hard'] as Difficulty[]).map(diff => (
              <button
                key={diff}
                className={`${styles.difficultyBtn} ${
                  gameState.difficulty === diff ? styles.active : ''
                }`}
                onClick={() => initGame(diff)}
                aria-pressed={gameState.difficulty === diff}
              >
                {diff.charAt(0).toUpperCase() + diff.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div
          className={styles.grid}
          style={{
            gridTemplateColumns: `repeat(${gridSize}, 1fr)`,
            gridTemplateRows: `repeat(${gridSize}, 1fr)`,
          }}
          role="grid"
          aria-label="Sliding tile puzzle grid"
        >
          {gameState.tiles.map((tile, index) => (
            <div
              key={index}
              className={`${styles.tile} ${
                tile === 0 ? styles.empty : ''
              } ${canMove(index, gameState.emptyIndex) ? styles.movable : ''}`}
              onClick={() => moveTile(index)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              tabIndex={tile === 0 ? -1 : 0}
              role="gridcell"
              aria-label={tile === 0 ? 'Empty tile' : `Tile ${tile}`}
              aria-disabled={tile === 0 || !canMove(index, gameState.emptyIndex)}
            >
              {tile !== 0 && tile}
            </div>
          ))}
        </div>

        <button
          className={styles.resetBtn}
          onClick={() => initGame(gameState.difficulty)}
          aria-label="Reset puzzle"
        >
          Reset
        </button>
      </div>

      {showHowToPlay && (
        <div
          className={styles.modal}
          onClick={() => setShowHowToPlay(false)}
          role="dialog"
          aria-labelledby="modal-title"
          aria-modal="true"
        >
          <div
            className={styles.modalContent}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="modal-title" className={styles.modalTitle}>How to Play</h2>
            <div className={styles.modalBody}>
              <div className={styles.instruction}>
                <h3>Objective</h3>
                <p>Arrange the tiles in numerical order from 1 to {totalTiles - 1}, with the empty space in the bottom-right corner.</p>
              </div>

              <div className={styles.instruction}>
                <h3>Controls</h3>
                <ul>
                  <li><strong>Click/Tap:</strong> Click on any tile adjacent to the empty space to move it</li>
                  <li><strong>Keyboard:</strong> Use arrow keys to move tiles (arrows move tiles into the empty space)</li>
                  <li><strong>Tab:</strong> Navigate between tiles using Tab key</li>
                  <li><strong>Enter/Space:</strong> Move the focused tile</li>
                </ul>
              </div>

              <div className={styles.instruction}>
                <h3>Difficulty Levels</h3>
                <ul>
                  <li><strong>Easy:</strong> 3×3 grid (8 tiles)</li>
                  <li><strong>Medium:</strong> 4×4 grid (15 tiles)</li>
                  <li><strong>Hard:</strong> 5×5 grid (24 tiles)</li>
                </ul>
              </div>

              <div className={styles.instruction}>
                <h3>Tips</h3>
                <ul>
                  <li>Start by solving the top row first</li>
                  <li>Then solve the leftmost column</li>
                  <li>Continue working on the remaining smaller grid</li>
                  <li>Practice makes perfect!</li>
                </ul>
              </div>
            </div>
            <button
              className={styles.closeBtn}
              onClick={() => setShowHowToPlay(false)}
              aria-label="Close dialog"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {showComplete && (
        <div
          className={styles.modal}
          onClick={() => setShowComplete(false)}
          role="dialog"
          aria-labelledby="complete-title"
          aria-modal="true"
        >
          <div
            className={`${styles.modalContent} ${styles.completeModal}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.celebration}>🎉</div>
            <h2 id="complete-title" className={styles.modalTitle}>Puzzle Complete!</h2>
            <div className={styles.completionStats}>
              <div className={styles.completionStat}>
                <span className={styles.completionLabel}>Time</span>
                <span className={styles.completionValue}>{formatTime(gameState.time)}</span>
              </div>
              <div className={styles.completionStat}>
                <span className={styles.completionLabel}>Moves</span>
                <span className={styles.completionValue}>{gameState.moves}</span>
              </div>
              <div className={styles.completionStat}>
                <span className={styles.completionLabel}>Difficulty</span>
                <span className={styles.completionValue}>
                  {gameState.difficulty.charAt(0).toUpperCase() + gameState.difficulty.slice(1)}
                </span>
              </div>
            </div>
            <div className={styles.completeActions}>
              <button
                className={styles.playAgainBtn}
                onClick={() => {
                  initGame(gameState.difficulty)
                  setShowComplete(false)
                }}
              >
                Play Again
              </button>
              <button
                className={styles.closeBtn}
                onClick={() => setShowComplete(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
