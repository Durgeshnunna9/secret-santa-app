import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

const ballColors = [
  { name: 'Purple', value: '#9B59B6' },
  { name: 'Blue', value: '#3498DB' },
  { name: 'Orange', value: '#F39C12' },
  { name: 'Pink', value: '#E84393' },
  { name: 'Cyan', value: '#00B8D9' },
]

export default function GumballReveal({
  recipientName,
  wishlistItems,
  onFirstReveal,
  incomingBallColor,
}) {
  const [phase, setPhase] = useState('idle')
  const [hasRevealedOnce, setHasRevealedOnce] = useState(Boolean(recipientName))
  const [replayKey, setReplayKey] = useState(0)
  const [ballColor, setBallColor] = useState(ballColors[0].value)

  function getDifferentColor() {
    const availableColors = ballColors.filter(
      (color) => color.value !== incomingBallColor
    )

    const selected =
      availableColors[Math.floor(Math.random() * availableColors.length)]

    return selected.value
  }

  async function handleFirstReveal() {
    if (phase !== 'idle' || hasRevealedOnce) return

    setPhase('loading')

    try {
      if (onFirstReveal) {
        await onFirstReveal()
      }

      setBallColor(getDifferentColor())
      setPhase('shaking')
    } catch (error) {
      setPhase('idle')
    }
  }

  function handleReplayVisual() {
    if (phase !== 'idle' || !hasRevealedOnce) return

    setReplayKey((prev) => prev + 1)
    setBallColor(getDifferentColor())
    setPhase('shaking')
  }

  function handleMachineAnimationComplete() {
    if (phase === 'shaking') {
      setPhase('dropping')
    }
  }

  function handleBallAnimationComplete() {
    if (phase === 'dropping') {
      setHasRevealedOnce(true)
      setPhase('revealed')
    }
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
        onAnimationComplete={handleMachineAnimationComplete}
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
            {phase === 'loading'
              ? 'Preparing your draw...'
              : phase === 'shaking' || phase === 'dropping'
                ? 'Revealing...'
                : 'Become a Secret Santa'}
          </button>
        ) : (
          <button
            type="button"
            className="secondary-replay-button"
            onClick={handleReplayVisual}
            disabled={phase !== 'idle'}
          >
            {phase !== 'idle' ? 'Replaying...' : '↻ Replay Animation'}
          </button>
        )}
      </motion.div>

      <AnimatePresence>
        {(phase === 'dropping' || phase === 'revealed') && (
          <motion.div
            key={`ball-${replayKey}`}
            className="dropped-capsule"
            initial={{ y: -120, opacity: 0, scale: 0.65 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            transition={{
              duration: 0.7,
              ease: [0.22, 1, 0.36, 1],
            }}
            onAnimationComplete={handleBallAnimationComplete}
            style={{
              width: 54,
              height: 54,
              borderRadius: '50%',
              background: `radial-gradient(circle at 30% 25%, white, ${ballColor} 40%, ${ballColor} 75%)`,
              boxShadow: `0 5px 18px ${ballColor}66`,
              margin: '1.5rem auto',
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {phase === 'revealed' && (
          <motion.div
            key={`reveal-card-${replayKey}`}
            className="match-reveal-card"
            initial={{ opacity: 0, y: 20, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.4 }}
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
      </AnimatePresence>

    </div>
  )
}