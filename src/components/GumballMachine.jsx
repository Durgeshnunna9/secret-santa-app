import { useState } from 'react'

const BALL_COLORS = ['#dc2626', '#15803d', '#d97706', '#0284c7', '#be185d']

function GumballMachine({
  registrationStatus,
  assignmentData,
  revealing,
  onReveal,
}) {
  const [dispensing, setDispensing] = useState(false)

  const isClosed = registrationStatus === 'closed'
  const isRevealed = Boolean(isClosed && assignmentData?.revealed)

  async function handleBecomeSanta() {
    if (dispensing || revealing) return
    setDispensing(true)
    await onReveal()
    setTimeout(() => {
      setDispensing(false)
    }, 650)
  }

  return (
    <section className="room-card gumball-section" aria-label="Secret Santa Gumball Machine">
      <h2>Secret Santa Gumball Machine</h2>

      <div className="gumball-machine-wrapper">
        <div className={`gumball-globe ${dispensing ? 'is-shaking' : ''}`}>
          <div className="gumball-balls" aria-hidden="true">
            {BALL_COLORS.map((color, idx) => (
              <span
                key={idx}
                className="gumball-ball"
                style={{ backgroundColor: color }}
              />
            ))}
          </div>

          {!isClosed && (
            <div className="gumball-status-banner">
              Santa&apos;s filling wishes...
            </div>
          )}
        </div>

        <div className="gumball-chute">
          <div className={`dispensed-ball ${dispensing || isRevealed ? 'is-visible' : ''}`} />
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
              <button
                type="button"
                className="primary-button"
                onClick={handleBecomeSanta}
                disabled={dispensing || revealing}
              >
                {dispensing || revealing
                  ? 'Dispensing your wish ball...'
                  : 'Become a Secret Santa'}
              </button>
            </div>
          ) : (
            <div className="reveal-card">
              <p className="eyebrow" style={{ marginBottom: '0.25rem' }}>
                YOUR ASSIGNED RECIPIENT
              </p>
              <h3 className="reveal-recipient">{assignmentData.recipient_name}</h3>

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
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export default GumballMachine