import { collection, getDocs, orderBy, query } from 'firebase/firestore'
import { db, firebaseEnabled } from './firebase'
import { baseLoads } from './data/dispatchData'

const LOCAL_LOADS_KEY = 'zinfiniteDispatchLoads'

export function loadLocalLoads() {
  try {
    const raw = localStorage.getItem(LOCAL_LOADS_KEY)
    return raw ? JSON.parse(raw) : baseLoads
  } catch {
    return baseLoads
  }
}

export async function fetchLiveLoads() {
  if (!firebaseEnabled) {
    return loadLocalLoads()
  }

  const snap = await getDocs(query(collection(db, 'loads'), orderBy('createdAt', 'desc')))
  const rows = snap.docs.map((docSnap) => ({ firestoreId: docSnap.id, ...docSnap.data() }))
  return rows.length ? rows : baseLoads
}
