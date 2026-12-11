// Fails when a --grampsjs-* custom property is read with var() but never
// defined anywhere. An undefined token renders as "unset" without any error,
// so neither the linter nor the tests would notice it.
import {readFileSync, readdirSync, statSync} from 'node:fs'
import {join, relative} from 'node:path'

const ROOT = new URL('..', import.meta.url).pathname
const PREFIX = '--grampsjs-'
const NAME = `${PREFIX}[a-z0-9]+(?:-[a-z0-9]+)*`

const files = []
const walk = dir => {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) walk(path)
    else if (/\.(js|ts|css|html)$/.test(entry)) files.push(path)
  }
}
walk(join(ROOT, 'src'))
files.push(join(ROOT, 'global.css'), join(ROOT, 'index.html'))

const defined = new Set()
const used = new Map()

for (const file of files) {
  const text = readFileSync(file, 'utf8')
  // a definition: "--name:" as a declaration, or setProperty('--name', ...)
  for (const m of text.matchAll(new RegExp(`(${NAME})\\s*:`, 'g'))) {
    defined.add(m[1])
  }
  for (const m of text.matchAll(new RegExp(`setProperty\\(\\s*['"\`](${NAME})`, 'g'))) {
    defined.add(m[1])
  }
  // a use: var(--name ...), minus the fallback form var(--name, x), which
  // is allowed to be undefined on purpose
  for (const m of text.matchAll(new RegExp(`var\\(\\s*(${NAME})\\s*([,)])`, 'g'))) {
    if (m[2] === ',') continue
    if (!used.has(m[1])) used.set(m[1], new Set())
    used.get(m[1]).add(relative(ROOT, file))
  }
}

// --mdc-* belonged to the mwc-* components, which are gone. Nothing defines
// those tokens any more, so a read of one resolves to nothing.
const mdcReads = []
for (const file of files) {
  const text = readFileSync(file, 'utf8')
  if (/var\(\s*--mdc-/.test(text)) mdcReads.push(relative(ROOT, file))
}
if (mdcReads.length) {
  console.error(`--mdc-* is read in ${mdcReads.length} file(s); use --md-sys-color-*:`)
  for (const file of mdcReads) console.error(`  ${file}`)
  process.exit(1)
}

const missing = [...used.keys()].filter(name => !defined.has(name)).sort()
if (missing.length) {
  console.error(`${missing.length} undefined ${PREFIX}* token(s):`)
  for (const name of missing) {
    console.error(`  ${name}  <- ${[...used.get(name)].join(', ')}`)
  }
  process.exit(1)
}
console.log(`ok: ${used.size} tokens in use, all defined`)
