import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../lib/api'
import { mergeGuestReadingList } from '../context/ReadingListContext'

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })
  async function handleSubmit(e) {
    e.preventDefault(); setError('')
    try { const { data } = await api.post('/auth/login', form); localStorage.setItem('access_token', data.access_token); mergeGuestReadingList(data.user.id); navigate('/') }
    catch (err) { setError(err.response?.data?.message || 'Unable to log in. Please check your details.') }
  }
  return <main className="auth-page"><h1>Log in</h1><form onSubmit={handleSubmit}>
    <label>Email<input name="email" type="email" autoComplete="email" required value={form.email} onChange={handleChange} /></label>
    <label>Password<input name="password" type="password" autoComplete="current-password" required value={form.password} onChange={handleChange} /></label>
    {error && <p role="alert">{error}</p>}<button type="submit">Log in</button>
  </form><p>New here? <Link to="/register">Create an account</Link></p></main>
}
