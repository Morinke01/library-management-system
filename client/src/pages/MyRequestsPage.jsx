import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import api from '../lib/api'

export default function MyRequestsPage() {
  const [requests, setRequests] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/borrow-requests/mine')
      .then(({ data }) => setRequests(data))
      .catch((err) => setError(err.response?.data?.message || 'Could not load your borrow requests.'))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="site-shell">
      <header className="site-header"><Link className="brand" to="/"><span className="brand-mark"><span /></span><span>open<span className="brand-light">shelf</span></span></Link><Navbar /></header>
      <main className="form-page wide-page">
        <p className="eyebrow">YOUR LIBRARY</p>
        <h1>My borrow requests</h1>
        <p className="page-lede">Requests from your reading list appear here with their current status.</p>
        {loading && <p role="status">Loading your requests…</p>}
        {error && <p className="form-message error" role="alert">{error}</p>}
        {!loading && !error && requests.length === 0 && <div className="empty-state"><p>You haven’t sent any borrow requests yet.</p><Link to="/#catalog">Browse books</Link></div>}
        {requests.length > 0 && <div className="table-wrap"><table className="data-table"><thead><tr><th>Book</th><th>Requested</th><th>Status</th><th>Due date</th><th>Fine</th></tr></thead><tbody>
          {requests.map((request) => <tr key={request.id}><td>{request.bookTitle}<small>by {request.bookAuthor}</small></td><td>{new Date(request.requestDate).toLocaleDateString()}</td><td><span className={`status-pill status-${request.status.toLowerCase()}`}>{request.status}</span></td><td>{request.dueDate ? new Date(request.dueDate).toLocaleDateString() : '—'}</td><td>{request.fineAmount ? request.fineAmount.toLocaleString() : '—'}</td></tr>)}
        </tbody></table></div>}
      </main>
      <footer className="site-footer"><Link to="/#catalog">← Back to the shelves</Link><span>Open Shelf · Community library</span></footer>
    </div>
  )
}
