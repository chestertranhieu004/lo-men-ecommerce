import { create } from 'zustand'

export interface Toast {
  id: number
  tone: 'ok' | 'error'
  text: string
  link?: { to: string; label: string }
}

interface UiState {
  toasts: Toast[]
  toast: (t: Omit<Toast, 'id'>) => void
  dismiss: (id: number) => void
}

let seq = 0

export const useUi = create<UiState>()((set, get) => ({
  toasts: [],
  toast: (t) => {
    const id = ++seq
    set({ toasts: [...get().toasts.slice(-2), { ...t, id }] })
    setTimeout(() => get().dismiss(id), t.tone === 'error' ? 6000 : 4000)
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}))
