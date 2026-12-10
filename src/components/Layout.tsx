import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { CATEGORIES, FREE_SHIPPING, GLAZE_LIST } from '@/api/catalog'
import { useCartCount } from '@/store/cart'
import { useWishlist } from '@/store/wishlist'
import { useUi } from '@/store/ui'
import { useResetDemo } from '@/hooks/queries'
import { money } from '@/lib/format'
import { Icon } from './Icon'

export function Layout() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="app">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <UtilityBar />
      <Header />
      <main id="main" className="main">
        <Outlet />
      </main>
      <Footer />
      <Toasts />
    </div>
  )
}

function UtilityBar() {
  return (
    <div className="util">
      <ul className="util-in">
        <li>
          <Icon name="shield" size={14} /> Buyer protection
        </li>
        <li>
          <Icon name="truck" size={14} /> Free delivery over {money(FREE_SHIPPING)}
        </li>
        <li className="util-hide">
          <Link to="/orders">Track an order</Link>
        </li>
        <li className="util-strong">
          <Icon name="phone" size={14} /> Call us: 0900 000 000
        </li>
        <li className="util-strong util-hide">
          <Icon name="chat" size={14} /> Chat on Zalo
        </li>
      </ul>
    </div>
  )
}

/** A small disclosure menu that closes on outside click, Escape and navigation. */
function Menu({ label, children, className = '', align = 'left' }: { label: ReactNode; children: ReactNode; className?: string; align?: 'left' | 'right' }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const { pathname, search } = useLocation()
  useEffect(() => {
    setOpen(false)
  }, [pathname, search])
  useEffect(() => {
    if (!open) return
    const off = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', off)
    document.addEventListener('keydown', off)
    return () => {
      document.removeEventListener('mousedown', off)
      document.removeEventListener('keydown', off)
    }
  }, [open])
  return (
    <div className={`menu ${className}`} ref={ref}>
      <button type="button" className="menu-btn" aria-expanded={open} onClick={() => setOpen(!open)}>
        {label}
      </button>
      {open && <div className={`menu-pop menu-${align}`}>{children}</div>}
    </div>
  )
}

function Header() {
  const count = useCartCount()
  const wished = useWishlist((s) => s.ids.length)
  return (
    <header className="bar">
      <div className="bar-in">
        <Link to="/" className="logo" aria-label="Lò Men, home">
          <span className="logo-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" width="34" height="34">
              <circle cx="16" cy="16" r="16" fill="#FFD23F" />
              <path d="M7 13h18c0 6-4 10-9 10s-9-4-9-10z" fill="#111" />
              <path d="M13 23h6v2h-6z" fill="#111" />
            </svg>
          </span>
          <span className="logo-text">
            <b>Lò Men</b>
            <small>Bát Tràng</small>
          </span>
        </Link>

        <nav className="nav" aria-label="Main">
          <Menu
            label={
              <>
                Catalogue <Icon name="chevron" size={16} />
              </>
            }
          >
            <ul>
              <li>
                <Link to="/">All pieces</Link>
              </li>
              {CATEGORIES.map((c) => (
                <li key={c.id}>
                  <Link to={`/?cat=${c.id}`}>{c.name}</Link>
                </li>
              ))}
            </ul>
          </Menu>
          <Menu
            className="nav-hide"
            label={
              <>
                Glazes <Icon name="chevron" size={16} />
              </>
            }
          >
            <ul>
              {GLAZE_LIST.map((g) => (
                <li key={g.id}>
                  <Link to={`/?glaze=${g.id}`}>
                    <span className="dot" style={{ background: g.body }} aria-hidden="true" /> {g.name}
                  </Link>
                </li>
              ))}
            </ul>
          </Menu>
          <Link to="/?sale=1" className="offers">
            Offers <Icon name="flame" size={15} fill className="flame" />
          </Link>
        </nav>

        <HeaderSearch />

        <div className="bar-icons">
          <NavLink to="/wishlist" className="icon-btn" aria-label={`Wishlist, ${wished} saved`}>
            <Icon name="heart" size={22} />
            {wished > 0 && <b className="badge">{wished}</b>}
          </NavLink>
          <NavLink to="/cart" className="icon-btn" aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}>
            <Icon name="cart" size={22} />
            {count > 0 && <b className="badge">{count}</b>}
          </NavLink>
          <Menu align="right" label={<span className="avatar" aria-label="Account menu">MA</span>}>
            <p className="menu-head">
              Trần Minh Anh
              <small>Demo customer</small>
            </p>
            <ul>
              <li>
                <Link to="/orders">My orders</Link>
              </li>
              <li>
                <Link to="/wishlist">Wishlist</Link>
              </li>
              <li>
                <Link to="/desk">Shop desk (seller view)</Link>
              </li>
            </ul>
          </Menu>
        </div>
      </div>
    </header>
  )
}

function HeaderSearch() {
  const [params] = useSearchParams()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const urlQ = pathname === '/' ? (params.get('q') ?? '') : ''
  const [q, setQ] = useState(urlQ)
  useEffect(() => {
    setQ(urlQ)
  }, [urlQ])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const next = new URLSearchParams(pathname === '/' ? params : undefined)
    if (q.trim()) next.set('q', q.trim())
    else next.delete('q')
    next.delete('page')
    navigate({ pathname: '/', search: next.toString() })
  }
  return (
    <form role="search" className="search" onSubmit={submit}>
      <label htmlFor="site-q" className="sr-only">
        Search the catalogue
      </label>
      <Icon name="search" size={17} />
      <input id="site-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the catalogue" />
    </form>
  )
}

function Footer() {
  const reset = useResetDemo()
  const toast = useUi((s) => s.toast)
  return (
    <footer className="foot">
      <div className="foot-in">
        <div>
          <b>Lò Men</b>
          <p>Handmade bowls, plates, teaware and vases from a family kiln in Bát Tràng, Hà Nội.</p>
        </div>
        <ul>
          {CATEGORIES.map((c) => (
            <li key={c.id}>
              <Link to={`/?cat=${c.id}`}>{c.name}</Link>
            </li>
          ))}
        </ul>
        <ul>
          <li>
            <Link to="/orders">My orders</Link>
          </li>
          <li>
            <Link to="/desk">Shop desk</Link>
          </li>
          <li>
            <button
              type="button"
              className="link-btn"
              disabled={reset.isPending}
              onClick={() =>
                reset.mutate(undefined, { onSuccess: () => toast({ tone: 'ok', text: 'Demo data restored. Your cart is empty again.' }) })
              }
            >
              {reset.isPending ? 'Restoring…' : 'Restore demo data'}
            </button>
          </li>
        </ul>
      </div>
    </footer>
  )
}

function Toasts() {
  const toasts = useUi((s) => s.toasts)
  const dismiss = useUi((s) => s.dismiss)
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast-${t.tone}`}>
          <span>{t.text}</span>
          {t.link && (
            <Link to={t.link.to} onClick={() => dismiss(t.id)}>
              {t.link.label}
            </Link>
          )}
          <button type="button" className="toast-x" aria-label="Dismiss" onClick={() => dismiss(t.id)}>
            <Icon name="x" size={16} />
          </button>
        </div>
      ))}
    </div>
  )
}
