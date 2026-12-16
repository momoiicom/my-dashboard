// Adapted from momoiicom/animated-funnel-pipeline-private. See components/ui/animated-funnel-pipeline.LICENSE.
"use client"

import * as React from "react"

import { createPortal } from "react-dom"
import { cn } from "cn"

import {
  buildStackedStreamPathsFromMatrix,
  PIPELINE_CHART_VIEW,
} from "@/lib/pipeline-path"
import { useAnimatedNumberMatrix } from "@/lib/use-animated-numbers"
import {
  aggregateValuesByStage,
  metricsForStream,
  overallConversionPercent,
  stepConversionPercents,
  type ValueStream,
} from "@/lib/value-stream"

import { TrendChip } from "./trend-chip"

const CHART_VIEW = PIPELINE_CHART_VIEW

const percentFormatter = new Intl.NumberFormat("en-US", {
  style: "percent",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

const numberFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
  minimumFractionDigits: 0,
})

function conversionPillLeftPercent(index: number, stageCount: number): number {
  return ((index + 1) / stageCount) * 100
}

function streamFill(stream: ValueStream, index: number): string {
  if (stream.hexcolor) {
    return stream.hexcolor
  }

  return `var(--chart-${(index % 5) + 1})`
}

export type AnimatedFunnelPipelineProps = {
  title?: string
  rangeLabel: string
  stageLabels: string[]
  /** Stream order is render order: top-to-bottom for multi-stream stacks. */
  streams: ValueStream[]
  showColumnBands?: boolean
  conversionPillPosition?: "center" | "bottom"
  overallTrendPercent?: number
  /** Set to `0` to disable animation when stream values change. */
  valueTransitionMs?: number
  className?: string
}

const AnimatedFunnelPipeline = React.forwardRef<
  HTMLElement,
  AnimatedFunnelPipelineProps
>(function AnimatedFunnelPipeline(
  {
    title = "Animated funnel pipeline",
    rangeLabel,
    stageLabels,
    streams,
    showColumnBands = true,
    conversionPillPosition = "bottom",
    overallTrendPercent,
    valueTransitionMs,
    className,
  },
  ref
) {
  const baseId = React.useId().replace(/:/g, "")
  const filterId = `mp-vs-shadow-${baseId}`
  const [hover, setHover] = React.useState<{
    index: number
    x: number
    y: number
  } | null>(null)
  const animatedStreamValues = useAnimatedNumberMatrix(
    streams.map((stream) => stream.value),
    valueTransitionMs
  )

  function hoverHandlers(index: number) {
    const show = (event: React.PointerEvent) =>
      setHover({ index, x: event.clientX, y: event.clientY })
    return {
      onPointerEnter: show,
      onPointerMove: show,
      onPointerLeave: () => setHover(null),
      onPointerCancel: () => setHover(null),
    }
  }

  const displayStreams = streams.map((stream, index) => ({
    ...stream,
    value: animatedStreamValues[index] ?? stream.value,
  }))
  const aggregate = aggregateValuesByStage(displayStreams)
  const aggregateSteps = stepConversionPercents(aggregate)
  const aggregateOverall = overallConversionPercent(aggregate)
  const flowSummary = stageLabels
    .map(
      (label, index) =>
        `${label} ${numberFormatter.format(aggregate[index] ?? 0)}`
    )
    .join(", ")

  const pillClass = cn(
    "pointer-events-none absolute -translate-x-1/2 rounded-full border px-1.5 py-0.5 text-xs font-medium tabular-nums shadow-sm backdrop-blur-[2px] @xl:px-2 @xl:py-1",
    conversionPillPosition === "center"
      ? "top-1/2 z-10 -translate-y-1/2 border-border/70 bg-card/90 text-foreground"
      : "bottom-0 border-border/60 bg-muted/90 text-muted-foreground"
  )

  const multi = streams.length > 1
  const tipStream = hover && displayStreams[hover.index]
  const tipMetrics = tipStream && metricsForStream(tipStream)
  const pills = aggregateSteps.map((conversion, index) => (
    <span
      key={index}
      className={pillClass}
      style={{
        left: `${conversionPillLeftPercent(index, stageLabels.length)}%`,
      }}
    >
      {percentFormatter.format(conversion / 100)}
    </span>
  ))
  const valueMatrix = displayStreams.map((stream) => stream.value)
  const paths = buildStackedStreamPathsFromMatrix(valueMatrix, {
    viewW: CHART_VIEW.w,
    viewH: CHART_VIEW.h,
  })

  return (
    <section
      ref={ref}
      data-slot="animated-funnel-pipeline"
      role="region"
      aria-label={title}
      className={cn(
        "@container overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-sm",
        className
      )}
    >
      <div className="border-b border-border px-3 py-1.5 @xl:py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
            {title}
          </h2>
          <p className="text-sm text-muted-foreground">{rangeLabel}</p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div style={{ minWidth: `${stageLabels.length * 4.375}rem` }}>
          <div
            className="grid divide-x divide-border"
            style={{
              gridTemplateColumns: `repeat(${stageLabels.length}, minmax(0, 1fr))`,
            }}
          >
            {stageLabels.map((label, index) => (
              <div
                key={index}
                className="@container/stage flex min-w-0 flex-col items-center gap-0.5 px-1 py-2 @xl:gap-1.5 @xl:py-5"
              >
                <span className="flex items-center text-center text-xs text-muted-foreground @max-[6rem]/stage:min-h-[2lh]">
                  {label}
                </span>
                <span className="text-center text-xl font-semibold tracking-tight tabular-nums @xl:text-2xl">
                  {numberFormatter.format(aggregate[index] ?? 0)}
                </span>
                {multi ? (
                  <span className="text-center text-[0.6875rem] leading-tight text-muted-foreground">
                    {displayStreams.map((stream, streamIndex) => (
                      <span
                        key={streamIndex}
                        className="flex items-center justify-center gap-1 tabular-nums"
                      >
                        <span
                          className="size-1.5 shrink-0 rounded-full @min-[8rem]/stage:hidden"
                          style={{
                            backgroundColor: streamFill(stream, streamIndex),
                          }}
                          aria-hidden
                        />
                        <span className="@max-[8rem]/stage:sr-only">
                          {stream.name}:
                        </span>{" "}
                        {numberFormatter.format(stream.value[index] ?? 0)}
                      </span>
                    ))}
                  </span>
                ) : null}
              </div>
            ))}
          </div>

          <div className="relative w-full pb-1.5 @xl:pt-2 @xl:pb-3">
            <div
              className="relative min-h-14 w-full"
              style={{ aspectRatio: `${CHART_VIEW.w} / ${CHART_VIEW.h}` }}
            >
              {showColumnBands ? (
                <div
                  className="pointer-events-none absolute inset-0 z-0 flex rounded-lg"
                  aria-hidden
                >
                  {stageLabels.map((_, index) => (
                    <div
                      key={index}
                      className={cn(
                        "min-h-0 flex-1",
                        index % 2 === 0 ? "bg-muted/25" : "bg-transparent"
                      )}
                    />
                  ))}
                </div>
              ) : null}

              <svg
                className="absolute inset-0 z-[1] block h-full w-full"
                viewBox={`0 0 ${CHART_VIEW.w} ${CHART_VIEW.h}`}
                preserveAspectRatio="none"
                role="img"
                aria-label={`Pipeline flow. Stages: ${flowSummary}. Overall conversion ${percentFormatter.format(aggregateOverall / 100)}.`}
              >
                <defs>
                  <filter
                    id={filterId}
                    x="-8%"
                    y="-20%"
                    width="116%"
                    height="140%"
                  >
                    <feDropShadow
                      dx="0"
                      dy="1"
                      stdDeviation="1.5"
                      floodOpacity="0.12"
                    />
                  </filter>
                </defs>

                {displayStreams.map((stream, index) => {
                  const isHover = hover?.index === index
                  const opacity = multi ? (isHover ? 0.95 : 0.88) : 1

                  return (
                    <path
                      key={index}
                      d={paths[index]}
                      fill={streamFill(stream, index)}
                      fillOpacity={opacity}
                      filter={`url(#${filterId})`}
                      className="cursor-crosshair motion-safe:transition-[fill-opacity] motion-safe:duration-150"
                      {...hoverHandlers(index)}
                    />
                  )
                })}
              </svg>

              {conversionPillPosition === "center" && pills}
            </div>

            {multi ? (
              <ul
                className="mt-1.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 px-1 @xl:mt-3"
                aria-label="Stream legend"
              >
                {displayStreams.map((stream, index) => (
                  <li
                    key={index}
                    className="flex cursor-default items-center gap-2 text-xs"
                    {...hoverHandlers(index)}
                  >
                    <span
                      className="size-2.5 shrink-0 rounded-sm shadow-sm ring-1 ring-border/60"
                      style={{ backgroundColor: streamFill(stream, index) }}
                      aria-hidden
                    />
                    <span className="text-muted-foreground">{stream.name}</span>
                  </li>
                ))}
              </ul>
            ) : null}

            {conversionPillPosition === "bottom" && (
              <div className="pointer-events-none relative mt-1 min-h-6 @xl:mt-2 @xl:min-h-7">
                {pills}
              </div>
            )}
          </div>
        </div>
      </div>

      <footer className="flex flex-wrap items-center justify-center gap-2 border-t border-border px-3 py-1.5 @xl:py-3">
        <span className="text-xs text-muted-foreground">
          Overall conversion rate
        </span>
        <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground tabular-nums">
          {percentFormatter.format(aggregateOverall / 100)}
        </span>
        {overallTrendPercent !== undefined ? (
          <TrendChip value={overallTrendPercent} />
        ) : null}
      </footer>

      {tipStream &&
        tipMetrics &&
        hover &&
        createPortal(
          <div
            className="pointer-events-none fixed z-[60] max-h-[calc(100dvh-1rem)] w-max max-w-[min(20rem,100vw-1rem)] overflow-hidden rounded-lg border border-border bg-popover px-3 py-2 text-xs wrap-anywhere text-popover-foreground shadow-md"
            ref={(tip) => {
              if (!tip) return
              const left = hover.x + 12
              const top = hover.y + 12
              tip.style.left = `${Math.max(8, Math.min(left, window.innerWidth - tip.offsetWidth - 8))}px`
              tip.style.top = `${Math.max(8, top + tip.offsetHeight > window.innerHeight - 8 ? hover.y - tip.offsetHeight - 12 : top)}px`
            }}
            role="tooltip"
          >
            <p className="font-medium">{tipStream.name}</p>
            <ul className="mt-1 space-y-0.5 text-muted-foreground">
              {tipMetrics.stepPercents.map((percent, index) => (
                <li key={index}>
                  {stageLabels[index]} → {stageLabels[index + 1]}:{" "}
                  {percentFormatter.format(percent / 100)}
                </li>
              ))}
              <li className="font-medium text-foreground">
                Overall:{" "}
                {percentFormatter.format(tipMetrics.overallPercent / 100)}
              </li>
            </ul>
          </div>,
          document.body
        )}
    </section>
  )
})

AnimatedFunnelPipeline.displayName = "AnimatedFunnelPipeline"

export { AnimatedFunnelPipeline }
