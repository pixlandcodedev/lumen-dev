import { render } from 'preact'
import { registerSW } from 'virtual:pwa-register'
import { App } from './app.tsx'
import '../docs/design/tokens.css'
import '../docs/design/mockups/lumen.css'
import './app.css'

registerSW({ immediate: true })

const root = document.getElementById('app')
if (!root) {
  throw new Error('Lumen could not find its page root')
}
render(<App />, root)
