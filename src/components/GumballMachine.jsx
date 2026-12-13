import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

const BALL_COLORS = ['#dc2626', '#15803d', '#d97706', '#0284c7', '#be185d']

function GumballMachine({
  registrationStatus,
  assignmentData,
  revealing,
  onReveal,
}) {
  const [dispensing, setDispensing] = useState(false)
  const [replaying, setReplaying] = useState(false)
  const [replayCount, setReplayCount] = useState(0)
  const timerRef = useRef(null)

  const isClosed = registrationStatus === 'closed'
  const isRevealed = Boolean(isClosed && assignmentData?.revealed)
  const isAnimating = dispensing || revealing || replaying

  const activeBallColor =
    BALL_COLORS[
      ((assignmentData?.recipient_name?.length || 0) + replayCount) %
        BALL_COLORS.length
    ]

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  function scheduleReset(setter, delayMs) {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      setter(false)
    }, delayMs)
  }

  // First-time reveal: calls backend/parent onReveal once
  async function handleBecomeSanta() {
    if (isAnimating || isRevealed) return
    setDispensing(true)
    try {
      await onReveal?.()
    } finally {
      scheduleReset(setDispensing, 750)
    }
  }

  // Visual-only replay: replays globe rattle + capsule drop without touching assignmentData
  function handleReplayAnimation() {
    if (isAnimating || !isRevealed) return
    setReplayCount((prev) => prev + 1)
    setReplaying(true)
    scheduleReset(setReplaying, 800)
  }

  return (
    <section
      className="room-card gumball-section"
      aria-label="Secret Santa Gumball Machine"
    >
      <h2>Secret Santa Gumball Machine</h2>

      <div className="gumball-machine-wrapper">
        <motion.div
          key={`globe-${replayCount}-${dispensing ? 'dispense' : 'rest'}`}
          className="gumball-globe"
          animate={
            isAnimating
              ? {
                  x: [0, -7, 7, -5, 5, -2, 2, 0],
                  rotate: [0, -2.5, 2.5, -1.5, 1.5, 0],
                }
              : { x: 0, rotate: 0 }
          }
          transition={{ duration: 0.72, ease: 'easeInOut' }}
        >
          <div className="gumball-balls" aria-hidden="true">
            {BALL_COLORS.map((color, idx) => (
              <motion.span
                key={idx}
                className="gumball-ball"
                style={{ backgroundColor: color }}
                animate={
                  isAnimating
                    ? {
                        y: [0, -10, 4, -7, 0],
                        x: [0, idx % 2 === 0 ? 5 : -5, idx % 2 === 0 ? -4 : 4, 0],
                      }
                    : { y: 0, x: 0 }
                }
                transition={{
                  duration: 0.65,
                  delay: idx * 0.04,
                  ease: 'easeInOut',
                }}
              />
            ))}
          </div>

          {!isClosed && (
            <div className="gumball-status-banner">
              Santa&apos;s filling wishes...
            </div>
          )}
        </motion.div>

        <div className="gumball-chute">
          <AnimatePresence mode="wait">
            {(isAnimating || isRevealed) && (
              <motion.div
                key={`ball-${replayCount}-${replaying ? 'replay' : 'static'}`}
                className="dispensed-ball is-visible"
                style={{ backgroundColor: activeBallColor }}
                initial={{ y: -44, scale: 0.55, opacity: 0 }}
                animate={{ y: 0, scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 360, damping: 18 }}
              />
            )}
          </AnimatePresence>
        </div>

        <div className="gumball-base">
          {!isClosed ? (
            <p className="gumball-hint">
              Wishes are still being gathered. Once the admin closes registration,
              you can turn the crank to discover your recipient!
            </p>
          ) : !isRevealed ? (
            <div className="gumball-action">
              <p className="gumball-hint">
                Registration is closed and your match is ready!
              </p>
              <motion.button
                type="button"
                className="primary-button"
                onClick={handleBecomeSanta}
                disabled={isAnimating}
                whileHover={isAnimating ? undefined : { scale: 1.02, y: -1 }}
                whileTap={isAnimating ? undefined : { scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 450, damping: 24 }}
              >
                {isAnimating
                  ? 'Dispensing your wish ball...'
                  : 'Become a Secret Santa'}
              </motion.button>
            </div>
          ) : (
            <motion.div
              key={`reveal-${replayCount}`}
              className="reveal-card"
              initial={{ opacity: 0.85, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28 }}
            >
              <div className="reveal-header-row">
                <div>
                  <p className="eyebrow" style={{ marginBottom: '0.25rem' }}>
                    YOUR ASSIGNED RECIPIENT
                  </p>
                  <h3 className="reveal-recipient">
                    {assignmentData.recipient_name}
                  </h3>
                </div>

                <motion.button
                  type="button"
                  className="secondary-replay-button"
                  onClick={handleReplayAnimation}
                  disabled={isAnimating}
                  whileHover={isAnimating ? undefined : { scale: 1.03, y: -1 }}
                  whileTap={isAnimating ? undefined : { scale: 0.96 }}
                  title="Replay gumball drop animation (keeps your match unchanged)"
                >
                  {replaying ? 'Replaying...' : '↻ Replay Animation'}
                </motion.button>
              </div>

              <div className="reveal-wishlist">
                <h4>Their Wishlist</h4>
                {Array.isArray(assignmentData.wishlist) &&
                assignmentData.wishlist.length > 0 ? (
                  <ul>
                    {assignmentData.wishlist.map((item, idx) => (
                      <li key={idx}>
                        <strong>{item.question}</strong>
                        <p>{item.answer}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>No wishlist answers submitted.</p>
                )}
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  )
}

export default GumballMachine