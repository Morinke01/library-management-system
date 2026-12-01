import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'

export default function NotFoundPage() {
  return (
    <div className="site-shell">
      <header className="site-header">
        <Link className="brand" to="/" aria-label="Open Shelf home"><span className="brand-mark"><span /></span><span>open<span className="brand-light">shelf</span></span></Link>
        <Navbar />
      </header>
      <main className="not-found">
        <p className="eyebrow">404 · SHELF NOT FOUND</p>
        <h1>This page isn’t on our shelves.</h1>
        <p>Let’s get you back to the books.</p>
        <Link className="button button-dark" to="/">Back to the catalog <span aria-hidden="true">→</span></Link>
      </main>
      <footer className="site-footer"><Link to="/">← Back to the shelves</Link><span>Open Shelf · Community library</span></footer>
    </div>
  )
}
