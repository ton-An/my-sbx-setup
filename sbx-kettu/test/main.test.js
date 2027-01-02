const test = require('node:test')
const assert = require('node:assert/strict')

global.kettu = {
  call: async () => {
    throw new Error('Unexpected host call in a pure-helper test')
  },
  on: () => () => {},
}

const { inflateSync } = require('node:zlib')

const {
  sanitizeHostname,
  validName,
  parseKitRefs,
  kitRefsOrDefault,
  nextOccurrence,
  parseWakeTimes,
  apiFailure,
  operationUrlFrom,
  extractLoginUrl,
  extractKettuPairingLink,
  extractKettuQr,
  qrCells,
  qrPngBytes,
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

test('nextOccurrence gives the next local daily occurrence of HH:MM', () => {
  const morning = new Date(2026, 0, 15, 8, 0).getTime()
  assert.equal(nextOccurrence('09:00', morning), new Date(2026, 0, 15, 9, 0).getTime())
  assert.equal(nextOccurrence('9:05', morning), new Date(2026, 0, 15, 9, 5).getTime())
  const late = new Date(2026, 0, 15, 10, 0).getTime()
  assert.equal(nextOccurrence('09:00', late), new Date(2026, 0, 16, 9, 0).getTime())
  assert.equal(nextOccurrence('09:00', new Date(2026, 0, 15, 9, 0).getTime()), new Date(2026, 0, 16, 9, 0).getTime())
  assert.equal(nextOccurrence('25:00', morning), null)
  assert.equal(nextOccurrence('09:60', morning), null)
  assert.equal(nextOccurrence('junk', morning), null)
})

test('parseWakeTimes keeps valid daily times, normalized and deduplicated', () => {
  assert.deepEqual(parseWakeTimes('09:00, 17:30\n9:05 junk 25:00 09:00'), ['09:00', '17:30', '09:05'])
  assert.deepEqual(parseWakeTimes(''), [])
  assert.deepEqual(parseWakeTimes(null), [])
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

const FINDER = ['#######', '#.....#', '#.###.#', '#.###.#', '#.###.#', '#.....#', '#######']

function finderQrMatrix() {
  const size = 21
  const matrix = Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (_, x) => (x * 7 + y * 3) % 5 === 0),
  )
  for (const [top, left] of [[0, 0], [0, size - 7], [size - 7, 0]]) {
    for (let y = 0; y < 7; y += 1) {
      for (let x = 0; x < 7; x += 1) matrix[top + y][left + x] = FINDER[y][x] === '#'
    }
  }
  return matrix
}

function halfBlockArt(matrix, negative, quiet = 2) {
  const size = matrix.length + quiet * 2
  const cells = Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (_, x) => {
      const inside = y >= quiet && y < size - quiet && x >= quiet && x < size - quiet
      return inside ? matrix[y - quiet][x - quiet] !== negative : negative
    }),
  )
  if (cells.length % 2 === 1) cells.push(Array.from({ length: size }, () => negative))
  const lines = []
  for (let y = 0; y < cells.length; y += 2) {
    let line = ''
    for (let x = 0; x < size; x += 1) {
      const top = cells[y][x]
      const bottom = cells[y + 1][x]
      line += top && bottom ? '\u2588' : top ? '\u2580' : bottom ? '\u2584' : ' '
    }
    lines.push(line)
  }
  return lines.join('\n')
}

test('extractKettuQr keeps a code as drawn and flips the negative Kettu prints', () => {
  const matrix = finderQrMatrix()
  const positive = halfBlockArt(matrix, false)
  const negative = halfBlockArt(matrix, true)
  const url = 'https://kettu.sh/pair#abc_DEF-123'
  const output = (art) => art.split('\n').map((line) => `\x1b[30;107m${line}\x1b[0m`).join('\n')

  const trimmed = (art) => art.split('\n').filter((line) => line.trim() !== '').join('\n')
  assert.equal(trimmed(extractKettuQr(`Pair with Kettu\n${output(positive)}\n${url}\n`)), trimmed(positive))
  assert.equal(
    trimmed(extractKettuQr(`Pair with Kettu\n${output(negative)}\n${url}\n`)),
    trimmed(positive),
    'Kettu draws light modules as blocks, which only reads on a dark terminal',
  )
  assert.equal(extractKettuQr('Pair with Kettu\n'), null)
})

function pngMatrix(pngBytes, scale, quiet) {
  const bytes = Buffer.from(pngBytes)
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  let offset = 8
  let width = 0
  let height = 0
  let bitmap = Buffer.alloc(0)
  while (offset < bytes.length) {
    const length = bytes.readUInt32BE(offset)
    const type = bytes.subarray(offset + 4, offset + 8).toString('ascii')
    const data = bytes.subarray(offset + 8, offset + 8 + length)
    if (type === 'IHDR') {
      width = data.readUInt32BE(0)
      height = data.readUInt32BE(4)
      assert.equal(data[8], 1, 'one bit per pixel')
      assert.equal(data[9], 0, 'grayscale')
    }
    if (type === 'IDAT') bitmap = inflateSync(data)
    offset += 12 + length
  }
  const stride = Math.ceil(width / 8) + 1
  const rows = []
  for (let y = 0; y < height / scale; y += 1) {
    const row = []
    for (let x = 0; x < width / scale; x += 1) {
      const px = x * scale + Math.floor(scale / 2)
      const py = y * scale + Math.floor(scale / 2)
      assert.equal(bitmap[py * stride], 0, 'no row filter')
      const bit = (bitmap[py * stride + 1 + (px >>> 3)] >>> (7 - (px & 7))) & 1
      row.push(bit === 0)
    }
    rows.push(row)
  }
  return { width, height, rows, quiet }
}

test('the pairing code becomes a square PNG of the same matrix', () => {
  const matrix = finderQrMatrix()
  const png = pngMatrix(qrPngBytes(matrix, 8, 4), 8, 4)
  assert.ok(Buffer.from(qrPngBytes(matrix, 8, 4)).toString('base64').length < 256 * 1024, 'a page image may not pass 256 KB')
  assert.equal(png.width, png.height, 'a scanner needs a square code')
  assert.equal(png.width, (21 + 8) * 8)
  for (let y = 0; y < 21; y += 1) {
    for (let x = 0; x < 21; x += 1) {
      assert.equal(png.rows[y + 4][x + 4], matrix[y][x], `module ${x},${y}`)
    }
  }
  for (let index = 0; index < 4; index += 1) {
    assert.equal(png.rows[index].some(Boolean), false, 'quiet zone on top')
    assert.equal(png.rows[png.rows.length - 1 - index].some(Boolean), false, 'quiet zone at the bottom')
  }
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
