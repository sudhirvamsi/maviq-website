import { createRoot, hydrateRoot } from 'react-dom/client'
import '@fontsource-variable/host-grotesk/index.css'
import './styles.css'
import App from './App.jsx'

const root = document.getElementById('root')
// The published page already holds the HTML; the dev server starts empty.
if (root.firstElementChild) hydrateRoot(root, <App />)
else createRoot(root).render(<App />)
