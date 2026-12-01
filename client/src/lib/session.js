export function getSessionUser() {
  try {
    const savedUser = JSON.parse(localStorage.getItem('user') || 'null')
    if (savedUser) return savedUser
    const token = localStorage.getItem('access_token')
    if (!token) return null
    const payloadPart = token.split('.')[1]
    if (!payloadPart) return null
    const normalized = payloadPart.replace(/-/g, '+').replace(/_/g, '/')
    const payload = JSON.parse(atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')))
    if (!payload.sub || !payload.role) return null
    return { id: payload.sub, email: payload.email, role: payload.role }
  } catch {
    return null
  }
}
