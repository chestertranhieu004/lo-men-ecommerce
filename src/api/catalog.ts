import type { Category, Coupon, Glaze, GlazeId, Order, Product } from './types'

export const GLAZES: Record<GlazeId, Glaze> = {
  cobalt: { id: 'cobalt', name: 'Cobalt on white', vn: 'Men lam vẽ', body: '#EEF1F3', deco: '#22408F' },
  celadon: { id: 'celadon', name: 'Celadon', vn: 'Men ngọc', body: '#A9C5B1', deco: '#6B8F77' },
  indigo: { id: 'indigo', name: 'Deep indigo', vn: 'Men lam', body: '#2D4B8E', deco: '#A9BCE3' },
  ash: { id: 'ash', name: 'Wood ash', vn: 'Men tro', body: '#CDC5B3', deco: '#857A62' },
  iron: { id: 'iron', name: 'Iron brown', vn: 'Men nâu', body: '#5B3A29', deco: '#C9A46C' },
  crackle: { id: 'crackle', name: 'Crackle', vn: 'Men rạn', body: '#E5DECB', deco: '#6E6452' },
  moss: { id: 'moss', name: 'Moss', vn: 'Men rêu', body: '#6E7E50', deco: '#C7CFA6' },
}
export const GLAZE_LIST = Object.values(GLAZES)

export const CATEGORIES: { id: Category; name: string }[] = [
  { id: 'bowls', name: 'Bowls' },
  { id: 'plates', name: 'Plates' },
  { id: 'cups', name: 'Cups & mugs' },
  { id: 'teaware', name: 'Teaware' },
  { id: 'vases', name: 'Vases' },
  { id: 'jars', name: 'Jars' },
]

type Row = [string, string, Category, Product['shape'], Product['deco'], [number, number], number, GlazeId[], number, string, string]

// name, vn, category, shape, deco, scale [w,h], price (VND), glazes, stock, size, description
const ROWS: Row[] = [
  ['Rice bowl', 'Bát cơm', 'bowls', 'bowl', 'bands', [0.78, 0.9], 85000, ['cobalt', 'celadon', 'ash'], 64, 'Ø 11.5 cm, 6 cm tall', 'The everyday bowl. Sized for one serving of rice, with a foot ring that stays cool to hold.'],
  ['Noodle bowl', 'Tô phở', 'bowls', 'bowl', 'waves', [1.05, 1.1], 195000, ['cobalt', 'indigo', 'celadon'], 28, 'Ø 18 cm, 9 cm tall', 'Deep enough for a full bowl of broth and wide enough to lift noodles with chopsticks.'],
  ['Dipping bowl', 'Chén nước chấm', 'bowls', 'bowl', 'dots', [0.55, 0.65], 45000, ['cobalt', 'iron'], 120, 'Ø 8 cm, 3.5 cm tall', 'Small and steady for fish sauce, soy or chilli. Buy them by the handful.'],
  ['Serving bowl', 'Tô canh', 'bowls', 'bowl', 'leaf', [1.15, 1.05], 340000, ['cobalt', 'ash', 'crackle'], 9, 'Ø 22 cm, 10 cm tall', 'A wide bowl for soup at the centre of the table. Painted freehand, so no two leaves match.'],
  ['Footed bowl', 'Bát chân cao', 'bowls', 'bowl', 'drip', [0.9, 1.0], 260000, ['iron', 'ash', 'moss'], 3, 'Ø 15 cm, 8 cm tall', 'A tall foot lifts this bowl off the table. Glaze runs and pools differently on every piece.'],
  ['Salad bowl', 'Âu trộn', 'bowls', 'bowl', 'none', [1.15, 0.95], 420000, ['celadon', 'moss', 'ash'], 14, 'Ø 26 cm, 9 cm tall', 'A broad, plain bowl for greens and fruit. The glaze is the decoration.'],

  ['Dinner plate', 'Đĩa ăn', 'plates', 'plate', 'bands', [1.1, 1], 230000, ['cobalt', 'celadon', 'ash'], 40, 'Ø 26 cm', 'A flat plate with a low rim that keeps sauce in place.'],
  ['Side plate', 'Đĩa nhỏ', 'plates', 'plate', 'dots', [0.8, 1], 120000, ['cobalt', 'crackle', 'iron'], 58, 'Ø 18 cm', 'For bread, fruit or a slice of cake. Stacks neatly with the dinner plate.'],
  ['Fish platter', 'Đĩa cá', 'plates', 'plate', 'waves', [1.15, 1], 480000, ['cobalt', 'indigo'], 6, '34 × 22 cm', 'A long platter drawn with water lines. Made for a whole steamed fish.'],
  ['Shallow dish', 'Đĩa sâu lòng', 'plates', 'plate', 'leaf', [0.95, 1], 175000, ['celadon', 'cobalt', 'moss'], 22, 'Ø 21 cm, 4 cm deep', 'Somewhere between a plate and a bowl. Good for braised dishes with a little sauce.'],
  ['Crackle charger', 'Đĩa rạn lớn', 'plates', 'plate', 'crackle', [1.15, 1], 560000, ['crackle', 'ash'], 0, 'Ø 32 cm', 'A large display plate. The crackle forms as the glaze cools and darkens slowly with use.'],

  ['Tea cup', 'Chén trà', 'cups', 'cup', 'bands', [0.85, 0.9], 65000, ['cobalt', 'celadon', 'crackle'], 90, '90 ml', 'A small handleless cup for green tea, thin at the lip.'],
  ['Wine cup', 'Chén rượu', 'cups', 'cup', 'dots', [0.65, 0.7], 55000, ['cobalt', 'iron', 'indigo'], 75, '40 ml', 'A tiny cup for rice wine at the end of a meal.'],
  ['Coffee mug', 'Cốc cà phê', 'cups', 'mug', 'none', [1, 1], 165000, ['indigo', 'ash', 'moss', 'iron'], 34, '280 ml', 'A straight-sided mug with a handle wide enough for three fingers.'],
  ['Phin mug', 'Cốc phin', 'cups', 'mug', 'bands', [0.95, 0.85], 150000, ['cobalt', 'crackle'], 2, '200 ml', 'Shorter and wider, so a phin filter sits flat on top while it drips.'],
  ['Beaker', 'Cốc trơn', 'cups', 'cup', 'drip', [0.85, 1.15], 120000, ['ash', 'iron', 'moss'], 26, '250 ml', 'A tall cup with no handle for water or iced tea.'],

  ['Teapot, small', 'Ấm trà nhỏ', 'teaware', 'teapot', 'bands', [0.85, 0.9], 380000, ['cobalt', 'iron'], 11, '350 ml', 'Pours two to three cups. The lid has a small vent hole so it pours cleanly.'],
  ['Teapot, family', 'Ấm trà lớn', 'teaware', 'teapot', 'leaf', [1.05, 1.05], 520000, ['cobalt', 'celadon', 'ash'], 7, '750 ml', 'A larger pot for the whole table, painted with bamboo leaves.'],
  ['Tea set for four', 'Bộ ấm chén', 'teaware', 'teapot', 'waves', [1, 1], 890000, ['cobalt', 'indigo'], 4, 'Pot 500 ml, 4 cups 90 ml', 'One teapot and four matching tea cups, packed in a paper box.'],
  ['Tea caddy', 'Hũ đựng trà', 'teaware', 'jar', 'dots', [0.75, 0.85], 210000, ['celadon', 'cobalt', 'crackle'], 19, '9 cm tall', 'A small lidded jar that keeps loose tea dry.'],

  ['Bud vase', 'Lọ cắm hoa nhỏ', 'vases', 'vase', 'none', [0.7, 0.75], 140000, ['celadon', 'indigo', 'moss', 'ash'], 48, '12 cm tall', 'For one stem. The narrow neck holds it upright.'],
  ['Bottle vase', 'Bình tỏi', 'vases', 'vase', 'bands', [0.95, 1.1], 450000, ['cobalt', 'crackle', 'iron'], 8, '28 cm tall', 'A garlic-mouth bottle, a shape the village has made for centuries.'],
  ['Lotus vase', 'Bình hoa sen', 'vases', 'vase', 'leaf', [1.1, 1.15], 760000, ['cobalt', 'celadon'], 3, '34 cm tall', 'Painted with lotus leaves. Tall enough for branches.'],
  ['Drip vase', 'Bình men chảy', 'vases', 'vase', 'drip', [1, 1], 520000, ['iron', 'ash', 'moss'], 12, '24 cm tall', 'A second glaze is poured over the shoulder and left to run in the kiln.'],
  ['Crackle vase', 'Bình rạn', 'vases', 'vase', 'crackle', [1.05, 1.05], 610000, ['crackle'], 5, '26 cm tall', 'Rubbed with tea after firing so the crackle lines show dark.'],

  ['Fish sauce jar', 'Hũ nước mắm', 'jars', 'jar', 'bands', [0.9, 0.95], 240000, ['cobalt', 'iron'], 21, '1 litre', 'A lidded jar with a wide mouth, for sauce, pickles or salt.'],
  ['Pickle crock', 'Vại muối dưa', 'jars', 'jar', 'none', [1.15, 1.1], 590000, ['iron', 'ash'], 6, '4 litres', 'A heavy crock for pickled mustard greens. Thick walls keep the temperature even.'],
  ['Rice jar', 'Hũ gạo', 'jars', 'jar', 'waves', [1.1, 1.15], 720000, ['cobalt', 'indigo', 'celadon'], 4, '10 kg of rice', 'A large jar that keeps rice dry and away from insects.'],
  ['Spice pot', 'Hũ gia vị', 'jars', 'jar', 'dots', [0.65, 0.7], 95000, ['cobalt', 'celadon', 'moss', 'crackle'], 70, '150 ml', 'Small lidded pots for sugar, salt and pepper by the stove.'],
  ['Honey jar', 'Hũ mật ong', 'jars', 'jar', 'drip', [0.8, 0.85], 180000, ['iron', 'ash'], 15, '500 ml', 'A rounded jar with a notch in the lid for a spoon.'],
]

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')

export function seedProducts(): Product[] {
  const now = Date.now()
  return ROWS.map(([name, vn, category, shape, deco, scale, price, glazes, stock, size, description], i) => ({
    id: `p_${i + 1}`,
    // every third piece is on sale; demo ratings are deterministic so screenshots stay stable
    compareAt: i % 3 === 1 ? Math.round(price / 0.7 / 1000) * 1000 : undefined,
    rating: 3.5 + ((i * 7) % 6) / 4,
    reviews: 4 + ((i * 13) % 57),
    sku: `LM-${String(101 + i * 3).padStart(4, '0')}`,
    slug: slugify(name),
    name,
    vn,
    category,
    shape,
    deco,
    scale,
    price,
    glazes,
    stock,
    size,
    description,
    // stagger "added" dates so sorting by newest is meaningful
    createdAt: new Date(now - ((i * 37) % 90) * 86_400_000).toISOString(),
  }))
}

export function seedOrders(products: Product[]): Order[] {
  const p = (slug: string) => products.find((x) => x.slug === slug)!
  const day = 86_400_000
  const now = Date.now()
  const mk = (
    n: number,
    daysAgo: number,
    status: Order['status'],
    lines: [string, GlazeId, number][],
  ): Order => {
    const items = lines.map(([slug, glaze, qty]) => {
      const prod = p(slug)
      return { productId: prod.id, name: prod.name, glaze, price: prod.price, qty }
    })
    const subtotal = items.reduce((s, it) => s + it.price * it.qty, 0)
    const shippingFee = subtotal >= FREE_SHIPPING ? 0 : SHIPPING.standard
    const discount = 0
    const flow: Order['status'][] = status === 'cancelled' ? ['placed', 'cancelled'] : ['placed', 'packed', 'shipped', 'delivered']
    const upTo = flow.indexOf(status)
    const placedAt = now - daysAgo * day
    return {
      id: `o_${n}`,
      number: `LM-${n}`,
      createdAt: new Date(placedAt).toISOString(),
      items,
      subtotal,
      discount,
      shippingFee,
      total: subtotal + shippingFee,
      contact: { name: 'Trần Minh Anh', phone: '0912 345 678', email: 'minhanh@example.com' },
      address: { street: '18 Ngõ Huế', district: 'Hai Bà Trưng', city: 'Hà Nội' },
      shipping: 'standard',
      payment: n % 2 ? 'cod' : 'transfer',
      status,
      history: flow.slice(0, upTo + 1).map((s, i) => ({ status: s, at: new Date(placedAt + i * day * 0.8).toISOString() })),
    }
  }
  return [
    mk(1041, 1, 'placed', [['noodle-bowl', 'cobalt', 4], ['dipping-bowl', 'cobalt', 4]]),
    mk(1038, 5, 'shipped', [['teapot-small', 'iron', 1], ['tea-cup', 'crackle', 4]]),
    mk(1032, 19, 'delivered', [['bud-vase', 'celadon', 2]]),
    mk(1027, 34, 'cancelled', [['rice-jar', 'indigo', 1]]),
  ]
}

export const FREE_SHIPPING = 1_000_000
export const SHIPPING = { standard: 30_000, express: 60_000 } as const

export const COUPONS: Coupon[] = [
  { code: 'LOMEN10', percent: 10, minSubtotal: 0, label: '10% off your order' },
  { code: 'BATTRANG20', percent: 20, minSubtotal: 800_000, label: '20% off orders over 800.000₫' },
]
