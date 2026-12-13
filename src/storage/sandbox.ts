import { initialState } from '../content/bank'
import { transition } from '../domain/engine'
import type { Action, State } from '../domain/types'

export type Snapshot = { revision: string; state: State }
export type Command = Action | { type: 'reset' }

let connection: Promise<IDBDatabase> | undefined
function open() {
  if (connection) return connection

  const forget = () => {
    if (connection === opening) connection = undefined
  }
  const opening = new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('study-factory-synthetic-v1', 1)
    let blocked = false
    req.onupgradeneeded = () => req.result.createObjectStore('sandbox')
    req.onsuccess = () => {
      const db = req.result
      if (blocked) {
        db.close()
        return
      }
      db.onclose = forget
      db.onversionchange = () => {
        db.close()
        forget()
      }
      resolve(db)
    }
    req.onerror = () => reject(req.error)
    req.onblocked = () => {
      blocked = true
      reject(new Error('Close other tabs, then retry.'))
    }
  })
  connection = opening
  void opening.catch(forget)
  return opening
}

// The snapshot, event log and command revision live in the same atomic record.
// Serialize read/compare/write so a retry or stale browser tab cannot overwrite a newer answer.
export async function access(update?: { command: Command; expected: string; id: string }) {
  const db = await open()
  return new Promise<{ snapshot: Snapshot; stale: boolean }>((resolve, reject) => {
    const tx = db.transaction('sandbox', 'readwrite')
    const store = tx.objectStore('sandbox')
    const request = store.get('current')
    let snapshot: Snapshot
    let stale = false
    request.onsuccess = () => {
      try {
        const saved = request.result as Snapshot | undefined
        snapshot = saved ?? { state: initialState(), revision: 'initial' }
        if (update && snapshot.revision !== update.id) {
          if (update.expected !== snapshot.revision) stale = true
          else {
            const { command, id } = update
            const state = command.type === 'reset' ? initialState() : transition(snapshot.state, command, id)
            if (state !== snapshot.state) snapshot = { revision: id, state }
          }
        }
        if (snapshot !== saved) store.put(snapshot, 'current')
      } catch (error) {
        tx.abort()
        reject(error)
      }
    }
    tx.oncomplete = () => resolve({ snapshot, stale })
    tx.onabort = () => reject(tx.error ?? new Error('Could not save this change.'))
  })
}
