export interface LessonStudent {
  kind: 'student' | 'guest'
  studentId: string
  name: string
  schoolId: string
  classId: string | null
  className?: string | null
  studentNumber?: string | null
  group?: unknown
}

let student: LessonStudent | null = null
let generation = 0
let lastSnapshot: string | undefined

function apiUrl(path: string): string {
  return `${import.meta.env.BASE_URL}api/${path}`
}

/** 仅从用户主动发起的操作中调用。 */
export function requestLessonLogin(): void {
  window.frameElement?.dispatchEvent(new CustomEvent('rdfz:lesson-identity'))
}

export function getLessonStudent(): LessonStudent | null {
  return student
}

/** 从服务端请求重新确认身份；消息中的快照只用于触发重新确认。 */
export async function refreshLessonStudent(): Promise<LessonStudent | null> {
  const current = ++generation
  try {
    const response = await fetch(apiUrl('session'), { cache: 'no-store' })
    if (!response.ok) throw new Error('身份读取失败')
    const session = await response.json() as { student?: LessonStudent | null }
    if (current === generation) student = session.student ?? null
  } catch {
    if (current === generation) student = null
  }
  return student
}

window.addEventListener('message', (event: MessageEvent) => {
  if (event.source !== window.parent || event.origin !== location.origin) return
  if (event.data?.type !== 'rdfz:lesson-identity-changed') return
  const next = event.data.student
  const fingerprint = JSON.stringify(next == null ? null : {
    kind: next.kind,
    studentId: next.studentId,
    schoolId: next.schoolId,
    classId: next.classId,
    group: next.group,
  })
  if (fingerprint === lastSnapshot) return
  lastSnapshot = fingerprint
  student = null
  void refreshLessonStudent()
})

void refreshLessonStudent()
