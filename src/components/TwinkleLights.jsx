const BULB_COLORS = [
  { hex: '#e11d48', glow: 'rgba(225, 29, 72, 0.72)' },   // Cranberry
  { hex: '#f59e0b', glow: 'rgba(245, 158, 11, 0.78)' },  // Warm Gold
  { hex: '#0ea5e9', glow: 'rgba(14, 165, 233, 0.72)' },  // Ice Blue
  { hex: '#10b981', glow: 'rgba(16, 185, 129, 0.68)' },  // Pine Emerald
  { hex: '#f97316', glow: 'rgba(249, 115, 22, 0.72)' },  // Candle Amber
]

export default function TwinkleLights({ count = 18 }) {
  return (
    <div className="xmas-string-lights" aria-hidden="true">
      <div className="xmas-cord" />
      <div className="xmas-bulbs-row">
        {Array.from({ length: count }, (_, idx) => {
          const palette = BULB_COLORS[idx % BULB_COLORS.length]
          const sway = idx % 2 === 0 ? 5 : -5
          return (
            <div
              key={idx}
              className="xmas-bulb-unit"
              style={{
                '--bulb-color': palette.hex,
                '--bulb-glow': palette.glow,
                '--bulb-sway': `${sway}deg`,
                animationDelay: `${(idx * 0.22).toFixed(2)}s`,
              }}
            >
              <span className="xmas-bulb-socket" />
              <span className="xmas-bulb-glass" />
            </div>
          )
        })}
      </div>
    </div>
  )
}