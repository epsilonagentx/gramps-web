import {readFileSync} from 'node:fs'

import {fromRollup} from '@web/dev-server-rollup'
import rollupReplace from '@rollup/plugin-replace'
import {esbuildPlugin} from '@web/dev-server-esbuild'

const replace = fromRollup(rollupReplace)

/* Settings that differ per developer are read from an optional, gitignored
   `.env.local` so nothing machine-specific has to be edited into a tracked
   file. A real environment variable still wins, so a one-off override on the
   command line works as before:

     GRAMPSWEB_API=http://127.0.0.1:5555 npm start

   Deliberately hand-parsed rather than pulling in dotenv: this is two keys read
   once at start-up, and the dependency would be carried by every install. */
function readLocalEnv() {
  let contents
  try {
    contents = readFileSync(new URL('.env.local', import.meta.url), 'utf8')
  } catch {
    return {}
  }
  const env = {}
  for (const line of contents.split('\n')) {
    const match = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/)
    if (match && !line.trimStart().startsWith('#')) {
      // Strip one layer of surrounding quotes, if present.
      env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2')
    }
  }
  return env
}

const localEnv = readLocalEnv()
const setting = name => process.env[name] ?? localEnv[name]

// Backend to proxy /api to.
//
// Use an explicit IP, not `localhost`. Node resolves `localhost` per the OS
// hosts file, which on some machines yields only ::1 — the request then reaches
// a Docker-published port over IPv6 via the userland proxy, which does not
// preserve the client address. The backend still answers, but anything keyed on
// the caller (rate limiting in particular) behaves as if every request came
// from one client.
const API_TARGET = setting('GRAMPSWEB_API') || 'http://127.0.0.1:5555'

// Set to 1 to log one line per /api request with status, content-type and byte
// counts. Useful when the backend misbehaves.
const PROXY_DEBUG = setting('GRAMPSWEB_PROXY_DEBUG') === '1'

// Request headers we must not pass through. content-length and
// transfer-encoding describe the framing of the *incoming* request; the body is
// re-sent below with its own framing, so forwarding them makes the two
// disagree. accept-encoding is dropped so the backend replies uncompressed and
// there is no content-encoding to reconcile.
const REQUEST_STRIP = new Set([
  'host',
  'connection',
  'content-length',
  'transfer-encoding',
  'accept-encoding',
])

// Response headers that describe transport rather than content.
const RESPONSE_STRIP = new Set([
  'content-encoding',
  'content-length',
  'transfer-encoding',
  'connection',
  'keep-alive',
])

// The body is buffered rather than streamed so fetch can set an accurate
// content-length. Streaming forces chunked encoding, which WSGI servers
// (gunicorn + Flask, as here) do not read reliably — the backend then sees an
// empty or truncated body and answers as if the request were malformed.
async function readBody(req) {
  const chunks = []
  for await (const chunk of req) {
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

export default {
  nodeResolve: {exportConditions: ['browser']},
  middleware: [
    // index.html loads config.js from the root, which is where the build puts
    // it (rollup copies src/config.js to dist/). In the repo it only exists at
    // src/config.js, so without this the dev server would 404 that script and
    // the page would start with no window.grampsjsConfig at all.
    async (ctx, next) => {
      if (ctx.path === '/config.js') {
        ctx.path = '/src/config.js'
      }
      return next()
    },
    // Proxy /api to the backend so the browser sees a single origin, the same
    // arrangement nginx provides in production (default.conf.template). This
    // avoids CORS entirely; without it the backend would have to send
    // Access-Control-Allow-Origin for http://localhost:8001, which it does not.
    async (ctx, next) => {
      if (!ctx.path.startsWith('/api/')) {
        return next()
      }
      // Everything below is wrapped so the proxy can only ever answer with
      // JSON. Letting an exception escape hands the request to Koa's default
      // handler, which replies with an HTML error page — and the frontend then
      // fails on JSON.parse with a message that says nothing about the cause.
      try {
        const target = new URL(ctx.path, API_TARGET)
        target.search = ctx.search

        const headers = {}
        for (const [key, value] of Object.entries(ctx.headers)) {
          if (!REQUEST_STRIP.has(key.toLowerCase())) {
            headers[key] = value
          }
        }

        const hasBody = !['GET', 'HEAD', 'OPTIONS'].includes(ctx.method)
        const body = hasBody ? await readBody(ctx.req) : undefined
        if (body !== undefined) {
          headers['content-length'] = String(body.length)
        }

        const upstream = await fetch(target, {
          method: ctx.method,
          headers,
          body,
          redirect: 'manual',
        })

        const payload = Buffer.from(await upstream.arrayBuffer())
        if (PROXY_DEBUG) {
          // eslint-disable-next-line no-console
          console.log(
            `[proxy] ${ctx.method} ${ctx.path} -> ${upstream.status} ` +
              `${upstream.headers.get('content-type') ?? 'no content-type'} ` +
              `req=${body?.length ?? 0}b res=${payload.length}b`
          )
        }

        ctx.status = upstream.status
        upstream.headers.forEach((value, key) => {
          if (!RESPONSE_STRIP.has(key)) {
            ctx.set(key, value)
          }
        })
        ctx.body = payload.length > 0 ? payload : null
      } catch (error) {
        if (PROXY_DEBUG) {
          // eslint-disable-next-line no-console
          console.log(
            `[proxy] ${ctx.method} ${ctx.path} -> ERROR ${error.stack}`
          )
        }
        ctx.status = 502
        ctx.type = 'application/json'
        ctx.body = {
          error: {
            code: 502,
            message: `Dev proxy failed talking to ${API_TARGET}: ${error.message}`,
          },
        }
      }
      return undefined
    },
    async (ctx, next) => {
      if (ctx.path.startsWith('/webawesome-styles/')) {
        ctx.path = ctx.path.replace(
          '/webawesome-styles/',
          '/node_modules/@awesome.me/webawesome/dist/styles/'
        )
      }
      await next()
    },
  ],
  plugins: [
    esbuildPlugin({ts: true}),
    // Mirrors the build-time substitution in rollup.config.js so __APIHOST__ is
    // empty and every request is relative — i.e. same-origin, via the proxy above.
    replace({
      include: ['src/api.js', 'src/oidc.js'],
      preventAssignment: true,
      'http://localhost:5555': '',
    }),
    replace({
      include: [
        'node_modules/@popperjs/**/*.js',
        'node_modules/@popperjs/**/*.ts',
        'node_modules/tippy.js/**/*.ts',
        'node_modules/tippy.js/**/*.js',
      ],
      preventAssignment: true,
      'process.env.NODE_ENV': '"production"',
    }),
  ],
}
