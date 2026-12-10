import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from '@/api/client'
import type { CheckoutInput, OrderStatus, Product, ProductQuery } from '@/api/types'
import { useCart } from '@/store/cart'
import { useMemo } from 'react'

export const keys = {
  products: (q: ProductQuery) => ['products', q] as const,
  product: (slug: string) => ['product', slug] as const,
  related: (slug: string) => ['related', slug] as const,
  byIds: (ids: string[]) => ['products-by-id', ids] as const,
  orders: (p: object) => ['orders', p] as const,
  order: (id: string) => ['order', id] as const,
}

export const useProducts = (q: ProductQuery) =>
  useQuery({ queryKey: keys.products(q), queryFn: () => api.listProducts(q), placeholderData: keepPreviousData })

export const useProduct = (slug: string) => useQuery({ queryKey: keys.product(slug), queryFn: () => api.getProduct(slug) })
export const useRelated = (slug: string) => useQuery({ queryKey: keys.related(slug), queryFn: () => api.relatedProducts(slug) })

/**
 * The bag only stores ids, glaze and quantity. Prices and stock always come from the API,
 * so a price change or sell-out shows up in the bag instead of at the till.
 */
export function useCartDetails() {
  const lines = useCart((s) => s.lines)
  const ids = useMemo(() => [...new Set(lines.map((l) => l.productId))].sort(), [lines])
  const q = useQuery({
    queryKey: keys.byIds(ids),
    queryFn: () => api.getProductsByIds(ids),
    enabled: ids.length > 0,
    placeholderData: keepPreviousData,
  })
  const byId = new Map<string, Product>((q.data ?? []).map((p) => [p.id, p]))
  const rows = lines.flatMap((l) => {
    const product = byId.get(l.productId)
    return product ? [{ ...l, product, lineTotal: product.price * l.qty }] : []
  })
  const subtotal = rows.reduce((s, r) => s + r.lineTotal, 0)
  return { rows, subtotal, isLoading: ids.length > 0 && q.isPending, lines }
}

export const useOrders = (p: { status?: OrderStatus; q?: string }) =>
  useQuery({ queryKey: keys.orders(p), queryFn: () => api.listOrders(p), placeholderData: keepPreviousData })
export const useOrder = (id: string) => useQuery({ queryKey: keys.order(id), queryFn: () => api.getOrder(id) })

export function usePlaceOrder() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: CheckoutInput) => api.placeOrder(input),
    onSuccess: (order) => {
      qc.setQueryData(keys.order(order.id), order)
    },
    // stock changed either way
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['products'] })
      qc.invalidateQueries({ queryKey: ['products-by-id'] })
      qc.invalidateQueries({ queryKey: ['product'] })
      qc.invalidateQueries({ queryKey: ['orders'] })
    },
  })
}

export function useSetOrderStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) => api.setOrderStatus(id, status),
    onSuccess: (order) => {
      qc.setQueryData(keys.order(order.id), order)
      qc.invalidateQueries({ queryKey: ['orders'] })
      if (order.status === 'cancelled') qc.invalidateQueries({ queryKey: ['products'] })
    },
  })
}

export function useResetDemo() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.resetDemo,
    onSuccess: () => {
      useCart.getState().clear()
      qc.clear()
    },
  })
}
