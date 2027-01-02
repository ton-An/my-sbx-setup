const test = require('node:test')
const assert = require('node:assert/strict')

// Mutable fakes, reset per test. The fake host answers settings and network.fetch
// the way the plugin host does; anything unexpected throws.
let settings = {}
let capabilities = []
let existingVolumes = []
let createdVolumes = []
let createdSandboxBody = null
let sandboxPostStatus = 201
let sandboxPostBody = null

function fakeFetch(target, init = {}) {
  const method = init.method ?? 'GET'
  const body = typeof init.body === 'string' ? JSON.parse(init.body) : init.body
  if (target === 'https://hub.docker.com/v2/auth/token') {
    return { status: 200, headers: {}, body: JSON.stringify({ access_token: 'tok', expires_in: 3600 }) }
  }
  if (target === 'https://public-api.docker.com/v0/kits/resolve' && method === 'POST') {
    return { status: 200, headers: {}, body: JSON.stringify({ capabilities }) }
  }
  if (target.startsWith('https://public-api.docker.com/v0/volumes?') && method === 'GET') {
    return { status: 200, headers: {}, body: JSON.stringify({ volumes: existingVolumes, next_page_cursor: '', total_count: existingVolumes.length }) }
  }
  if (target === 'https://public-api.docker.com/v0/volumes' && method === 'POST') {
    createdVolumes.push(body)
    return { status: 201, headers: {}, body: JSON.stringify({ id: 'vol_new', display_name: body.display_name, created_at: '2026-01-01T00:00:00Z', etag: 'e1' }) }
  }
  if (target === 'https://public-api.docker.com/v0/sandboxes' && method === 'POST') {
    createdSandboxBody = body
    return {
      status: sandboxPostStatus,
      headers: {},
      body: JSON.stringify(sandboxPostBody ?? {
        id: 'sbx_new',
        display_name: body.display_name,
        status: 'starting',
        image_ref: 'img',
        created_at: '2026-01-01T00:00:00Z',
        on_timeout: 'stop',
      }),
    }
  }
  if (target === 'https://public-api.docker.com/v0/sandboxes/sbx_new' && method === 'GET') {
    return {
      status: 200,
      headers: {},
      body: JSON.stringify({
        id: 'sbx_new',
        display_name: 'folio',
        status: 'running',
        image_ref: 'img',
        created_at: '2026-01-01T00:00:00Z',
        on_timeout: 'stop',
      }),
    }
  }
  throw new Error(`Unexpected fetch: ${method} ${target}`)
}

global.kettu = {
  call: async (method, ...args) => {
    if (method === 'settings.get') return settings[args[0]]
    if (method === 'settings.secret') return 'test-pat'
    if (method === 'network.fetch') return fakeFetch(args[0], args[1])
    if (method === 'random.bytes') return 'ab'.repeat(args[0])
    throw new Error(`Unexpected host call: ${method}`)
  },
  on: () => () => {},
}

const {
  volumeNameFor,
  declaredVolumePaths,
  sandboxCreateBody,
  ensureManagedVolume,
  createSandbox,
} = require('../sh.kettu/main.js')

const VOLUME_CAPABILITY = {
  type: 'com.docker.sandbox/volume@1',
  binding: { kind: 'volume' },
  support: 'provided',
  optional: true,
  instance: { path: '/home/agent/.kettu-persist' },
  declared_by: 'docker.io/antonswebfabrik/kettu-host:latest',
}

const KIT_REFS = ['docker.io/antonswebfabrik/vibe-kettu:latest']

function reset() {
  settings = {
    dockerUsername: 'docker-user',
    kitRefs: KIT_REFS.join(','),
    ttlMinutes: 360,
    persistKettuState: true,
  }
  capabilities = [VOLUME_CAPABILITY]
  existingVolumes = []
  createdVolumes = []
  createdSandboxBody = null
  sandboxPostStatus = 201
  sandboxPostBody = null
}

test('volumeNameFor sanitizes the sandbox name', () => {
  assert.equal(volumeNameFor('folio'), 'kettu-folio')
  assert.equal(volumeNameFor('My Sandbox!'), 'kettu-my-sandbox')
  assert.equal(volumeNameFor(''), 'kettu-sandbox')
  assert.ok(volumeNameFor('a'.repeat(80)).length <= 55)
})

test('declaredVolumePaths keeps only optional volume paths', () => {
  assert.deepEqual(declaredVolumePaths([VOLUME_CAPABILITY]), ['/home/agent/.kettu-persist'])
  assert.deepEqual(declaredVolumePaths([{ ...VOLUME_CAPABILITY, optional: false }]), [])
  assert.deepEqual(declaredVolumePaths([{ ...VOLUME_CAPABILITY, binding: { kind: 'secret' } }]), [])
  assert.deepEqual(declaredVolumePaths([{ ...VOLUME_CAPABILITY, type: 'com.docker.sandbox/credential@1' }]), [])
  assert.deepEqual(declaredVolumePaths([VOLUME_CAPABILITY, VOLUME_CAPABILITY]), ['/home/agent/.kettu-persist'])
  assert.deepEqual(declaredVolumePaths([{ ...VOLUME_CAPABILITY, instance: {} }]), [])
})

test('sandboxCreateBody adds bindings only when present', () => {
  const input = { name: 'folio', kitRefs: KIT_REFS, ttlMinutes: 360 }
  const plain = sandboxCreateBody(input, { credentials: [], volumes: [] })
  assert.equal(plain.bindings, undefined)
  assert.equal(plain.on_timeout, 'stop')
  assert.equal(plain.timeout_seconds, 21600)
  assert.deepEqual(plain.kits, [{ ref: KIT_REFS[0], args: { name: 'folio' } }])
  const withVolume = sandboxCreateBody(input, { credentials: [], volumes: [{ path: '/home/agent/.kettu-persist', volume_id: 'vol_1' }] })
  assert.deepEqual(withVolume.bindings, { volumes: [{ path: '/home/agent/.kettu-persist', volume_id: 'vol_1' }] })
  const withBoth = sandboxCreateBody(input, {
    credentials: [{ service: 'github', secret_id: 'sec_1' }],
    volumes: [{ path: '/p', volume_id: 'vol_1' }],
  })
  assert.deepEqual(withBoth.bindings, {
    credentials: [{ service: 'github', secret_id: 'sec_1' }],
    volumes: [{ path: '/p', volume_id: 'vol_1' }],
  })
})

test('ensureManagedVolume reuses an existing volume and creates a missing one', async () => {
  reset()
  existingVolumes = [{ id: 'vol_existing', display_name: 'kettu-folio', created_at: '2026-01-01T00:00:00Z', etag: 'e0' }]
  assert.equal(await ensureManagedVolume('kettu-folio'), 'vol_existing')
  assert.equal(createdVolumes.length, 0)
  reset()
  assert.equal(await ensureManagedVolume('kettu-folio'), 'vol_new')
  assert.deepEqual(createdVolumes, [{ display_name: 'kettu-folio' }])
})

test('createSandbox attaches the managed volume at the kit-declared path', async () => {
  reset()
  const sandbox = await createSandbox({ name: 'folio', kitRefs: KIT_REFS, ttlMinutes: 360 })
  assert.equal(sandbox.id, 'sbx_new')
  assert.deepEqual(createdVolumes, [{ display_name: 'kettu-folio' }])
  assert.deepEqual(createdSandboxBody.bindings, {
    volumes: [{ path: '/home/agent/.kettu-persist', volume_id: 'vol_new' }],
  })
})

test('createSandbox reuses the existing volume when recreating with the same name', async () => {
  reset()
  existingVolumes = [{ id: 'vol_existing', display_name: 'kettu-folio', created_at: '2026-01-01T00:00:00Z', etag: 'e0' }]
  await createSandbox({ name: 'folio', kitRefs: KIT_REFS, ttlMinutes: 360 })
  assert.equal(createdVolumes.length, 0)
  assert.deepEqual(createdSandboxBody.bindings, {
    volumes: [{ path: '/home/agent/.kettu-persist', volume_id: 'vol_existing' }],
  })
})

test('createSandbox skips the volume when persistence is off or the kit declares none', async () => {
  reset()
  settings.persistKettuState = false
  await createSandbox({ name: 'folio', kitRefs: KIT_REFS, ttlMinutes: 360 })
  assert.equal(createdSandboxBody.bindings, undefined)
  assert.equal(createdVolumes.length, 0)
  reset()
  capabilities = []
  await createSandbox({ name: 'folio', kitRefs: KIT_REFS, ttlMinutes: 360 })
  assert.equal(createdSandboxBody.bindings, undefined)
  assert.equal(createdVolumes.length, 0)
})

test('createSandbox explains a volume still held by another sandbox', async () => {
  reset()
  sandboxPostStatus = 409
  sandboxPostBody = { error: { code: 'conflict', message: 'volume is attached', details: { field: 'bindings.volumes[0]' } } }
  await assert.rejects(
    createSandbox({ name: 'folio', kitRefs: KIT_REFS, ttlMinutes: 360 }),
    /still attached to another sandbox/,
  )
})
