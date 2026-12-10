import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getProductsByIds } from '@/api/client'
import { useWishlist } from '@/store/wishlist'
import { ProductCard } from '@/components/ProductCard'
import { Skeleton } from '@/components/bits'

export function Wishlist() {
  const ids = useWishlist((s) => s.ids)
  const q = useQuery({ queryKey: ['products-by-id', [...ids].sort()], queryFn: () => getProductsByIds(ids), enabled: ids.length > 0 })

  return (
    <div className="wrap page">
      <h1 className="page-h">
        Wishlist {ids.length > 0 && <span className="count-pill">{ids.length}</span>}
      </h1>
      {ids.length === 0 ? (
        <div className="empty">
          <h2>Nothing saved yet.</h2>
          <p>Tap the heart on any piece to keep it here for later.</p>
          <Link to="/" className="btn btn-dark">
            Browse the catalogue
          </Link>
        </div>
      ) : q.isPending ? (
        <Skeleton h={260} />
      ) : (
        <ul className="grid grid-4">
          {(q.data ?? []).map((p) => (
            <li key={p.id}>
              <ProductCard product={p} glaze={p.glazes[0]} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
