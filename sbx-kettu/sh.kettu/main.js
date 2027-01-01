// @ts-check

/** @typedef {import('../types/index.d.ts').PageBlock} PageBlock */
/** @typedef {import('../types/index.d.ts').PageViewData} PageViewData */
/** @typedef {import('../types/index.d.ts').ViewAction} ViewAction */
/** @typedef {import('../types/index.d.ts').ViewBadge} ViewBadge */
/** @typedef {import('../types/index.d.ts').FetchInit} FetchInit */
/** @typedef {import('../types/index.d.ts').FetchResponse} FetchResponse */
/** @typedef {{ id: string, displayName: string, status: string, imageRef: string, createdAt: string, onTimeout: string }} Sandbox */
/** @typedef {{ value: string, expiresAt: number, username: string }} TokenCache */
/** @typedef {{ kind: string, phase: 'waiting' | 'error', message: string, at: number }} OperationState */
/** @typedef {{ state: 'checking' | 'connected' | 'needs-login' | 'unavailable' | 'error', at: number, dnsName?: string, loginUrl?: string, message?: string }} TailscaleState */
/** @typedef {{ exitCode: number, stdout: string, stderr: string }} ExecResult */

const DOCKER_AUTH = 'https://hub.docker.com/v2/auth/token'
const DOCKER_API = 'https://public-api.docker.com'
const TAILSCALE_SOCKET = '/var/run/tailscale/tailscaled.sock'
const NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9-]{0,61}[A-Za-z0-9]$/
const LOGIN_URL_PATTERN = /https:\/\/login\.tailscale\.com\/a\/[A-Za-z0-9_-]+/
const DEFAULT_KITS = 'docker.io/sbx/vibe:2.25.5 docker.io/antonswebfabrik/tailscale:3.1.4'
const LEGACY_KITS = 'docker.io/sbx/shell:1.0.0 docker.io/antonswebfabrik/tailscale:3.1.4'

/** @type {Record<string, Record<string, string>>} */
const TEXT = {
  en: {
    title: 'SBX sandboxes',
    subtitle: 'Docker Cloud Sandboxes over HTTPS. No host shell and no helper process.',
    new: 'New sandbox',
    refresh: 'Refresh',
    create: 'Create',
    name: 'Name',
    nameHint: '2–63 letters, digits or hyphens; start and end with a letter or digit.',
    kits: 'Kit refs',
    kitsHint: 'Space- or comma-separated. Tailscale setup needs a kit that installs tailscaled.',
    ttl: 'TTL',
    minutes: 'min',
    createHint: 'Creation and Tailscale setup continue in the background. The default kits are Vibe plus Tailscale, without Orca.',
    creating: 'Creating {name}…',
    starting: 'Starting {name}…',
    stopping: 'Stopping {name}…',
    deleting: 'Deleting {name}…',
    settingUp: 'Setting up Tailscale on {name}…',
    created: 'Creating {name}. Refresh the list to follow progress.',
    started: 'Starting {name}.',
    stopped: 'Stopping {name}.',
    deleted: 'Deleting {name}.',
    tailscaleNotice: 'Checking Tailscale on {name}.',
    details: 'Details',
    start: 'Start',
    stop: 'Stop',
    delete: 'Delete',
    deleteConfirm: 'Delete {name}? Unpulled work in the sandbox is lost.',
    tailscale: 'Tailscale',
    back: 'All sandboxes',
    emptyTitle: 'No cloud sandboxes',
    emptyText: 'Create one with the default Vibe and Tailscale kits, or change the kit refs first.',
    status: 'Status',
    id: 'ID',
    image: 'Image',
    createdAt: 'Created',
    timeout: 'On timeout',
    tailscaleTitle: 'Tailscale',
    tsChecking: 'Checking Tailscale…',
    tsConnected: 'Connected',
    tsNeedsLogin: 'Pairing required',
    tsUnavailable: 'Not installed',
    tsError: 'Setup failed',
    tsNotChecked: 'Tailscale has not been checked on this sandbox yet.',
    tsUnavailableText: 'The selected kits do not install the tailscale CLI. Add a Tailscale kit and recreate the sandbox.',
    dnsName: 'Tailscale name',
    pairingHint: 'Open this one-time link and approve the device in Tailscale. The plugin stops the remote login process after reading the link.',
    openPairing: 'Open the Tailscale pairing page',
    pairingCode: 'Pairing link',
    operationFailed: 'Operation failed',
    requestFailed: 'Docker request failed',
    authMissing: 'Set the Docker username and PAT in the plugin settings first.',
    authFailed: 'Docker Hub rejected the username or PAT.',
    noAction: 'No sandbox was named for this action.',
    invalidName: 'Use 2–63 letters, digits or hyphens, starting and ending with a letter or digit.',
    invalidKits: 'Add at least one kit ref.',
    invalidTtl: 'TTL must be a positive number of minutes.',
    unknown: 'Unknown',
    loggedOut: 'Logged out',
  },
  'zh-CN': {
    title: 'SBX 沙箱',
    subtitle: '通过 HTTPS 管理 Docker 云沙箱。无主机 Shell，无辅助进程。',
    new: '新建沙箱',
    refresh: '刷新',
    create: '创建',
    name: '名称',
    nameHint: '2–63 位字母、数字或连字符，首尾须为字母或数字。',
    kits: 'Kit 引用',
    kitsHint: '以空格或逗号分隔。Tailscale 设置需要安装 tailscaled 的 kit。',
    ttl: 'TTL',
    minutes: '分钟',
    createHint: '创建和 Tailscale 设置在后台继续。默认 kit 为 Vibe 加 Tailscale，不包含 Orca。',
    creating: '正在创建 {name}…',
    starting: '正在启动 {name}…',
    stopping: '正在停止 {name}…',
    deleting: '正在删除 {name}…',
    settingUp: '正在 {name} 上设置 Tailscale…',
    created: '正在创建 {name}。刷新列表以查看进度。',
    started: '正在启动 {name}。',
    stopped: '正在停止 {name}。',
    deleted: '正在删除 {name}。',
    tailscaleNotice: '正在检查 {name} 的 Tailscale。',
    details: '详情',
    start: '启动',
    stop: '停止',
    delete: '删除',
    deleteConfirm: '删除 {name}？沙箱中未推送的工作将丢失。',
    tailscale: 'Tailscale',
    back: '全部沙箱',
    emptyTitle: '没有云沙箱',
    emptyText: '使用默认 Vibe 和 Tailscale kit 创建一个，或先修改 kit 引用。',
    status: '状态',
    id: 'ID',
    image: '镜像',
    createdAt: '创建于',
    timeout: '超时时',
    tailscaleTitle: 'Tailscale',
    tsChecking: '正在检查 Tailscale…',
    tsConnected: '已连接',
    tsNeedsLogin: '需要配对',
    tsUnavailable: '未安装',
    tsError: '设置失败',
    tsNotChecked: '尚未检查此沙箱的 Tailscale。',
    tsUnavailableText: '所选 kit 未安装 tailscale CLI。请添加 Tailscale kit 并重新创建沙箱。',
    dnsName: 'Tailscale 名称',
    pairingHint: '打开此一次性链接并在 Tailscale 中审批设备。读取链接后，插件会停止远程登录进程。',
    openPairing: '打开 Tailscale 配对页面',
    pairingCode: '配对链接',
    operationFailed: '操作失败',
    requestFailed: 'Docker 请求失败',
    authMissing: '请先在插件设置中填写 Docker 用户名和 PAT。',
    authFailed: 'Docker Hub 拒绝了用户名或 PAT。',
    noAction: '此操作未指定沙箱。',
    invalidName: '请使用 2–63 位字母、数字或连字符，首尾须为字母或数字。',
    invalidKits: '请至少添加一个 kit 引用。',
    invalidTtl: 'TTL 必须是正数分钟。',
    unknown: '未知',
    loggedOut: '已退出登录',
  },
}

/** @param {string} locale */
function words(locale) {
  const table = locale === 'zh-CN' ? TEXT['zh-CN'] : TEXT.en
  return (/** @type {string} */ key, /** @type {Record<string, string | number>} */ values = {}) =>
    String(table[key] ?? TEXT.en[key] ?? key).replace(/\{(\w+)\}/g, (_all, name) => String(values[name] ?? ''))
}

/** @param {unknown} error */
function errorMessage(error) {
  return (error instanceof Error ? error.message : String(error)).slice(0, 500)
}

/** @param {string} text @param {number} max */
function clip(text, max) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}

/** @param {string} text @param {(string | null | undefined)[]} secrets */
function redact(text, secrets) {
  let result = text
  for (const secret of secrets) {
    if (secret) result = result.split(secret).join('<redacted>')
  }
  return result
}

/** @param {string} name */
function sanitizeHostname(name) {
  const hostname = name.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/^-+/, '').slice(0, 20).replace(/-+$/, '')
  return hostname || 'sandbox'
}

/** @param {string} name */
function validName(name) {
  return NAME_PATTERN.test(name)
}

/** @param {string} value */
function parseKitRefs(value) {
  return value.split(/[\s,]+/).map((ref) => ref.trim()).filter(Boolean)
}

/** @param {string} value */
function kitRefsOrDefault(value) {
  const configured = value.trim()
  return configured === '' || configured === LEGACY_KITS ? DEFAULT_KITS : value
}

/** @param {string | null | undefined} location */
function operationIdFrom(location) {
  if (!location) return null
  if (location.startsWith('//') || (/^https?:\/\//.test(location) && !location.startsWith(`${DOCKER_API}/`))) {
    throw new Error('Refused a cross-origin Docker operation link')
  }
  const match = /(?:^|\/)v0\/operations\/([^/?#]+)/.exec(location)
  if (!match) throw new Error('Docker returned an invalid operation link')
  return decodeURIComponent(match[1])
}

/** @param {string} output */
function extractLoginUrl(output) {
  return LOGIN_URL_PATTERN.exec(output)?.[0] ?? null
}

/** @param {Record<string, unknown>} raw @returns {Sandbox} */
function sandboxSummary(raw) {
  return {
    id: String(raw.id ?? ''),
    displayName: typeof raw.display_name === 'string' ? raw.display_name : '',
    status: String(raw.status ?? 'unknown'),
    imageRef: typeof raw.image_ref === 'string' ? raw.image_ref : '',
    createdAt: typeof raw.created_at === 'string' ? raw.created_at : '',
    onTimeout: typeof raw.on_timeout === 'string' ? raw.on_timeout : '',
  }
}

/** @param {string} status @returns {ViewBadge['tone']} */
function statusTone(status) {
  if (status === 'running' || status === 'succeeded') return 'success'
  if (status === 'failed' || status === 'error') return 'danger'
  if (status === 'creating' || status === 'starting' || status === 'stopping' || status === 'deleting') return 'info'
  if (status === 'stopped' || status === 'exited') return 'neutral'
  return 'warning'
}

/** @type {TokenCache | null} */
let tokenCache = null
/** @type {Map<string, OperationState>} */
const operations = new Map()
/** @type {Map<string, TailscaleState>} */
const tailscaleStates = new Map()

function refresh() {
  void kettu.call('views.refresh').catch(() => {})
}

/** @param {number} ms */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(() => resolve(null), ms))
}

async function randomKey() {
  return kettu.call('random.bytes', 16)
}

async function dockerToken() {
  const username = String(await kettu.call('settings.get', 'dockerUsername') ?? '').trim()
  const pat = await kettu.call('settings.secret', 'dockerPat')
  if (!username || !pat) throw new Error(words('en')('authMissing'))
  if (tokenCache?.username === username && tokenCache.expiresAt > Date.now() + 60_000) {
    return tokenCache.value
  }
  let response
  try {
    response = await kettu.call('network.fetch', DOCKER_AUTH, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: username, secret: pat }),
      timeoutMs: 30_000,
    })
  } catch {
    throw new Error('Docker Hub token exchange failed')
  }
  if (response.status < 200 || response.status >= 300) {
    throw new Error(`${words('en')('authFailed')} (HTTP ${response.status})`)
  }
  const data = JSON.parse(response.body)
  if (typeof data.access_token !== 'string' || !data.access_token) throw new Error('Docker Hub returned no access token')
  const expiresIn = Number(data.expires_in ?? 300)
  tokenCache = {
    value: data.access_token,
    username,
    expiresAt: Date.now() + Math.max(60, Number.isFinite(expiresIn) ? expiresIn : 300) * 1000,
  }
  return tokenCache.value
}

/** @param {FetchResponse} response */
function apiFailure(response) {
  let detail = ''
  try {
    const parsed = JSON.parse(response.body)
    if (typeof parsed?.error?.message === 'string') detail = parsed.error.message
    else if (typeof parsed?.message === 'string') detail = parsed.message
  } catch {}
  const safeDetail = redact(detail, [tokenCache?.value])
  return new Error(`Docker API answered HTTP ${response.status}${safeDetail ? `: ${clip(safeDetail, 300)}` : ''}`)
}

/**
 * @param {string} path
 * @param {FetchInit} init
 * @param {boolean} retry
 */
async function dockerFetch(path, init = {}, retry = true) {
  const token = await dockerToken()
  const headers = /** @type {Record<string, string>} */ ({ ...(init.headers ?? {}), authorization: `Bearer ${token}` })
  if (init.body !== undefined && !headers['content-type']) headers['content-type'] = 'application/json'
  const response = await kettu.call('network.fetch', `${DOCKER_API}${path}`, {
    ...init,
    headers,
    timeoutMs: init.timeoutMs ?? 30_000,
  })
  if (response.status === 401 && retry) {
    tokenCache = null
    return dockerFetch(path, init, false)
  }
  if (response.status < 200 || response.status >= 300) throw apiFailure(response)
  return response
}

/** @param {FetchResponse} response */
function responseJson(response) {
  if (!response.body) return {}
  return JSON.parse(response.body)
}

async function listSandboxes() {
  /** @type {Sandbox[]} */
  const items = []
  let cursor = ''
  for (let page = 0; page < 50; page += 1) {
    const query = `?limit=25${cursor ? `&page_cursor=${encodeURIComponent(cursor)}` : ''}`
    const data = responseJson(await dockerFetch(`/v0/sandboxes${query}`))
    if (!Array.isArray(data.sandboxes)) throw new Error('Docker returned an invalid sandbox list')
    items.push(...data.sandboxes.map(sandboxSummary))
    cursor = typeof data.next_page_cursor === 'string' ? data.next_page_cursor : ''
    if (!cursor) return items
  }
  throw new Error('Docker returned too many sandbox pages')
}

/** @param {string} id */
async function getSandbox(id) {
  const data = responseJson(await dockerFetch(`/v0/sandboxes/${encodeURIComponent(id)}`))
  return sandboxSummary(data)
}

/** @param {FetchResponse} response */
async function waitOperation(response) {
  const operationId = operationIdFrom(response.headers.location)
  if (!operationId) return
  for (let attempt = 0; attempt < 600; attempt += 1) {
    const data = responseJson(await dockerFetch(`/v0/operations/${encodeURIComponent(operationId)}`))
    if (data.status === 'succeeded') return
    if (data.status === 'failed') {
      const detail = typeof data.failure?.message === 'string' ? data.failure.message : String(data.failure?.reason ?? 'Operation failed')
      throw new Error(clip(detail, 400))
    }
    await sleep(1000)
  }
  throw new Error('Docker operation did not finish within ten minutes')
}

/**
 * @param {{ name: string, kitRefs: string[], ttlMinutes: number }} input
 */
async function createSandbox(input) {
  const response = await dockerFetch('/v0/sandboxes', {
    method: 'POST',
    headers: { 'idempotency-key': `kettu-${await randomKey()}` },
    body: JSON.stringify({
      display_name: input.name,
      kits: input.kitRefs.map((ref) => ({ ref })),
      timeout_seconds: Math.round(input.ttlMinutes * 60),
      on_timeout: 'stop',
    }),
    timeoutMs: 60_000,
  })
  const data = responseJson(response)
  if (typeof data.id !== 'string' || !data.id) throw new Error('Docker returned no sandbox ID')
  await waitOperation(response)
  return getSandbox(data.id)
}

/** @param {string} id @param {'start' | 'stop' | 'delete'} action */
async function lifecycle(id, action) {
  const path = `/v0/sandboxes/${encodeURIComponent(id)}${action === 'delete' ? '?force=true' : `/${action}`}`
  const response = await dockerFetch(path, {
    method: action === 'delete' ? 'DELETE' : 'POST',
    headers: { 'idempotency-key': `kettu-${await randomKey()}` },
    ...(action === 'delete' ? {} : { body: '{}' }),
    timeoutMs: 60_000,
  })
  await waitOperation(response)
}

/**
 * @param {string} id
 * @param {string[]} cmd
 * @param {{ user?: string, env?: Record<string, string> }} options
 */
async function startProcess(id, cmd, options = {}) {
  const response = await dockerFetch(`/v0/sandboxes/${encodeURIComponent(id)}/processes`, {
    method: 'POST',
    headers: { 'idempotency-key': `kettu-${await randomKey()}` },
    body: JSON.stringify({ cmd, user: options.user ?? '0', ...(options.env ? { env: options.env } : {}) }),
    timeoutMs: 60_000,
  })
  const data = responseJson(response)
  if (typeof data.id !== 'string' || !data.id) throw new Error('Docker returned no process ID')
  return data.id
}

/**
 * @param {string} sandboxId
 * @param {string} processId
 * @param {string | undefined} cursor
 */
async function readProcessOutput(sandboxId, processId, cursor) {
  const query = `?max_bytes=65536${cursor ? `&resume_from=${encodeURIComponent(cursor)}` : ''}`
  const response = await dockerFetch(`/v0/sandboxes/${encodeURIComponent(sandboxId)}/processes/${encodeURIComponent(processId)}/output${query}`)
  return responseJson(response)
}

/** @param {string} sandboxId @param {string} processId @param {string} signal */
async function signalProcess(sandboxId, processId, signal) {
  await dockerFetch(`/v0/sandboxes/${encodeURIComponent(sandboxId)}/processes/${encodeURIComponent(processId)}/signal`, {
    method: 'POST',
    body: JSON.stringify({ signal }),
  })
}

/** @param {string} data */
async function decodeOutput(data) {
  const decoded = await kettu.call('encoding.base64Decode', { data, output: 'utf8' })
  return decoded.text ?? ''
}

/**
 * @param {string} id
 * @param {string[]} cmd
 * @param {{ user?: string, env?: Record<string, string> }} options
 * @returns {Promise<ExecResult>}
 */
async function exec(id, cmd, options = {}) {
  const processId = await startProcess(id, cmd, options)
  let cursor = ''
  let stdout = ''
  let stderr = ''
  try {
    for (let attempt = 0; attempt < 120; attempt += 1) {
      const data = await readProcessOutput(id, processId, cursor)
      for (const chunk of Array.isArray(data.chunks) ? data.chunks : []) {
        const text = await decodeOutput(String(chunk.data ?? ''))
        if (chunk.stream === 'stderr') stderr = clip(stderr + text, 100_000)
        else stdout = clip(stdout + text, 100_000)
      }
      cursor = typeof data.next_resume_from === 'string' ? data.next_resume_from : cursor
      if (data.exited) return { exitCode: Number(data.exited.exit_code ?? 1), stdout, stderr }
      await sleep(500)
    }
    throw new Error('Remote command did not finish within one minute')
  } catch (error) {
    await signalProcess(id, processId, 'SIGTERM').catch(() => {})
    throw error
  }
}

/** @param {string} name @param {string} authKey */
function upArgs(name, authKey = '') {
  return [
    'tailscale',
    `--socket=${TAILSCALE_SOCKET}`,
    'up',
    `--hostname=${sanitizeHostname(name)}`,
    '--accept-dns=false',
    '--netfilter-mode=off',
    ...(authKey ? [`--auth-key=${authKey}`] : []),
  ]
}

/** @param {string} id */
async function readTailscaleStatus(id) {
  const result = await exec(id, ['tailscale', `--socket=${TAILSCALE_SOCKET}`, 'status', '--json'])
  if (result.exitCode !== 0) return null
  try {
    return JSON.parse(result.stdout)
  } catch {
    return null
  }
}

/** @param {string} id @param {string} wanted */
async function waitForTailscale(id, wanted = '') {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const status = await readTailscaleStatus(id).catch(() => null)
    const state = String(status?.BackendState ?? '')
    if (wanted ? state === wanted : state === 'NeedsLogin' || state === 'Running') return status
    await sleep(5000)
  }
  throw new Error('Tailscale did not become ready in the sandbox')
}

/** @param {string} id @param {TailscaleState['state']} state @param {Partial<TailscaleState>} extra */
function setTailscale(id, state, extra = {}) {
  tailscaleStates.set(id, { state, at: Date.now(), ...extra })
  refresh()
}

/** @param {string} id @param {any} status */
function connectedTailscale(id, status) {
  const rawName = status?.Self?.DNSName
  const dnsName = typeof rawName === 'string' ? rawName.replace(/\.$/, '') : ''
  setTailscale(id, 'connected', { dnsName })
}

/** @param {string} id @param {string} name */
async function captureLoginUrl(id, name) {
  const processId = await startProcess(id, upArgs(name))
  let cursor = ''
  let output = ''
  try {
    for (let attempt = 0; attempt < 120; attempt += 1) {
      const data = await readProcessOutput(id, processId, cursor)
      for (const chunk of Array.isArray(data.chunks) ? data.chunks : []) {
        output = clip(output + await decodeOutput(String(chunk.data ?? '')), 100_000)
      }
      cursor = typeof data.next_resume_from === 'string' ? data.next_resume_from : cursor
      const loginUrl = extractLoginUrl(output)
      if (loginUrl) {
        await signalProcess(id, processId, 'SIGTERM').catch(() => {})
        return loginUrl
      }
      if (data.exited) throw new Error(`Tailscale login exited before showing a pairing link (exit ${Number(data.exited.exit_code ?? 1)})`)
      await sleep(500)
    }
    throw new Error('Tailscale did not show a pairing link within one minute')
  } catch (error) {
    await signalProcess(id, processId, 'SIGTERM').catch(() => {})
    throw error
  }
}

/** @param {string} id @param {string} name */
async function configureTailscale(id, name) {
  setTailscale(id, 'checking')
  try {
    const installed = await exec(id, ['sh', '-c', 'command -v tailscale >/dev/null 2>&1'])
    if (installed.exitCode !== 0) {
      setTailscale(id, 'unavailable')
      return
    }
    const status = await waitForTailscale(id)
    if (status.BackendState === 'Running') {
      connectedTailscale(id, status)
      return
    }
    const authKey = (await kettu.call('settings.secret', 'tailscaleAuthKey'))?.trim()
    if (authKey) {
      let result
      try {
        result = await exec(id, upArgs(name, authKey))
      } catch (error) {
        throw new Error(redact(errorMessage(error), [authKey]))
      }
      if (result.exitCode !== 0) {
        const detail = redact(`${result.stderr}${result.stdout}`.trim(), [authKey])
        throw new Error(`Tailscale automatic login failed (exit ${result.exitCode})${detail ? `: ${clip(detail, 300)}` : ''}`)
      }
      connectedTailscale(id, await waitForTailscale(id, 'Running'))
      return
    }
    const loginUrl = await captureLoginUrl(id, name)
    setTailscale(id, 'needs-login', { loginUrl })
  } catch (error) {
    setTailscale(id, 'error', { message: errorMessage(error) })
    throw error
  }
}

/**
 * @param {string} key
 * @param {string} kind
 * @param {string} message
 * @param {(progress: (nextKey: string, nextMessage: string) => void) => Promise<void>} work
 */
function background(key, kind, message, work) {
  let active = key
  operations.set(active, { kind, phase: 'waiting', message, at: Date.now() })
  refresh()
  /** @param {string} nextKey @param {string} nextMessage */
  const progress = (nextKey, nextMessage) => {
    operations.delete(active)
    active = nextKey
    operations.set(active, { kind, phase: 'waiting', message: nextMessage, at: Date.now() })
    refresh()
  }
  void work(progress).then(
    () => {
      operations.delete(active)
      refresh()
    },
    (error) => {
      operations.set(active, { kind, phase: 'error', message: errorMessage(error), at: Date.now() })
      refresh()
    },
  )
}

/** @param {string} locale @param {OperationState} operation @returns {PageBlock} */
function operationBlock(locale, operation) {
  const t = words(locale)
  return operation.phase === 'error'
    ? { type: 'notice', tone: 'danger', title: t('operationFailed'), text: operation.message }
    : { type: 'progress', label: operation.message, since: operation.at }
}

/** @param {TailscaleState['state']} state @param {any} t @returns {ViewBadge} */
function tailscaleBadge(state, t) {
  const keys = {
    checking: 'tsChecking',
    connected: 'tsConnected',
    'needs-login': 'tsNeedsLogin',
    unavailable: 'tsUnavailable',
    error: 'tsError',
  }
  return {
    text: t(keys[state]),
    tone: state === 'connected' ? 'success' : state === 'error' ? 'danger' : 'info',
  }
}

/** @param {string} locale @returns {Promise<PageViewData>} */
async function listView(locale) {
  const t = words(locale)
  const sandboxes = await listSandboxes()
  /** @type {PageBlock[]} */
  const blocks = [
    { type: 'heading', level: 1, text: t('title'), description: t('subtitle') },
    { type: 'buttons', actions: [
      { id: 'new', label: t('new'), icon: 'plus', primary: true, open: { view: 'create' } },
      { id: 'refresh', label: t('refresh'), icon: 'reload' },
    ] },
    ...[...operations.values()].map((operation) => operationBlock(locale, operation)),
  ]
  blocks.push({
    type: 'list',
    id: 'sandboxes',
    rows: sandboxes.map((sandbox) => {
      const name = sandbox.displayName || sandbox.id
      const tailscale = tailscaleStates.get(sandbox.id)
      const operation = operations.get(sandbox.id)
      const running = sandbox.status === 'running'
      /** @type {ViewAction[]} */
      const actions = [
        { id: 'details', label: t('details'), open: { view: 'sandbox', params: { id: sandbox.id } } },
        running
          ? { id: 'stop', label: t('stop'), icon: 'clock' }
          : { id: 'start', label: t('start'), icon: 'play' },
        { id: 'tailscale', label: t('tailscale'), icon: 'link' },
        { id: 'delete', label: t('delete'), icon: 'trash', destructive: true, confirm: t('deleteConfirm', { name: clip(name, 100) }) },
      ]
      return {
        id: sandbox.id,
        title: clip(name, 200),
        subtitle: clip([sandbox.id, operation?.message, tailscale?.dnsName].filter(Boolean).join(' · '), 300),
        badges: [
          { text: clip(sandbox.status, 40), tone: statusTone(sandbox.status) },
          ...(tailscale ? [tailscaleBadge(tailscale.state, t)] : []),
        ],
        end: clip(sandbox.status, 40),
        actions,
      }
    }),
    empty: { title: t('emptyTitle'), description: t('emptyText') },
  })
  return { blocks, refreshSeconds: 15 }
}

/** @param {string} locale @returns {Promise<PageViewData>} */
async function createView(locale) {
  const t = words(locale)
  const kits = kitRefsOrDefault(String(await kettu.call('settings.get', 'kitRefs') ?? ''))
  const ttl = Number(await kettu.call('settings.get', 'ttlMinutes') ?? 360)
  return {
    blocks: [
      { type: 'heading', level: 1, text: t('new'), description: t('createHint') },
      { type: 'form', id: 'create', fields: [
        { key: 'name', type: 'text', label: t('name'), description: t('nameHint'), required: true, maxLength: 63 },
        { key: 'kits', type: 'text', label: t('kits'), description: t('kitsHint'), value: kits, required: true, lines: 2, maxLength: 2000 },
        { key: 'ttlMinutes', type: 'number', label: t('ttl'), value: ttl, min: 1, max: 10080, step: 1, unit: t('minutes'), required: true },
      ], submit: { id: 'create', label: t('create'), icon: 'plus', primary: true } },
    ],
  }
}

/** @param {string} id @param {string} locale @returns {Promise<PageViewData>} */
async function detailView(id, locale) {
  const t = words(locale)
  const sandbox = await getSandbox(id)
  const name = sandbox.displayName || sandbox.id
  const operation = operations.get(id)
  const tailscale = tailscaleStates.get(id)
  const running = sandbox.status === 'running'
  /** @type {PageBlock[]} */
  const blocks = [
    { type: 'heading', level: 1, text: clip(name, 200), description: sandbox.id },
    ...(operation ? [operationBlock(locale, operation)] : []),
    { type: 'fields', items: [
      { label: t('status'), value: sandbox.status, tone: statusTone(sandbox.status) },
      { label: t('id'), value: sandbox.id, mono: true },
      ...(sandbox.imageRef ? [{ label: t('image'), value: sandbox.imageRef, mono: true }] : []),
      ...(sandbox.createdAt ? [{ label: t('createdAt'), value: sandbox.createdAt }] : []),
      ...(sandbox.onTimeout ? [{ label: t('timeout'), value: sandbox.onTimeout }] : []),
    ] },
    { type: 'heading', level: 2, text: t('tailscaleTitle') },
  ]
  if (!tailscale) blocks.push({ type: 'text', muted: true, text: t('tsNotChecked') })
  else if (tailscale.state === 'checking') blocks.push({ type: 'progress', label: t('tsChecking'), since: tailscale.at })
  else if (tailscale.state === 'connected') {
    blocks.push({ type: 'notice', tone: 'success', title: t('tsConnected') })
    if (tailscale.dnsName) blocks.push({ type: 'fields', items: [{ label: t('dnsName'), value: tailscale.dnsName, mono: true }] })
  } else if (tailscale.state === 'needs-login' && tailscale.loginUrl) {
    blocks.push(
      { type: 'notice', tone: 'warning', title: t('tsNeedsLogin'), text: t('pairingHint') },
      { type: 'text', text: `[${t('openPairing')}](${tailscale.loginUrl})` },
      { type: 'code', title: t('pairingCode'), code: tailscale.loginUrl },
    )
  } else if (tailscale.state === 'unavailable') blocks.push({ type: 'notice', tone: 'info', title: t('tsUnavailable'), text: t('tsUnavailableText') })
  else blocks.push({ type: 'notice', tone: 'danger', title: t('tsError'), text: tailscale.message })
  /** @type {ViewAction[]} */
  const actions = [
    running
      ? { id: 'stop', label: t('stop'), icon: 'clock' }
      : { id: 'start', label: t('start'), icon: 'play', primary: true },
    { id: 'tailscale', label: t('tailscale'), icon: 'link' },
    { id: 'refresh', label: t('refresh'), icon: 'reload' },
    { id: 'delete', label: t('delete'), icon: 'trash', destructive: true, confirm: t('deleteConfirm', { name: clip(name, 100) }) },
    { id: 'back', label: t('back'), open: { view: 'sandboxes' } },
  ]
  blocks.push({ type: 'buttons', actions })
  return { blocks, refreshSeconds: operation || tailscale?.state === 'checking' ? 5 : 15 }
}

kettu.on('view.data', async ({ view, params, locale }) => {
  try {
    if (view === 'sandboxes') return await listView(locale)
    if (view === 'create') return await createView(locale)
    if (view === 'sandbox') return await detailView(String(params.id ?? ''), locale)
  } catch (error) {
    const t = words(locale)
    return { blocks: [{ type: 'notice', tone: 'danger', title: t('requestFailed'), text: errorMessage(error) }], refreshSeconds: 30 }
  }
})

kettu.on('view.action', async ({ view, action, row, params, values = {}, locale }) => {
  const t = words(locale)
  try {
    if (action === 'refresh') {
      refresh()
      return {}
    }
    if (action === 'create') {
      const name = String(values.name ?? '').trim()
      const kitRefs = parseKitRefs(String(values.kits ?? ''))
      const ttlMinutes = Number(values.ttlMinutes)
      if (!validName(name)) return { error: t('invalidName') }
      if (kitRefs.length === 0) return { error: t('invalidKits') }
      if (!Number.isFinite(ttlMinutes) || ttlMinutes <= 0) return { error: t('invalidTtl') }
      const temporary = `new-${await randomKey()}`
      background(temporary, 'create', t('creating', { name }), async (progress) => {
        const sandbox = await createSandbox({ name, kitRefs, ttlMinutes })
        progress(sandbox.id, t('settingUp', { name }))
        await configureTailscale(sandbox.id, name)
      })
      return { notice: t('created', { name }), open: { view: 'sandboxes' } }
    }
    const id = String(row || params.id || '')
    if (!id) return { error: t('noAction') }
    const name = id
    if (action === 'start') {
      background(id, 'start', t('starting', { name }), async (progress) => {
        await lifecycle(id, 'start')
        progress(id, t('settingUp', { name }))
        const sandbox = await getSandbox(id)
        await configureTailscale(id, sandbox.displayName || id)
      })
      return { notice: t('started', { name }) }
    }
    if (action === 'stop') {
      background(id, 'stop', t('stopping', { name }), async () => {
        await lifecycle(id, 'stop')
        tailscaleStates.delete(id)
      })
      return { notice: t('stopped', { name }) }
    }
    if (action === 'delete') {
      background(id, 'delete', t('deleting', { name }), async () => {
        await lifecycle(id, 'delete')
        tailscaleStates.delete(id)
      })
      return { notice: t('deleted', { name }), ...(view === 'sandbox' ? { open: { view: 'sandboxes' } } : {}) }
    }
    if (action === 'tailscale') {
      background(id, 'tailscale', t('settingUp', { name }), async () => {
        const sandbox = await getSandbox(id)
        await configureTailscale(id, sandbox.displayName || id)
      })
      return { notice: t('tailscaleNotice', { name }) }
    }
    return { error: `No action ${action}` }
  } catch (error) {
    return { error: errorMessage(error) }
  }
})

kettu.on('action.run', async ({ action }) => {
  if (action === 'open') return { open: { view: 'sandboxes' } }
  if (action === 'create') return { open: { view: 'create' } }
})

kettu.on('settings.changed', ({ key }) => {
  if (key === 'dockerUsername' || key === 'dockerPat') tokenCache = null
  refresh()
})

module.exports = {
  sanitizeHostname,
  validName,
  parseKitRefs,
  kitRefsOrDefault,
  operationIdFrom,
  extractLoginUrl,
  redact,
  sandboxSummary,
  statusTone,
}
