import { createContext, useContext, useEffect, useReducer } from 'react'

const STORAGE_KEY = 'readingList'
export const mergeGuestReadingList = (userId) => {
  const guestList = readStoredList()
  const accountKey = `${STORAGE_KEY}:${userId}`
  let accountList = []
  try { accountList = JSON.parse(localStorage.getItem(accountKey) || '[]') } catch { accountList = [] }
  const merged = [...new Map([...accountList, ...guestList].map((book) => [book.id, book])).values()]
  localStorage.setItem(accountKey, JSON.stringify(merged))
  localStorage.setItem(STORAGE_KEY, JSON.stringify(merged))
}
const ReadingListContext = createContext(null)

function readStoredList() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(stored) ? stored : []
  } catch { return [] }
}

export function readingListReducer(state, action) {
  switch (action.type) {
    case 'ADD_BOOK':
      return state.some((book) => book.id === action.payload.id) ? state : [...state, action.payload]
    case 'REMOVE_BOOK':
      return state.filter((book) => book.id !== action.payload)
    case 'CLEAR_LIST': return []
    case 'SET_LIST': return Array.isArray(action.payload) ? action.payload : state
    default: return state
  }
}

export function ReadingListProvider({ children }) {
  const [readingList, dispatch] = useReducer(readingListReducer, undefined, readStoredList)
  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(readingList)) }, [readingList])
  return <ReadingListContext.Provider value={{ readingList, dispatch }}>{children}</ReadingListContext.Provider>
}

export function useReadingList() {
  const context = useContext(ReadingListContext)
  if (!context) throw new Error('useReadingList must be used within ReadingListProvider')
  return context
}
