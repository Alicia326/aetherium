import { openDB, type IDBPDatabase } from 'idb'

/**
 * 本地历史记录（IndexedDB）。
 * 数据只存在用户浏览器里，不上传任何服务器。
 */

export interface SessionRecord<T = unknown> {
  id: string
  kind: 'diagnose' | 'guide'
  title: string
  createdAt: number
  updatedAt: number
  payload: T
}

let dbPromise: Promise<IDBPDatabase> | null = null

function db(): Promise<IDBPDatabase> {
  dbPromise ??= openDB('chem-qisi', 1, {
    upgrade(d) {
      if (!d.objectStoreNames.contains('sessions')) {
        d.createObjectStore('sessions', { keyPath: 'id' })
      }
    },
  })
  return dbPromise
}

export async function listSessions(): Promise<SessionRecord[]> {
  const d = await db()
  const all = (await d.getAll('sessions')) as SessionRecord[]
  return all.sort((a, b) => b.updatedAt - a.updatedAt)
}

export async function putSession(record: SessionRecord): Promise<void> {
  const d = await db()
  await d.put('sessions', record)
}

export async function deleteSession(id: string): Promise<void> {
  const d = await db()
  await d.delete('sessions', id)
}

export async function clearSessions(): Promise<void> {
  const d = await db()
  await d.clear('sessions')
}

export function newSessionId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `s_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
}
