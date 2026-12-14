import { useMemo } from 'react'

export default function SnowfallOverlay({ count = 42 }) {
  const flakes = useMemo(() => {
    return Array.from({ length: count }, (_, i) => {
      const seed = (i * 9301 + 49297) % 233280
      const r1 = seed / 233280
      const r2 = ((seed * 7) % 233280) / 233280
      const r3 = ((seed * 13) % 233280) / 233280
      const palette = ['#ffffff', '#e0f2fe', '#bae6fd', '#7dd3fc', '#93c5fd', '#a5f3fc']
      const color = palette[i % palette.length]

      // Mix of delicate crystal sizes (12px to 26px)
      const size = 16 + r1 * 15
      const spinDir = i % 2 === 0 ? 1 : -1

      return {
        id: i,
        variant: i % 3, // 3 subtle crystal styles
        left: `${(r2 * 100).toFixed(2)}%`,
        size: `${size.toFixed(1)}px`,
        opacity: (0.45 + r3 * 0.5).toFixed(2),
        fallDuration: `${(10 + r1 * 12).toFixed(2)}s`,
        swayDuration: `${(3.5 + r2 * 4).toFixed(2)}s`,
        spinDuration: `${(8 + r3 * 10).toFixed(2)}s`,
        delay: `-${(r3 * 14).toFixed(2)}s`,
        sway: `${((r1 - 0.5) * 56).toFixed(0)}px`,
        spinEnd: `${spinDir * 360}deg`,
      }
    })
  }, [count])

  return (
    <div className="winter-snow-layer" aria-hidden="true">
      {/* Hidden SVG definitions reused by every snowflake for crisp performance */}
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <defs>
          {/* Detailed 6-branch dendritic snowflake */}
          <g id="crystal-flake-a" stroke={flakes.color} strokeLinecap="round" fill="none">
            <line x1="12" y1="2" x2="12" y2="22" strokeWidth="1.4" />
            <line x1="3.34" y1="7" x2="20.66" y2="17" strokeWidth="1.4" />
            <line x1="3.34" y1="17" x2="20.66" y2="7" strokeWidth="1.4" />
            {/* Tiny V-chevrons on each tip */}
            <polyline points="9.5,4.8 12,7.2 14.5,4.8" strokeWidth="1.15" />
            <polyline points="9.5,19.2 12,16.8 14.5,19.2" strokeWidth="1.15" />
            <polyline points="4.6,9.5 7.8,9.6 6.8,6.5" strokeWidth="1.15" />
            <polyline points="19.4,14.5 16.2,14.4 17.2,17.5" strokeWidth="1.15" />
            <polyline points="6.8,17.5 7.8,14.4 4.6,14.5" strokeWidth="1.15" />
            <polyline points="17.2,6.5 16.2,9.6 19.4,9.5" strokeWidth="1.15" />
          </g>

          {/* Star-crystal snowflake with center hexagon */}
          <g id="crystal-flake-b" stroke="currentColor" strokeLinecap="round" fill="none">
            <line x1="12" y1="2.5" x2="12" y2="21.5" strokeWidth="1.3" />
            <line x1="3.8" y1="7.2" x2="20.2" y2="16.8" strokeWidth="1.3" />
            <line x1="3.8" y1="16.8" x2="20.2" y2="7.2" strokeWidth="1.3" />
            <polygon points="12,8.5 15,10.25 15,13.75 12,15.5 9,13.75 9,10.25" strokeWidth="1.1" />
          </g>
        </defs>
      </svg>

      {flakes.map((flake) => (
        <span
          key={flake.id}
          className="winter-snowflake"
          style={{
            left: flake.left,
            width: flake.size,
            height: flake.size,
            opacity: flake.opacity,
            '--sway': flake.sway,
            '--spin-end': flake.spinEnd,
            animationDuration: `${flake.fallDuration}, ${flake.swayDuration}`,
            animationDelay: `${flake.delay}, ${flake.delay}`,
          }}
        >
          <svg
            viewBox="0 0 24 24"
            className="winter-snowflake-svg"
            style={{
              animationDuration: flake.spinDuration,
              animationDelay: flake.delay,
            }}
          >
            <use
              href={
                flake.variant === 0 ? '#crystal-flake-a' : '#crystal-flake-b'
              }
            />
          </svg>
        </span>
      ))}
    </div>
  )
}