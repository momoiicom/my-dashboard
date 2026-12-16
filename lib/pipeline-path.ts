// Adapted from momoiicom/animated-funnel-pipeline-private. See components/ui/animated-funnel-pipeline.LICENSE.
export const PIPELINE_CHART_VIEW = { w: 400, h: 62 } as const

function cubicSmoothH(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  tension = 0.38
): string {
  const dx = x1 - x0
  return `C ${x0 + dx * tension} ${y0} ${x1 - dx * tension} ${y1} ${x1} ${y1}`
}

export function buildOrganicFlowPathFromValues(
  values: number[],
  opts: { viewW: number; viewH: number }
): string {
  const n = values.length
  if (n < 2) {
    return ""
  }

  const { viewW, viewH } = opts
  const centerY = viewH / 2
  const innerX1 = 0
  const innerX2 = viewW
  const colW = (innerX2 - innerX1) / n
  const zeroHalf = viewH * 0.04
  const maxHalf = viewH * 0.46
  const ref = Math.max(...values)

  function halfAtStage(index: number): number {
    return ref > 0 ? maxHalf * (values[index] / ref) : zeroHalf
  }

  const xColLeft = (i: number) => innerX1 + i * colW

  let d = `M ${innerX1} ${centerY - halfAtStage(0)}`
  for (let i = 0; i < n; i++) {
    const x0 = xColLeft(i)
    const x1 = i + 1 < n ? xColLeft(i + 1) : innerX2
    d += ` ${cubicSmoothH(
      x0,
      centerY - halfAtStage(i),
      x1,
      centerY - halfAtStage(Math.min(i + 1, n - 1))
    )}`
  }

  d += ` V ${centerY + halfAtStage(n - 1)}`
  d += ` L ${xColLeft(n - 1)} ${centerY + halfAtStage(n - 1)}`

  for (let i = n - 2; i >= 0; i--) {
    d += ` ${cubicSmoothH(
      xColLeft(i + 1),
      centerY + halfAtStage(i + 1),
      xColLeft(i),
      centerY + halfAtStage(i)
    )}`
  }

  d += " Z"
  return d
}

export type StackedEval = { H: number; h: number[] }

export function evalStackedAtStage(
  streamMatrix: number[][],
  stageIdx: number,
  maxHalf: number,
  zeroHalf: number,
  T_ref: number
): StackedEval {
  let total = 0
  const values: number[] = []

  for (let s = 0; s < streamMatrix.length; s++) {
    const value = Math.max(0, streamMatrix[s][stageIdx] ?? 0)
    values.push(value)
    total += value
  }

  const H = T_ref > 0 ? maxHalf * (total / T_ref) : zeroHalf

  const h = values.map((value) =>
    total > 0 ? H * (value / total) : H / streamMatrix.length
  )

  return { H, h }
}

function yBandTop(
  streamMatrix: number[][],
  streamIndex: number,
  stageIdx: number,
  centerY: number,
  maxHalf: number,
  zeroHalf: number,
  T_ref: number
): number {
  const { H, h } = evalStackedAtStage(
    streamMatrix,
    stageIdx,
    maxHalf,
    zeroHalf,
    T_ref
  )
  let sum = 0
  for (let i = 0; i < streamIndex; i++) {
    sum += h[i] ?? 0
  }
  return centerY - H + sum * 2
}

function yBandBottom(
  streamMatrix: number[][],
  streamIndex: number,
  stageIdx: number,
  centerY: number,
  maxHalf: number,
  zeroHalf: number,
  T_ref: number
): number {
  const { H, h } = evalStackedAtStage(
    streamMatrix,
    stageIdx,
    maxHalf,
    zeroHalf,
    T_ref
  )
  let sum = 0
  for (let i = 0; i <= streamIndex; i++) {
    sum += h[i] ?? 0
  }
  return centerY - H + sum * 2
}

export function buildStackedStreamPathsFromMatrix(
  streamMatrix: number[][],
  opts: { viewW: number; viewH: number }
): string[] {
  const streamCount = streamMatrix.length
  const stageCount = streamMatrix[0]?.length ?? 0

  if (streamCount < 1 || stageCount < 2) {
    return []
  }

  if (streamCount === 1) {
    return [buildOrganicFlowPathFromValues(streamMatrix[0]!, opts)]
  }

  const { viewW, viewH } = opts
  const centerY = viewH / 2
  const innerX1 = 0
  const innerX2 = viewW
  const colW = (innerX2 - innerX1) / stageCount
  const zeroHalf = viewH * 0.04
  const maxHalf = viewH * 0.46

  const T_ref = Math.max(
    ...streamMatrix[0].map((_, stage) =>
      streamMatrix.reduce((sum, values) => sum + values[stage], 0)
    )
  )

  const xColLeft = (i: number) => innerX1 + i * colW
  const stageRight = (i: number) => Math.min(i + 1, stageCount - 1)

  const paths: string[] = []
  for (let streamIndex = 0; streamIndex < streamCount; streamIndex++) {
    let d = `M ${innerX1} ${yBandTop(
      streamMatrix,
      streamIndex,
      0,
      centerY,
      maxHalf,
      zeroHalf,
      T_ref
    )}`

    for (let stageIdx = 0; stageIdx < stageCount; stageIdx++) {
      const x0 = xColLeft(stageIdx)
      const x1 = stageIdx + 1 < stageCount ? xColLeft(stageIdx + 1) : innerX2
      d += ` ${cubicSmoothH(
        x0,
        yBandTop(
          streamMatrix,
          streamIndex,
          stageIdx,
          centerY,
          maxHalf,
          zeroHalf,
          T_ref
        ),
        x1,
        yBandTop(
          streamMatrix,
          streamIndex,
          stageRight(stageIdx),
          centerY,
          maxHalf,
          zeroHalf,
          T_ref
        )
      )}`
    }

    const yBottomRight = yBandBottom(
      streamMatrix,
      streamIndex,
      stageCount - 1,
      centerY,
      maxHalf,
      zeroHalf,
      T_ref
    )
    d += ` V ${yBottomRight}`
    d += ` L ${xColLeft(stageCount - 1)} ${yBottomRight}`

    for (let stageIdx = stageCount - 2; stageIdx >= 0; stageIdx--) {
      d += ` ${cubicSmoothH(
        xColLeft(stageIdx + 1),
        yBandBottom(
          streamMatrix,
          streamIndex,
          stageRight(stageIdx),
          centerY,
          maxHalf,
          zeroHalf,
          T_ref
        ),
        xColLeft(stageIdx),
        yBandBottom(
          streamMatrix,
          streamIndex,
          stageIdx,
          centerY,
          maxHalf,
          zeroHalf,
          T_ref
        )
      )}`
    }

    d += ` L ${innerX1} ${yBandTop(
      streamMatrix,
      streamIndex,
      0,
      centerY,
      maxHalf,
      zeroHalf,
      T_ref
    )}`
    d += " Z"
    paths.push(d)
  }

  return paths
}
