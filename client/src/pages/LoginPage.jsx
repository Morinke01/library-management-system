import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../lib/api'
import { mergeGuestReadingList } from '../context/readingListStore'
import Navbar from '../components/Navbar'
import { useReadingList } from '../context/ReadingListContext'

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { activateUser } = useReadingList()
  const navigate = useNavigate()
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })
  async function handleSubmit(e) {
    e.preventDefault(); setError(''); setSubmitting(true)
    try { const { data } = await api.post('/auth/login', form); localStorage.setItem('access_token', data.access_token); localStorage.setItem('user', JSON.stringify(data.user)); activateUser(data.user.id, mergeGuestReadingList(data.user.id)); navigate(data.user.role === 'LIBRARIAN' ? '/admin' : '/') }
    catch (err) { setError(err.response?.data?.message || 'Unable to log in. Please check your details.') }
    finally { setSubmitting(false) }
  }
  return <div className="site-shell auth-shell">
    <header className="site-header"><Link className="brand" to="/" aria-label="Open Shelf home"><span className="brand-mark"><span /></span><span>open<span className="brand-light">shelf</span></span></Link><Navbar /></header>
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <p className="eyebrow">WELCOME BACK</p>
        <h1 id="auth-title">Log in</h1>
        <p className="auth-description">Pick up where you left off and return to the books waiting for you.</p>
        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="login-email">Email<input id="login-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required value={form.email} onChange={handleChange} /></label>
          <label htmlFor="login-password">Password<input id="login-password" name="password" type="password" autoComplete="current-password" placeholder="Your password" required value={form.password} onChange={handleChange} /></label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="auth-submit" type="submit" disabled={submitting}>{submitting ? 'Signing in…' : 'Log in'} <span aria-hidden="true">→</span></button>
        </form>
        <p className="auth-switch">New here? <Link to="/register">Create an account</Link></p>
      </section>
      <div className="auth-aside" aria-hidden="true"><span className="auth-orbit orbit-one" /><span className="auth-orbit orbit-two" /><p>“Take your time.<br />Stay a little.”</p><span className="auth-aside-caption">THE SHELVES ARE WAITING</span></div>
    </main>
    <footer className="site-footer"><Link to="/">← Back to the shelves</Link><span>Open Shelf · Community library</span></footer>
  </div>
}
