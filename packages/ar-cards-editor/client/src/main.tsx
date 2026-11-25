import './styles.css'
import { createRoot } from 'react-dom/client'
import { EditorApp } from './app/editor-app'

createRoot(document.getElementById('root')!).render(<EditorApp />)
