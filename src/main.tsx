import { render } from 'preact'
import { App } from './app.tsx'
import './index.css'

const root = document.getElementById('app')
if (!root) {
  throw new Error('Lumen could not find its page root')
}
render(<App />, root)
