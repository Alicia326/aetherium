/** 保留当前课件和教师挂载路径，也兼容无尾斜杠的入口。 */
export function appBase(): string {
  const path = window.location.pathname
  const teacher = path.match(/^(.*\/_teacher\/[^/]+)(?:\/|$)/)
  if (teacher) return teacher[1]
  const lesson = path.match(/^(.*\/(?:lesson-app|lesson)\/[^/]+)(?:\/|$)/)
  if (lesson) return lesson[1]
  if (/\/index\.html?$/.test(path)) return path.replace(/\/index\.html?$/, '')
  const configured = (import.meta.env.BASE_URL || '/').replace(/\/$/, '')
  return configured
}
