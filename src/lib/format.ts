const vnd = new Intl.NumberFormat('vi-VN')
export const money = (n: number) => `${vnd.format(n)}₫`

const dateFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const timeFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
export const date = (iso: string) => dateFmt.format(new Date(iso))
export const dateTime = (iso: string) => timeFmt.format(new Date(iso))

/** Lowercase and strip Vietnamese diacritics so "bat" finds "Bát". */
export const fold = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase()

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
