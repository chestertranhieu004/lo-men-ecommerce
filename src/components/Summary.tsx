import { useState, type ReactNode } from 'react'
import { useMutation } from '@tanstack/react-query'
import { COUPONS, FREE_SHIPPING } from '@/api/catalog'
import { checkCoupon, discountFor } from '@/api/client'
import { useCart } from '@/store/cart'
import { money } from '@/lib/format'
import { Icon } from './Icon'

export function Totals({
  subtotal,
  fee,
  discount = 0,
  coupon,
  feeLabel = 'Delivery',
  children,
}: {
  subtotal: number
  fee: number
  discount?: number
  coupon?: string
  feeLabel?: string
  /** rendered between the line items and the total, e.g. the coupon box */
  children?: ReactNode
}) {
  return (
    <>
      <dl className="totals">
        <div>
          <dt>Subtotal</dt>
          <dd>{money(subtotal)}</dd>
        </div>
        <div>
          <dt>{feeLabel}</dt>
          <dd>{fee === 0 ? 'Free' : money(fee)}</dd>
        </div>
        {discount > 0 && (
          <div className="totals-off">
            <dt>Discount {coupon && <span className="code">{coupon}</span>}</dt>
            <dd>−{money(discount)}</dd>
          </div>
        )}
      </dl>
      {children}
      <dl className="totals totals-total">
        <div>
          <dt>Total</dt>
          <dd>{money(subtotal - discount + fee)}</dd>
        </div>
      </dl>
    </>
  )
}

/** Applied code lives in the cart store, so it follows the shopper from cart to checkout. */
export function useAppliedCoupon(subtotal: number) {
  const code = useCart((s) => s.coupon)
  const coupon = COUPONS.find((c) => c.code === code)
  return { coupon, discount: discountFor(coupon, subtotal) }
}

export function CouponBox({ subtotal }: { subtotal: number }) {
  const code = useCart((s) => s.coupon)
  const setCoupon = useCart((s) => s.setCoupon)
  const { coupon, discount } = useAppliedCoupon(subtotal)
  const [value, setValue] = useState('')
  const check = useMutation({ mutationFn: (c: string) => checkCoupon(c, subtotal) })

  // not a <form>: this box also sits inside the checkout form
  const submit = () => {
    if (!value.trim()) return
    check.mutate(value, {
      onSuccess: (c) => {
        setCoupon(c.code)
        setValue('')
      },
    })
  }

  return (
    <div className="coupon">
      <label htmlFor="coupon-in">Discount code</label>
      {code ? (
        <div className="coupon-applied">
          <span>
            <b>{code}</b> {coupon && discount === 0 ? `needs ${money(coupon.minSubtotal)} or more` : coupon?.label}
          </span>
          <button type="button" className="icon-btn" aria-label={`Remove code ${code}`} onClick={() => setCoupon(undefined)}>
            <Icon name="x" size={16} />
          </button>
        </div>
      ) : (
        <div className="coupon-row">
          <input
            id="coupon-in"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                submit()
              }
            }} placeholder="Enter a code" aria-invalid={check.isError} aria-describedby="coupon-msg" />
          <button type="button" className="btn btn-yellow" disabled={check.isPending} onClick={submit}>
            {check.isPending ? 'Checking…' : 'Apply'}
          </button>
        </div>
      )}
      <p id="coupon-msg" className={check.isError && !code ? 'field-error' : 'fine'}>
        {check.isError && !code ? check.error.message : !code ? 'Try LOMEN10 for 10% off.' : ''}
      </p>
    </div>
  )
}

export function FreeShippingMeter({ subtotal }: { subtotal: number }) {
  const left = FREE_SHIPPING - subtotal
  const pct = Math.min(100, (subtotal / FREE_SHIPPING) * 100)
  return (
    <div className="meter">
      <p>{left > 0 ? `Add ${money(left)} more for free delivery.` : 'Your order ships free.'}</p>
      <div className="meter-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} aria-label="Progress to free delivery">
        <span style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

export function PayMarks() {
  return (
    <ul className="paymarks" aria-label="Accepted payments">
      {['VISA', 'Mastercard', 'JCB', 'Bank transfer', 'Cash'].map((m) => (
        <li key={m}>{m}</li>
      ))}
    </ul>
  )
}
