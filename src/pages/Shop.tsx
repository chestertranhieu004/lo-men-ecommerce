import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CATEGORIES, GLAZES, GLAZE_LIST } from '@/api/catalog'
import type { Category, GlazeId, ProductQuery } from '@/api/types'
import { useProducts } from '@/hooks/queries'
import { useDebounced } from '@/hooks/useDebounced'
import { ProductCard } from '@/components/ProductCard'
import { ErrorNote, Skeleton } from '@/components/bits'
import { Icon } from '@/components/Icon'
import { money, plural } from '@/lib/format'

const PRICE_CEIL = 900_000
const SORTS: { id: NonNullable<ProductQuery['sort']>; label: string }[] = [
  { id: 'relevant', label: 'Relevant' },
  { id: 'popular', label: 'Popular' },
  { id: 'new', label: 'Newest' },
  { id: 'price-asc', label: 'Lowest price' },
  { id: 'price-desc', label: 'Highest price' },
]
const num = (v: string | null) => (v && !Number.isNaN(+v) ? +v : undefined)

export function Shop() {
  const [params, setParams] = useSearchParams()
  const [filtersOpen, setFiltersOpen] = useState(false)

  const query: ProductQuery = {
    q: params.get('q') ?? undefined,
    category: (params.get('cat') as Category) ?? undefined,
    glaze: (params.get('glaze') as GlazeId) ?? undefined,
    min: num(params.get('min')),
    max: num(params.get('max')),
    inStock: params.get('stock') === '1',
    onSale: params.get('sale') === '1',
    sort: (params.get('sort') as ProductQuery['sort']) ?? 'relevant',
    page: num(params.get('page')) ?? 1,
    pageSize: 12,
  }
  const { data, isPending, isError, error, refetch, isPlaceholderData } = useProducts(query)

  const update = (patch: Record<string, string | number | undefined | null>) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined || v === null || v === '') next.delete(k)
      else next.set(k, String(v))
    }
    if (!('page' in patch)) next.delete('page')
    setParams(next)
  }

  const catName = query.category && CATEGORIES.find((c) => c.id === query.category)!.name
  const title = query.q ? `Search results: ${query.q}` : query.onSale ? 'Offers' : catName ?? (query.glaze ? `${GLAZES[query.glaze].name} glaze` : 'All pieces')
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1
  const activeCount = [query.category, query.glaze, query.min ?? query.max, query.inStock || undefined, query.onSale || undefined].filter((v) => v != null).length

  return (
    <div className="wrap shop">
      <aside className={`filters ${filtersOpen ? 'is-open' : ''}`} aria-label="Filters">
        <div className="filters-head">
          <h2>Advanced search</h2>
          <button type="button" className="icon-btn filters-close" onClick={() => setFiltersOpen(false)} aria-label="Close filters">
            <Icon name="x" />
          </button>
        </div>

        <fieldset className="fgroup">
          <legend>Categories</legend>
          <Radio name="cat" checked={!query.category} onSelect={() => update({ cat: undefined })} label="All pieces" count={data ? Object.values(data.categoryCounts).reduce((a, b) => a + b, 0) : undefined} />
          {CATEGORIES.map((c) => (
            <Radio key={c.id} name="cat" checked={query.category === c.id} onSelect={() => update({ cat: c.id })} label={c.name} count={data?.categoryCounts[c.id]} />
          ))}
        </fieldset>

        <fieldset className="fgroup">
          <legend>Price range</legend>
          <PriceSlider min={query.min} max={query.max} onChange={(min, max) => update({ min, max })} />
        </fieldset>

        <fieldset className="fgroup">
          <legend>Glaze colour</legend>
          <div className="color-row">
            {GLAZE_LIST.map((g) => (
              <button
                key={g.id}
                type="button"
                className="color"
                style={{ background: g.body }}
                aria-pressed={query.glaze === g.id}
                aria-label={g.name}
                title={g.name}
                onClick={() => update({ glaze: query.glaze === g.id ? undefined : g.id })}
              >
                {query.glaze === g.id && <Icon name="check" size={14} />}
              </button>
            ))}
          </div>
          {query.glaze && <p className="fhint">{GLAZES[query.glaze].name}</p>}
        </fieldset>

        <fieldset className="fgroup">
          <legend>Availability</legend>
          <label className="check">
            <input type="checkbox" checked={!!query.inStock} onChange={(e) => update({ stock: e.target.checked ? 1 : undefined })} />
            In stock only
          </label>
          <label className="check">
            <input type="checkbox" checked={!!query.onSale} onChange={(e) => update({ sale: e.target.checked ? 1 : undefined })} />
            On sale
          </label>
        </fieldset>

        {activeCount > 0 && (
          <button type="button" className="btn btn-outline btn-block" onClick={() => setParams(query.q ? { q: query.q } : {})}>
            Clear filters
          </button>
        )}
        <button type="button" className="btn btn-dark btn-block filters-show" onClick={() => setFiltersOpen(false)}>
          Show {data ? plural(data.total, 'piece') : 'results'}
        </button>
      </aside>

      <section className="results" aria-labelledby="results-h" aria-busy={isPending || isPlaceholderData}>
        <h1 id="results-h" className="results-h">
          {title}
          {data && <span className="count-pill">{data.total}</span>}
        </h1>
        <div className="sortbar">
          <span className="sort-label" id="sort-l">
            Sort by
          </span>
          <div className="pills" role="group" aria-labelledby="sort-l">
            {SORTS.map((s) => (
              <button key={s.id} type="button" className="pill-btn" aria-pressed={query.sort === s.id} onClick={() => update({ sort: s.id === 'relevant' ? undefined : s.id })}>
                {s.label}
              </button>
            ))}
          </div>
          <button type="button" className="btn btn-outline filters-toggle" onClick={() => setFiltersOpen(true)}>
            Filters{activeCount ? ` (${activeCount})` : ''}
          </button>
        </div>

        {isError && <ErrorNote error={error} retry={() => refetch()} />}

        {isPending && (
          <ul className="grid">
            {Array.from({ length: 6 }, (_, i) => (
              <li key={i}>
                <div className="card-img" />
                <Skeleton w="70%" />
                <Skeleton w="40%" />
              </li>
            ))}
          </ul>
        )}

        {data && data.total === 0 && (
          <div className="empty">
            <h2>No pieces match these filters.</h2>
            <p>Try a wider price range or another glaze colour.</p>
            <button type="button" className="btn btn-dark" onClick={() => setParams({})}>
              Clear all filters
            </button>
          </div>
        )}

        {data && data.total > 0 && (
          <ul className={`grid ${isPlaceholderData ? 'is-stale' : ''}`}>
            {data.data.map((p) => (
              <li key={p.id}>
                <ProductCard product={p} glaze={query.glaze && p.glazes.includes(query.glaze) ? query.glaze : p.glazes[0]} />
              </li>
            ))}
          </ul>
        )}

        {pages > 1 && (
          <nav className="pager" aria-label="Pages">
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <button key={n} type="button" aria-current={n === query.page ? 'page' : undefined} onClick={() => update({ page: n === 1 ? undefined : n })}>
                {n}
              </button>
            ))}
          </nav>
        )}
      </section>
      {filtersOpen && <div className="scrim" onClick={() => setFiltersOpen(false)} />}
    </div>
  )
}

function Radio({ name, checked, onSelect, label, count }: { name: string; checked: boolean; onSelect: () => void; label: string; count?: number }) {
  return (
    <label className={`radio ${count === 0 && !checked ? 'is-empty' : ''}`}>
      <input type="radio" name={name} checked={checked} onChange={onSelect} />
      <span>
        {label}
        {count != null && <span className="radio-n"> ({count})</span>}
      </span>
    </label>
  )
}

function PriceSlider({ min, max, onChange }: { min?: number; max?: number; onChange: (min?: number, max?: number) => void }) {
  const [lo, setLo] = useState(min ?? 0)
  const [hi, setHi] = useState(max ?? PRICE_CEIL)
  useEffect(() => {
    setLo(min ?? 0)
  }, [min])
  useEffect(() => {
    setHi(max ?? PRICE_CEIL)
  }, [max])
  const dLo = useDebounced(lo, 450)
  const dHi = useDebounced(hi, 450)
  useEffect(() => {
    const a = dLo > 0 ? dLo : undefined
    const b = dHi < PRICE_CEIL ? dHi : undefined
    if (a !== min || b !== max) onChange(a, b)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dLo, dHi])

  const pct = (v: number) => (v / PRICE_CEIL) * 100
  return (
    <div className="slider">
      <div className="slider-track">
        <span style={{ left: `${pct(lo)}%`, right: `${100 - pct(hi)}%` }} />
        <input type="range" min={0} max={PRICE_CEIL} step={10_000} value={lo} aria-label="Minimum price" aria-valuetext={money(lo)} onChange={(e) => setLo(Math.min(+e.target.value, hi - 10_000))} />
        <input type="range" min={0} max={PRICE_CEIL} step={10_000} value={hi} aria-label="Maximum price" aria-valuetext={money(hi)} onChange={(e) => setHi(Math.max(+e.target.value, lo + 10_000))} />
      </div>
      <p className="slider-vals">
        <span>{money(lo)}</span>
        <span>to</span>
        <span>{hi >= PRICE_CEIL ? `${money(PRICE_CEIL)}+` : money(hi)}</span>
      </p>
    </div>
  )
}
