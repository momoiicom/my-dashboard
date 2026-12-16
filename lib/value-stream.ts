// Adapted from momoiicom/animated-funnel-pipeline-private. See components/ui/animated-funnel-pipeline.LICENSE.
export type ValueStream = {
  name: string
  value: number[]
  hexcolor?: string
}

export type StreamMetrics = {
  stepPercents: number[]
  overallPercent: number
}

export function stepConversionPercents(values: number[]): number[] {
  const out: number[] = []
  for (let i = 0; i < values.length - 1; i++) {
    const a = values[i]
    const b = values[i + 1]
    out.push(a === 0 ? 0 : (b / a) * 100)
  }
  return out
}

export function overallConversionPercent(values: number[]): number {
  if (values.length < 2) {
    return 0
  }

  const first = values[0]
  const last = values[values.length - 1]
  return first === 0 ? 0 : (last / first) * 100
}

export function aggregateValuesByStage(streams: ValueStream[]): number[] {
  if (streams.length === 0) {
    return []
  }

  const length = streams[0].value.length
  const totals = new Array<number>(length).fill(0)

  for (const stream of streams) {
    for (let i = 0; i < length; i++) {
      totals[i] += stream.value[i] ?? 0
    }
  }

  return totals
}

export function metricsForStream(stream: ValueStream): StreamMetrics {
  return {
    stepPercents: stepConversionPercents(stream.value),
    overallPercent: overallConversionPercent(stream.value),
  }
}
