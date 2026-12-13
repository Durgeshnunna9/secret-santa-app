import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

export default function GumballReveal({
  recipientName,
  wishlistItems,
  onFirstReveal, // Only called when revealing for the very first time
}) {
  const [phase, setPhase] = useState('idle') // 'idle' | 'shaking' | 'revealed'
  const [hasRevealedOnce, setHasRevealedOnce] = useState(Boolean(recipientName))
  const [replayKey, setReplayKey] = useState(0)

  async function handleFirstReveal() {
    if (phase !== 'idle' || hasRevealedOnce) return

    setPhase('shaking')

    if (onFirstReveal) {
      await onFirstReveal()
    }

    setTimeout(() => {
      setHasRevealedOnce(true)
      setPhase('revealed')
    }, 850)
  }

  function handleReplayVisual() {
    if (phase === 'shaking' || !hasRevealedOnce) return

    // Purely visual: shakes and drops the capsule again without touching assignment data
    setReplayKey((prev) => prev + 1)
    setPhase('shaking')

    setTimeout(() => {
      setPhase('revealed')
    }, 850)
  }

  return (
    <div className="gumball-stage">
      <motion.div
        key={`machine-${replayKey}`}
        className="gumball-machine"
        animate={
          phase === 'shaking'
            ? {
                x: [0, -6, 6, -5, 5, -2, 2, 0],
                rotate: [0, -2, 2, -1.5, 1.5, 0],
              }
            : { x: 0, rotate: 0 }
        }
        transition={{ duration: 0.75, ease: 'easeInOut' }}
      >
        <div className="gumball-globe">
          <span className="gumball red" />
          <span className="gumball green" />
          <span className="gumball gold" />
        </div>

        {!hasRevealedOnce ? (
          <button
            type="button"
            className="primary-button"
            onClick={handleFirstReveal}
            disabled={phase !== 'idle'}
          >
            {phase === 'shaking' ? 'Revealing...' : 'Become a Secret Santa'}
          </button>
        ) : (
          <button
            type="button"
            className="secondary-replay-button"
            onClick={handleReplayVisual}
            disabled={phase === 'shaking'}
          >
            {phase === 'shaking' ? 'Replaying...' : '↻ Replay Animation'}
          </button>
        )}
      </motion.div>

      <AnimatePresence mode="wait">
        {phase !== 'idle' && (
          <motion.div
            key={`capsule-${replayKey}-${phase}`}
            className="dropped-capsule"
            initial={{ y: -80, scale: 0.65, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 18 }}
          >
            {phase === 'revealed' && recipientName && (
              <motion.div
                className="match-reveal-card"
                initial={{ opacity: 0, y: 10, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.25 }}
              >
                <p className="eyebrow">YOUR SECRET SANTA MATCH</p>
                <h2>{recipientName}</h2>
                {wishlistItems?.length > 0 && (
                  <ul>
                    {wishlistItems.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                )}
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}