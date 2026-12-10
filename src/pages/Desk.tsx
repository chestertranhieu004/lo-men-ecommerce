import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { NEXT_STATUS } from '@/api/client'
import type { OrderStatus } from '@/api/types'
import { useOrders, useProducts, useSetOrderStatus } from '@/hooks/queries'
import { useDebounced } from '@/hooks/useDebounced'
import { useUi } from '@/store/ui'
import { ErrorNote, Skeleton, StatusPill, STATUS_LABEL } from '@/components/bits'
import { dateTime, money } from '@/lib/format'

const ACTION: Partial<Record<OrderStatus, string>> = { placed: 'Mark packed', packed: 'Hand to courier', shipped: 'Mark delivered' }
const DONE: Partial<Record<OrderStatus, string>> = { packed: 'packed', shipped: 'handed to the courier', delivered: 'delivered' }

/** The kiln's own view: every customer's orders, moved along one step at a time. */
export function Desk() {
  const [params, setParams] = useSearchParams()
  const status = (params.get('status') as OrderStatus) ?? undefined
  const [q, setQ] = useState('')
  const dq = useDebounced(q)
  const { data, isPending, isError, error, refetch } = useOrders({ status, q: dq })
  const all = useOrders({})
  const stock = useProducts({ pageSize: 100 })
  const setStatus = useSetOrderStatus()
  const toast = useUi((s) => s.toast)

  const counts = (all.data ?? []).reduce<Partial<Record<OrderStatus, number>>>((m, o) => ({ ...m, [o.status]: (m[o.status] ?? 0) + 1 }), {})
  const low = (stock.data?.data ?? []).filter((p) => p.stock <= 5).sort((a, b) => a.stock - b.stock)

  return (
    <div className="wrap page">
      <h1 className="page-h">Shop desk</h1>
      <p className="lede">Orders from every customer. Move each one along as it is packed and collected.</p>

      <div className="desk">
        <section aria-labelledby="desk-orders">
          <h2 id="desk-orders" className="sr-only">
            Orders
          </h2>
          <div className="desk-tools">
            <nav className="tabs" aria-label="Filter by status">
              {([undefined, 'placed', 'packed', 'shipped', 'delivered', 'cancelled'] as (OrderStatus | undefined)[]).map((t) => (
                <button key={t ?? 'all'} type="button" aria-pressed={status === t} onClick={() => setParams(t ? { status: t } : {})}>
                  {t ? STATUS_LABEL[t] : 'All'}
                  {t && counts[t] ? <span className="tab-n">{counts[t]}</span> : null}
                </button>
              ))}
            </nav>
            <label className="desk-search">
              <span className="sr-only">Search orders</span>
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order number, name or phone" />
            </label>
          </div>

          {isError && <ErrorNote error={error} retry={() => refetch()} />}
          {isPending && <Skeleton h={200} />}
          {data && (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th scope="col">Order</th>
                    <th scope="col">Customer</th>
                    <th scope="col">Placed</th>
                    <th scope="col" className="num">
                      Total
                    </th>
                    <th scope="col">Status</th>
                    <th scope="col">
                      <span className="sr-only">Next step</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.length === 0 && (
                    <tr>
                      <td colSpan={6} className="muted">
                        No orders match. Clear the search or pick another status.
                      </td>
                    </tr>
                  )}
                  {data.map((o) => {
                    const next = NEXT_STATUS[o.status]
                    return (
                      <tr key={o.id}>
                        <td>
                          <Link to={`/orders/${o.id}`}>{o.number}</Link>
                        </td>
                        <td>
                          {o.contact.name}
                          <small className="muted block">{o.address.city}</small>
                        </td>
                        <td>{dateTime(o.createdAt)}</td>
                        <td className="num">{money(o.total)}</td>
                        <td>
                          <StatusPill status={o.status} />
                        </td>
                        <td className="act">
                          {next && (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              disabled={setStatus.isPending && setStatus.variables?.id === o.id}
                              onClick={() =>
                                setStatus.mutate(
                                  { id: o.id, status: next },
                                  {
                                    onSuccess: () => toast({ tone: 'ok', text: `${o.number} ${DONE[next]}.` }),
                                    onError: (e) => toast({ tone: 'error', text: e.message }),
                                  },
                                )
                              }
                            >
                              {ACTION[o.status]}
                            </button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <aside className="summary" aria-labelledby="low-h">
          <h2 id="low-h">Running low</h2>
          {low.length === 0 ? (
            <p className="muted">Every piece has more than five in stock.</p>
          ) : (
            <ul className="low">
              {low.map((p) => (
                <li key={p.id}>
                  <Link to={`/p/${p.slug}`}>{p.name}</Link>
                  <span className={p.stock === 0 ? 'stock stock-out' : 'stock'}>{p.stock === 0 ? 'Sold out' : `${p.stock} left`}</span>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </div>
  )
}
