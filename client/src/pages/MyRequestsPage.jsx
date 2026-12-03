import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import api from '../lib/api'

export default function MyRequestsPage() {
  const [requests, setRequests] = useState([])
  const [waitlist, setWaitlist] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([api.get('/borrow-requests/mine'), api.get('/borrow-requests/waitlist/mine')])
      .then(([borrowResponse, waitlistResponse]) => {
        setRequests(borrowResponse.data)
        setWaitlist(waitlistResponse.data)
      })
      .catch((err) => setError(err.response?.data?.message || 'Could not load your library activity.'))
      .finally(() => setLoading(false))
  }, [])

  async function cancelWaitlist(entryId) {
    try {
      await api.patch(`/borrow-requests/waitlist/${entryId}/cancel`)
      setWaitlist((entries) => entries.map((entry) => entry.id === entryId ? { ...entry, status: 'CANCELLED' } : entry))
    } catch (err) {
      setError(err.response?.data?.message || 'Could not cancel your waitlist entry.')
    }
  }

  return (
    <div className="site-shell">
      <header className="site-header"><Link className="brand" to="/"><span className="brand-mark"><span /></span><span>open<span className="brand-light">shelf</span></span></Link><Navbar /></header>
      <main className="form-page wide-page">
        <p className="eyebrow">YOUR LIBRARY</p>
        <h1>My borrow requests</h1>
        <p className="page-lede">Requests from your reading list appear here with their current status.</p>
        {loading && <p role="status">Loading your requests…</p>}
        {error && <p className="form-message error" role="alert">{error}</p>}
        {!loading && !error && <section className="waitlist-section" aria-labelledby="waitlist-heading">
          <h2 id="waitlist-heading">Book waitlist</h2>
          {waitlist.length === 0 ? <p>You haven’t joined a waitlist yet.</p> : <div className="table-wrap"><table className="data-table"><thead><tr><th>Book</th><th>Joined</th><th>Status</th><th>Action</th></tr></thead><tbody>
            {waitlist.map((entry) => <tr key={entry.id}><td>{entry.book.title}<small>by {entry.book.author}</small></td><td>{new Date(entry.createdAt).toLocaleDateString()}</td><td><span className={`status-pill status-${entry.status.toLowerCase()}`}>{entry.status}</span></td><td>{entry.status === 'WAITING' ? <button type="button" onClick={() => cancelWaitlist(entry.id)}>Leave waitlist</button> : '—'}</td></tr>)}
          </tbody></table></div>}
          <p className="form-hint">When a copy is returned, the next person in line is automatically moved into borrow requests.</p>
        </section>}
        {!loading && !error && requests.length === 0 && <div className="empty-state"><p>You haven’t sent any borrow requests yet.</p><Link to="/#catalog">Browse books</Link></div>}
        {requests.length > 0 && <div className="table-wrap"><table className="data-table"><thead><tr><th>Book</th><th>Requested</th><th>Status</th><th>Due date</th><th>Fine</th></tr></thead><tbody>
          {requests.map((request) => <tr key={request.id}><td>{request.bookTitle}<small>by {request.bookAuthor}</small></td><td>{new Date(request.requestDate).toLocaleDateString()}</td><td><span className={`status-pill status-${request.status.toLowerCase()}`}>{request.status}</span></td><td>{request.dueDate ? new Date(request.dueDate).toLocaleDateString() : '—'}</td><td>{request.fineAmount ? request.fineAmount.toLocaleString() : '—'}</td></tr>)}
        </tbody></table></div>}
      </main>
      <footer className="site-footer"><Link to="/#catalog">← Back to the shelves</Link><span>Open Shelf · Community library</span></footer>
    </div>
  )
}
