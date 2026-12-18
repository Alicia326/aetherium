import { StrictMode, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './lib/migrate'
import App from './App'
import { useSession } from './store/session'
import { currentLessonStudent, onLessonStudentChange, refreshLessonStudent, requestLessonLogin } from './lib/identity'

Object.assign(window, {
  rdfzLessonIdentity: { currentLessonStudent, refreshLessonStudent, requestLessonLogin },
})

onLessonStudentChange(() => {
  // 保留当前标签，清除上一身份的临时模型上下文；不迁移或删除本机历史。
  const initial = useSession.getInitialState()
  useSession.setState({
    image: null,
    diagnoseLoading: false,
    diagnosis: null,
    guideForm: initial.guideForm,
    guideEntries: [],
    guideStage: 0,
    guideLoading: false,
    guideSessionId: null,
  })
})

function Lesson() {
  const student = useSyncExternalStore(onLessonStudentChange, currentLessonStudent)
  // 切换身份时清理子组件临时状态，iframe 和原导航保持挂载。
  return <App key={JSON.stringify(student)} />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Lesson />
  </StrictMode>
)
