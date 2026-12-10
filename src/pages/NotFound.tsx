import { Link } from 'react-router-dom'

export function NotFound() {
  return (
    <div className="wrap empty empty-page">
      <h1>This page is not on any shelf.</h1>
      <p>The link may be old, or the piece may have been retired.</p>
      <Link to="/" className="btn btn-dark">
        Go to the shop
      </Link>
    </div>
  )
}
