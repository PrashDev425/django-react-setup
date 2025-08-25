import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import StudentCrud from './StudentCrud.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <StudentCrud/>
  </StrictMode>,
)
