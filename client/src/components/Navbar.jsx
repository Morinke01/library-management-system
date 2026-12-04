import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useReadingList } from '../context/ReadingListContext'
import api from '../lib/api'
import { getSessionUser } from '../lib/session'

export default function Navbar() {
  const { readingList, dispatch } = useReadingList()
  const location = useLocation()
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const user = getSessionUser()

  function logOut() {
    localStorage.removeItem('access_token')
    localStorage.removeItem('user')
    window.location.assign('/')
  }

  async function submitReadingList() {
    if (!localStorage.getItem('access_token')) {
      setFeedback({ message: 'Log in to send your reading list as borrow requests.', login: true })
      return
    }
    if (!readingList.length || submitting) return

    setSubmitting(true)
    setFeedback(null)
    const results = await Promise.allSettled(
      readingList.map((book) => api.post('/borrow-requests', { bookId: Number(book.id) })),
    )
    const submittedIds = results.flatMap((result, index) => result.status === 'fulfilled' ? [readingList[index].id] : [])
    submittedIds.forEach((id) => dispatch({ type: 'REMOVE_BOOK', payload: id }))
    const failedCount = results.length - submittedIds.length
    const reasons = results.flatMap((result, index) => result.status === 'rejected'
      ? [`${readingList[index].title}: ${result.reason.response?.data?.message || 'Could not send the request.'}`]
      : [])
    setFeedback({
      message: failedCount
        ? `${submittedIds.length} request${submittedIds.length === 1 ? '' : 's'} sent; ${failedCount} failed. ${reasons.join(' ')}`
        : `${submittedIds.length} borrow request${submittedIds.length === 1 ? '' : 's'} sent successfully.`,
    })
    setSubmitting(false)
  }

  return (
    <nav className="site-nav" aria-label="Main navigation">
      {!user && <Link to="/login">Log in</Link>}
      {!user && <Link to="/register">Register</Link>}
      <Link to="/spaces/book">Book a space</Link>
      <Link to="/reading-list">Reading list ({readingList.length})</Link>
      {user && <Link to="/my-requests">My requests</Link>}
      {user?.role === 'LIBRARIAN' && <Link to="/admin">Librarian desk</Link>}
      {user && <button className="nav-logout" type="button" onClick={logOut}>Log out</button>}
      {readingList.length > 0 && location.pathname !== '/reading-list' && (
        <button className="nav-submit" type="button" onClick={submitReadingList} disabled={submitting}>
          {submitting ? 'Sending…' : 'Request books'}
        </button>
      )}
      {feedback && (
        <span className="nav-feedback" role="status">
          {feedback.message} {feedback.login && <Link to="/login">Log in</Link>}
        </span>
      )}
    </nav>
  )
}
