const test = require('node:test')
const assert = require('node:assert/strict')

global.kettu = {
  call: async () => {
    throw new Error('Unexpected host call in a pure-helper test')
  },
  on: () => () => {},
}

const {
  sanitizeHostname,
  validName,
  parseKitRefs,
  kitRefsOrDefault,
  operationIdFrom,
  extractLoginUrl,
  redact,
  sandboxSummary,
  statusTone,
} = require('../sh.kettu/main.js')

test('sanitizeHostname produces a short DNS-safe name', () => {
  assert.equal(sanitizeHostname('My Sandbox_42'), 'my-sandbox-42')
  assert.equal(sanitizeHostname('---'), 'sandbox')
  assert.equal(sanitizeHostname('a'.repeat(40)), 'a'.repeat(20))
})

test('validName enforces the cloud display-name shape', () => {
  assert.equal(validName('folio'), true)
  assert.equal(validName('a1'), true)
  assert.equal(validName('a'), false)
  assert.equal(validName('-folio'), false)
  assert.equal(validName('folio-'), false)
  assert.equal(validName('folio_dev'), false)
  assert.equal(validName('a'.repeat(63)), true)
  assert.equal(validName('a'.repeat(64)), false)
})

test('parseKitRefs accepts spaces, commas and newlines', () => {
  assert.deepEqual(
    parseKitRefs('docker.io/sbx/shell:1.0.0, docker.io/antonswebfabrik/tailscale:3.1.4\n'),
    ['docker.io/sbx/shell:1.0.0', 'docker.io/antonswebfabrik/tailscale:3.1.4'],
  )
  assert.deepEqual(parseKitRefs(' , \n'), [])
})

test('kitRefsOrDefault upgrades only the legacy default and preserves custom kits', () => {
  const vibe = 'docker.io/sbx/vibe:2.25.5 docker.io/antonswebfabrik/tailscale:3.1.4'
  const legacy = 'docker.io/sbx/shell:1.0.0 docker.io/antonswebfabrik/tailscale:3.1.4'
  assert.equal(kitRefsOrDefault(''), vibe)
  assert.equal(kitRefsOrDefault(legacy), vibe)
  assert.equal(kitRefsOrDefault('example/custom:latest'), 'example/custom:latest')
})

test('operationIdFrom accepts only Docker operation links', () => {
  assert.equal(operationIdFrom('/v0/operations/op_123'), 'op_123')
  assert.equal(operationIdFrom('https://public-api.docker.com/v0/operations/op_123'), 'op_123')
  assert.equal(operationIdFrom(null), null)
  assert.throws(() => operationIdFrom('https://example.com/v0/operations/op_123'), /cross-origin/)
  assert.throws(() => operationIdFrom('//example.com/v0/operations/op_123'), /cross-origin/)
  assert.throws(() => operationIdFrom('/v0/sandboxes/op_123'), /invalid operation link/)
})

test('extractLoginUrl returns only a Tailscale HTTPS pairing link', () => {
  const url = 'https://login.tailscale.com/a/abc_DEF-123'
  assert.equal(extractLoginUrl(`To authenticate, visit: ${url}\n`), url)
  assert.equal(extractLoginUrl('https://example.com/a/abc_DEF-123'), null)
  assert.equal(extractLoginUrl('http://login.tailscale.com/a/abc_DEF-123'), null)
})

test('redact removes every credential occurrence', () => {
  assert.equal(redact('key=secret; again=secret', ['secret', null, '']), 'key=<redacted>; again=<redacted>')
})

test('sandboxSummary reads the Docker wire names', () => {
  assert.deepEqual(
    sandboxSummary({
      id: 'sbx_1',
      display_name: 'folio',
      status: 'running',
      image_ref: 'example/image:latest',
      created_at: '2026-01-01T00:00:00Z',
      on_timeout: 'stop',
    }),
    {
      id: 'sbx_1',
      displayName: 'folio',
      status: 'running',
      imageRef: 'example/image:latest',
      createdAt: '2026-01-01T00:00:00Z',
      onTimeout: 'stop',
    },
  )
})

test('statusTone maps lifecycle states to Kettu badge tones', () => {
  assert.equal(statusTone('running'), 'success')
  assert.equal(statusTone('failed'), 'danger')
  assert.equal(statusTone('creating'), 'info')
  assert.equal(statusTone('stopped'), 'neutral')
  assert.equal(statusTone('other'), 'warning')
})
