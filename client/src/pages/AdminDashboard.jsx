import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import api from '../lib/api'

function displayDate(value) {
  return value ? new Date(value).toLocaleDateString() : '—'
}

export default function AdminDashboard() {
  const [requests, setRequests] = useState([])
  const [bookings, setBookings] = useState([])
  const [dueDates, setDueDates] = useState({})
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState(null)
  const [message, setMessage] = useState(null)

  const loadDashboard = useCallback(async ({ preserveMessage = false } = {}) => {
    setLoading(true)
    if (!preserveMessage) setMessage(null)
    try {
      const [requestResult, bookingResult] = await Promise.all([api.get('/borrow-requests'), api.get('/bookings')])
      setRequests(requestResult.data)
      setBookings(bookingResult.data)
    } catch (error) {
      setMessage({ error: error.response?.data?.message || 'Could not load the librarian dashboard.' })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([api.get('/borrow-requests'), api.get('/bookings')])
      .then(([requestResult, bookingResult]) => {
        if (!active) return
        setRequests(requestResult.data)
        setBookings(bookingResult.data)
      })
      .catch((error) => {
        if (active) setMessage({ error: error.response?.data?.message || 'Could not load the librarian dashboard.' })
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  async function updateRequest(request, status) {
    setBusyId(`request-${request.id}`)
    setMessage(null)
    try {
      const dueDate = dueDates[request.id]
      await api.patch(`/borrow-requests/${request.id}`, {
        status,
        ...(status === 'APPROVED' && dueDate ? { dueDate: new Date(`${dueDate}T23:59:59`).toISOString() } : {}),
      })
      setMessage({ success: `Request for “${request.bookTitle}” updated.` })
      await loadDashboard({ preserveMessage: true })
    } catch (error) {
      setMessage({ error: error.response?.data?.message || 'Could not update this request.' })
    } finally {
      setBusyId(null)
    }
  }

  async function cancelBooking(booking) {
    setBusyId(`booking-${booking.id}`)
    setMessage(null)
    try {
      await api.patch(`/bookings/${booking.id}`, { status: 'CANCELLED' })
      setMessage({ success: 'Booking cancelled.' })
      await loadDashboard({ preserveMessage: true })
    } catch (error) {
      setMessage({ error: error.response?.data?.message || 'Could not cancel this booking.' })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="site-shell">
      <header className="site-header"><Link className="brand" to="/"><span className="brand-mark"><span /></span><span>open<span className="brand-light">shelf</span></span></Link><Navbar /></header>
      <main className="form-page wide-page admin-page">
        <p className="eyebrow">LIBRARIAN TOOLS</p>
        <div className="admin-title-row"><div><h1>Library desk</h1><p className="page-lede">Review requests, check fines, and manage study space bookings.</p></div><button className="secondary-button" type="button" onClick={loadDashboard} disabled={loading}>Refresh</button></div>
        {message?.error && <p className="form-message error" role="alert">{message.error}</p>}
        {message?.success && <p className="form-message success" role="status">{message.success}</p>}
        <section className="admin-section"><div className="section-heading"><h2>Borrow requests</h2><span>{requests.length} total</span></div>
          {loading ? <p>Loading requests…</p> : requests.length === 0 ? <p className="empty-state">No borrow requests yet. Patrons can submit books from the reading list.</p> :
            <div className="table-wrap"><table className="data-table"><thead><tr><th>Book / patron</th><th>Requested</th><th>Status</th><th>Due date</th><th>Fine</th><th>Actions</th></tr></thead><tbody>
              {requests.map((request) => <tr key={request.id}>
                <td>{request.bookTitle}<small>{request.bookAuthor} · {request.user?.name || request.user?.email}</small></td>
                <td>{displayDate(request.requestDate)}</td>
                <td><span className={`status-pill status-${request.status.toLowerCase()}`}>{request.status}</span></td>
                <td>{displayDate(request.dueDate)}</td>
                <td>{request.fineAmount ? request.fineAmount.toLocaleString() : '—'}</td>
                <td className="action-cell">
                  {request.status === 'REQUESTED' && <><label className="due-date-label">Due date<input aria-label={`Due date for ${request.bookTitle}`} type="date" value={dueDates[request.id] || ''} onChange={(event) => setDueDates((current) => ({ ...current, [request.id]: event.target.value }))} /></label><button className="small-action" disabled={busyId === `request-${request.id}`} onClick={() => updateRequest(request, 'APPROVED')}>Approve</button><button className="small-action quiet-action" disabled={busyId === `request-${request.id}`} onClick={() => updateRequest(request, 'CANCELLED')}>Reject</button></>}
                  {request.status === 'APPROVED' && <><button className="small-action" disabled={busyId === `request-${request.id}`} onClick={() => updateRequest(request, 'BORROWED')}>Mark borrowed</button><button className="small-action quiet-action" disabled={busyId === `request-${request.id}`} onClick={() => updateRequest(request, 'CANCELLED')}>Cancel</button></>}
                  {request.status === 'BORROWED' && <><button className="small-action" disabled={busyId === `request-${request.id}`} onClick={() => updateRequest(request, 'RETURNED')}>Mark returned</button>{request.dueDate && new Date(request.dueDate) < new Date() && <button className="small-action quiet-action" disabled={busyId === `request-${request.id}`} onClick={() => updateRequest(request, 'OVERDUE')}>Mark overdue</button>}</>}
                  {request.status === 'OVERDUE' && <button className="small-action" disabled={busyId === `request-${request.id}`} onClick={() => updateRequest(request, 'RETURNED')}>Mark returned</button>}
                  {!['REQUESTED', 'APPROVED', 'BORROWED', 'OVERDUE'].includes(request.status) && <span>Complete</span>}
                </td>
              </tr>)}
            </tbody></table></div>}
        </section>
        <section className="admin-section"><div className="section-heading"><h2>Space bookings</h2><span>{bookings.length} total</span></div>
          {loading ? <p>Loading bookings…</p> : bookings.length === 0 ? <p className="empty-state">No space bookings yet.</p> :
            <div className="table-wrap"><table className="data-table"><thead><tr><th>Space</th><th>Patron</th><th>Date</th><th>Time</th><th>Status</th><th>Action</th></tr></thead><tbody>
              {bookings.map((booking) => <tr key={booking.id}><td>{booking.space.name}<small>{booking.space.capacity} seats</small></td><td>{booking.user.name}<small>{booking.user.email}</small></td><td>{displayDate(booking.date)}</td><td>{new Date(booking.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' })}–{new Date(booking.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' })}</td><td><span className={`status-pill status-${booking.status.toLowerCase()}`}>{booking.status}</span></td><td>{booking.status === 'CONFIRMED' ? <button className="small-action quiet-action" disabled={busyId === `booking-${booking.id}`} onClick={() => cancelBooking(booking)}>Cancel booking</button> : '—'}</td></tr>)}
            </tbody></table></div>}
        </section>
      </main>
      <footer className="site-footer"><Link to="/">← Back to the shelves</Link><span>Open Shelf · Librarian desk</span></footer>
    </div>
  )
}
