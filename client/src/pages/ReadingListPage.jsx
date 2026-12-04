import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useReadingList } from '../context/ReadingListContext'
import Navbar from '../components/Navbar'
import api from '../lib/api'
import BookCover from '../components/BookCover'

export default function ReadingListPage() {
  const { readingList, dispatch } = useReadingList()
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState(null)

  async function submitRequests() {
    if (!localStorage.getItem('access_token')) {
      setMessage({ error: 'Log in before submitting borrow requests.', login: true })
      return
    }
    if (submitting || readingList.length === 0) return
    setSubmitting(true)
    setMessage(null)
    const results = await Promise.allSettled(
      readingList.map((book) => api.post('/borrow-requests', { bookId: Number(book.id) })),
    )
    const submitted = results.flatMap((result, index) => result.status === 'fulfilled' ? [readingList[index]] : [])
    submitted.forEach((book) => dispatch({ type: 'REMOVE_BOOK', payload: book.id }))
    const failed = results.length - submitted.length
    const reasons = results.flatMap((result, index) => result.status === 'rejected'
      ? [`${readingList[index].title}: ${result.reason.response?.data?.message || 'Could not send the request.'}`]
      : [])
    setMessage(failed
      ? { error: `${submitted.length} request${submitted.length === 1 ? '' : 's'} sent. ${failed} failed. ${reasons.join(' ')}` }
      : { success: `${submitted.length} borrow request${submitted.length === 1 ? '' : 's'} sent successfully.` })
    setSubmitting(false)
  }

  return (
    <div className="site-shell">
      <header className="site-header">
        <Link className="brand" to="/" aria-label="Open Shelf home"><span className="brand-mark"><span /></span><span>open<span className="brand-light">shelf</span></span></Link>
        <Navbar />
      </header>
      <main className="form-page wide-page reading-list-page">
        <p className="eyebrow">YOUR PERSONAL SHELF</p>
        <div className="reading-list-heading">
          <div><h1>Reading list</h1><p className="page-lede">Keep the books you’re interested in together, then send them as borrow requests.</p></div>
          {readingList.length > 0 && <button className="form-submit reading-submit" type="button" onClick={submitRequests} disabled={submitting}>{submitting ? 'Sending requests…' : `Request ${readingList.length} book${readingList.length === 1 ? '' : 's'}`}</button>}
        </div>
        {message?.error && <p className="form-message error" role="alert">{message.error} {message.login && <Link to="/login">Log in</Link>}</p>}
        {message?.success && <p className="form-message success" role="status">{message.success}</p>}
        {readingList.length === 0 ? (
          <div className="empty-state reading-empty"><p>Your reading list is empty for now.</p><Link to="/#catalog">Browse the shelves <span aria-hidden="true">→</span></Link></div>
        ) : (
          <div className="reading-list-items">
            {readingList.map((book) => (
              <article className="reading-list-item" key={book.id}>
                <BookCover book={book} className="reading-book-cover" />
                <div className="reading-book-copy"><span className="genre-tag">{book.genre?.name || 'Library edition'}</span><h2><Link to={`/books/${book.id}`}>{book.title}</Link></h2><p>by {book.author}</p></div>
                <span className={`availability ${Number(book.availableCopies) > 0 ? 'is-available' : 'is-unavailable'}`}><span className="availability-dot" />{Number(book.availableCopies) > 0 ? 'Available' : 'Checked out'}</span>
                <button className="remove-book" type="button" onClick={() => dispatch({ type: 'REMOVE_BOOK', payload: book.id })} aria-label={`Remove ${book.title} from reading list`}>Remove</button>
              </article>
            ))}
          </div>
        )}
      </main>
      <footer className="site-footer"><Link to="/#catalog">← Back to the shelves</Link><span>Open Shelf · Community library</span></footer>
    </div>
  )
}
