import { appBase } from './ai'

type Student = {
  kind: 'student' | 'guest'
  studentId: string
  schoolId: string
  classId: string | null
  name: string
  group?: unknown
}

let student: Student | null = null
let version = 0
let lastSnapshot: string | undefined
const listeners = new Set<(value: Student | null) => void>()

function publish(value: Student | null) {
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
    const data = await response.json() as { student?: Student | null }
    if (requestVersion === version) publish(data.student ?? null)
  } catch {
    if (requestVersion === version) publish(null)
  }
  return student
}

export function requestLessonLogin(): void {
  window.frameElement?.dispatchEvent(new CustomEvent('rdfz:lesson-identity'))
}

window.addEventListener('message', (event: MessageEvent) => {
  if (event.source !== window.parent || event.origin !== location.origin) return
  if (event.data?.type !== 'rdfz:lesson-identity-changed') return
  const next = JSON.stringify(event.data.student ?? null)
  if (next === lastSnapshot) return
  lastSnapshot = next
  ++version
  publish(null)
  void refreshLessonStudent()
})

void refreshLessonStudent()
