import test from 'node:test'
import assert from 'node:assert/strict'
import { loadPlugin } from '../test-support/harness.mjs'

const settings = {
  dockerUsername: 'docker-user',
  kitRefs: 'docker.io/antonswebfabrik/vibe-kettu:latest',
  ttlMinutes: 360,
}

function fakeDocker(request) {
  if (request.url === 'https://hub.docker.com/v2/auth/token') {
    assert.deepEqual(request.body, { identifier: 'docker-user', secret: 'test-pat' })
    return { status: 200, body: { access_token: 'short-lived-token', expires_in: 3600 } }
  }
  if (request.url === 'https://public-api.docker.com/v0/sandboxes?limit=25') {
    assert.equal(request.headers.authorization, 'Bearer short-lived-token')
    return {
      status: 200,
      body: {
        sandboxes: [{
          id: 'sbx_1',
          display_name: 'folio',
          status: 'running',
          image_ref: 'docker.io/sbx/vibe:2.25.5',
          created_at: '2026-01-01T00:00:00Z',
          on_timeout: 'stop',
        }],
        next_page_cursor: '',
      },
    }
  }
  throw new Error(`Unexpected request: ${request.method} ${request.url}`)
}

test('the plugin loads in the Kettu sandbox and renders native views', async () => {
  const plugin = loadPlugin('.', {
    settings,
    secrets: { dockerPat: 'test-pat' },
    fetch: fakeDocker,
  })

  assert.deepEqual(plugin.entry.permissions, [
    'network:hub.docker.com',
    'network:public-api.docker.com',
    'background',
  ])
  assert.equal(plugin.entry.settings.find((setting) => setting.key === 'kitRefs').default, settings.kitRefs)

  const create = await plugin.hook('view.data', { view: 'create', params: {}, locale: 'en' })
  assert.equal(create.blocks[0].type, 'heading')
  assert.equal(create.blocks[1].type, 'form')
  assert.equal(create.blocks[1].fields[0].maxLength, 63)
  assert.equal(create.blocks[1].fields[1].value, settings.kitRefs)
  assert.equal(create.blocks[1].fields[2].key, 'repoUrl')
  assert.equal(create.blocks[1].fields[2].required, false)

  const list = await plugin.hook('view.data', { view: 'sandboxes', params: {}, locale: 'en' })
  const sandboxList = list.blocks.find((block) => block.type === 'list')
  assert.equal(sandboxList.rows.length, 1)
  assert.equal(sandboxList.rows[0].title, 'folio')
  assert.equal(sandboxList.rows[0].actions.length, 4)
  assert.equal(list.refreshSeconds, 15)

  for (const [action, viewId] of [['open', 'sandboxes'], ['create', 'create']]) {
    const result = await plugin.hook('action.run', { action, locale: 'en' })
    assert.deepEqual(result, { open: { view: viewId } })
    assert.equal(plugin.entry.views.find((view) => view.id === viewId).pane, true)
  }

  assert.equal(plugin.requests.length, 2)
  assert.equal(plugin.requests[0].url, 'https://hub.docker.com/v2/auth/token')
  assert.equal(plugin.requests[1].url, 'https://public-api.docker.com/v0/sandboxes?limit=25')
})

test('the create view upgrades the legacy shell default to Vibe Kettu', async () => {
  const plugin = loadPlugin('.', {
    settings: {
      ...settings,
      kitRefs: 'docker.io/sbx/shell:1.0.0 docker.io/antonswebfabrik/tailscale:3.1.4',
    },
    secrets: { dockerPat: 'test-pat' },
  })
  const create = await plugin.hook('view.data', { view: 'create', params: {}, locale: 'en' })
  assert.equal(create.blocks[1].fields[1].value, settings.kitRefs)
})

test('lifecycle polling uses the exact operation Location URL', async () => {
  const requests = []
  const plugin = loadPlugin('.', {
    settings,
    secrets: { dockerPat: 'test-pat' },
    fetch: (request) => {
      requests.push(request)
      if (request.url === 'https://hub.docker.com/v2/auth/token') {
        return { status: 200, body: { access_token: 'short-lived-token', expires_in: 3600 } }
      }
      if (request.url === 'https://public-api.docker.com/v0/sandboxes/sbx_1/stop') {
        return { status: 202, headers: { location: '/custom/operation/path?opaque=1' }, body: {} }
      }
      if (request.url === 'https://public-api.docker.com/custom/operation/path?opaque=1') {
        return { status: 200, body: { status: 'succeeded' } }
      }
      throw new Error(`Unexpected request: ${request.method} ${request.url}`)
    },
  })

  await plugin.hook('view.action', {
    view: 'sandboxes',
    action: 'stop',
    row: 'sbx_1',
    params: {},
    values: {},
    locale: 'en',
  })
  for (let turn = 0; turn < 5; turn += 1) await plugin.advance(0)

  assert.equal(
    requests.some((request) => request.url === 'https://public-api.docker.com/custom/operation/path?opaque=1'),
    true,
  )
})
