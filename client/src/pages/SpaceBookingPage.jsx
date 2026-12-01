import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import api from '../lib/api'

export default function SpaceBookingPage() {
  const [spaces, setSpaces] = useState([])
  const [form, setForm] = useState({ spaceId: '', date: '', startTime: '', endTime: '' })
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState(null)

  useEffect(() => {
    api.get('/bookings/spaces')
      .then(({ data }) => setSpaces(data))
      .catch((error) => setMessage({ error: error.response?.data?.message || 'Could not load study spaces.' }))
      .finally(() => setLoading(false))
  }, [])

  function handleChange(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setMessage(null)
    try {
      await api.post('/bookings', { ...form, spaceId: Number(form.spaceId) })
      setMessage({ success: 'Your booking is confirmed.' })
      setForm((current) => ({ ...current, startTime: '', endTime: '' }))
    } catch (error) {
      setMessage({ error: error.response?.data?.message || 'Unable to create the booking. Please try again.' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="site-shell">
      <header className="site-header">
        <Link className="brand" to="/" aria-label="Open Shelf home"><span className="brand-mark"><span /></span><span>open<span className="brand-light">shelf</span></span></Link>
        <Navbar />
      </header>
      <main className="form-page">
        <p className="eyebrow">MAKE ROOM TO THINK</p>
        <h1>Book a study space</h1>
        <p className="page-lede">Choose a room and time. We’ll check for conflicts before confirming.</p>
        <form className="app-form" onSubmit={handleSubmit}>
          <label>Study space
            <select name="spaceId" required value={form.spaceId} onChange={handleChange} disabled={loading || !spaces.length}>
              <option value="">{loading ? 'Loading spaces…' : spaces.length ? 'Select a study space' : 'No spaces available'}</option>
              {spaces.map((space) => <option key={space.id} value={space.id}>{space.name} · {space.capacity} {space.capacity === 1 ? 'seat' : 'seats'}</option>)}
            </select>
          </label>
          <label>Date<input type="date" name="date" required min={new Date().toISOString().slice(0, 10)} value={form.date} onChange={handleChange} /></label>
          <div className="form-row">
            <label>Start time<input type="time" name="startTime" required value={form.startTime} onChange={handleChange} /></label>
            <label>End time<input type="time" name="endTime" required value={form.endTime} onChange={handleChange} /></label>
          </div>
          {message?.error && <p className="form-message error" role="alert">{message.error}</p>}
          {message?.success && <p className="form-message success" role="status">{message.success}</p>}
          <button className="form-submit" type="submit" disabled={submitting || loading || !spaces.length}>{submitting ? 'Checking availability…' : 'Request booking'}</button>
        </form>
      </main>
      <footer className="site-footer"><Link to="/">← Back to the shelves</Link><span>Open Shelf · Community library</span></footer>
    </div>
  )
}
