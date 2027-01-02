import test from 'node:test'
import assert from 'node:assert/strict'
import { loadPlugin } from '../test-support/harness.mjs'

const settings = {
  dockerUsername: 'docker-user',
  kitRefs: 'docker.io/antonswebfabrik/vibe-kettu:latest',
  ttlMinutes: 360,
}

const stoppedFolio = {
  id: 'sbx_1',
  display_name: 'folio',
  status: 'stopped',
  image_ref: 'docker.io/antonswebfabrik/vibe-kettu:latest',
  created_at: '2026-01-01T00:00:00Z',
  on_timeout: 'stop',
}

function auth(request) {
  if (request.url !== 'https://hub.docker.com/v2/auth/token') return null
  return { status: 200, body: { access_token: 'short-lived-token', expires_in: 3600 } }
}

/** Answers the token exchange and the sandbox list; anything else is left to the caller. */
function dockerBase(sandboxes) {
  return (request) => {
    const authReply = auth(request)
    if (authReply) return authReply
    if (request.url === 'https://public-api.docker.com/v0/sandboxes?limit=25' && request.method === 'GET') {
      return { status: 200, body: { sandboxes, next_page_cursor: '' } }
    }
    return null
  }
}

/** A fetch that also answers start and renew-timeout with a plain 200, so waits return at once. */
function dockerWithStart(sandboxes) {
  const base = dockerBase(sandboxes)
  return (request) => {
    const reply = base(request)
    if (reply) return reply
    if (request.method === 'POST' && /^https:\/\/public-api\.docker\.com\/v0\/sandboxes\/[^/]+\/(start|renew-timeout)$/.test(request.url)) {
      return { status: 200, body: {} }
    }
    throw new Error(`Unexpected request: ${request.method} ${request.url}`)
  }
}

function apiPosts(plugin) {
  return plugin.requests.filter((request) => request.method === 'POST' && request.url.startsWith('https://public-api.docker.com'))
}

async function settle(plugin, turns = 10) {
  for (let turn = 0; turn < turns; turn += 1) await plugin.advance(0)
}

test('the wake schedule follows its settings and wakes stopped sandboxes with a fresh TTL window', async () => {
  const plugin = loadPlugin('.', {
    settings: { ...settings, autoStartNames: 'folio', autoStartEveryMinutes: 60 },
    secrets: { dockerPat: 'test-pat' },
    fetch: dockerWithStart([stoppedFolio]),
  })
  await plugin.emit('settings.changed', { key: 'autoStartNames', secret: false, value: 'folio' })
  await settle(plugin)
  assert.equal(plugin.schedules.get('auto-start')?.every, '60m')

  await plugin.emit('background.wake', { name: 'auto-start', due: 0, missed: 0 })
  await settle(plugin, 15)
  const starts = apiPosts(plugin).filter((request) => request.url.endsWith('/v0/sandboxes/sbx_1/start'))
  assert.equal(starts.length, 1)
  const renews = apiPosts(plugin).filter((request) => request.url.endsWith('/v0/sandboxes/sbx_1/renew-timeout'))
  assert.equal(renews.length, 1)
  assert.deepEqual(renews[0].body, { timeout_seconds: 360 * 60 })
  assert.ok(plugin.logs.some((entry) => entry.text.includes('schedule: folio: start requested, timeout renewed')))

  // Clearing the names cancels the schedule again.
  plugin.setSetting('autoStartNames', '')
  await plugin.emit('settings.changed', { key: 'autoStartNames', secret: false, value: '' })
  await settle(plugin)
  assert.equal(plugin.schedules.has('auto-start'), false)
})

test('a wake leaves a running sandbox alone and cancels itself when no names are configured', async () => {
  const running = loadPlugin('.', {
    settings: { ...settings, autoStartNames: 'folio' },
    secrets: { dockerPat: 'test-pat' },
    fetch: dockerBase([{ ...stoppedFolio, status: 'running' }]),
  })
  await running.emit('background.wake', { name: 'auto-start', due: 0, missed: 0 })
  await settle(running, 15)
  assert.equal(apiPosts(running).length, 0)
  assert.ok(running.logs.some((entry) => entry.text.includes('schedule: folio: already running')))

  const empty = loadPlugin('.', {
    settings: { ...settings, autoStartNames: '' },
    secrets: { dockerPat: 'test-pat' },
    fetch: dockerBase([stoppedFolio]),
  })
  empty.schedules.set('auto-start', { every: '60m' })
  await empty.emit('background.wake', { name: 'auto-start', due: 0, missed: 0 })
  await settle(empty)
  assert.equal(empty.schedules.has('auto-start'), false)
  assert.equal(apiPosts(empty).length, 0)
})

test('wake-at-times arms one-shot daily wakes and re-arms after firing', async () => {
  const plugin = loadPlugin('.', {
    settings: { ...settings, autoStartNames: 'folio', wakeAtTimes: '09:00' },
    secrets: { dockerPat: 'test-pat' },
    fetch: dockerWithStart([stoppedFolio]),
  })
  await plugin.emit('settings.changed', { key: 'wakeAtTimes', secret: false, value: '09:00' })
  await settle(plugin)
  const armed = plugin.schedules.get('wake-at-0900')
  assert.ok(armed && typeof armed.at === 'number' && armed.at > plugin.clock.now)

  await plugin.advance(armed.at - plugin.clock.now) // time passes until the wake is due
  await plugin.emit('background.wake', { name: 'wake-at-0900', due: armed.at, missed: 0 })
  await settle(plugin, 15)
  const starts = apiPosts(plugin).filter((request) => request.url.endsWith('/v0/sandboxes/sbx_1/start'))
  assert.equal(starts.length, 1)
  const renews = apiPosts(plugin).filter((request) => request.url.endsWith('/v0/sandboxes/sbx_1/renew-timeout'))
  assert.equal(renews.length, 1)
  const rearmed = plugin.schedules.get('wake-at-0900')
  assert.ok(rearmed && rearmed.at > armed.at, 'the daily time is re-armed for the next day')
})

test('wake-at-times with no sandbox names cancels the armed times', async () => {
  const plugin = loadPlugin('.', {
    settings: { ...settings, autoStartNames: '', wakeAtTimes: '09:00' },
    secrets: { dockerPat: 'test-pat' },
    fetch: dockerBase([stoppedFolio]),
  })
  plugin.schedules.set('wake-at-0900', { at: plugin.clock.now + 60_000 })
  await plugin.emit('settings.changed', { key: 'wakeAtTimes', secret: false, value: '09:00' })
  await settle(plugin)
  assert.equal(plugin.schedules.has('wake-at-0900'), false)
  assert.equal(apiPosts(plugin).length, 0)
})
