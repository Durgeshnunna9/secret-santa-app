import { useMemo } from 'react'

export default function SnowfallOverlay({ count = 42 }) {
  const flakes = useMemo(() => {
    return Array.from({ length: count }, (_, i) => {
      const seed = (i * 9301 + 49297) % 233280
      const r1 = seed / 233280
      const r2 = ((seed * 7) % 233280) / 233280
      const r3 = ((seed * 13) % 233280) / 233280

      const size = 6 + r1 * 9
      return {
        id: i,
        left: `${(r2 * 100).toFixed(2)}%`,
        width: `${size.toFixed(1)}px`,
        height: `${size.toFixed(1)}px`,
        opacity: (0.35 + r3 * 0.55).toFixed(2),
        fallDuration: `${(8 + r1 * 10).toFixed(2)}s`,
        swayDuration: `${(3 + r2 * 3.5).toFixed(2)}s`,
        delay: `-${(r3 * 12).toFixed(2)}s`,
        sway: `${((r1 - 0.5) * 44).toFixed(0)}px`,
      }
    })
  }, [count])

  return (
    <div className="winter-snow-layer" aria-hidden="true">
      {flakes.map((flake) => (
        <span
          key={flake.id}
          className="winter-snowflake"
          style={{
            left: flake.left,
            width: flake.width,
            height: flake.height,
            opacity: flake.opacity,
            '--sway': flake.sway,
            animationDuration: `${flake.fallDuration}, ${flake.swayDuration}`,
            animationDelay: `${flake.delay}, ${flake.delay}`,
          }}
        />
      ))}
    </div>
  )
}