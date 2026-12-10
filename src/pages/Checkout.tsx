import { useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useForm, useWatch, type FieldPath } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { GLAZES, SHIPPING } from '@/api/catalog'
import { shippingFee } from '@/api/client'
import { ApiError } from '@/api/types'
import { useCartDetails, usePlaceOrder } from '@/hooks/queries'
import { useCart } from '@/store/cart'
import { Vessel } from '@/components/Vessel'
import { CouponBox, Totals, useAppliedCoupon } from '@/components/Summary'
import { Icon } from '@/components/Icon'
import { money, plural } from '@/lib/format'

const CITIES = ['Hà Nội', 'TP. Hồ Chí Minh', 'Đà Nẵng', 'Hải Phòng', 'Cần Thơ', 'Huế', 'Bắc Ninh', 'Quảng Ninh', 'Khánh Hòa', 'Lâm Đồng']

const luhn = (n: string) =>
  n
    .split('')
    .reverse()
    .reduce((sum, d, i) => {
      let v = +d
      if (i % 2) v = v * 2 > 9 ? v * 2 - 9 : v * 2
      return sum + v
    }, 0) %
    10 ===
  0

const schema = z
  .object({
    name: z.string().trim().min(2, 'Enter the name the courier should ask for.'),
    phone: z
      .string()
      .transform((s) => s.replace(/[\s.-]/g, ''))
      .pipe(z.string().regex(/^(0|\+84)[35789]\d{8}$/, 'Enter a Vietnamese mobile number, like 0912 345 678.')),
    email: z.email('Enter an email address so we can send the receipt.'),
    street: z.string().trim().min(5, 'Enter a house number and street.'),
    district: z.string().trim().min(2, 'Enter the ward or district.'),
    city: z.string().trim().min(2, 'Enter a city or province.'),
    shipping: z.enum(['standard', 'express']),
    note: z.string().max(300, 'Keep the note under 300 characters.').optional(),
    payment: z.enum(['cod', 'transfer', 'card']),
    cardName: z.string().optional(),
    cardNumber: z.string().optional(),
    cardExpiry: z.string().optional(),
    cardCvv: z.string().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.payment !== 'card') return
    const num = (v.cardNumber ?? '').replace(/\s/g, '')
    if ((v.cardName ?? '').trim().length < 2) ctx.addIssue({ code: 'custom', path: ['cardName'], message: 'Enter the name printed on the card.' })
    if (!/^\d{13,19}$/.test(num) || !luhn(num)) ctx.addIssue({ code: 'custom', path: ['cardNumber'], message: 'Check the card number. Try 4242 4242 4242 4242 in this demo.' })
    const m = /^(\d{2})\/(\d{2})$/.exec(v.cardExpiry ?? '')
    const expired = m && new Date(2000 + +m[2], +m[1]) < new Date()
    if (!m || +m[1] < 1 || +m[1] > 12 || expired) ctx.addIssue({ code: 'custom', path: ['cardExpiry'], message: expired ? 'This card has expired.' : 'Use MM/YY, like 08/28.' })
    if (!/^\d{3,4}$/.test(v.cardCvv ?? '')) ctx.addIssue({ code: 'custom', path: ['cardCvv'], message: 'Enter the 3 digits on the back.' })
  })
type FormIn = z.input<typeof schema>
type FormOut = z.output<typeof schema>

const STEPS = [
  { title: 'Personal information', fields: ['name', 'phone', 'email'] },
  { title: 'Delivery address', fields: ['street', 'district', 'city', 'shipping', 'note'] },
  { title: 'Payment method', fields: [] },
] as const satisfies { title: string; fields: FieldPath<FormIn>[] }[]

const PROFILE_KEY = 'lomen.checkout-profile'
const savedProfile = (): Partial<FormIn> => {
  try {
    return JSON.parse(localStorage.getItem(PROFILE_KEY) ?? '{}')
  } catch {
    return {}
  }
}
const groupCard = (s: string) =>
  s
    .replace(/\D/g, '')
    .slice(0, 19)
    .replace(/(.{4})/g, '$1 ')
    .trim()
const formatExpiry = (s: string) => {
  const d = s.replace(/\D/g, '').slice(0, 4)
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d
}

export function Checkout() {
  const { rows, subtotal, lines, isLoading } = useCartDetails()
  const clear = useCart((s) => s.clear)
  const { coupon, discount } = useAppliedCoupon(subtotal)
  const place = usePlaceOrder()
  const navigate = useNavigate()
  const [conflict, setConflict] = useState<string[] | null>(null)
  const [step, setStep] = useState(0)
  const [reached, setReached] = useState(0)

  const {
    register,
    handleSubmit,
    control,
    trigger,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(schema),
    defaultValues: { shipping: 'standard', payment: 'cod', name: '', phone: '', email: '', street: '', district: '', city: 'Hà Nội', note: '', ...savedProfile() },
  })
  const method = useWatch({ control, name: 'shipping' })
  const payment = useWatch({ control, name: 'payment' })
  const fee = shippingFee(subtotal, method)
  const total = subtotal - discount + fee

  if (!lines.length && !place.isSuccess) return <Navigate to="/cart" replace />

  const next = async () => {
    if (!(await trigger([...STEPS[step].fields]))) return
    setStep(step + 1)
    setReached(Math.max(reached, step + 1))
  }

  const onSubmit = (v: FormOut) => {
    setConflict(null)
    const { name, phone, email, street, district, city } = v
    localStorage.setItem(PROFILE_KEY, JSON.stringify({ name, phone, email, street, district, city }))
    place.mutate(
      { lines, contact: { name, phone, email }, address: { street, district, city }, note: v.note, shipping: v.shipping, payment: v.payment, coupon: coupon?.code },
      {
        onSuccess: (order) => {
          clear()
          navigate(`/orders/${order.id}?placed=1`, { replace: true })
        },
        onError: (e) => {
          if (e instanceof ApiError && e.status === 409 && e.details)
            setConflict(e.details.map((d) => `${rows.find((r) => r.productId === d.productId)?.product.name ?? 'A piece'} (${d.available} left)`))
        },
      },
    )
  }
  // if validation fails on submit, open the first step with an error
  const onInvalid = (errs: object) => {
    const keys = Object.keys(errs)
    const i = STEPS.findIndex((s) => s.fields.some((f) => keys.includes(f)))
    if (i >= 0) setStep(i)
  }

  const field = (name: FieldPath<FormIn>, label: string, props: InputHTMLAttributes<HTMLInputElement> = {}, extra?: ReactNode) => {
    const err = errors[name as keyof typeof errors]
    return (
      <div className={`field ${err ? 'has-error' : ''}`}>
        <label htmlFor={`f-${name}`}>{label}</label>
        <input id={`f-${name}`} {...register(name)} aria-invalid={!!err} aria-describedby={err ? `e-${name}` : undefined} {...props} />
        {extra}
        {err && (
          <p id={`e-${name}`} className="field-error">
            {err.message as string}
          </p>
        )}
      </div>
    )
  }

  const v = getValues()
  const summaries = [
    `${v.name}, ${v.phone}, ${v.email}`,
    `${v.street}, ${v.district}, ${v.city}. ${method === 'express' ? 'Express' : 'Standard'} delivery`,
    '',
  ]

  return (
    <div className="wrap page">
      <h1 className="page-h">Checkout</h1>
      <ol className="crumb-steps" aria-label="Checkout steps">
        {STEPS.map((s, i) => (
          <li key={s.title} aria-current={i === step ? 'step' : undefined} className={i <= reached ? 'is-reached' : ''}>
            {s.title}
            {i < STEPS.length - 1 && <Icon name="chevronRight" size={14} />}
          </li>
        ))}
      </ol>

      <form className="split" onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate>
        <div className="accordion">
          {conflict && (
            <div className="note note-bad" role="alert">
              <p>
                Some pieces sold out while you were shopping: {conflict.join(', ')}. <Link to="/cart">Update your cart</Link> and try again.
              </p>
            </div>
          )}
          {place.isError && !conflict && (
            <div className="note note-bad" role="alert">
              <p>{place.error.message}</p>
            </div>
          )}

          {STEPS.map((s, i) => (
            <section key={s.title} className={`acc ${i === step ? 'is-open' : ''}`} aria-labelledby={`acc-${i}`}>
              <header className="acc-head">
                <span className="acc-n">{i + 1}</span>
                <h2 id={`acc-${i}`}>{s.title}</h2>
                {i !== step && i <= reached && (
                  <button type="button" className="link-quiet" onClick={() => setStep(i)} aria-label={`Edit ${s.title.toLowerCase()}`}>
                    Edit
                  </button>
                )}
              </header>
              {i !== step && i < reached && summaries[i] && <p className="acc-sum">{summaries[i]}</p>}

              <div className="acc-body" hidden={i !== step}>
                {i === 0 && (
                  <>
                    {field('name', 'Full name', { autoComplete: 'name', placeholder: 'Nguyễn Văn An' })}
                    <div className="row-2">
                      {field('phone', 'Mobile number', { autoComplete: 'tel', inputMode: 'tel', placeholder: '0912 345 678' })}
                      {field('email', 'Email', { autoComplete: 'email', type: 'email', placeholder: 'you@example.com' })}
                    </div>
                  </>
                )}
                {i === 1 && (
                  <>
                    {field('street', 'House number and street', { autoComplete: 'street-address' })}
                    <div className="row-2">
                      {field('district', 'Ward or district', { autoComplete: 'address-level3' })}
                      {field('city', 'City or province', { autoComplete: 'address-level1', list: 'cities' })}
                    </div>
                    <datalist id="cities">
                      {CITIES.map((c) => (
                        <option key={c} value={c} />
                      ))}
                    </datalist>
                    <div className="choices" role="radiogroup" aria-label="Delivery speed">
                      <label className="choice">
                        <input type="radio" value="standard" {...register('shipping')} />
                        <span>
                          <strong>Standard</strong> 2 to 4 days
                        </span>
                        <b>{shippingFee(subtotal, 'standard') === 0 ? 'Free' : money(SHIPPING.standard)}</b>
                      </label>
                      <label className="choice">
                        <input type="radio" value="express" {...register('shipping')} />
                        <span>
                          <strong>Express</strong> Next day in Hà Nội and TP. Hồ Chí Minh
                        </span>
                        <b>{money(SHIPPING.express)}</b>
                      </label>
                    </div>
                    <div className="field">
                      <label htmlFor="f-note">Note for the courier (optional)</label>
                      <textarea id="f-note" rows={2} {...register('note')} placeholder="Gate code, best time to call…" />
                    </div>
                  </>
                )}
                {i === 2 && (
                  <>
                    <div className="pay-tabs" role="radiogroup" aria-label="Payment method">
                      {(
                        [
                          ['cod', 'Cash on delivery'],
                          ['transfer', 'Bank transfer'],
                          ['card', 'Credit or debit card'],
                        ] as const
                      ).map(([id, label]) => (
                        <label key={id} className="pay-tab">
                          <input type="radio" value={id} {...register('payment')} />
                          {label}
                        </label>
                      ))}
                    </div>
                    {payment === 'cod' && <p className="pay-note">Pay the courier in cash when the box arrives. Please have the exact amount ready: {money(total)}.</p>}
                    {payment === 'transfer' && <p className="pay-note">After you place the order we email our account details. We pack your order as soon as the transfer arrives.</p>}
                    {payment === 'card' && (
                      <div className="card-fields">
                        {field('cardName', 'Name on card', { autoComplete: 'cc-name', placeholder: 'NGUYEN VAN AN' })}
                        <div className="row-2">
                          {field('cardNumber', 'Card number', {
                            autoComplete: 'cc-number',
                            inputMode: 'numeric',
                            placeholder: 'xxxx xxxx xxxx xxxx',
                            onChange: (e) => setValue('cardNumber', groupCard(e.target.value)),
                          })}
                          {field('cardExpiry', 'Expiry date', { autoComplete: 'cc-exp', inputMode: 'numeric', placeholder: 'MM/YY', onChange: (e) => setValue('cardExpiry', formatExpiry(e.target.value)) })}
                        </div>
                        <div className="row-2 cvv-row">
                          {field('cardCvv', 'CVV', { autoComplete: 'cc-csc', inputMode: 'numeric', maxLength: 4, placeholder: '123' })}
                          <details className="cvv-help">
                            <summary>What is the CVV?</summary>
                            <p>The 3 digits printed on the back of your card, next to the signature strip.</p>
                          </details>
                        </div>
                        <p className="fine">
                          <Icon name="lock" size={13} /> Demo shop: card details are checked in the browser and never stored or sent anywhere.
                        </p>
                      </div>
                    )}
                  </>
                )}
                <div className="acc-actions">
                  {i < STEPS.length - 1 ? (
                    <button type="button" className="btn btn-dark" onClick={next}>
                      Continue to {STEPS[i + 1].title.toLowerCase()}
                    </button>
                  ) : (
                    <button type="submit" className="btn btn-yellow btn-wide" disabled={place.isPending || isLoading}>
                      {place.isPending ? 'Placing order…' : `Place order, ${money(total)}`}
                    </button>
                  )}
                </div>
              </div>
            </section>
          ))}
        </div>

        <aside className="summary" aria-labelledby="co-sum">
          <h2 id="co-sum">You have {plural(rows.reduce((n, r) => n + r.qty, 0), 'piece')}</h2>
          <ul className="mini-lines">
            {rows.map((r) => (
              <li key={`${r.productId}-${r.glaze}`}>
                <span className="mini-thumb">
                  <Vessel product={r.product} glaze={r.glaze} decorative />
                </span>
                <span>
                  <b>{r.product.name}</b>
                  <small>Colour: {GLAZES[r.glaze].name}</small>
                  <small>
                    {r.qty} × {money(r.product.price)}
                  </small>
                </span>
              </li>
            ))}
          </ul>
          <Totals subtotal={subtotal} fee={fee} discount={discount} coupon={coupon?.code} feeLabel={method === 'express' ? 'Express delivery' : 'Delivery'}>
            <CouponBox subtotal={subtotal} />
          </Totals>
        </aside>
      </form>
    </div>
  )
}
