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
  apiFailure,
  operationUrlFrom,
  extractLoginUrl,
  extractKettuPairingLink,
  repoDirectoryFromUrl,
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

test('kitRefsOrDefault upgrades legacy defaults and preserves custom kits', () => {
  const current = 'docker.io/antonswebfabrik/vibe-kettu:latest'
  const vibe = 'docker.io/sbx/vibe:2.25.5 docker.io/antonswebfabrik/tailscale:3.1.4'
  const shell = 'docker.io/sbx/shell:1.0.0 docker.io/antonswebfabrik/tailscale:3.1.4'
  assert.equal(kitRefsOrDefault(''), current)
  assert.equal(kitRefsOrDefault(vibe), current)
  assert.equal(kitRefsOrDefault(shell), current)
  assert.equal(kitRefsOrDefault('example/custom:latest'), 'example/custom:latest')
})

test('operationUrlFrom polls the Location URL without reconstructing it', () => {
  const api = 'https://public-api.docker.com'
  assert.equal(operationUrlFrom('/v0/operations/op_123'), `${api}/v0/operations/op_123`)
  assert.equal(operationUrlFrom(`${api}/v0/operations/op_123?full=true`), `${api}/v0/operations/op_123?full=true`)
  assert.equal(operationUrlFrom('v0/operations/op_123'), `${api}/v0/operations/op_123`)
  assert.equal(operationUrlFrom('op_123'), `${api}/v0/operations/op_123`)
  assert.equal(operationUrlFrom('/custom/operation/path'), `${api}/custom/operation/path`)
  assert.equal(operationUrlFrom(null), null)
  assert.equal(operationUrlFrom('  '), null)
  assert.throws(() => operationUrlFrom('https://example.com/v0/operations/op_123'), /cross-origin/)
  assert.throws(() => operationUrlFrom('//example.com/v0/operations/op_123'), /invalid operation link/)
})

test('apiFailure preserves Docker conflict diagnostics without credentials', () => {
  const error = apiFailure({
    status: 409,
    headers: { 'x-request-id': 'req_123' },
    body: JSON.stringify({
      error: {
        code: 'already_exists',
        message: 'The request cannot be completed in the current state.',
        details: { reason: 'NAME_IN_USE', state: 'running', field: 'display_name' },
      },
    }),
  }, '/v0/sandboxes', { method: 'POST' })
  assert.equal(error.status, 409)
  assert.equal(error.code, 'already_exists')
  assert.equal(error.reason, 'NAME_IN_USE')
  assert.equal(error.state, 'running')
  assert.equal(error.requestId, 'req_123')
  assert.match(error.message, /POST \/v0\/sandboxes/)
  assert.match(error.message, /reason=NAME_IN_USE/)
  assert.match(error.message, /state=running/)
  assert.match(error.message, /request=req_123/)
})

test('extractLoginUrl returns only a Tailscale HTTPS pairing link', () => {
  const url = 'https://login.tailscale.com/a/abc_DEF-123'
  assert.equal(extractLoginUrl(`To authenticate, visit: ${url}\n`), url)
  assert.equal(extractLoginUrl('https://example.com/a/abc_DEF-123'), null)
  assert.equal(extractLoginUrl('http://login.tailscale.com/a/abc_DEF-123'), null)
})

test('extractKettuPairingLink returns only the one-time Kettu link', () => {
  const url = 'https://kettu.sh/pair#abc_DEF-123'
  assert.equal(extractKettuPairingLink(`Paste this pairing link:\n${url}\n`), url)
  assert.equal(extractKettuPairingLink('https://example.com/pair#abc_DEF-123'), null)
  assert.equal(extractKettuPairingLink('https://kettu.sh/pair'), null)
})

test('repoDirectoryFromUrl accepts public Git URLs and derives a safe directory', () => {
  assert.equal(repoDirectoryFromUrl('https://github.com/ton-An/my-sbx-setup.git'), 'my-sbx-setup')
  assert.equal(repoDirectoryFromUrl('https://github.com/ton-An/my-sbx-setup/'), 'my-sbx-setup')
  assert.equal(repoDirectoryFromUrl('git@github.com:ton-An/my-sbx-setup.git'), 'my-sbx-setup')
  assert.equal(repoDirectoryFromUrl('ssh://git@github.com/ton-An/my-sbx-setup.git'), 'my-sbx-setup')
})

test('repoDirectoryFromUrl rejects unsafe or ambiguous Git URLs', () => {
  for (const url of [
    'https://github.com',
    'https://user:pat@github.com/ton-An/my-sbx-setup.git',
    'ssh://git:secret@github.com/ton-An/my-sbx-setup.git',
    'https://github.com/ton-An/my-sbx-setup.git?private=1',
    'https://github.com/ton-An/my-sbx-setup.git#fragment',
    'file:///tmp/my-sbx-setup',
    'https://github.com/ton-An/my sbx setup',
    'https://github.com/ton-An/..',
  ]) assert.equal(repoDirectoryFromUrl(url), null, url)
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
      credentials: [],
    },
  )
})

test('sandboxSummary reads the credential bindings the runtime answered', () => {
  assert.deepEqual(
    sandboxSummary({
      id: 'sbx_2',
      bindings: { credentials: [{ service: 'mistral', outcome: 'bound', secret_id: 'sec_1' }] },
    }).credentials,
    [{ service: 'mistral', outcome: 'bound' }],
  )
})

test('statusTone maps lifecycle states to Kettu badge tones', () => {
  assert.equal(statusTone('running'), 'success')
  assert.equal(statusTone('failed'), 'danger')
  assert.equal(statusTone('creating'), 'info')
  assert.equal(statusTone('stopped'), 'neutral')
  assert.equal(statusTone('other'), 'warning')
})
