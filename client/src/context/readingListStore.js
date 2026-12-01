const STORAGE_KEY = 'readingList'

export function readStoredList(userId = null) {
  try {
    const key = userId ? `${STORAGE_KEY}:${userId}` : STORAGE_KEY
    const stored = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(stored) ? stored : []
  } catch {
    return []
  }
}

export function mergeGuestReadingList(userId) {
  const guestList = readStoredList()
  const accountKey = `${STORAGE_KEY}:${userId}`
  const accountList = readStoredList(userId)
  const merged = [...new Map([...accountList, ...guestList].map((book) => [book.id, book])).values()]
  localStorage.setItem(accountKey, JSON.stringify(merged))
  localStorage.removeItem(STORAGE_KEY)
  return merged
}

export function readingListReducer(state, action) {
  switch (action.type) {
    case 'ADD_BOOK':
      return state.some((book) => book.id === action.payload.id) ? state : [...state, action.payload]
    case 'REMOVE_BOOK':
      return state.filter((book) => book.id !== action.payload)
    case 'CLEAR_LIST':
      return []
    case 'SET_LIST':
      return Array.isArray(action.payload) ? action.payload : state
    default:
      return state
  }
}
