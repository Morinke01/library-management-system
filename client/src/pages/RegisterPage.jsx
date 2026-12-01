import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../lib/api'
import { mergeGuestReadingList } from '../context/readingListStore'
import Navbar from '../components/Navbar'
import { useReadingList } from '../context/ReadingListContext'

export default function RegisterPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { activateUser } = useReadingList()
  const navigate = useNavigate()
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })
  async function handleSubmit(e) {
    e.preventDefault(); setError(''); setSubmitting(true)
    try { const { data } = await api.post('/auth/register', form); localStorage.setItem('access_token', data.access_token); localStorage.setItem('user', JSON.stringify(data.user)); activateUser(data.user.id, mergeGuestReadingList(data.user.id)); navigate('/') }
    catch (err) { setError(err.response?.data?.message || 'Unable to create your account.') }
    finally { setSubmitting(false) }
  }
  return <div className="site-shell auth-shell">
    <header className="site-header"><Link className="brand" to="/" aria-label="Open Shelf home"><span className="brand-mark"><span /></span><span>open<span className="brand-light">shelf</span></span></Link><Navbar /></header>
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <p className="eyebrow">A LITTLE MORE WELL READ</p>
        <h1 id="auth-title">Create account</h1>
        <p className="auth-description">Join the community. Save books you love and request them when you’re ready.</p>
        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="register-name">Name<input id="register-name" name="name" autoComplete="name" placeholder="Your name" required value={form.name} onChange={handleChange} /></label>
          <label htmlFor="register-email">Email<input id="register-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required value={form.email} onChange={handleChange} /></label>
          <label htmlFor="register-password">Password<input id="register-password" name="password" type="password" autoComplete="new-password" minLength="8" maxLength="72" pattern="(?=.*[A-Za-z]).{8,72}" title="Use at least 8 characters and include a letter." placeholder="At least 8 characters and one letter" required value={form.password} onChange={handleChange} /></label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="auth-submit" type="submit" disabled={submitting}>{submitting ? 'Creating account…' : 'Create your account'} <span aria-hidden="true">→</span></button>
        </form>
        <p className="auth-switch">Already registered? <Link to="/login">Log in</Link></p>
      </section>
      <div className="auth-aside" aria-hidden="true"><span className="auth-orbit orbit-one" /><span className="auth-orbit orbit-two" /><p>“A good book is<br />a place to go.”</p><span className="auth-aside-caption">YOUR NEXT CHAPTER STARTS HERE</span></div>
    </main>
    <footer className="site-footer"><Link to="/">← Back to the shelves</Link><span>Open Shelf · Community library</span></footer>
  </div>
}
