import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { CartLine, GlazeId } from '@/api/types'

interface CartState {
  lines: CartLine[]
  coupon?: string
  setCoupon: (code?: string) => void
  add: (productId: string, glaze: GlazeId, qty: number) => void
  setQty: (productId: string, glaze: GlazeId, qty: number) => void
  remove: (productId: string, glaze: GlazeId) => void
  clear: () => void
}

const same = (l: CartLine, productId: string, glaze: GlazeId) => l.productId === productId && l.glaze === glaze

/** The bag lives on the client (like most shops before sign-in) and survives reloads. */
export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      coupon: undefined,
      setCoupon: (coupon) => set({ coupon }),
      add: (productId, glaze, qty) => {
        const lines = get().lines
        const hit = lines.find((l) => same(l, productId, glaze))
        set({
          lines: hit
            ? lines.map((l) => (l === hit ? { ...l, qty: l.qty + qty } : l))
            : [...lines, { productId, glaze, qty }],
        })
      },
      setQty: (productId, glaze, qty) =>
        set({
          lines:
            qty <= 0
              ? get().lines.filter((l) => !same(l, productId, glaze))
              : get().lines.map((l) => (same(l, productId, glaze) ? { ...l, qty } : l)),
        }),
      remove: (productId, glaze) => set({ lines: get().lines.filter((l) => !same(l, productId, glaze)) }),
      clear: () => set({ lines: [], coupon: undefined }),
    }),
    { name: 'lomen.cart' },
  ),
)

export const useCartCount = () => useCart((s) => s.lines.reduce((n, l) => n + l.qty, 0))
