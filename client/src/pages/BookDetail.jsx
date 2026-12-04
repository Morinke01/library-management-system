import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../lib/api'
import { useReadingList } from '../context/ReadingListContext'
import Navbar from '../components/Navbar'
import BookCover from '../components/BookCover'

function BookDetail() {
  const { id } = useParams()
  const { readingList, dispatch } = useReadingList()
  const [result, setResult] = useState(null)
  const [waitlistMessage, setWaitlistMessage] = useState('')
  const [waitlistBusy, setWaitlistBusy] = useState(false)
  const isSaved = result?.book ? readingList.some((book) => book.id === result.book.id) : false

  useEffect(() => {
    const controller = new AbortController()
    api.get(`/books/${id}`, { signal: controller.signal })
      .then((response) => setResult({ id, book: response.data, error: '' }))
      .catch((requestError) => {
        if (requestError.name !== 'CanceledError') {
          setResult({
            id,
            book: null,
            error: requestError.response?.status === 404
              ? 'This book isn’t on our shelves. It may have been removed.'
              : 'We couldn’t load this book. Check your connection and try again.',
          })
        }
      })
    return () => controller.abort()
  }, [id])

  return (
    <div className="site-shell detail-shell">
      <header className="site-header">
        <Link className="brand" to="/" aria-label="Open Shelf home">
          <span className="brand-mark" aria-hidden="true"><span /></span>
          <span>open<span className="brand-light">shelf</span></span>
        </Link>
        <Navbar />
        <Link className="back-link" to="/">← <span>Back to the catalog</span></Link>
      </header>

      <main className="detail-main">
        {result?.id !== id ? (
          <div className="status-panel" role="status"><span className="spinner" />Finding this book…</div>
        ) : result.error ? (
          <div className="status-panel status-error" role="alert"><span className="status-symbol">!</span><h1>Book unavailable</h1><p>{result.error}</p><Link className="button button-dark" to="/">Return to catalog</Link></div>
        ) : result.book && (
          <article className="detail-layout">
            <BookCover book={result.book} className="detail-cover" />
            <div className="detail-copy">
              <p className="eyebrow eyebrow-muted">BOOK DETAILS</p>
              <span className="genre-tag detail-genre">{result.book.genre?.name || 'Uncategorized'}</span>
              <h1>{result.book.title}</h1>
              <p className="detail-author">by <span>{result.book.author}</span></p>
              <div className="detail-divider" />
              <p className="detail-description">This catalog record includes the book’s genre, ISBN, and current copy availability.</p>
              <dl className="book-facts">
                <div><dt>Availability</dt><dd className={Number(result.book.availableCopies) > 0 ? 'fact-available' : 'fact-unavailable'}>{Number(result.book.availableCopies) > 0 ? 'Available to borrow' : 'Currently checked out'}</dd></div>
                <div><dt>Copies on shelf</dt><dd>{result.book.availableCopies} of {result.book.totalCopies}</dd></div>
                <div><dt>ISBN</dt><dd>{result.book.isbn}</dd></div>
              </dl>
              <button
                className="button button-dark detail-reading-list-button"
                type="button"
                aria-pressed={isSaved}
                onClick={() => dispatch({ type: isSaved ? 'REMOVE_BOOK' : 'ADD_BOOK', payload: isSaved ? result.book.id : result.book })}
              >
                {isSaved ? 'Remove from reading list' : 'Add to reading list'}
                <span aria-hidden="true">{isSaved ? '✓' : '+'}</span>
              </button>
              {Number(result.book.availableCopies) === 0 && (
                <div className="waitlist-panel">
                  <p>Join the waitlist and we’ll reserve the next returned copy for you.</p>
                  {localStorage.getItem('access_token') ? (
                    <button className="button button-dark" type="button" disabled={waitlistBusy} onClick={async () => {
                      setWaitlistBusy(true)
                      setWaitlistMessage('')
                      try {
                        await api.post('/borrow-requests/waitlist', { bookId: result.book.id })
                        setWaitlistMessage('You’re on the waitlist. Check My requests for updates.')
                      } catch (error) {
                        setWaitlistMessage(error.response?.data?.message || 'Could not join the waitlist.')
                      } finally {
                        setWaitlistBusy(false)
                      }
                    }}>{waitlistBusy ? 'Joining…' : 'Join waitlist'}</button>
                  ) : <Link className="button button-dark" to="/login">Sign in to join</Link>}
                  {waitlistMessage && <p role="status">{waitlistMessage}</p>}
                </div>
              )}
              <Link className="button button-dark" to="/">Explore more books <span aria-hidden="true">→</span></Link>
            </div>
          </article>
        )}
      </main>

      <footer className="site-footer">
        <Link className="brand footer-brand" to="/"><span className="brand-mark" aria-hidden="true"><span /></span><span>open<span className="brand-light">shelf</span></span></Link>
        <span>Made for curious minds.</span>
        <Link to="/">Back to the shelves ↑</Link>
      </footer>
    </div>
  )
}

export default BookDetail
