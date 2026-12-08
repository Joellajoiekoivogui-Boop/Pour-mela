import { StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, MemoryRouter } from 'react-router'
import './index.css'
import App from './App.tsx'
import { AuthProvider } from './components/auth/AuthProvider'

/**
 * Routeur : par défaut, adresses classiques (/dettes…). Pour un affichage intégré
 * (page de démonstration), VITE_ROUTER=memory garde la navigation en mémoire.
 */
function Router({ children }: { children: ReactNode }) {
  return import.meta.env.VITE_ROUTER === 'memory' ? <MemoryRouter>{children}</MemoryRouter> : <BrowserRouter>{children}</BrowserRouter>
}

async function start() {
  if (import.meta.env.VITE_DEMO === '1') {
    const { seedDemoData } = await import('./demo/seed')
    await seedDemoData().catch((e) => console.warn('Données de démonstration non chargées', e))
  }
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <Router>
        <AuthProvider>
          <App />
        </AuthProvider>
      </Router>
    </StrictMode>,
  )
}

void start()
