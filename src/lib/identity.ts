import { appBase } from './base'

type Student = {
  kind: 'student' | 'guest'
  studentId: string
  schoolId: string
  classId: string | null
  name: string
  className?: string | null
  studentNumber?: string | null
  group?: unknown
}

let student: Student | null = null
let version = 0
let lastSnapshot: string | undefined
const listeners = new Set<(value: Student | null) => void>()

function stable(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null'
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`
  return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stable(Reflect.get(value, key))}`).join(',')}}`
}

function publish(value: Student | null) {
  if (stable(value) === stable(student)) return
  student = value
  for (const listener of listeners) listener(value)
}

export function currentLessonStudent(): Student | null {
  return student
}

export function onLessonStudentChange(listener: (value: Student | null) => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export async function refreshLessonStudent(): Promise<Student | null> {
  const requestVersion = ++version
  try {
    const response = await fetch(`${appBase()}/api/session`, { cache: 'no-store' })
    if (!response.ok) throw new Error('会话读取失败')
    const data: { student?: Student | null } = await response.json()
    if (requestVersion === version) publish(data.student ?? null)
  } catch {
    if (requestVersion === version) publish(null)
  }
  return student
}

/** 只由用户点击或主动模型操作调用；不在会话同步时调用。 */
export function requestLessonLogin(): void {
  window.frameElement?.dispatchEvent(new CustomEvent('rdfz:lesson-identity'))
}

window.addEventListener('message', (event: MessageEvent) => {
  if (event.source !== window.parent || event.origin !== location.origin) return
  if (event.data?.type !== 'rdfz:lesson-identity-changed') return
  const next = stable(event.data.student ?? null)
  if (next === lastSnapshot) return
  lastSnapshot = next
  ++version
  if (next !== stable(student)) publish(null)
  void refreshLessonStudent()
})

// 先注册监听，再读取会话；旧请求通过 version 丢弃。
void refreshLessonStudent()
