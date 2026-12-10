export type Category = 'bowls' | 'plates' | 'cups' | 'teaware' | 'vases' | 'jars'
export type Shape = 'bowl' | 'plate' | 'cup' | 'mug' | 'teapot' | 'vase' | 'jar'
export type Deco = 'none' | 'bands' | 'waves' | 'dots' | 'leaf' | 'crackle' | 'drip'
export type GlazeId = 'cobalt' | 'celadon' | 'indigo' | 'ash' | 'iron' | 'crackle' | 'moss'

export interface Glaze {
  id: GlazeId
  name: string
  vn: string
  body: string
  deco: string
}

export interface Product {
  id: string
  slug: string
  name: string
  vn: string
  category: Category
  shape: Shape
  deco: Deco
  /** 0.85–1.15: stretches the drawn profile so pieces in one family still differ */
  scale: [number, number]
  price: number
  /** price before discount, when on sale */
  compareAt?: number
  rating: number
  reviews: number
  sku: string
  glazes: GlazeId[]
  stock: number
  size: string
  description: string
  createdAt: string
}

export interface ProductQuery {
  q?: string
  category?: Category
  glaze?: GlazeId
  min?: number
  max?: number
  inStock?: boolean
  onSale?: boolean
  sort?: 'relevant' | 'popular' | 'new' | 'price-asc' | 'price-desc'
  page?: number
  pageSize?: number
}

export interface ProductPage {
  data: Product[]
  total: number
  page: number
  pageSize: number
  /** counts per category for the current search/price/glaze filters (ignoring category) */
  categoryCounts: Record<Category, number>
}

export interface CartLine {
  productId: string
  glaze: GlazeId
  qty: number
}

export type OrderStatus = 'placed' | 'packed' | 'shipped' | 'delivered' | 'cancelled'
export type ShippingMethod = 'standard' | 'express'
export type PaymentMethod = 'cod' | 'transfer' | 'card'

export interface OrderItem {
  productId: string
  name: string
  glaze: GlazeId
  price: number
  qty: number
}

export interface Order {
  id: string
  number: string
  createdAt: string
  items: OrderItem[]
  subtotal: number
  discount: number
  coupon?: string
  shippingFee: number
  total: number
  contact: { name: string; phone: string; email: string }
  address: { street: string; district: string; city: string }
  note?: string
  shipping: ShippingMethod
  payment: PaymentMethod
  status: OrderStatus
  history: { status: OrderStatus; at: string }[]
}

export interface CheckoutInput {
  lines: CartLine[]
  contact: Order['contact']
  address: Order['address']
  note?: string
  shipping: ShippingMethod
  payment: PaymentMethod
  coupon?: string
}

export interface Coupon {
  code: string
  percent: number
  minSubtotal: number
  label: string
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: { productId: string; glaze: GlazeId; available: number }[],
  ) {
    super(message)
  }
}
