import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { CATEGORIES, FREE_SHIPPING, GLAZES } from '@/api/catalog'
import type { GlazeId, Product } from '@/api/types'
import { useProduct, useRelated } from '@/hooks/queries'
import { useCart } from '@/store/cart'
import { useUi } from '@/store/ui'
import { Vessel } from '@/components/Vessel'
import { ErrorNote, QtyStepper, Skeleton } from '@/components/bits'
import { Badge, ProductCard, WishButton } from '@/components/ProductCard'
import { Icon, Stars } from '@/components/Icon'
import { money } from '@/lib/format'

type Tab = 'description' | 'specs' | 'reviews'

export function ProductPage() {
  const { slug = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const { data: p, isPending, isError, error, refetch } = useProduct(slug)
  const related = useRelated(slug)
  const add = useCart((s) => s.add)
  const inBag = useCart((s) => s.lines.filter((l) => l.productId === p?.id).reduce((n, l) => n + l.qty, 0))
  const toast = useUi((s) => s.toast)
  const [qty, setQty] = useState(1)
  const [tab, setTab] = useState<Tab>('description')

  if (isError)
    return (
      <div className="wrap">
        <ErrorNote error={error} retry={() => refetch()} />
      </div>
    )
  if (isPending)
    return (
      <div className="wrap pdp" aria-busy="true">
        <div />
        <div className="pdp-img" />
        <div>
          <Skeleton h={32} w="70%" />
          <Skeleton h={40} w="40%" />
          <Skeleton h={120} />
        </div>
      </div>
    )

  const asked = params.get('glaze') as GlazeId | null
  const glaze = asked && p.glazes.includes(asked) ? asked : p.glazes[0]
  const g = GLAZES[glaze]
  const left = Math.max(0, p.stock - inBag)
  const category = CATEGORIES.find((c) => c.id === p.category)!
  const pickGlaze = (id: GlazeId) => setParams(id === p.glazes[0] ? {} : { glaze: id }, { replace: true })

  const addToCart = () => {
    add(p.id, glaze, Math.min(qty, left))
    toast({ tone: 'ok', text: `${p.name} (${g.name.toLowerCase()}) added to your cart.`, link: { to: '/cart', label: 'View cart' } })
    setQty(1)
  }

  return (
    <>
      <div className="crumb-band">
        <nav className="wrap crumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <Icon name="chevronRight" size={13} />
          <Link to={`/?cat=${p.category}`}>{category.name}</Link>
          <Icon name="chevronRight" size={13} />
          <b aria-current="page">{p.name}</b>
        </nav>
      </div>

      <a className="help-tab" href="mailto:hello@lomen.example">
        Need help? Contact us
      </a>

      <article className="wrap pdp">
        <div className="thumbs" role="group" aria-label="Glaze previews">
          {p.glazes.map((id) => (
            <button key={id} type="button" className="thumb" aria-pressed={id === glaze} aria-label={`Show ${GLAZES[id].name}`} onClick={() => pickGlaze(id)}>
              <Vessel product={p} glaze={id} decorative />
            </button>
          ))}
        </div>

        <div className="pdp-img">
          <Badge product={p} />
          <Vessel key={glaze} product={p} glaze={glaze} className="pdp-vessel" />
        </div>

        <div className="pdp-info">
          <h1>{p.name}</h1>
          <p className="pdp-price">
            <b>{money(p.price)}</b>
            {p.compareAt && <s>{money(p.compareAt)}</s>}
          </p>
          <div className="pdp-rating">
            <Stars value={p.rating} />
            <button type="button" className="link-quiet" onClick={() => setTab('reviews')}>
              {p.reviews} reviews
            </button>
            <span className="teal">
              <Icon name="truck" size={15} /> Free delivery over {money(FREE_SHIPPING)}
            </span>
          </div>
          <p className="pdp-desc">
            {p.description} <span lang="vi">({p.vn})</span>
          </p>

          <ul className="meta">
            <li>
              <Icon name="box" size={15} /> {p.stock === 0 ? 'Sold out' : p.stock <= 5 ? `Only ${p.stock} in stock` : 'In stock'}
            </li>
            <li>
              <Icon name="calendar" size={15} /> Delivered in 2 to 4 days
            </li>
            <li>SKU: {p.sku}</li>
          </ul>
          <p className="meta-size">
            <Icon name="ruler" size={15} /> {p.size}
          </p>

          <fieldset className="colors">
            <legend>Colour</legend>
            <div className="color-row">
              {p.glazes.map((id) => (
                <label key={id} className="color-opt" title={GLAZES[id].name}>
                  <input type="radio" name="glaze" checked={id === glaze} onChange={() => pickGlaze(id)} />
                  <span className="color" style={{ background: GLAZES[id].body }} />
                  <span className="sr-only">{GLAZES[id].name}</span>
                </label>
              ))}
            </div>
            <span className="colors-name">{g.name}</span>
          </fieldset>

          <div className="buy">
            {p.stock === 0 ? (
              <p className="sold-note">Back after the next firing, usually within three weeks.</p>
            ) : (
              <>
                <QtyStepper label="Quantity" value={Math.min(qty, Math.max(1, left))} max={left} onChange={setQty} />
                <button type="button" className="btn btn-dark btn-buy" disabled={left === 0} onClick={addToCart}>
                  {left === 0 ? 'All in your cart' : 'Add to cart'}
                </button>
              </>
            )}
            <WishButton id={p.id} name={p.name} className="square" />
          </div>
        </div>

        <ul className="share" aria-label="Share">
          {(
            [
              ['mail', 'Email', `mailto:?subject=${encodeURIComponent(p.name)}`],
              ['facebook', 'Facebook', '#'],
              ['chat', 'Zalo', '#'],
            ] as const
          ).map(([icon, label, href]) => (
            <li key={label}>
              <a href={href} aria-label={`Share on ${label}`} onClick={(e) => href === '#' && e.preventDefault()}>
                <Icon name={icon} size={16} />
              </a>
            </li>
          ))}
          <li>
            <button
              type="button"
              aria-label="Copy link"
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href)
                toast({ tone: 'ok', text: 'Link copied.' })
              }}
            >
              <Icon name="link" size={16} />
            </button>
          </li>
        </ul>
      </article>

      <section className="wrap details">
        <div className="tabs-v" role="tablist" aria-orientation="vertical">
          {(
            [
              ['description', 'Description'],
              ['specs', 'Specifications'],
              ['reviews', `Reviews (${p.reviews})`],
            ] as [Tab, string][]
          ).map(([id, label]) => (
            <button key={id} type="button" role="tab" id={`tab-${id}`} aria-selected={tab === id} aria-controls="tab-panel" onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </div>
        <div className="tab-panel" id="tab-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
          {tab === 'description' && <Description p={p} />}
          {tab === 'specs' && <Specs p={p} glaze={glaze} />}
          {tab === 'reviews' && <Reviews p={p} />}
        </div>
      </section>

      {related.data && related.data.length > 0 && (
        <section className="wrap related" aria-labelledby="related-h">
          <h2 id="related-h">You may also like</h2>
          <ul className="grid grid-4">
            {related.data.map((r) => (
              <li key={r.id}>
                <ProductCard product={r} glaze={r.glazes[0]} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

function Description({ p }: { p: Product }) {
  return (
    <div className="prose">
      <p>
        {p.description} Each piece is thrown on the wheel and glazed by hand at our kiln in Bát Tràng, so the size and the run of
        the glaze vary a little from the pictures.
      </p>
      <h3>Details</h3>
      <ul>
        <li>Stoneware clay from the Red River delta, fired once to 1,280 °C</li>
        <li>Unglazed foot ring, sanded smooth so it will not scratch the table</li>
        <li>Size: {p.size}</li>
      </ul>
      <h3>Returns</h3>
      <ul>
        <li>Anything that arrives broken is replaced free. Send a photo within 3 days.</li>
        <li>Unused pieces can be returned within 7 days. Return delivery is paid by the buyer.</li>
      </ul>
    </div>
  )
}

function Specs({ p, glaze }: { p: Product; glaze: GlazeId }) {
  const rows: [string, string][] = [
    ['Size', p.size],
    ['Glaze', `${GLAZES[glaze].name} (${GLAZES[glaze].vn})`],
    ['Available glazes', p.glazes.map((g) => GLAZES[g].name).join(', ')],
    ['Material', 'Bát Tràng stoneware'],
    ['Dishwasher', ['indigo', 'cobalt', 'celadon', 'moss'].includes(glaze) ? 'Yes' : 'Hand wash recommended'],
    ['Microwave', 'Yes'],
    ['SKU', p.sku],
  ]
  return (
    <dl className="spec-table">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  )
}

const REVIEW_POOL = [
  ['Lan', 'Heavier than I expected, in a good way. The glaze is even nicer in person.'],
  ['Quang', 'Packed in straw and arrived without a scratch. Ordering the matching cups next.'],
  ['Thảo', 'Colour is a little darker than the picture, which I prefer. Feels very solid.'],
  ['Minh', 'Bought two as gifts. Both were slightly different, which is the point of handmade.'],
  ['Hà', 'Took four days to Đà Nẵng. Lovely piece, small chip on the foot was replaced quickly.'],
]

function Reviews({ p }: { p: Product }) {
  const start = +p.id.slice(2) % REVIEW_POOL.length
  const shown = [0, 1, 2].map((i) => REVIEW_POOL[(start + i) % REVIEW_POOL.length])
  return (
    <div className="reviews">
      <div className="review-score">
        <b>{p.rating.toFixed(1)}</b>
        <Stars value={p.rating} />
        <span className="muted">from {p.reviews} buyers</span>
      </div>
      <ul>
        {shown.map(([who, text], i) => (
          <li key={who}>
            <Stars value={Math.min(5, Math.round(p.rating) + (i === 1 ? 1 : 0))} size={13} />
            <p>{text}</p>
            <small className="muted">{who}, verified buyer</small>
          </li>
        ))}
      </ul>
    </div>
  )
}
