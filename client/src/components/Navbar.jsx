import { Link } from 'react-router-dom'
import { useReadingList } from '../context/ReadingListContext'

export default function Navbar() {
  const { readingList } = useReadingList()
  return (
    <nav className="site-nav" aria-label="Main navigation">
      <Link to="/login">Log in</Link>
      <Link to="/register">Register</Link>
      <Link to="/spaces/book">Book a space</Link>
      <Link to="/#catalog">Reading list ({readingList.length})</Link>
    </nav>
  )
}
