import test from 'node:test'
import assert from 'node:assert/strict'
import { loadPlugin } from '../test-support/harness.mjs'

const settings = {
  dockerUsername: 'docker-user',
  kitRefs: 'docker.io/sbx/shell:1.0.0 docker.io/antonswebfabrik/tailscale:3.1.4',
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
          image_ref: 'docker.io/sbx/shell:1.0.0',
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

  const create = await plugin.hook('view.data', { view: 'create', params: {}, locale: 'en' })
  assert.equal(create.blocks[0].type, 'heading')
  assert.equal(create.blocks[1].type, 'form')
  assert.equal(create.blocks[1].fields[0].maxLength, 63)

  const list = await plugin.hook('view.data', { view: 'sandboxes', params: {}, locale: 'en' })
  const sandboxList = list.blocks.find((block) => block.type === 'list')
  assert.equal(sandboxList.rows.length, 1)
  assert.equal(sandboxList.rows[0].title, 'folio')
  assert.equal(sandboxList.rows[0].actions.length, 4)
  assert.equal(list.refreshSeconds, 15)

  assert.equal(plugin.requests.length, 2)
  assert.equal(plugin.requests[0].url, 'https://hub.docker.com/v2/auth/token')
  assert.equal(plugin.requests[1].url, 'https://public-api.docker.com/v0/sandboxes?limit=25')
})
