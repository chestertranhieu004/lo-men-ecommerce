import { seedOrders, seedProducts } from './catalog'
import type { Order, Product } from './types'

/**
 * A tiny in-browser "database" persisted to localStorage.
 * It stands in for a real backend so the app runs with `npm run dev` alone.
 */
interface Tables {
  products: Product[]
  orders: Order[]
  seq: number
}

const KEY = 'lomen.db.v2'

function fresh(): Tables {
  const products = seedProducts()
  return { products, orders: seedOrders(products), seq: 1042 }
}

function load(): Tables {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as Tables
  } catch {
    /* fall through to seed */
  }
  return fresh()
}

export const db: Tables = load()

export function commit() {
  localStorage.setItem(KEY, JSON.stringify(db))
}

export function resetDb() {
  localStorage.removeItem(KEY)
  Object.assign(db, fresh())
}
