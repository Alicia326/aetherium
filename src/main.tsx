import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './lib/migrate'
import App from './App'
import { currentLessonStudent, refreshLessonStudent, requestLessonLogin } from './lib/identity'

Object.assign(window, {
  rdfzLessonIdentity: { currentLessonStudent, refreshLessonStudent, requestLessonLogin },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
)
