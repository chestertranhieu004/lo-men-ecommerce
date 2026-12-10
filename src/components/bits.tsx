import { GLAZES } from '@/api/catalog'
import type { GlazeId, OrderStatus } from '@/api/types'

export function QtyStepper({
  value,
  max,
  onChange,
  label,
  min = 1,
}: {
  value: number
  max: number
  onChange: (n: number) => void
  label: string
  min?: number
}) {
  return (
    <div className="qty" role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="One fewer">
        −
      </button>
      <output aria-live="polite">{value}</output>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="One more">
        +
      </button>
    </div>
  )
}

export function GlazeDot({ glaze }: { glaze: GlazeId }) {
  return <span className="glaze-dot" style={{ background: GLAZES[glaze].body }} aria-hidden="true" />
}

export const STATUS_LABEL: Record<OrderStatus, string> = {
  placed: 'Placed',
  packed: 'Packed',
  shipped: 'On the way',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

export function StatusPill({ status }: { status: OrderStatus }) {
  return <span className={`pill pill-${status}`}>{STATUS_LABEL[status]}</span>
}

export function Skeleton({ h = 16, w = '100%' }: { h?: number; w?: number | string }) {
  return <span className="skel" style={{ height: h, width: w }} aria-hidden="true" />
}

export function ErrorNote({ error, retry }: { error: unknown; retry?: () => void }) {
  return (
    <div className="note note-bad" role="alert">
      <p>{error instanceof Error ? error.message : 'The shop could not be reached.'}</p>
      {retry && (
        <button type="button" className="btn btn-outline" onClick={retry}>
          Try again
        </button>
      )}
    </div>
  )
}
