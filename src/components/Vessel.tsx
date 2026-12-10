import { useId, type ReactNode } from 'react'
import { GLAZES } from '@/api/catalog'
import type { Deco, GlazeId, Product, Shape } from '@/api/types'

/**
 * Every product picture is drawn, not photographed: a half-profile per shape is mirrored,
 * smoothed, glazed and decorated. Changing the glaze on the product page redraws the piece.
 */
type Pt = [number, number]
const CX = 100
const GROUND = 190

const PROFILES: Record<Shape, Pt[]> = {
  bowl: [[72, 112], [71, 128], [62, 150], [44, 170], [30, 181], [29, 190]],
  plate: [[88, 166], [84, 175], [60, 185], [46, 190]],
  cup: [[42, 124], [41, 140], [35, 162], [26, 180], [24, 190]],
  mug: [[40, 98], [40, 120], [40, 168], [38, 184], [34, 190]],
  teapot: [[24, 102], [46, 111], [58, 133], [56, 160], [42, 182], [36, 190]],
  vase: [[17, 34], [13, 44], [12, 64], [22, 84], [44, 112], [50, 138], [44, 166], [32, 184], [30, 190]],
  jar: [[30, 78], [34, 86], [54, 106], [60, 134], [54, 166], [40, 186], [38, 190]],
}
const RIM_RY: Record<Shape, number> = { bowl: 9, plate: 17, cup: 6, mug: 6, teapot: 0, vase: 3, jar: 0 }

function rng(seed: string) {
  let h = 2166136261
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Catmull-Rom through the points, as cubic Béziers. */
function curve(pts: Pt[]) {
  let d = ''
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] ?? p2
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`
  }
  return d
}

function outline(half: Pt[]) {
  const right = half.map(([x, y]) => [CX + x, y] as Pt)
  const left = [...half].reverse().map(([x, y]) => [CX - x, y] as Pt)
  return `M${right[0][0]} ${right[0][1]}${curve(right)} L${left[0][0]} ${left[0][1]}${curve(left)} Z`
}

const f = (n: number) => n.toFixed(1)

function decoration(deco: Deco, box: { x0: number; x1: number; y0: number; y1: number }, color: string, rand: () => number, shape: Shape): ReactNode {
  const { x0, x1, y0, y1 } = box
  const h = y1 - y0
  const w = x1 - x0
  const at = (t: number) => y0 + h * t
  switch (deco) {
    case 'bands':
      if (shape === 'plate') {
        const cy = (y0 + y1) / 2
        return [0.92, 0.82, 0.3].map((k, i) => (
          <ellipse key={i} cx={CX} cy={cy} rx={(w / 2) * k} ry={(h / 2) * k} fill="none" stroke={color} strokeWidth={i === 2 ? 2.4 : 1.6} />
        ))
      }
      return (
        <g stroke={color} fill="none">
          <line x1={x0} x2={x1} y1={at(0.1)} y2={at(0.1)} strokeWidth={3.2} />
          <line x1={x0} x2={x1} y1={at(0.16)} y2={at(0.16)} strokeWidth={1.2} />
          <line x1={x0} x2={x1} y1={at(0.78)} y2={at(0.78)} strokeWidth={1.6} />
        </g>
      )
    case 'waves': {
      const rows = shape === 'plate' ? [0.5] : [0.38, 0.5]
      return rows.map((t, r) => {
        let d = `M${x0} ${f(at(t))}`
        for (let x = x0; x <= x1; x += 4) d += ` L${x} ${f(at(t) + Math.sin((x + r * 9) / 6) * 3.2)}`
        return <path key={r} d={d} stroke={color} strokeWidth={2} fill="none" strokeLinecap="round" />
      })
    }
    case 'dots': {
      const out: ReactNode[] = []
      const ys = shape === 'plate' ? [0.3, 0.5, 0.7] : [0.3, 0.46, 0.62]
      ys.forEach((t, r) => {
        for (let x = x0 + (r % 2 ? 7 : 0); x <= x1; x += 14) out.push(<circle key={`${r}-${x}`} cx={x} cy={at(t)} r={2.3} fill={color} />)
      })
      return out
    }
    case 'leaf': {
      const n = shape === 'plate' ? 5 : 4
      return Array.from({ length: n }, (_, i) => {
        const cx = x0 + w * (0.18 + (0.64 * i) / (n - 1)) + (rand() - 0.5) * 6
        const cy = at(0.5) + (rand() - 0.5) * h * 0.2
        const rot = -55 + rand() * 110
        return (
          <g key={i} transform={`rotate(${f(rot)} ${f(cx)} ${f(cy)})`}>
            <ellipse cx={cx} cy={cy} rx={4} ry={Math.min(13, h * 0.2)} fill={color} opacity={0.88} />
            <line x1={cx} x2={cx} y1={cy - Math.min(11, h * 0.17)} y2={cy + Math.min(16, h * 0.26)} stroke={color} strokeWidth={1} />
          </g>
        )
      })
    }
    case 'crackle': {
      const out: ReactNode[] = []
      for (let i = 0; i < 26; i++) {
        let x = x0 + rand() * w
        let y = y0 + rand() * h
        let d = `M${f(x)} ${f(y)}`
        for (let s = 0; s < 3; s++) {
          x += (rand() - 0.5) * 22
          y += (rand() - 0.5) * 16
          d += ` L${f(x)} ${f(y)}`
        }
        out.push(<path key={i} d={d} stroke={color} strokeWidth={0.6} fill="none" opacity={0.75} />)
      }
      return out
    }
    case 'drip': {
      if (shape === 'plate') return <ellipse cx={CX} cy={(y0 + y1) / 2} rx={w * 0.3} ry={h * 0.3} fill={color} opacity={0.85} />
      let d = `M${x0 - 2} ${y0 - 2} L${x1 + 2} ${y0 - 2} L${x1 + 2} ${f(at(0.22))}`
      for (let x = x1; x >= x0; x -= 9) {
        const len = 0.18 + rand() * 0.3
        d += ` Q${f(x - 2)} ${f(at(len + 0.08))} ${f(x - 4.5)} ${f(at(len))} Q${f(x - 7)} ${f(at(0.2))} ${f(x - 9)} ${f(at(0.22))}`
      }
      d += ` L${x0 - 2} ${f(at(0.22))} Z`
      return <path d={d} fill={color} />
    }
    default:
      return null
  }
}

interface Props {
  product: Pick<Product, 'id' | 'shape' | 'deco' | 'scale' | 'name'>
  glaze: GlazeId
  className?: string
  /** decorative copies (thumbnails next to a visible name) should be hidden from screen readers */
  decorative?: boolean
}

export function Vessel({ product, glaze, className, decorative }: Props) {
  const uid = useId().replace(/:/g, '')
  const g = GLAZES[glaze]
  const { shape, deco, scale } = product
  const [sw, sh] = scale
  const half = PROFILES[shape].map(([x, y]) => [x * sw, GROUND - (GROUND - y) * sh] as Pt)
  const top = half[0]
  const yBottom = GROUND
  const maxW = Math.max(...half.map((p) => p[0]))
  const rimRy = RIM_RY[shape] * (shape === 'plate' ? sw : 1)
  const rand = rng(product.id + glaze)
  const body = outline(half)
  const id = (s: string) => `${uid}-${s}`
  const dark = ['indigo', 'iron', 'moss'].includes(glaze)

  // decoration region: the body silhouette, or the upper face of a plate
  const isPlate = shape === 'plate'
  const box = isPlate
    ? { x0: CX - top[0], x1: CX + top[0], y0: top[1] - rimRy, y1: top[1] + rimRy }
    : { x0: CX - maxW, x1: CX + maxW, y0: top[1], y1: yBottom }

  return (
    <svg
      viewBox="0 0 200 200"
      className={className}
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : `${product.name} in ${g.name.toLowerCase()} glaze`}
    >
      <defs>
        <clipPath id={id('body')}>
          <path d={body} />
        </clipPath>
        <clipPath id={id('face')}>
          <ellipse cx={CX} cy={top[1]} rx={top[0]} ry={rimRy} />
        </clipPath>
        <linearGradient id={id('round')} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#0b1530" stopOpacity={dark ? 0.35 : 0.2} />
          <stop offset="0.28" stopColor="#fff" stopOpacity={dark ? 0.16 : 0.38} />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#0b1530" stopOpacity={dark ? 0.45 : 0.26} />
        </linearGradient>
        <linearGradient id={id('inside')} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#0b1530" stopOpacity="0.28" />
          <stop offset="1" stopColor="#0b1530" stopOpacity="0.02" />
        </linearGradient>
      </defs>

      <ellipse cx={CX} cy={GROUND + 1} rx={maxW * 0.95} ry={4} fill="#16203a" opacity={0.14} />

      {shape === 'teapot' && <Teapot sw={sw} sh={sh} color={g.body} />}
      {shape === 'mug' && (
        <path
          d={`M${CX + maxW - 2} ${f(top[1] + 18 * sh)} C${CX + maxW + 30} ${f(top[1] + 14 * sh)} ${CX + maxW + 30} ${f(top[1] + 62 * sh)} ${CX + maxW - 2} ${f(top[1] + 66 * sh)}`}
          stroke={g.body}
          strokeWidth={10}
          fill="none"
          strokeLinecap="round"
        />
      )}

      <path d={body} fill={g.body} />
      {!isPlate && <g clipPath={`url(#${id('body')})`}>{decoration(deco, box, g.deco, rand, shape)}</g>}
      <rect x={CX - maxW} y={yBottom - 5} width={maxW * 2} height={6} fill="#C9B596" clipPath={`url(#${id('body')})`} />
      <path d={body} fill={`url(#${id('round')})`} />

      {rimRy > 0 && (
        <>
          <ellipse cx={CX} cy={top[1]} rx={top[0]} ry={rimRy} fill={g.body} />
          {isPlate && <g clipPath={`url(#${id('face')})`}>{decoration(deco, box, g.deco, rand, shape)}</g>}
          <ellipse cx={CX} cy={top[1]} rx={top[0]} ry={rimRy} fill={`url(#${id('inside')})`} />
          <ellipse cx={CX} cy={top[1]} rx={top[0]} ry={rimRy} fill="none" stroke="#fff" strokeOpacity={0.5} strokeWidth={1} />
        </>
      )}
      {shape === 'jar' && <Lid x={top[0] + 2} y={top[1]} color={g.body} knob={8} />}
      {shape === 'teapot' && <Lid x={top[0] + 1} y={top[1]} color={g.body} knob={6} />}
    </svg>
  )
}

function Lid({ x, y, color, knob }: { x: number; y: number; color: string; knob: number }) {
  const h = x * 0.45
  return (
    <g>
      <path d={`M${CX - x} ${y} Q${CX} ${y - h * 2} ${CX + x} ${y} Z`} fill={color} />
      <path d={`M${CX - x} ${y} Q${CX} ${y - h * 2} ${CX + x} ${y} Z`} fill="#0b1530" opacity={0.08} />
      <ellipse cx={CX} cy={y - h - knob * 0.4} rx={knob} ry={knob * 0.7} fill={color} />
      <line x1={CX - x} x2={CX + x} y1={y} y2={y} stroke="#0b1530" strokeOpacity={0.25} strokeWidth={1} />
    </g>
  )
}

function Teapot({ sw, sh, color }: { sw: number; sh: number; color: string }) {
  const y = (v: number) => GROUND - (GROUND - v) * sh
  const x = (v: number) => CX + v * sw
  return (
    <g>
      {/* spout */}
      <path
        d={`M${f(x(-50))} ${f(y(150))} C${f(x(-70))} ${f(y(146))} ${f(x(-76))} ${f(y(122))} ${f(x(-90))} ${f(y(110))} L${f(x(-84))} ${f(y(104))} C${f(x(-72))} ${f(y(114))} ${f(x(-64))} ${f(y(128))} ${f(x(-48))} ${f(y(130))} Z`}
        fill={color}
      />
      <path
        d={`M${f(x(-50))} ${f(y(150))} C${f(x(-70))} ${f(y(146))} ${f(x(-76))} ${f(y(122))} ${f(x(-90))} ${f(y(110))} L${f(x(-84))} ${f(y(104))} C${f(x(-72))} ${f(y(114))} ${f(x(-64))} ${f(y(128))} ${f(x(-48))} ${f(y(130))} Z`}
        fill="#0b1530"
        opacity={0.16}
      />
      {/* handle */}
      <path
        d={`M${f(x(44))} ${f(y(120))} C${f(x(92))} ${f(y(112))} ${f(x(90))} ${f(y(166))} ${f(x(48))} ${f(y(168))}`}
        stroke={color}
        strokeWidth={9}
        fill="none"
        strokeLinecap="round"
      />
      <path
        d={`M${f(x(44))} ${f(y(120))} C${f(x(92))} ${f(y(112))} ${f(x(90))} ${f(y(166))} ${f(x(48))} ${f(y(168))}`}
        stroke="#0b1530"
        strokeOpacity={0.15}
        strokeWidth={9}
        fill="none"
        strokeLinecap="round"
      />
    </g>
  )
}
