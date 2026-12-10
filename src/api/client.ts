import { COUPONS, FREE_SHIPPING, GLAZES, SHIPPING } from './catalog'
import { commit, db, resetDb } from './db'
import { fold } from '@/lib/format'
import {
  ApiError,
  type Category,
  type CheckoutInput,
  type Coupon,
  type Order,
  type OrderStatus,
  type Product,
  type ProductPage,
  type ProductQuery,
} from './types'

/**
 * Mock REST client. Every function mirrors an HTTP endpoint (noted above each one),
 * adds network latency and returns copies, so swapping in `fetch` later only touches this file.
 */
const latency = (min = 200) => new Promise((r) => setTimeout(r, min + Math.random() * 300))
const clone = <T,>(v: T): T => structuredClone(v)

function matches(p: Product, q: ProductQuery, ignoreCategory = false) {
  const needle = fold(q.q?.trim() ?? '')
  const hay = fold(`${p.name} ${p.vn} ${p.glazes.map((g) => `${GLAZES[g].name} ${GLAZES[g].vn}`).join(' ')}`)
  return (
    (!needle || needle.split(/\s+/).every((w) => hay.includes(w))) &&
    (ignoreCategory || !q.category || p.category === q.category) &&
    (!q.glaze || p.glazes.includes(q.glaze)) &&
    (q.min == null || p.price >= q.min) &&
    (q.max == null || p.price <= q.max) &&
    (!q.inStock || p.stock > 0) &&
    (!q.onSale || p.compareAt != null)
  )
}

// GET /products?q=&category=&glaze=&min=&max=&inStock=&sort=&page=&pageSize=
export async function listProducts(q: ProductQuery): Promise<ProductPage> {
  await latency()
  const { sort = 'relevant', page = 1, pageSize = 12 } = q
  const needle = fold(q.q?.trim() ?? '')
  const rows = db.products.filter((p) => matches(p, q))
  rows.sort((a, b) => {
    switch (sort) {
      case 'price-asc':
        return a.price - b.price
      case 'price-desc':
        return b.price - a.price
      case 'popular':
        return b.rating * b.reviews - a.rating * a.reviews
      case 'new':
        return b.createdAt.localeCompare(a.createdAt)
      default: {
        // relevant: name matches first, then catalogue order
        const hit = (p: Product) => (needle && fold(p.name + ' ' + p.vn).includes(needle) ? 0 : 1)
        return hit(a) - hit(b) || +a.id.slice(2) - +b.id.slice(2)
      }
    }
  })
  const categoryCounts = { bowls: 0, plates: 0, cups: 0, teaware: 0, vases: 0, jars: 0 } as Record<Category, number>
  for (const p of db.products) if (matches(p, q, true)) categoryCounts[p.category]++
  const start = (page - 1) * pageSize
  return { data: clone(rows.slice(start, start + pageSize)), total: rows.length, page, pageSize, categoryCounts }
}

// GET /products/:slug
export async function getProduct(slug: string): Promise<Product> {
  await latency()
  const p = db.products.find((x) => x.slug === slug)
  if (!p) throw new ApiError(404, 'This piece is no longer in the catalogue.')
  return clone(p)
}

// GET /products?ids=
export async function getProductsByIds(ids: string[]): Promise<Product[]> {
  await latency(120)
  return clone(db.products.filter((p) => ids.includes(p.id)))
}

// GET /products/:slug/related
export async function relatedProducts(slug: string): Promise<Product[]> {
  await latency()
  const p = db.products.find((x) => x.slug === slug)
  if (!p) return []
  return clone(db.products.filter((x) => x.category === p.category && x.id !== p.id).slice(0, 4))
}

export const shippingFee = (subtotal: number, method: CheckoutInput['shipping']) =>
  method === 'express' ? SHIPPING.express : subtotal >= FREE_SHIPPING ? 0 : SHIPPING.standard

// POST /coupons/validate { code, subtotal }
export async function checkCoupon(code: string, subtotal: number): Promise<Coupon> {
  await latency()
  const c = COUPONS.find((x) => x.code === code.trim().toUpperCase())
  if (!c) throw new ApiError(404, 'That code does not exist. Check the spelling and try again.')
  if (subtotal < c.minSubtotal) throw new ApiError(422, `${c.code} needs a subtotal of at least ${c.minSubtotal.toLocaleString('vi-VN')}₫.`)
  return c
}

export const discountFor = (c: Coupon | undefined, subtotal: number) =>
  c && subtotal >= c.minSubtotal ? Math.round((subtotal * c.percent) / 100 / 1000) * 1000 : 0

// POST /orders
export async function placeOrder(input: CheckoutInput): Promise<Order> {
  await latency(500)
  if (!input.lines.length) throw new ApiError(422, 'Your bag is empty.')

  // Stock is checked per product across all glazes, as it would be server-side.
  const wanted = new Map<string, number>()
  for (const l of input.lines) wanted.set(l.productId, (wanted.get(l.productId) ?? 0) + l.qty)
  const short = input.lines.flatMap((l) => {
    const p = db.products.find((x) => x.id === l.productId)
    const available = p?.stock ?? 0
    return available < (wanted.get(l.productId) ?? 0) ? [{ productId: l.productId, glaze: l.glaze, available }] : []
  })
  if (short.length) throw new ApiError(409, 'Some pieces sold out while you were shopping.', short)

  const items = input.lines.map((l) => {
    const p = db.products.find((x) => x.id === l.productId)!
    p.stock -= l.qty
    return { productId: p.id, name: p.name, glaze: l.glaze, price: p.price, qty: l.qty }
  })
  const subtotal = items.reduce((s, it) => s + it.price * it.qty, 0)
  const fee = shippingFee(subtotal, input.shipping)
  const coupon = input.coupon ? COUPONS.find((c) => c.code === input.coupon) : undefined
  const discount = discountFor(coupon, subtotal)
  const n = ++db.seq
  const at = new Date().toISOString()
  const order: Order = {
    id: `o_${n}`,
    number: `LM-${n}`,
    createdAt: at,
    items,
    subtotal,
    discount,
    coupon: discount ? coupon?.code : undefined,
    shippingFee: fee,
    total: subtotal - discount + fee,
    contact: input.contact,
    address: input.address,
    note: input.note || undefined,
    shipping: input.shipping,
    payment: input.payment,
    status: 'placed',
    history: [{ status: 'placed', at }],
  }
  db.orders.unshift(order)
  commit()
  return clone(order)
}

// GET /orders?status=&q=
export async function listOrders(params: { status?: OrderStatus; q?: string } = {}): Promise<Order[]> {
  await latency()
  const needle = fold(params.q?.trim() ?? '')
  return clone(
    db.orders.filter(
      (o) =>
        (!params.status || o.status === params.status) &&
        (!needle || fold(`${o.number} ${o.contact.name} ${o.contact.phone}`).includes(needle)),
    ),
  )
}

// GET /orders/:id
export async function getOrder(id: string): Promise<Order> {
  await latency()
  const o = db.orders.find((x) => x.id === id)
  if (!o) throw new ApiError(404, 'We could not find that order.')
  return clone(o)
}

export const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  placed: 'packed',
  packed: 'shipped',
  shipped: 'delivered',
}

// PATCH /orders/:id { status }
export async function setOrderStatus(id: string, status: OrderStatus): Promise<Order> {
  await latency()
  const o = db.orders.find((x) => x.id === id)
  if (!o) throw new ApiError(404, 'We could not find that order.')
  const allowed = status === 'cancelled' ? o.status === 'placed' : NEXT_STATUS[o.status] === status
  if (!allowed) {
    throw new ApiError(
      422,
      status === 'cancelled' ? 'Only orders that have not been packed can be cancelled.' : `An order that is ${o.status} cannot move to ${status}.`,
    )
  }
  if (status === 'cancelled') {
    for (const it of o.items) {
      const p = db.products.find((x) => x.id === it.productId)
      if (p) p.stock += it.qty
    }
  }
  o.status = status
  o.history.push({ status, at: new Date().toISOString() })
  commit()
  return clone(o)
}

// POST /dev/reset
export async function resetDemo() {
  await latency()
  resetDb()
}
