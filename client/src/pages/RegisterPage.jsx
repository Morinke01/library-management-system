import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../lib/api'
import { mergeGuestReadingList } from '../context/ReadingListContext'

export default function RegisterPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })
  async function handleSubmit(e) {
    e.preventDefault(); setError('')
    try { const { data } = await api.post('/auth/register', form); localStorage.setItem('access_token', data.access_token); mergeGuestReadingList(data.user.id); navigate('/') }
    catch (err) { setError(err.response?.data?.message || 'Unable to create your account.') }
  }
  return <main className="auth-page"><h1>Create account</h1><form onSubmit={handleSubmit}>
    <label>Name<input name="name" autoComplete="name" required value={form.name} onChange={handleChange} /></label>
    <label>Email<input name="email" type="email" autoComplete="email" required value={form.email} onChange={handleChange} /></label>
    <label>Password<input name="password" type="password" autoComplete="new-password" minLength="8" required value={form.password} onChange={handleChange} /></label>
    {error && <p role="alert">{error}</p>}<button type="submit">Register</button>
  </form><p>Already registered? <Link to="/login">Log in</Link></p></main>
}
