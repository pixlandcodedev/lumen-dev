import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { sampleFixtures } from '../src/core/fixtures.ts'

const root = dirname(fileURLToPath(import.meta.url))
const destination = join(root, '../src/core/fixtures/problems.json')
mkdirSync(dirname(destination), { recursive: true })
writeFileSync(destination, `${JSON.stringify(sampleFixtures(), null, 2)}\n`)
console.log(`wrote ${destination}`)
