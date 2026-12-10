import { Link, useSearchParams } from 'react-router-dom'
import type { OrderStatus } from '@/api/types'
import { useOrders } from '@/hooks/queries'
import { ErrorNote, Skeleton, StatusPill, STATUS_LABEL } from '@/components/bits'
import { Vessel } from '@/components/Vessel'
import { useQuery } from '@tanstack/react-query'
import { getProductsByIds } from '@/api/client'
import { date, money, plural } from '@/lib/format'

const TABS: (OrderStatus | undefined)[] = [undefined, 'placed', 'packed', 'shipped', 'delivered', 'cancelled']

export function Orders() {
  const [params, setParams] = useSearchParams()
  const status = (params.get('status') as OrderStatus) ?? undefined
  const { data, isPending, isError, error, refetch } = useOrders({ status })
  // product shapes for the thumbnails
  const ids = [...new Set((data ?? []).flatMap((o) => o.items.map((i) => i.productId)))].sort()
  const products = useQuery({ queryKey: ['products-by-id', ids], queryFn: () => getProductsByIds(ids), enabled: ids.length > 0 })
  const shape = (id: string) => products.data?.find((p) => p.id === id)

  return (
    <div className="wrap page">
      <h1 className="page-h">My orders</h1>
      <nav className="tabs" aria-label="Filter orders by status">
        {TABS.map((t) => (
          <button key={t ?? 'all'} type="button" aria-pressed={status === t} onClick={() => setParams(t ? { status: t } : {})}>
            {t ? STATUS_LABEL[t] : 'All'}
          </button>
        ))}
      </nav>

      {isError && <ErrorNote error={error} retry={() => refetch()} />}
      {isPending && <Skeleton h={90} />}
      {data && data.length === 0 && (
        <div className="empty">
          <h2>{status ? `No orders are ${STATUS_LABEL[status].toLowerCase()}.` : 'You have not ordered anything yet.'}</h2>
          <Link to="/" className="btn btn-dark">
            Browse the shop
          </Link>
        </div>
      )}
      {data && data.length > 0 && (
        <ul className="orders">
          {data.map((o) => (
            <li key={o.id}>
              <Link to={`/orders/${o.id}`} className="order-row">
                <span className="order-thumbs" aria-hidden="true">
                  {o.items.slice(0, 3).map((it, i) => {
                    const p = shape(it.productId)
                    return p ? <Vessel key={i} product={p} glaze={it.glaze} decorative /> : <span key={i} className="thumb-ph" />
                  })}
                </span>
                <span className="order-main">
                  <strong>{o.number}</strong>
                  <span className="muted">
                    {date(o.createdAt)}, {plural(o.items.reduce((n, i) => n + i.qty, 0), 'piece')}
                  </span>
                </span>
                <StatusPill status={o.status} />
                <span className="order-total">{money(o.total)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
