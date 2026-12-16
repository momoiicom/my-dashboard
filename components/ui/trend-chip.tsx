// Adapted from momoiicom/animated-funnel-pipeline-private. See components/ui/animated-funnel-pipeline.LICENSE.
import { ArrowDown, ArrowUp, Minus } from "lucide-react"
import { cn } from "cn"

const percentFormatter = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 2,
})

export function TrendChip({ value }: { value: number }) {
  const Icon = value > 0 ? ArrowUp : value < 0 ? ArrowDown : Minus
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-xs font-medium tabular-nums",
        value > 0 && "bg-chart-2/10 text-chart-2",
        value < 0 && "bg-chart-5/10 text-chart-5",
        value === 0 && "bg-muted text-muted-foreground"
      )}
    >
      <Icon className="size-3" aria-hidden />
      <span className="sr-only">
        {value > 0 ? "Up " : value < 0 ? "Down " : "Unchanged "}
      </span>
      {percentFormatter.format(Math.abs(value) / 100)}
    </span>
  )
}
