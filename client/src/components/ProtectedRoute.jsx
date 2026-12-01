import { Navigate } from 'react-router-dom'
import { getSessionUser } from '../lib/session'

export default function ProtectedRoute({ children, requiredRole }) {
  if (!localStorage.getItem('access_token')) return <Navigate to="/login" replace />
  const user = getSessionUser()
  if (requiredRole && user?.role !== requiredRole) return <Navigate to="/" replace />
  return children
}
