import test from 'node:test'
import assert from 'node:assert/strict'
import { loadPlugin } from '../test-support/harness.mjs'

const settings = {
  dockerUsername: 'docker-user',
  kitRefs: 'docker.io/antonswebfabrik/vibe-kettu:latest',
  ttlMinutes: 360,
}

const sandbox = {
  id: 'sbx_1',
  display_name: 'folio',
  status: 'running',
  image_ref: 'docker.io/antonswebfabrik/vibe-kettu:latest',
  created_at: '2026-01-01T00:00:00Z',
  on_timeout: 'stop',
}

function auth(request) {
  if (request.url !== 'https://hub.docker.com/v2/auth/token') return null
  assert.deepEqual(request.body, { identifier: 'docker-user', secret: 'test-pat' })
  return { status: 200, body: { access_token: 'short-lived-token', expires_in: 3600 } }
}

const composition = {
  capabilities: [
    {
      type: 'com.docker.sandbox/credential@1',
      optional: true,
      support: 'needs_binding',
      instance: { service: 'mistral', phase: 'runtime' },
      binding: { kind: 'secret', service_type: 'mistral', accepted_secret_types: ['token'] },
    },
    {
      type: 'com.docker.sandbox/credential@1',
      optional: true,
      support: 'needs_binding',
      instance: { service: 'mistral-regional', phase: 'runtime' },
      binding: { kind: 'secret', service_type: 'mistral-regional', accepted_secret_types: ['token'] },
    },
  ],
}

const accountSecrets = {
  secrets: [
    { id: 'sec_mistral', display_name: 'docker-sbx:mistral', service_type: 'mistral', type: 'token' },
    { id: 'sec_regional', display_name: 'docker-sbx:mistral-regional', service_type: 'custom:docker-sbx:mistral-regional', type: 'custom' },
  ],
  next_page_cursor: '',
}

function credentialLookups(request) {
  if (request.url === 'https://public-api.docker.com/v0/kits/resolve' && request.method === 'POST') {
    return { status: 200, body: composition }
  }
  if (request.url === 'https://public-api.docker.com/v0/secrets?limit=50') {
    return { status: 200, body: accountSecrets }
  }
  return null
}

test('create rejects an unsafe Git URL before contacting Docker', async () => {
  const plugin = loadPlugin('.', {
    settings,
    secrets: { dockerPat: 'test-pat' },
    fetch: (request) => {
      throw new Error(`Unexpected request: ${request.method} ${request.url}`)
    },
  })
  const result = await plugin.hook('view.action', {
    view: 'create',
    action: 'create',
    row: '',
    params: {},
    values: {
      name: 'folio',
      kits: settings.kitRefs,
      repoUrl: 'https://user:pat@github.com/ton-An/my-sbx-setup.git',
      ttlMinutes: 360,
    },
    locale: 'en',
  })
  assert.match(result.error, /valid HTTPS or SSH Git URL/)
  assert.equal(plugin.requests.length, 0)
})

test('create reports a repeated sandbox name without retrying the create', async () => {
  const plugin = loadPlugin('.', {
    settings,
    secrets: { dockerPat: 'test-pat' },
    fetch: (request) => {
      const token = auth(request)
      if (token) return token
      const lookup = credentialLookups(request)
      if (lookup) return lookup
      if (request.url === 'https://public-api.docker.com/v0/sandboxes' && request.method === 'POST') {
        return {
          status: 409,
          headers: { 'x-request-id': 'req_name_1' },
          body: {
            error: {
              code: 'already_exists',
              message: 'The request cannot be completed in the current state.',
              details: { reason: 'NAME_IN_USE', field: 'display_name' },
            },
          },
        }
      }
      if (request.url === 'https://public-api.docker.com/v0/sandboxes?limit=25') {
        return { status: 200, body: { sandboxes: [], next_page_cursor: '' } }
      }
      throw new Error(`Unexpected request: ${request.method} ${request.url}`)
    },
  })
  await plugin.hook('view.action', {
    view: 'create',
    action: 'create',
    row: '',
    params: {},
    values: { name: 'folio', kits: settings.kitRefs, repoUrl: '', ttlMinutes: 360 },
    locale: 'en',
  })
  for (let turn = 0; turn < 10; turn += 1) await plugin.advance(0)
  const view = await plugin.hook('view.data', { view: 'sandboxes', params: {}, locale: 'en' })
  const notice = view.blocks.find((block) => block.type === 'notice' && block.title === 'Operation failed')
  assert.ok(notice)
  assert.match(notice.text, /A sandbox named "folio" already exists/)
  assert.match(notice.text, /req_name_1/)
  assert.equal(plugin.requests.filter((request) => request.method === 'POST' && request.url === 'https://public-api.docker.com/v0/sandboxes').length, 1)
})

test('create binds the account secrets the kit composition declares', async () => {
  let created = null
  const plugin = loadPlugin('.', {
    settings,
    secrets: { dockerPat: 'test-pat' },
    fetch: (request) => {
      const token = auth(request)
      if (token) return token
      const lookup = credentialLookups(request)
      if (lookup) return lookup
      if (request.url === 'https://public-api.docker.com/v0/sandboxes' && request.method === 'POST') {
        created = request.body
        return { status: 201, headers: { location: '/v0/sandboxes/sbx_2' }, body: { id: 'sbx_2' } }
      }
      if (request.url === 'https://public-api.docker.com/v0/sandboxes/sbx_2') {
        return { status: 200, body: { ...sandbox, id: 'sbx_2', status: 'running' } }
      }
      if (request.url.endsWith('/processes') && request.method === 'POST') return { status: 201, body: { id: 'proc_1' } }
      if (/\/processes\/proc_1\/output/.test(request.url)) {
        return { status: 200, body: { chunks: [], next_resume_from: '', exited: { exit_code: 0 } } }
      }
      throw new Error(`Unexpected request: ${request.method} ${request.url}`)
    },
  })
  await plugin.hook('view.action', {
    view: 'create',
    action: 'create',
    row: '',
    params: {},
    values: { name: 'folio', kits: settings.kitRefs, repoUrl: '', ttlMinutes: 360 },
    locale: 'en',
  })
  for (let turn = 0; turn < 10; turn += 1) await plugin.advance(0)
  assert.ok(created)
  assert.deepEqual(created.bindings, {
    credentials: [{ service: 'mistral', secret_id: 'sec_mistral' }],
  })
})

async function createWithRegionalKey(secrets, key) {
  const created = []
  let body = null
  const plugin = loadPlugin('.', {
    settings,
    secrets: { dockerPat: 'test-pat', mistralRegionalKey: key },
    fetch: (request) => {
      const token = auth(request)
      if (token) return token
      if (request.url === 'https://public-api.docker.com/v0/kits/resolve' && request.method === 'POST') return { status: 200, body: composition }
      if (request.url === 'https://public-api.docker.com/v0/secrets?limit=50') return { status: 200, body: { secrets, next_page_cursor: '' } }
      if (request.url === 'https://public-api.docker.com/v0/secrets' && request.method === 'POST') {
        created.push(request.body)
        secrets.push({ id: 'sec_regional', display_name: 'mistral-regional', service_type: 'custom:mistral-regional', type: 'custom' })
        return { status: 201, body: { id: 'sec_regional', display_name: 'mistral-regional' } }
      }
      if (request.url === 'https://public-api.docker.com/v0/sandboxes' && request.method === 'POST') {
        body = request.body
        return { status: 201, headers: { location: '/v0/sandboxes/sbx_3' }, body: { id: 'sbx_3' } }
      }
      if (request.url === 'https://public-api.docker.com/v0/sandboxes/sbx_3') return { status: 200, body: { ...sandbox, id: 'sbx_3', status: 'running' } }
      if (request.url.endsWith('/processes') && request.method === 'POST') return { status: 201, body: { id: 'proc_1' } }
      if (/\/processes\/proc_1\/output/.test(request.url)) return { status: 200, body: { chunks: [], next_resume_from: '', exited: { exit_code: 0 } } }
      throw new Error(`Unexpected request: ${request.method} ${request.url}`)
    },
  })
  await plugin.hook('view.action', {
    view: 'create',
    action: 'create',
    row: '',
    params: {},
    values: { name: 'folio', kits: settings.kitRefs, repoUrl: '', ttlMinutes: 360 },
    locale: 'en',
  })
  for (let turn = 0; turn < 10; turn += 1) await plugin.advance(0)
  return { created, body }
}

test('create stores the regional key as the secret the kit can bind', async () => {
  const { created, body } = await createWithRegionalKey(
    [{ id: 'sec_mistral', display_name: 'docker-sbx:mistral', service_type: 'mistral', type: 'token' }],
    'regional-key',
  )
  assert.equal(created.length, 1)
  assert.equal(created[0].display_name, 'mistral-regional')
  assert.deepEqual(created[0].custom, {
    injection: {
      env_var: 'MISTRAL_API_KEY',
      header: 'Authorization',
      format: 'Bearer %s',
      hosts: ['api.eu.mistral.ai', 'api.us.mistral.ai'],
    },
    value: 'regional-key',
  })
  assert.deepEqual(body.bindings, {
    credentials: [
      { service: 'mistral', secret_id: 'sec_mistral' },
      { service: 'mistral-regional', secret_id: 'sec_regional' },
    ],
  })
})

test('create reuses the stored regional secret and stores nothing twice', async () => {
  const { created, body } = await createWithRegionalKey(
    [
      { id: 'sec_mistral', display_name: 'docker-sbx:mistral', service_type: 'mistral', type: 'token' },
      { id: 'sec_regional', display_name: 'mistral-regional', service_type: 'custom:mistral-regional', type: 'custom' },
    ],
    'regional-key',
  )
  assert.equal(created.length, 0)
  assert.deepEqual(body.bindings.credentials, [
    { service: 'mistral', secret_id: 'sec_mistral' },
    { service: 'mistral-regional', secret_id: 'sec_regional' },
  ])
})

test('create binds nothing regional when no key is configured', async () => {
  const { created, body } = await createWithRegionalKey(
    [{ id: 'sec_mistral', display_name: 'docker-sbx:mistral', service_type: 'mistral', type: 'token' }],
    '',
  )
  assert.equal(created.length, 0)
  assert.deepEqual(body.bindings, { credentials: [{ service: 'mistral', secret_id: 'sec_mistral' }] })
})

test('create configures Tailscale and Kettu before cloning with an argument vector', async () => {
  const commands = []
  const processRequests = []
  const processes = new Map()
  const pairReads = new Map()
  const pairingLink = 'https://kettu.sh/pair#abc_DEF-123'
  let nextProcess = 1
  let sandboxReads = 0
  const plugin = loadPlugin('.', {
    settings,
    secrets: { dockerPat: 'test-pat' },
    fetch: (request) => {
      const token = auth(request)
      if (token) return token
      const lookup = credentialLookups(request)
      if (lookup) return lookup
      if (request.url === 'https://public-api.docker.com/v0/sandboxes' && request.method === 'POST') {
        assert.deepEqual(request.body.kits, [{ ref: settings.kitRefs }])
        return { status: 201, headers: { location: '/v0/sandboxes/sbx_1' }, body: { id: 'sbx_1' } }
      }
      if (request.url === 'https://public-api.docker.com/v0/sandboxes/sbx_1') {
        sandboxReads += 1
        return { status: 200, body: { ...sandbox, status: sandboxReads === 1 ? 'starting' : 'running' } }
      }
      if (request.url === 'https://public-api.docker.com/v0/sandboxes/sbx_1/processes' && request.method === 'POST') {
        const id = `proc_${nextProcess++}`
        const cmd = request.body.cmd
        processes.set(id, cmd)
        commands.push(cmd)
        processRequests.push(request)
        return { status: 201, body: { id } }
      }
      const output = /^https:\/\/public-api\.docker\.com\/v0\/sandboxes\/sbx_1\/processes\/(proc_\d+)\/output\?max_bytes=65536$/.exec(request.url)
      if (output) {
        const cmd = processes.get(output[1])
        assert.ok(cmd)
        const status = cmd[0] === 'tailscale' && cmd.includes('status') && cmd.includes('--json')
        const pairing = cmd[0] === '/home/agent/.local/bin/kettu' && cmd[1] === 'pair'
        const read = (pairReads.get(output[1]) ?? 0) + 1
        pairReads.set(output[1], read)
        const text = status
          ? JSON.stringify({ BackendState: 'Running', Self: { DNSName: 'folio.tailnet.ts.net.' } })
          : pairing && read === 1 ? `Paste this pairing link:\n${pairingLink}\n` : ''
        return {
          status: 200,
          body: {
            chunks: text ? [{ stream: 'stdout', data: Buffer.from(text).toString('base64') }] : [],
            next_resume_from: '',
            ...(pairing && read === 1 ? {} : { exited: { exit_code: 0 } }),
          },
        }
      }
      throw new Error(`Unexpected request: ${request.method} ${request.url}`)
    },
  })

  await plugin.hook('view.action', {
    view: 'create',
    action: 'create',
    row: '',
    params: {},
    values: {
      name: 'folio',
      kits: settings.kitRefs,
      repoUrl: 'https://github.com/ton-An/my-sbx-setup.git',
      ttlMinutes: 360,
    },
    locale: 'en',
  })
  for (let turn = 0; turn < 50; turn += 1) {
    await plugin.advance(2000)
    if (commands.some((cmd) => cmd[0] === 'git')) break
  }
  for (let turn = 0; turn < 10; turn += 1) await plugin.advance(0)

  assert.ok(sandboxReads >= 2)
  const tailscaleIndex = commands.findIndex((cmd) => cmd[0] === 'tailscale' && cmd.includes('status'))
  const directIndex = commands.findIndex((cmd) => cmd[0] === '/home/agent/.local/bin/kettu' && cmd[1] === 'direct')
  const cloneIndex = commands.findIndex((cmd) => cmd[0] === 'git')
  assert.ok(tailscaleIndex >= 0)
  assert.ok(directIndex > tailscaleIndex)
  assert.ok(cloneIndex > directIndex)
  assert.deepEqual(commands[cloneIndex], [
    'git',
    'clone',
    '--',
    'https://github.com/ton-An/my-sbx-setup.git',
    '/home/agent/workspace/my-sbx-setup',
  ])
  assert.equal(processRequests[cloneIndex].body.user, 'agent')
  assert.equal(commands.some((cmd) => cmd[0] === 'sh' && cmd.some((part) => String(part).includes('git clone'))), false)

  const ready = await plugin.hook('view.data', { view: 'sandbox', params: { id: 'sbx_1' }, locale: 'en' })
  const pair = ready.blocks.find((block) => block.type === 'buttons').actions.find((action) => action.id === 'kettu-pair')
  assert.ok(pair)
  assert.match(pair.confirm, /Auto-approve one Kettu device/)

  await plugin.hook('view.action', {
    view: 'sandbox',
    action: 'kettu-pair',
    row: 'sbx_1',
    params: { id: 'sbx_1' },
    values: {},
    locale: 'en',
  })
  for (let turn = 0; turn < 15; turn += 1) await plugin.advance(0)
  const pairing = await plugin.hook('view.data', { view: 'sandbox', params: { id: 'sbx_1' }, locale: 'en' })
  assert.equal(pairing.blocks.some((block) => block.type === 'code' && block.code === pairingLink), true)

  await plugin.advance(500)
  for (let turn = 0; turn < 15; turn += 1) await plugin.advance(0)
  const paired = await plugin.hook('view.data', { view: 'sandbox', params: { id: 'sbx_1' }, locale: 'en' })
  assert.equal(paired.blocks.some((block) => block.type === 'notice' && block.title === 'Kettu device paired'), true)
  assert.equal(paired.blocks.some((block) => block.type === 'code' && block.code === pairingLink), false)
  assert.equal([...plugin.storage.values()].some((value) => String(value).includes(pairingLink)), false)
})
