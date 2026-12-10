import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { GLAZES } from '@/api/catalog'
import type { OrderStatus } from '@/api/types'
import { useOrder, useSetOrderStatus } from '@/hooks/queries'
import { useUi } from '@/store/ui'
import { ErrorNote, Skeleton, StatusPill, STATUS_LABEL } from '@/components/bits'
import { Totals } from '@/components/Summary'
import { dateTime, money } from '@/lib/format'

const FLOW: OrderStatus[] = ['placed', 'packed', 'shipped', 'delivered']
const STEP_COPY: Record<OrderStatus, string> = {
  placed: 'We have your order.',
  packed: 'Wrapped in rice straw and boxed.',
  shipped: 'With the courier.',
  delivered: 'Signed for at the door.',
  cancelled: 'Cancelled. Nothing will be sent.',
}

export function OrderDetail() {
  const { id = '' } = useParams()
  const [params] = useSearchParams()
  const { data: o, isPending, isError, error } = useOrder(id)
  const setStatus = useSetOrderStatus()
  const toast = useUi((s) => s.toast)
  const [confirming, setConfirming] = useState(false)

  if (isError) return <ErrorNote error={error} />
  if (isPending) return <Skeleton h={300} />

  const reached = (s: OrderStatus) => o.history.find((h) => h.status === s)
  const steps: OrderStatus[] = o.status === 'cancelled' ? ['placed', 'cancelled'] : FLOW

  return (
    <div className="wrap page">
      {params.get('placed') && (
        <div className="placed" role="status">
          <h1>Thank you. Order {o.number} is placed.</h1>
          <p>
            A receipt is on its way to {o.contact.email}.{' '}
            {o.payment === 'transfer' ? 'Transfer details are in that email. We pack once the payment clears.' : o.payment === 'card' ? 'Your card payment went through.' : 'Pay the courier in cash when it arrives.'}
          </p>
        </div>
      )}
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link to="/orders">My orders</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{o.number}</span>
      </nav>
      <div className="order-head">
        {params.get('placed') ? <h2 className="page-h">{o.number}</h2> : <h1 className="page-h">{o.number}</h1>}
        <StatusPill status={o.status} />
      </div>

      <div className="split">
        <div>
          <ol className="timeline" aria-label="Order progress">
            {steps.map((s) => {
              const h = reached(s)
              const current = o.status === s
              return (
                <li key={s} className={`${h ? 'is-done' : ''} ${current ? 'is-current' : ''} ${s === 'cancelled' ? 'is-cancel' : ''}`} aria-current={current ? 'step' : undefined}>
                  <strong>{STATUS_LABEL[s]}</strong>
                  <span>{h ? (<>{STEP_COPY[s]} <time dateTime={h.at}>{dateTime(h.at)}</time></>) : 'Not yet'}</span>
                </li>
              )
            })}
          </ol>

          <h2 className="sub-h">Items</h2>
          <ul className="item-table">
            {o.items.map((it, i) => (
              <li key={i}>
                <span>
                  {it.name}
                  <small>{GLAZES[it.glaze].name}</small>
                </span>
                <span className="muted">
                  {it.qty} × {money(it.price)}
                </span>
                <span>{money(it.price * it.qty)}</span>
              </li>
            ))}
          </ul>

          {o.status === 'placed' && (
            <div className="cancel">
              {confirming ? (
                <>
                  <p>Cancel {o.number}? The pieces go back on the shelf for other customers.</p>
                  <button
                    type="button"
                    className="btn btn-danger"
                    disabled={setStatus.isPending}
                    onClick={() =>
                      setStatus.mutate(
                        { id: o.id, status: 'cancelled' },
                        {
                          onSuccess: () => toast({ tone: 'ok', text: `Order ${o.number} cancelled.` }),
                          onError: (e) => toast({ tone: 'error', text: e.message }),
                          onSettled: () => setConfirming(false),
                        },
                      )
                    }
                  >
                    {setStatus.isPending ? 'Cancelling…' : 'Cancel order'}
                  </button>
                  <button type="button" className="btn btn-outline" onClick={() => setConfirming(false)}>
                    Keep order
                  </button>
                </>
              ) : (
                <button type="button" className="link-btn" onClick={() => setConfirming(true)}>
                  Cancel this order
                </button>
              )}
            </div>
          )}
        </div>

        <aside className="summary">
          <h2>Delivery</h2>
          <address>
            {o.contact.name}
            <br />
            {o.address.street}, {o.address.district}
            <br />
            {o.address.city}
            <br />
            {o.contact.phone}
          </address>
          {o.note && <p className="muted">Note: {o.note}</p>}
          <p>
            {o.shipping === 'express' ? 'Express delivery' : 'Standard delivery'}, {o.payment === 'cod' ? 'cash on delivery' : o.payment === 'card' ? 'paid by card' : 'bank transfer'}
          </p>
          <Totals subtotal={o.subtotal} fee={o.shippingFee} discount={o.discount} coupon={o.coupon} />
        </aside>
      </div>
    </div>
  )
}
