export default function SantaRevealModal({
  open,
  recipientName,
  wishlist,
  onClose,
  onReplay,
  isAnimating,
}) {
  if (!open) return null

  return (
    <div
      className="santa-unwrap-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Secret Santa Match Revealed"
      onClick={onClose}
    >
      <div className="santa-unwrap-modal" onClick={(e) => e.stopPropagation()}>
        <div className="santa-side-stage">
          <svg
            className="santa-side-svg"
            viewBox="0 0 180 210"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            {/* Santa Hat */}
            <path
              d="M42 74C46 34 78 16 108 24C128 30 138 46 142 66L42 74Z"
              fill="#8f2d38"
            />
            <path
              d="M132 54C150 54 162 66 158 80"
              stroke="#8f2d38"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <circle cx="158" cy="82" r="11" fill="#ffffff" />
            <rect x="36" y="66" width="108" height="18" rx="9" fill="#ffffff" />

            {/* Face */}
            <circle cx="90" cy="102" r="34" fill="#f6cfb2" />
            {/* Cheeks */}
            <circle cx="69" cy="108" r="6" fill="#e58c8a" opacity="0.55" />
            <circle cx="111" cy="108" r="6" fill="#e58c8a" opacity="0.55" />
            {/* Eyes & Smile */}
            <circle cx="77" cy="98" r="3.5" fill="#1e1b18" />
            <circle cx="103" cy="98" r="3.5" fill="#1e1b18" />
            <path
              d="M82 111C86 116 94 116 98 111"
              stroke="#6b1d26"
              strokeWidth="2.8"
              strokeLinecap="round"
            />

            {/* Beard & Mustache */}
            <path
              d="M52 106C50 144 68 168 90 168C112 168 130 144 128 106C118 116 104 118 90 114C76 118 62 116 52 106Z"
              fill="#ffffff"
            />
            <path
              d="M66 111C74 105 84 107 90 112C96 107 106 105 114 111C106 118 96 118 90 114C84 118 74 118 66 111Z"
              fill="#f8fafc"
            />

            {/* Coat & Gold Trim */}
            <path
              d="M44 198C48 166 66 154 90 154C114 154 132 166 136 198H44Z"
              fill="#8f2d38"
            />
            <path d="M78 156L90 198L102 156" fill="#ffffff" />
            <rect x="46" y="176" width="88" height="10" rx="4" fill="#1e1b18" />
            <rect x="81" y="174" width="18" height="14" rx="3" fill="#c59353" />
          </svg>
          <span className="lux-chip" style={{ marginTop: '0.65rem' }}>
            ✦ Santa&apos;s Ledger
          </span>
        </div>

        <div className="santa-reveal-panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="lux-chip">❄ Secret Santa Unwrapped</span>
            <button type="button" className="lux-pill-btn" onClick={onClose}>
              ✕ Close
            </button>
          </div>

          <div className="santa-unwrap-stage">
            <p className="lux-recipient-label">YOUR ASSIGNED RECIPIENT</p>
            <div style={{ position: 'relative', display: 'inline-block' }}>
              <h2 className="santa-unwrapped-name">{recipientName || 'Mystery Friend'}</h2>
              <span className="santa-unwrap-ribbon" aria-hidden="true" />
            </div>
          </div>

          <div>
            <p className="lux-wishlist-title">Their Wishlist</p>
            {Array.isArray(wishlist) && wishlist.length > 0 ? (
              <ul className="lux-wishlist-list">
                {wishlist.map((item, idx) => (
                  <li key={idx} className="lux-wishlist-card">
                    <strong className="lux-wishlist-q">{item.question}</strong>
                    <p className="lux-wishlist-a">{item.answer}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="lux-cta-copy" style={{ margin: 0 }}>
                No wishlist answers submitted yet.
              </p>
            )}
          </div>

          <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
            <button
              type="button"
              className="secondary-button"
              onClick={onReplay}
              disabled={isAnimating}
            >
              {isAnimating ? 'Rolling...' : '↻ Replay Roll & Ho-Ho-Ho'}
            </button>
            <button type="button" className="primary-button" onClick={onClose}>
              Continue to Machine
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}