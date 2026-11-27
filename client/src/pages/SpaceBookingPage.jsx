import { useState } from 'react'

const spaces = [{ id: '1', name: 'Room A (4 seats)' }, { id: '2', name: 'Room B (8 seats)' }, { id: '3', name: 'Quiet Study Desk' }]

export default function SpaceBookingPage() {
  const [form, setForm] = useState({ spaceId: '', date: '', startTime: '', endTime: '' })
  const [submitted, setSubmitted] = useState(false)
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })
  function handleSubmit(e) { e.preventDefault(); setSubmitted(true) }
  return <main className="booking-page"><h1>Book a study space</h1><form onSubmit={handleSubmit}>
    <label>Study space<select name="spaceId" required value={form.spaceId} onChange={handleChange}><option value="">Select a study space</option>{spaces.map((space) => <option key={space.id} value={space.id}>{space.name}</option>)}</select></label>
    <label>Date<input type="date" name="date" required value={form.date} onChange={handleChange} /></label>
    <label>Start time<input type="time" name="startTime" required value={form.startTime} onChange={handleChange} /></label>
    <label>End time<input type="time" name="endTime" required value={form.endTime} onChange={handleChange} /></label>
    <button type="submit">Request booking</button>{submitted && <p role="status">Booking request form is ready to connect to the booking service.</p>}
  </form></main>
}
