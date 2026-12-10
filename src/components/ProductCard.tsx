import { Link } from 'react-router-dom'
import type { GlazeId, Product } from '@/api/types'
import { useWishlist } from '@/store/wishlist'
import { useUi } from '@/store/ui'
import { money } from '@/lib/format'
import { Vessel } from './Vessel'
import { Icon } from './Icon'

const NEW_DAYS = 21
export const isNew = (p: Product) => Date.now() - Date.parse(p.createdAt) < NEW_DAYS * 86_400_000
export const percentOff = (p: Product) => (p.compareAt ? Math.round((1 - p.price / p.compareAt) * 100) : 0)

export function Badge({ product: p }: { product: Product }) {
  if (p.compareAt) return <span className="badge-off">-{percentOff(p)}%</span>
  if (isNew(p)) return <span className="badge-new">New</span>
  return null
}

export function WishButton({ id, name, className = '' }: { id: string; name: string; className?: string }) {
  const on = useWishlist((s) => s.ids.includes(id))
  const toggle = useWishlist((s) => s.toggle)
  const toast = useUi((s) => s.toast)
  return (
    <button
      type="button"
      className={`wish ${on ? 'is-on' : ''} ${className}`}
      aria-pressed={on}
      aria-label={on ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`}
      onClick={(e) => {
        e.preventDefault()
        const added = toggle(id)
        toast({ tone: 'ok', text: added ? `${name} saved to your wishlist.` : `${name} removed from your wishlist.`, link: added ? { to: '/wishlist', label: 'View' } : undefined })
      }}
    >
      <Icon name="heart" size={18} fill={on} />
    </button>
  )
}

export function ProductCard({ product: p, glaze }: { product: Product; glaze: GlazeId }) {
  const href = `/p/${p.slug}${glaze !== p.glazes[0] ? `?glaze=${glaze}` : ''}`
  return (
    <article className={`card ${p.stock === 0 ? 'is-out' : ''}`}>
      <Link to={href} className="card-img" tabIndex={-1} aria-hidden="true">
        <Vessel product={p} glaze={glaze} decorative className="card-vessel" />
      </Link>
      <Badge product={p} />
      <WishButton id={p.id} name={p.name} className="card-wish" />
      {p.stock === 0 && <span className="card-out">Sold out</span>}
      <h3>
        <Link to={href}>{p.name}</Link>
      </h3>
      <p className="price">
        <b>{money(p.price)}</b>
        {p.compareAt && <s>{money(p.compareAt)}</s>}
      </p>
      {p.stock > 0 && p.stock <= 5 ? <p className="card-note card-low">Only {p.stock} left</p> : p.price >= 500_000 ? <p className="card-note"><Icon name="truck" size={14} /> Free delivery with one more piece</p> : null}
    </article>
  )
}
