import { Link, useNavigate } from 'react-router-dom'
import { GLAZES } from '@/api/catalog'
import { shippingFee } from '@/api/client'
import { useCartDetails } from '@/hooks/queries'
import { useCart } from '@/store/cart'
import { Vessel } from '@/components/Vessel'
import { QtyStepper, Skeleton } from '@/components/bits'
import { CouponBox, FreeShippingMeter, PayMarks, Totals, useAppliedCoupon } from '@/components/Summary'
import { Icon } from '@/components/Icon'
import { money } from '@/lib/format'

export function Cart() {
  const { rows, subtotal, isLoading, lines } = useCartDetails()
  const setQty = useCart((s) => s.setQty)
  const remove = useCart((s) => s.remove)
  const { coupon, discount } = useAppliedCoupon(subtotal)
  const navigate = useNavigate()
  const count = lines.reduce((n, l) => n + l.qty, 0)

  if (!lines.length)
    return (
      <div className="wrap empty empty-page">
        <h1>Your cart is empty.</h1>
        <p>Pieces you add stay here, even if you close the tab.</p>
        <Link to="/" className="btn btn-dark">
          Browse the catalogue
        </Link>
      </div>
    )

  const heldElsewhere = (productId: string, glaze: string) =>
    lines.filter((l) => l.productId === productId && l.glaze !== glaze).reduce((n, l) => n + l.qty, 0)
  const problems = rows.filter((r) => r.qty + heldElsewhere(r.productId, r.glaze) > r.product.stock)

  return (
    <div className="wrap page">
      <h1 className="page-h">
        Shopping cart <span className="count-pill">{count}</span>
      </h1>
      <div className="split">
        <section>
          {problems.length > 0 && (
            <div className="note note-bad" role="alert">
              <p>
                {problems.map((r) => r.product.name).join(', ')} {problems.length === 1 ? 'has' : 'have'} less stock than you asked for. Lower the
                quantity to check out.
              </p>
            </div>
          )}
          <div className="cart-table">
            <div className="cart-head" aria-hidden="true">
              <span>Products</span>
              <span>Quantity</span>
              <span>Total</span>
            </div>
            <ul>
              {isLoading && (
                <li className="cart-row">
                  <Skeleton h={80} />
                </li>
              )}
              {rows.map((r) => {
                const max = Math.max(0, r.product.stock - heldElsewhere(r.productId, r.glaze))
                return (
                  <li key={`${r.productId}-${r.glaze}`} className="cart-row">
                    <button type="button" className="icon-btn cart-x" aria-label={`Remove ${r.product.name}`} onClick={() => remove(r.productId, r.glaze)}>
                      <Icon name="x" size={18} />
                    </button>
                    <Link to={`/p/${r.product.slug}?glaze=${r.glaze}`} className="cart-thumb" tabIndex={-1} aria-hidden="true">
                      <Vessel product={r.product} glaze={r.glaze} decorative />
                    </Link>
                    <div className="cart-info">
                      <Link to={`/p/${r.product.slug}?glaze=${r.glaze}`} className="cart-name">
                        {r.product.name}
                      </Link>
                      <small>Colour: {GLAZES[r.glaze].name}</small>
                      <small>Size: {r.product.size}</small>
                      {r.product.stock === 0 ? <small className="low">Sold out since you added it</small> : r.qty > max ? <small className="low">Only {max} available</small> : null}
                    </div>
                    <QtyStepper label={`Quantity of ${r.product.name}`} value={r.qty} max={Math.max(max, r.qty)} onChange={(n) => setQty(r.productId, r.glaze, n)} />
                    <p className="cart-total">
                      <b>{money(r.lineTotal)}</b>
                      {r.product.compareAt && <s>{money(r.product.compareAt * r.qty)}</s>}
                    </p>
                  </li>
                )
              })}
            </ul>
          </div>
          <Link to="/" className="back-link">
            <Icon name="arrowLeft" size={16} /> Continue shopping
          </Link>
        </section>

        <aside className="summary" aria-labelledby="sum-h">
          <h2 id="sum-h">Order summary</h2>
          <Totals subtotal={subtotal} fee={shippingFee(subtotal, 'standard')} discount={discount} coupon={coupon?.code} feeLabel="Delivery">
            <CouponBox subtotal={subtotal} />
          </Totals>
          <FreeShippingMeter subtotal={subtotal} />
          <button type="button" className="btn btn-dark btn-pill btn-block" disabled={problems.length > 0} onClick={() => navigate('/checkout')}>
            Proceed to checkout
          </button>
          <PayMarks />
        </aside>
      </div>
    </div>
  )
}
