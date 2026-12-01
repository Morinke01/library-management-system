import { createContext, useContext, useEffect, useReducer, useState } from 'react'
import { getSessionUser } from '../lib/session'
import { readStoredList, readingListReducer } from './readingListStore'

const ReadingListContext = createContext(null)

export function ReadingListProvider({ children }) {
  const [activeUserId, setActiveUserId] = useState(() => getSessionUser()?.id ?? null)
  const [readingList, dispatch] = useReducer(readingListReducer, activeUserId, readStoredList)

  useEffect(() => {
    const key = activeUserId ? `readingList:${activeUserId}` : 'readingList'
    localStorage.setItem(key, JSON.stringify(readingList))
  }, [readingList, activeUserId])

  function activateUser(userId, books) {
    setActiveUserId(userId)
    dispatch({ type: 'SET_LIST', payload: books })
  }

  return <ReadingListContext.Provider value={{ readingList, dispatch, activateUser }}>{children}</ReadingListContext.Provider>
}

// Context hooks are intentionally exported with their provider.
// eslint-disable-next-line react-refresh/only-export-components
export function useReadingList() {
  const context = useContext(ReadingListContext)
  if (!context) throw new Error('useReadingList must be used within ReadingListProvider')
  return context
}
