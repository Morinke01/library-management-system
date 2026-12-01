function coverMotif(genre) {
  if (genre === 'fantasy') {
    return <>
      <circle cx="177" cy="75" r="22" fill="#f4c86a" />
      <path d="M9 213 68 132l34 46 43-71 86 106z" fill="#d97472" />
      <path d="m59 213 59-103 35 52 37-44 43 95z" fill="#59b5a0" />
      <path d="m123 213 38-56 29 37 17-19 27 38z" fill="#343b68" />
      <path d="M79 213v-43l25-20 25 20v43m-20 0v-29h-11v29" fill="#f4dfad" />
      <path d="m40 85 3 9 9 3-9 3-3 9-3-9-9-3 9-3zm166 46 2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#fff0bd" />
    </>
  }
  if (genre === 'mystery') {
    return <>
      <circle cx="171" cy="78" r="26" fill="#f1bf70" />
      <path d="M25 216v-77a95 95 0 0 1 190 0v77z" fill="#c85f69" />
      <path d="M57 216v-58a63 63 0 0 1 126 0v58z" fill="#4c4c7a" />
      <path d="M86 216v-39a34 34 0 0 1 68 0v39z" fill="#1e2a49" />
      <circle cx="135" cy="183" r="3" fill="#f4d99b" />
      <path d="M33 90h34m-17-17v34m143 47h17m-8-9v18" fill="none" stroke="#f6dfad" strokeWidth="2" />
    </>
  }
  if (genre === 'science') {
    return <>
      <ellipse cx="120" cy="145" rx="93" ry="35" transform="rotate(-28 120 145)" fill="none" stroke="#ffc857" strokeWidth="4" />
      <ellipse cx="120" cy="145" rx="93" ry="35" transform="rotate(28 120 145)" fill="none" stroke="#ed6c8d" strokeWidth="3" />
      <circle cx="120" cy="145" r="29" fill="#f08a59" />
      <path d="M100 144c8-16 25-18 39-9m-37 19c11 13 27 14 39 3" fill="none" stroke="#ffd778" strokeWidth="3" />
      <circle cx="195" cy="103" r="9" fill="#75d5c4" />
      <circle cx="47" cy="177" r="7" fill="#f7d26c" />
      <circle cx="69" cy="94" r="4" fill="#fff0c5" />
      <circle cx="202" cy="194" r="4" fill="#fff0c5" />
    </>
  }
  return <>
    <circle cx="120" cy="145" r="69" fill="#ee8c68" />
    <path d="M120 76c-28 28-28 110 0 138m0-138c28 28 28 110 0 138M51 145h138M62 111h116M62 179h116" fill="none" stroke="#ffe0a3" strokeWidth="2" />
    <path d="M183 70c-15 24-28 41-52 57m43-35 14-17m-30 31 20 1" fill="none" stroke="#71c7a4" strokeWidth="5" strokeLinecap="round" />
    <path d="M61 206c17-21 28-34 48-41m-37 20-12-12m28 2 2-16" fill="none" stroke="#f6c85e" strokeWidth="5" strokeLinecap="round" />
    <circle cx="182" cy="192" r="9" fill="#9d8bd5" />
  </>
}

export default function BookCover({ book, className = '' }) {
  const genre = (book.genre?.slug || book.genre?.name || 'library').toLowerCase().replace(/[^a-z0-9]+/g, '-')
  const variant = (Number(book.id) || 0) % 3 + 1

  return (
    <div
      className={`book-cover cover-${genre} cover-variant-${variant} ${className}`.trim()}
      role="img"
      aria-label={`Illustrated cover for ${book.title} by ${book.author}`}
    >
      <svg className="cover-artwork" viewBox="0 0 240 260" aria-hidden="true" focusable="false">
        <g>{coverMotif(genre)}</g>
      </svg>
      <span className="cover-edition">OPEN SHELF <span>·</span> {book.genre?.name || 'COLLECTION'}</span>
      <div className="cover-copy">
        <h3>{book.title}</h3>
        <span className="cover-title-rule" />
        <p>{book.author}</p>
      </div>
      <span className="cover-imprint">A STORY TO KEEP</span>
      <span className="cover-spine" aria-hidden="true" />
    </div>
  )
}
