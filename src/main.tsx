import React from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App'
import { cuandoHayaCalma } from './lib/arranque'
import { refrescarSuscripcionPush, registrarServiceWorker } from './lib/push'
import { precargarPantallas } from './pantallas'
import './styles/index.css'

// El service worker solo sirve para las notificaciones; no cachea nada. Registrarlo
// descarga `sw.js`: no tiene por qué competir con la primera pantalla.
cuandoHayaCalma(() => void registrarServiceWorker().then(refrescarSuscripcionPush))
// Las demás pantallas van en trozos aparte; se bajan en cuanto hay calma para que
// navegar siga siendo instantáneo.
cuandoHayaCalma(precargarPantallas)
// Al volver a la app se repasa la suscripción: el servidor pudo haberla dado de baja.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') void refrescarSuscripcionPush()
})

// En el celular la app abre en su primera pestaña, Mi día. Solo al arrancar sin ruta: así
// un aviso que lleva a otra pantalla la respeta, y el Inicio se sigue abriendo desde «Más».
// 1024 px es el `lg` de Tailwind: a partir de ahí hay rail, con el Inicio de primero.
if (/^#?\/?$/.test(window.location.hash) && !window.matchMedia('(min-width: 1024px)').matches) {
  window.history.replaceState(null, '', '#/mi-dia')
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </React.StrictMode>,
)
