import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/hanken-grotesk/latin-400.css'
import '@fontsource/hanken-grotesk/latin-600.css'
import '@fontsource/rethink-sans/latin-800.css'
import './index.css'
import App from './App'
import { ready } from './loading'

const root = document.getElementById('root')!

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

ready.then(() => {
  root.inert = false
  root.ariaBusy = null
})
