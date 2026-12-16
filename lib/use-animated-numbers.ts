// Adapted from momoiicom/animated-funnel-pipeline-private. See components/ui/animated-funnel-pipeline.LICENSE.
"use client"

import * as React from "react"

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3)
}

export function useAnimatedNumberMatrix(
  target: number[][],
  durationMs = 450
): number[][] {
  const targetKey = JSON.stringify(target)
  const [display, setDisplay] = React.useState(target)
  const displayRef = React.useRef(display)

  React.useEffect(() => {
    const from = displayRef.current
    if (JSON.stringify(from) === targetKey) return

    const next = JSON.parse(targetKey) as number[][]
    const resize =
      next.length !== from.length ||
      next.some((row, i) => row.length !== from[i].length)
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const start = performance.now()

    const step = (now: number) => {
      const t =
        resize || !durationMs || reducedMotion.matches
          ? 1
          : Math.min(1, Math.max(0, (now - start) / durationMs))
      const eased = easeOutCubic(t)
      const lerped =
        t === 1
          ? next
          : from.map((row, i) =>
              row.map((v, j) => v + (next[i][j] - v) * eased)
            )
      displayRef.current = lerped
      setDisplay(lerped)
      if (t < 1) frame = requestAnimationFrame(step)
    }

    let frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [targetKey, durationMs])

  if (
    !durationMs ||
    target.length !== display.length ||
    target.some((row, i) => row.length !== display[i].length)
  )
    return target
  return display
}
