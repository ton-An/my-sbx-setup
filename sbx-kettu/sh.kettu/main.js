// @ts-check

/** @typedef {import('../types/index.d.ts').PageBlock} PageBlock */
/** @typedef {import('../types/index.d.ts').PageViewData} PageViewData */
/** @typedef {import('../types/index.d.ts').ViewAction} ViewAction */
/** @typedef {import('../types/index.d.ts').ViewBadge} ViewBadge */
/** @typedef {import('../types/index.d.ts').FetchInit} FetchInit */
/** @typedef {import('../types/index.d.ts').FetchResponse} FetchResponse */
/** @typedef {{ id: string, displayName: string, status: string, imageRef: string, createdAt: string, onTimeout: string, credentials: SandboxCredential[] }} Sandbox */
/** @typedef {{ service: string, outcome: string }} SandboxCredential */
/** @typedef {{ service: string, serviceType: string, accepted: string[] }} DeclaredCredential */
/** @typedef {{ id: string, displayName: string, serviceType: string, type: string, sandboxId: string }} StoredSecret */
/** @typedef {{ value: string, expiresAt: number, username: string }} TokenCache */
/** @typedef {{ kind: string, phase: 'waiting' | 'error', message: string, at: number }} OperationState */
/** @typedef {{ state: 'checking' | 'connected' | 'needs-login' | 'unavailable' | 'error', at: number, dnsName?: string, loginUrl?: string, message?: string }} TailscaleState */
/** @typedef {{ state: 'starting' | 'ready' | 'pairing' | 'paired' | 'unavailable' | 'error', at: number, address?: string, link?: string, qr?: string, message?: string }} KettuState */
/** @typedef {{ exitCode: number, stdout: string, stderr: string }} ExecResult */
/** @typedef {Error & { status: number, code: string, reason: string, state: string, requestId: string }} DockerApiError */

const DOCKER_AUTH = 'https://hub.docker.com/v2/auth/token'
const DOCKER_API = 'https://public-api.docker.com'
const TAILSCALE_SOCKET = '/var/run/tailscale/tailscaled.sock'
const NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9-]{0,61}[A-Za-z0-9]$/
const LOGIN_URL_PATTERN = /https:\/\/login\.tailscale\.com\/a\/[A-Za-z0-9_-]+/
const KETTU_PAIRING_URL_PATTERN = /https:\/\/kettu\.sh\/pair#[A-Za-z0-9_-]+/
const KETTU_BIN = '/home/agent/.local/bin/kettu'
const KETTU_SETTINGS = '/home/agent/.local/share/kettu/settings.json'
const KETTU_ENV = { HOME: '/home/agent', KETTU_DIRECT_PORT: '4567', KETTU_DIRECT_LISTEN: '127.0.0.1' }
const DEFAULT_KITS = 'docker.io/antonswebfabrik/vibe-kettu:latest'
/** Kits that take the sandbox name as their `name` arg, so Kettu lists it instead of the sandbox hostname. */
const NAME_ARG_KIT_PREFIX = 'docker.io/antonswebfabrik/vibe-kettu'
const LEGACY_KIT_DEFAULTS = [
  'docker.io/sbx/shell:1.0.0 docker.io/antonswebfabrik/tailscale:3.1.4',
  'docker.io/sbx/vibe:2.25.5 docker.io/antonswebfabrik/tailscale:3.1.4',
]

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
    createHint: 'Creation, Tailscale and Kettu setup continue in the background. The default kit runs Vibe with a private Kettu host.',
    creating: 'Creating {name}…',
    starting: 'Starting {name}…',
    stopping: 'Stopping {name}…',
    deleting: 'Deleting {name}…',
    settingUp: 'Setting up Tailscale and Kettu on {name}…',
    created: 'Creating {name}. Refresh the list to follow progress.',
    started: 'Starting {name}.',
    stopped: 'Stopping {name}.',
    deleted: 'Deleting {name}.',
    tailscaleNotice: 'Retrying Tailscale and Kettu setup on {name}.',
    details: 'Details',
    start: 'Start',
    stop: 'Stop',
    delete: 'Delete',
    deleteConfirm: 'Delete {name}? Unpulled work in the sandbox is lost.',
    tailscale: 'Tailscale',
    tailscaleRetry: 'Retry setup',
    back: 'All sandboxes',
    emptyTitle: 'No cloud sandboxes',
    emptyText: 'Create one with the default Vibe Kettu kit, or change the kit refs first.',
    status: 'Status',
    id: 'ID',
    image: 'Image',
    createdAt: 'Created',
    timeout: 'On timeout',
    credsTitle: 'Credentials',
    credsNone: 'No kit credential is bound',
    credsNoneText: 'The kits of this sandbox declare a credential that nothing answered, so an agent that needs an API key starts signed out. Set the service secret, then recreate the sandbox.',
    credsBound: 'Bound',
    credsUnbound: 'Unbound',
    credsUnboundText: 'this agent starts without a key',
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
    repoUrl: 'Git repo URL (optional)',
    repoUrlHint: 'Public HTTPS or SSH URL, cloned into /home/agent/workspace/<repo> after setup.',
    cloning: 'Cloning {repo}…',
    invalidRepoUrl: 'Enter a valid HTTPS or SSH Git URL without embedded credentials, query, or fragment.',
    kettuTitle: 'Kettu host',
    kettuNotChecked: 'Kettu has not been checked on this sandbox yet.',
    kettuWaiting: 'Connect Tailscale first; Kettu pairing uses the private tailnet.',
    kettuStarting: 'Starting the Kettu host…',
    kettuReady: 'Kettu host is ready',
    kettuUnavailable: 'Kettu host is not installed',
    kettuUnavailableText: 'Use the vibe-kettu kit to run a Kettu host in this sandbox.',
    kettuAddress: 'Kettu address',
    kettuPair: 'Pair with Kettu',
    kettuQr: 'Scan this code with Kettu',
    kettuPairConfirm: 'Auto-approve one Kettu device with its default name? Only continue with your own device. The pairing link is a one-time credential.',
    kettuPairing: 'Waiting for a Kettu device…',
    kettuPairingHint: 'Paste this one-time link in Kettu under Settings › Hosts › Add computer. Keep it private.',
    kettuPaired: 'Kettu device paired',
    kettuPairedText: 'Open this sandbox in Kettu under Hosts and start a Vibe session.',
    kettuPairNotice: 'Preparing a Kettu pairing link…',
    kettuError: 'Kettu setup failed',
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
    createHint: '创建、Tailscale 和 Kettu 设置在后台继续。默认 kit 运行 Vibe 和私有 Kettu 主机。',
    creating: '正在创建 {name}…',
    starting: '正在启动 {name}…',
    stopping: '正在停止 {name}…',
    deleting: '正在删除 {name}…',
    settingUp: '正在 {name} 上设置 Tailscale 和 Kettu…',
    created: '正在创建 {name}。刷新列表以查看进度。',
    started: '正在启动 {name}。',
    stopped: '正在停止 {name}。',
    deleted: '正在删除 {name}。',
    tailscaleNotice: '正在重试 {name} 的 Tailscale 和 Kettu 设置。',
    details: '详情',
    start: '启动',
    stop: '停止',
    delete: '删除',
    deleteConfirm: '删除 {name}？沙箱中未推送的工作将丢失。',
    tailscale: 'Tailscale',
    tailscaleRetry: '重试设置',
    back: '全部沙箱',
    emptyTitle: '没有云沙箱',
    emptyText: '使用默认 Vibe Kettu kit 创建一个，或先修改 kit 引用。',
    status: '状态',
    id: 'ID',
    image: '镜像',
    createdAt: '创建于',
    timeout: '超时时',
    credsTitle: '凭据',
    credsNone: '未绑定任何 kit 凭据',
    credsNoneText: '此沙箱的 kit 声明了凭据，但没有任何结果，需要 API key 的智能体将以未登录状态启动。请设置该服务口令，然后重建沙箱。',
    credsBound: '已绑定',
    credsUnbound: '未绑定',
    credsUnboundText: '该智能体没有 key 即启动',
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
    repoUrl: 'Git 仓库 URL（可选）',
    repoUrlHint: '公开 HTTPS 或 SSH URL，在设置完成后克隆到 /home/agent/workspace/<repo>。',
    cloning: '正在克隆 {repo}…',
    invalidRepoUrl: '请输入有效的 HTTPS 或 SSH Git URL，不得包含内嵌凭据、查询参数或片段。',
    kettuTitle: 'Kettu 主机',
    kettuNotChecked: '尚未检查此沙箱的 Kettu 主机。',
    kettuWaiting: '请先连接 Tailscale；Kettu 配对使用私有尾网。',
    kettuStarting: '正在启动 Kettu 主机…',
    kettuReady: 'Kettu 主机已就绪',
    kettuUnavailable: '未安装 Kettu 主机',
    kettuUnavailableText: '请使用 vibe-kettu kit，在沙箱中运行 Kettu 主机。',
    kettuAddress: 'Kettu 地址',
    kettuPair: '与 Kettu 配对',
    kettuQr: '用 Kettu 扫描此码',
    kettuPairConfirm: '要以默认名称自动审批一台 Kettu 设备吗？请仅对你自己的设备继续。配对链接是一次性凭据。',
    kettuPairing: '正在等待 Kettu 设备…',
    kettuPairingHint: '请将此一次性链接粘贴到 Kettu 的“设置 › 主机 › 添加计算机”。请妥善保管。',
    kettuPaired: 'Kettu 设备已配对',
    kettuPairedText: '请在 Kettu 的“主机”中打开此沙箱并启动 Vibe 会话。',
    kettuPairNotice: '正在准备 Kettu 配对链接…',
    kettuError: 'Kettu 设置失败',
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
  return configured === '' || LEGACY_KIT_DEFAULTS.includes(configured) ? DEFAULT_KITS : value
}

/** @param {string} value @returns {string | null} */
function repoDirectoryFromUrl(value) {
  const url = value.trim()
  if (/\s|[?#\\]/.test(url)) return null
  let path = ''
  if (url.startsWith('git@')) {
    const match = /^git@[A-Za-z0-9.-]+:(.+)$/.exec(url)
    if (!match) return null
    path = match[1]
  } else {
    const match = /^(https|ssh):\/\/([^/]+)\/(.+)$/.exec(url)
    if (!match) return null
    const authority = match[2]
    if (match[1] === 'https' && authority.includes('@')) return null
    if (match[1] === 'ssh' && authority.includes('@') && !authority.startsWith('git@')) return null
    if (match[1] === 'ssh' && authority.startsWith('git@') && authority.slice(4).includes('@')) return null
    path = match[3]
  }
  const clean = path.replace(/\/+$/, '')
  const base = clean.slice(clean.lastIndexOf('/') + 1)
  const name = base.replace(/\.git$/, '')
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/.test(name)) return null
  return name
}

/** @param {string | null | undefined} location */
function operationUrlFrom(location) {
  if (!location) return null
  const value = location.trim()
  if (!value) return null
  if (value.startsWith('//') || value.includes('\\')) throw new Error('Docker returned an invalid operation link')
  if (/^https?:\/\//.test(value)) {
    if (!value.startsWith(`${DOCKER_API}/`)) throw new Error('Refused a cross-origin Docker operation link')
    return value
  }
  if (value.startsWith('/')) return `${DOCKER_API}${value}`
  if (!value.includes('/') && !value.includes('?') && !value.includes('#')) {
    return `${DOCKER_API}/v0/operations/${encodeURIComponent(value)}`
  }
  return `${DOCKER_API}/${value}`
}

/** @param {string} output */
function extractLoginUrl(output) {
  return LOGIN_URL_PATTERN.exec(output)?.[0] ?? null
}

/** @param {string} output */
function extractKettuPairingLink(output) {
  return KETTU_PAIRING_URL_PATTERN.exec(output)?.[0] ?? null
}

/** @param {string} text */
function stripAnsi(text) {
  return text.replace(/\x1b\[[0-9;]*m/g, '')
}

/** @param {string} art @returns {boolean[][]} */
function qrCells(art) {
  const lines = art.split('\n')
  const width = lines.reduce((max, line) => Math.max(max, line.length), 0)
  /** @type {boolean[][]} */
  const cells = []
  for (const line of lines) {
    /** @type {boolean[]} */
    const top = []
    /** @type {boolean[]} */
    const bottom = []
    for (let index = 0; index < width; index += 1) {
      const char = line[index] ?? ' '
      top.push(char === '\u2588' || char === '\u2580')
      bottom.push(char === '\u2588' || char === '\u2584')
    }
    cells.push(top, bottom)
  }
  return cells
}

/** @param {boolean[]} values */
function qrUniform(values) {
  return values.every((value) => value === values[0])
}

/**
 * The bounds of the code itself, which Kettu surrounds with a border of one colour: its quiet zone.
 * @param {boolean[][]} cells
 * @returns {{ top: number, bottom: number, left: number, right: number }}
 */
function qrContentBounds(cells) {
  let top = 0
  let bottom = cells.length - 1
  let left = 0
  let right = (cells[0]?.length ?? 1) - 1
  for (;;) {
    if (bottom > top && qrUniform(cells[top].slice(left, right + 1))) {
      top += 1
    } else if (bottom > top && qrUniform(cells[bottom].slice(left, right + 1))) {
      bottom -= 1
    } else if (right > left && qrUniform(cells.slice(top, bottom + 1).map((row) => row[left]))) {
      left += 1
    } else if (right > left && qrUniform(cells.slice(top, bottom + 1).map((row) => row[right]))) {
      right -= 1
    } else {
      return { top, bottom, left, right }
    }
  }
}

/**
 * A QR finder is a dark 7 by 7 square with a light ring inside it: 33 dark cells. Fewer than half of
 * them means the drawing is a negative, which a terminal shows correctly and a light page block does not.
 * @param {boolean[][]} cells
 */
function qrIsNegative(cells) {
  const { top, bottom, left, right } = qrContentBounds(cells)
  if (bottom - top < 6 || right - left < 6) return false
  let dark = 0
  for (let y = top; y < top + 7; y += 1) {
    for (let x = left; x < left + 7; x += 1) {
      if (cells[y][x]) dark += 1
    }
  }
  return dark < 25
}

/** @type {number[]} */
const PNG_CRC_TABLE = Array.from({ length: 256 }, (_, start) => {
  let value = start
  for (let bit = 0; bit < 8; bit += 1) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
  return value >>> 0
})

/** @param {number[]} bytes */
function pngCrc32(bytes) {
  let crc = 0xffffffff
  for (const byte of bytes) crc = PNG_CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

/** @param {number[]} bytes */
function pngAdler32(bytes) {
  let low = 1
  let high = 0
  for (const byte of bytes) {
    low = (low + byte) % 65521
    high = (high + low) % 65521
  }
  return ((high << 16) | low) >>> 0
}

/**
 * @param {string} type
 * @param {number[]} data
 * @returns {number[]}
 */
function pngChunk(type, data) {
  const head = /** @type {number[]} */ ([
    (data.length >>> 24) & 0xff,
    (data.length >>> 16) & 0xff,
    (data.length >>> 8) & 0xff,
    data.length & 0xff,
  ])
  const body = head.concat(Array.from(type, (char) => char.charCodeAt(0)), data)
  const crc = pngCrc32(body.slice(4))
  return body.concat([(crc >>> 24) & 0xff, (crc >>> 16) & 0xff, (crc >>> 8) & 0xff, crc & 0xff])
}

/**
 * A zlib stream of stored blocks, which is all a one-bit bitmap needs and keeps the encoder
 * dependency-free.
 * @param {number[]} raw
 * @returns {number[]}
 */
function pngZlib(raw) {
  /** @type {number[]} */
  const out = [0x78, 0x01]
  for (let offset = 0; offset < raw.length || offset === 0; offset += 65535) {
    const size = Math.min(65535, raw.length - offset)
    const inverse = size ^ 0xffff
    out.push(offset + size >= raw.length ? 1 : 0, size & 0xff, (size >>> 8) & 0xff, inverse & 0xff, (inverse >>> 8) & 0xff)
    for (let index = 0; index < size; index += 1) out.push(raw[offset + index])
  }
  const adler = pngAdler32(raw)
  return out.concat([(adler >>> 24) & 0xff, (adler >>> 16) & 0xff, (adler >>> 8) & 0xff, adler & 0xff])
}

/**
 * One-bit grayscale PNG of the code, which a page shows square, unlike half-block text whose
 * lines the code face spaces apart.
 * @param {boolean[][]} cells
 * @param {number} scale
 * @param {number} quiet
 * @returns {number[]}
 */
function qrPngBytes(cells, scale = 8, quiet = 4) {
  const rows = cells.length
  const columns = cells[0].length
  const side = (Math.max(rows, columns) + quiet * 2) * scale
  /** @type {number[]} */
  const raw = []
  for (let y = 0; y < side; y += 1) {
    raw.push(0)
    let byte = 0
    let bits = 0
    for (let x = 0; x < side; x += 1) {
      const column = Math.floor(x / scale) - quiet
      const row = Math.floor(y / scale) - quiet
      const dark = row >= 0 && row < rows && column >= 0 && column < columns && cells[row][column]
      byte = (byte << 1) | (dark ? 0 : 1)
      bits += 1
      if (bits === 8) {
        raw.push(byte)
        byte = 0
        bits = 0
      }
    }
    if (bits > 0) raw.push((byte << (8 - bits)) | (0xff >>> bits))
  }
  const header = [
    (side >>> 24) & 0xff, (side >>> 16) & 0xff, (side >>> 8) & 0xff, side & 0xff,
    (side >>> 24) & 0xff, (side >>> 16) & 0xff, (side >>> 8) & 0xff, side & 0xff,
    1, 0, 0, 0, 0,
  ]
  return [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].concat(
    pngChunk('IHDR', header),
    pngChunk('IDAT', pngZlib(raw)),
    pngChunk('IEND', []),
  )
}

/**
 * @param {boolean[][]} cells
 * @returns {Promise<string>}
 */
async function qrPngDataUrl(cells) {
  const encoded = await kettu.call('encoding.base64Encode', { bytes: qrPngBytes(cells) })
  return `data:image/png;base64,${encoded.base64}`
}

/** @param {string} art @returns {string} */
function invertQrArt(art) {
  return art.replace(/[\u2580\u2584\u2588 ]/g, (char) =>
    char === '\u2588' ? ' ' : char === ' ' ? '\u2588' : char === '\u2580' ? '\u2584' : '\u2580',
  )
}

/**
 * The QR code `kettu pair` prints, drawn on the light background a page block has. Kettu omits it
 * for `--link`, which is why the plugin asks for the default form and reads the link out of the rest.
 * @param {string} output
 * @returns {string | null}
 */
function extractKettuQr(output) {
  const lines = stripAnsi(output).split('\n')
  let start = -1
  let end = -1
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]
    const isQr = line.length >= 20 && /[\u2580\u2584\u2588]/.test(line)
    if (isQr) {
      if (start < 0) start = index
      end = index
    } else if (start >= 0 && index - end > 2) {
      break
    }
  }
  if (start < 0 || end - start < 4) return null
  const art = lines.slice(start, end + 1).join('\n')
  return qrIsNegative(qrCells(art)) ? invertQrArt(art) : art
}

/** @param {unknown} raw @returns {SandboxCredential[]} */
function sandboxCredentials(raw) {
  const bindings = /** @type {{ credentials?: unknown }} */ (raw ?? {})
  if (!Array.isArray(bindings.credentials)) return []
  return bindings.credentials.map((entry) => {
    const credential = /** @type {Record<string, unknown>} */ (entry ?? {})
    return {
      service: String(credential.service ?? ''),
      outcome: String(credential.outcome ?? ''),
    }
  })
}

/** @param {Record<string, unknown>} raw @returns {Sandbox} */
function sandboxSummary(raw) {
  return {
    id: String(raw.id ?? ''),
    credentials: sandboxCredentials(raw.bindings),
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
/** @type {Map<string, KettuState>} */
const kettuStates = new Map()
/** @type {Map<string, string>} */
const kettuHostProcesses = new Map()
/** @type {Map<string, string>} */
const kettuPairingProcesses = new Map()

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

/**
 * @param {FetchResponse} response
 * @param {string} path
 * @param {FetchInit} init
 * @returns {DockerApiError}
 */
function apiFailure(response, path, init) {
  let detail = ''
  let code = ''
  let reason = ''
  let state = ''
  let field = ''
  try {
    const parsed = JSON.parse(response.body)
    if (typeof parsed?.error?.message === 'string') detail = parsed.error.message
    else if (typeof parsed?.message === 'string') detail = parsed.message
    if (typeof parsed?.error?.code === 'string') code = parsed.error.code
    if (typeof parsed?.error?.details?.reason === 'string') reason = parsed.error.details.reason
    if (typeof parsed?.error?.details?.state === 'string') state = parsed.error.details.state
    if (typeof parsed?.error?.details?.field === 'string') field = parsed.error.details.field
  } catch {}
  /** @param {unknown} value */
  const safe = (value) => clip(redact(String(value), [tokenCache?.value]), 300)
  const requestId = safe(response.headers['x-request-id'] ?? '')
  const parts = [`Docker API ${String(init.method ?? 'GET').toUpperCase()} ${safe(path)} answered HTTP ${response.status}`]
  if (detail) parts.push(safe(detail))
  if (code) parts.push(`code=${safe(code)}`)
  if (reason) parts.push(`reason=${safe(reason)}`)
  if (state) parts.push(`state=${safe(state)}`)
  if (field) parts.push(`field=${safe(field)}`)
  if (requestId) parts.push(`request=${requestId}`)
  const failure = /** @type {DockerApiError} */ (new Error(clip(parts.join(' · '), 1000)))
  failure.status = response.status
  failure.code = safe(code)
  failure.reason = safe(reason)
  failure.state = safe(state)
  failure.requestId = requestId
  return failure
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
  const target = path.startsWith('https://') ? path : `${DOCKER_API}${path}`
  const response = await kettu.call('network.fetch', target, {
    ...init,
    headers,
    timeoutMs: init.timeoutMs ?? 30_000,
  })
  if (response.status === 401 && retry) {
    tokenCache = null
    return dockerFetch(path, init, false)
  }
  if (response.status < 200 || response.status >= 300) throw apiFailure(response, target, init)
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

/**
 * The capabilities a kit composition declares.
 * @param {string[]} kitRefs
 * @returns {Promise<Record<string, any>[]>}
 */
async function resolveCapabilities(kitRefs) {
  const data = responseJson(await dockerFetch('/v0/kits/resolve', {
    method: 'POST',
    body: JSON.stringify({ kits: kitRefs.map((ref) => ({ ref })) }),
  }))
  if (!Array.isArray(data.capabilities)) throw new Error('Docker returned an invalid kit composition')
  return data.capabilities
}

/**
 * The credential services a kit composition declares, and the secret types it accepts.
 * @param {Record<string, any>[]} capabilities
 * @returns {DeclaredCredential[]}
 */
function declaredCredentials(capabilities) {
  /** @type {DeclaredCredential[]} */
  const declared = []
  for (const entry of capabilities) {
    const capability = /** @type {Record<string, any>} */ (entry ?? {})
    const binding = capability.binding
    const service = capability.instance?.service
    if (capability.support !== 'needs_binding' || binding?.kind !== 'secret') continue
    if (typeof service !== 'string' || service === '') continue
    const accepted = Array.isArray(binding.accepted_secret_types)
      ? binding.accepted_secret_types.filter((type) => typeof type === 'string')
      : []
    const known = declared.find((candidate) => candidate.service === service)
    if (known) {
      known.accepted = known.accepted.filter((type) => accepted.includes(type))
      continue
    }
    const serviceType = typeof binding.service_type === 'string' && binding.service_type ? binding.service_type : service
    declared.push({ service, serviceType, accepted })
  }
  return declared
}

/**
 * The optional volume paths a kit composition declares. Cloud attaches at most one
 * managed volume per sandbox, and only at paths every declaring kit marks optional.
 * @param {Record<string, any>[]} capabilities
 * @returns {string[]}
 */
function declaredVolumePaths(capabilities) {
  /** @type {string[]} */
  const paths = []
  for (const entry of capabilities) {
    const capability = /** @type {Record<string, any>} */ (entry ?? {})
    if (capability.type !== 'com.docker.sandbox/volume@1') continue
    if (capability.binding?.kind !== 'volume') continue
    if (capability.optional === false) continue
    const path = capability.instance?.path
    if (typeof path === 'string' && path.startsWith('/') && !paths.includes(path)) paths.push(path)
  }
  return paths
}

/** @returns {Promise<StoredSecret[]>} */
async function listSecrets() {
  /** @type {StoredSecret[]} */
  const items = []
  let cursor = ''
  for (let page = 0; page < 20; page += 1) {
    const query = `?limit=50${cursor ? `&page_cursor=${encodeURIComponent(cursor)}` : ''}`
    const data = responseJson(await dockerFetch(`/v0/secrets${query}`))
    if (!Array.isArray(data.secrets)) throw new Error('Docker returned an invalid secret list')
    for (const entry of data.secrets) {
      const secret = /** @type {Record<string, unknown>} */ (entry ?? {})
      items.push({
        id: String(secret.id ?? ''),
        displayName: String(secret.display_name ?? ''),
        serviceType: String(secret.service_type ?? ''),
        type: String(secret.type ?? ''),
        sandboxId: String(secret.sandbox_id ?? ''),
      })
    }
    cursor = typeof data.next_page_cursor === 'string' ? data.next_page_cursor : ''
    if (!cursor) return items
  }
  throw new Error('Docker returned too many secret pages')
}

/**
 * The bindings a create must name: the runtime answers only the credentials the request binds,
 * so an optional credential left unnamed leaves its agent without a key.
 * @param {DeclaredCredential[]} declared
 * @param {StoredSecret[]} secrets
 * @returns {{ service: string, secret_id: string }[]}
 */
function credentialBindings(declared, secrets) {
  /** @type {{ service: string, secret_id: string }[]} */
  const bindings = []
  for (const credential of declared) {
    const candidates = secrets.filter((secret) => {
      if (secret.id === '' || secret.sandboxId !== '') return false
      const namedForService = secret.type === 'custom' && secret.displayName === credential.service
      if (namedForService) return true
      if (secret.serviceType !== credential.serviceType) return false
      return credential.accepted.length === 0 || credential.accepted.includes(secret.type)
    })
    const preferred = candidates.find((secret) => secret.serviceType === credential.serviceType
      && secret.displayName === `docker-sbx:${credential.serviceType}`)
      ?? candidates.find((secret) => secret.serviceType === credential.serviceType)
    const chosen = preferred ?? (candidates.length === 1 ? candidates[0] : null)
    if (chosen) bindings.push({ service: credential.service, secret_id: chosen.id })
  }
  return bindings
}

/** @param {Record<string, any>[]} capabilities */
async function bindAccountSecrets(capabilities) {
  const declared = declaredCredentials(capabilities)
  if (declared.length === 0) return []
  return credentialBindings(declared, await listSecrets())
}

/**
 * The managed volume name that persists one sandbox's Kettu state.
 * @param {string} sandboxName
 * @returns {string}
 */
function volumeNameFor(sandboxName) {
  const cleaned = sandboxName.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48)
  return `kettu-${cleaned || 'sandbox'}`
}

/**
 * The id of the managed volume named `displayName`, creating it when missing.
 * @param {string} displayName
 * @returns {Promise<string>}
 */
async function ensureManagedVolume(displayName) {
  const query = `?limit=50&filter=${encodeURIComponent(`display_name=${displayName}`)}`
  const data = responseJson(await dockerFetch(`/v0/volumes${query}`))
  /** @type {Record<string, any>[]} */
  const volumes = Array.isArray(data.volumes) ? data.volumes : []
  const found = volumes.find((volume) => volume && volume.display_name === displayName && typeof volume.id === 'string')
  if (found) return found.id
  const created = responseJson(await dockerFetch('/v0/volumes', {
    method: 'POST',
    headers: { 'idempotency-key': `kettu-volume-${await randomKey()}` },
    body: JSON.stringify({ display_name: displayName }),
  }))
  if (typeof created.id !== 'string' || !created.id) throw new Error('Docker returned no volume ID')
  return created.id
}

/**
 * The sandbox create request body.
 * @param {{ name: string, kitRefs: string[], ttlMinutes: number }} input
 * @param {{ credentials: { service: string, secret_id: string }[], volumes: { path: string, volume_id: string }[] }} bindings
 */
function sandboxCreateBody(input, bindings) {
  return {
    display_name: input.name,
    kits: input.kitRefs.map((ref) => ({
      ref,
      ...(ref.startsWith(NAME_ARG_KIT_PREFIX) && input.name ? { args: { name: input.name } } : {}),
    })),
    timeout_seconds: Math.round(input.ttlMinutes * 60),
    on_timeout: 'stop',
    ...(bindings.credentials.length > 0 || bindings.volumes.length > 0
      ? {
          bindings: {
            ...(bindings.credentials.length > 0 ? { credentials: bindings.credentials } : {}),
            ...(bindings.volumes.length > 0 ? { volumes: bindings.volumes } : {}),
          },
        }
      : {}),
  }
}

/** @param {string} id */
async function waitForRunning(id) {
  for (let attempt = 0; attempt < 150; attempt += 1) {
    let sandbox
    try {
      sandbox = await getSandbox(id)
    } catch (error) {
      if (error instanceof Error && 'status' in error && error.status === 409) {
        await sleep(2000)
        continue
      }
      throw error
    }
    if (sandbox.status === 'running') return sandbox
    if (['stopped', 'failed', 'deleted', 'error'].includes(sandbox.status)) {
      throw new Error(`Sandbox ${id} is ${sandbox.status}; start it before running setup`)
    }
    await sleep(2000)
  }
  throw new Error('Sandbox did not start within five minutes')
}

/** @param {FetchResponse} response */
async function waitOperation(response) {
  if (response.status !== 202) return
  const operationUrl = operationUrlFrom(response.headers.location)
  if (!operationUrl) return
  for (let attempt = 0; attempt < 600; attempt += 1) {
    const data = responseJson(await dockerFetch(operationUrl))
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
  const capabilities = await resolveCapabilities(input.kitRefs)
  const credentials = await bindAccountSecrets(capabilities)
  const persist = (await kettu.call('settings.get', 'persistKettuState')) !== false
  // Cloud attaches at most one managed volume per sandbox, at a kit-declared optional path.
  const volumePaths = persist ? declaredVolumePaths(capabilities).slice(0, 1) : []
  const volumes = []
  for (const path of volumePaths) {
    volumes.push({ path, volume_id: await ensureManagedVolume(volumeNameFor(input.name)) })
  }
  let response
  try {
    response = await dockerFetch('/v0/sandboxes', {
      method: 'POST',
      headers: { 'idempotency-key': `kettu-${await randomKey()}` },
      body: JSON.stringify(sandboxCreateBody(input, { credentials, volumes })),
      timeoutMs: 60_000,
    })
  } catch (error) {
    if (error instanceof Error && 'reason' in error && error.reason === 'NAME_IN_USE') {
      const requestId = 'requestId' in error ? String(error.requestId) : ''
      throw new Error(`A sandbox named "${input.name}" already exists. Choose another name or open the existing sandbox${requestId ? ` (request ${requestId})` : ''}.`)
    }
    if (error instanceof Error && 'status' in error && error.status === 409 && /bindings\.volumes/.test(error.message)) {
      throw new Error(`The persistent volume "${volumeNameFor(input.name)}" is still attached to another sandbox. Delete that sandbox, wait for the deletion to finish, then create "${input.name}" again so the volume reattaches with its state.`)
    }
    throw error
  }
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
 * @param {{ user?: string, env?: Record<string, string>, attempts?: number }} options
 * @returns {Promise<ExecResult>}
 */
async function exec(id, cmd, options = {}) {
  const processId = await startProcess(id, cmd, options)
  const attempts = options.attempts ?? 120
  let cursor = ''
  let stdout = ''
  let stderr = ''
  try {
    for (let attempt = 0; attempt < attempts; attempt += 1) {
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
    throw new Error('Remote command timed out')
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

/** @param {string} id @param {KettuState['state']} state @param {Partial<KettuState>} extra */
function setKettu(id, state, extra = {}) {
  kettuStates.set(id, { state, at: Date.now(), ...extra })
  refresh()
}

/** @param {string} id */
async function kettuStatus(id) {
  return exec(id, [KETTU_BIN, 'status'], { user: 'agent', env: KETTU_ENV })
}

/** @param {string} id */
async function waitForKettu(id) {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const status = await kettuStatus(id).catch(() => null)
    if (status?.exitCode === 0) return status
    await sleep(2000)
  }
  throw new Error('The Kettu host did not become ready')
}

/**
 * The addresses already added to the host, read from its settings, so a second setup run says ready
 * instead of failing on kettu's "This address is already in the list".
 * @param {string} id
 * @returns {Promise<string[]>}
 */
async function kettuDirectAddresses(id) {
  const read = await exec(id, ['sh', '-c', `cat ${KETTU_SETTINGS}`], { user: 'agent', env: KETTU_ENV }).catch(() => null)
  if (!read || read.exitCode !== 0) return []
  try {
    const settings = JSON.parse(read.stdout)
    const addresses = settings?.remote?.direct?.addresses
    return Array.isArray(addresses) ? addresses.map((entry) => String(entry).toLowerCase()) : []
  } catch {
    return []
  }
}

/** @param {string} id @param {string} dnsName */
async function configureKettuHost(id, dnsName) {
  setKettu(id, 'starting')
  try {
    if (!/^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/.test(dnsName)) throw new Error('Tailscale returned an invalid DNS name')
    const installed = await exec(id, [KETTU_BIN, '--version'], { user: 'agent', env: KETTU_ENV }).catch(() => null)
    if (!installed || installed.exitCode !== 0) {
      setKettu(id, 'unavailable')
      return
    }
    const running = await kettuStatus(id).catch(() => null)
    if (!running || running.exitCode !== 0) {
      const processId = await startProcess(id, [KETTU_BIN, 'run'], { user: 'agent', env: KETTU_ENV })
      kettuHostProcesses.set(id, processId)
    }
    await waitForKettu(id)
    const address = `${dnsName}:4567`
    const listed = async () => (await kettuDirectAddresses(id)).includes(address.toLowerCase())
    if (!(await listed())) {
      const added = await exec(id, [KETTU_BIN, 'direct', 'add', address], { user: 'agent', env: KETTU_ENV })
      if (added.exitCode !== 0 && !(await listed())) throw new Error(clip(`${added.stderr}${added.stdout}`.trim(), 300))
    }
    setKettu(id, 'ready', { address })
  } catch (error) {
    setKettu(id, 'error', { message: errorMessage(error) })
    throw error
  }
}

/** @param {string} id @param {string} name */
async function configureIntegrations(id, name) {
  await waitForRunning(id)
  await configureTailscale(id, name)
  const tailscale = tailscaleStates.get(id)
  if (tailscale?.state === 'connected' && tailscale.dnsName) await configureKettuHost(id, tailscale.dnsName)
}

/** @param {string} name @returns {Promise<Sandbox | null>} */
async function findSandbox(name) {
  const sandboxes = await listSandboxes()
  return sandboxes.find((sandbox) => sandbox.displayName === name || sandbox.id === name) ?? null
}

/**
 * The Start button's work, shared by the button, the agent tool, the schedule and session events:
 * start the sandbox, then run the Tailscale and Kettu host setup, tracked as a background operation.
 * @param {string} id
 * @param {string} name
 * @param {(key: string, values?: Record<string, string | number>) => string} [t]
 */
function startSandbox(id, name, t = words('en')) {
  background(id, 'start', t('starting', { name }), async (progress) => {
    await lifecycle(id, 'start')
    progress(id, t('settingUp', { name }))
    await configureIntegrations(id, name)
  })
}

/**
 * Starts a stopped sandbox by display name or id without waiting for it: a tool must answer within
 * 30 seconds, and the setup continues as a background operation either way.
 * @param {string} name
 * @returns {Promise<{ sandbox: Sandbox, started: boolean, pending: boolean }>}
 */
async function startSandboxByName(name) {
  const sandbox = await findSandbox(name)
  if (!sandbox) throw new Error(`No sandbox named "${name}". Create it on the SBX page first.`)
  if (sandbox.status === 'running') return { sandbox, started: false, pending: false }
  if (['creating', 'starting', 'stopping', 'deleting'].includes(sandbox.status)) {
    return { sandbox, started: false, pending: true }
  }
  const operation = operations.get(sandbox.id)
  if (operation && (operation.kind === 'start' || operation.kind === 'create')) {
    return { sandbox, started: false, pending: true }
  }
  startSandbox(sandbox.id, sandbox.displayName || sandbox.id)
  return { sandbox, started: true, pending: false }
}

/** @param {string} id */
async function pairKettu(id) {
  const dnsName = tailscaleStates.get(id)?.dnsName
  if (!dnsName) throw new Error('Tailscale is not connected to this sandbox')
  const current = kettuStates.get(id)
  if (current?.state !== 'ready' && current?.state !== 'paired') await configureKettuHost(id, dnsName)
  const address = kettuStates.get(id)?.address ?? `${dnsName}:4567`
  const processId = await startProcess(id, [KETTU_BIN, 'pair', '--yes'], { user: 'agent', env: KETTU_ENV })
  kettuPairingProcesses.set(id, processId)
  let cursor = ''
  let output = ''
  /** @type {string | null} */
  let link = null
  try {
    for (let attempt = 0; attempt < 600; attempt += 1) {
      const data = await readProcessOutput(id, processId, cursor)
      for (const chunk of Array.isArray(data.chunks) ? data.chunks : []) {
        output = clip(output + await decodeOutput(String(chunk.data ?? '')), 200_000)
      }
      cursor = typeof data.next_resume_from === 'string' ? data.next_resume_from : cursor
      const found = extractKettuPairingLink(output)
      if (found && !link) {
        link = found
        const qr = extractKettuQr(output)
        setKettu(id, 'pairing', { address, link, ...(qr ? { qr } : {}) })
      }
      if (data.exited) {
        kettuPairingProcesses.delete(id)
        const exitCode = Number(data.exited.exit_code ?? 1)
        if (exitCode === 0 && link) {
          setKettu(id, 'paired', { address })
          return
        }
        throw new Error(`Kettu pairing ended without a device (exit ${exitCode})`)
      }
      if (!link && attempt >= 120) throw new Error('Kettu did not show a pairing link within one minute')
      await sleep(500)
    }
    throw new Error('Kettu pairing did not finish within five minutes')
  } catch (error) {
    kettuPairingProcesses.delete(id)
    await signalProcess(id, processId, 'SIGTERM').catch(() => {})
    const message = redact(errorMessage(error), [link])
    setKettu(id, 'error', { address, message })
    throw new Error(message)
  }
}

/** @param {string} id @param {string} url @param {string} name */
async function cloneRepository(id, url, name) {
  const workspace = await exec(id, ['mkdir', '-p', '/home/agent/workspace'], { user: 'agent' })
  if (workspace.exitCode !== 0) throw new Error(clip(workspace.stderr, 300))
  const cloned = await exec(id, ['git', 'clone', '--', url, `/home/agent/workspace/${name}`], { user: 'agent', attempts: 600 })
  if (cloned.exitCode !== 0) throw new Error(clip(`${cloned.stderr}${cloned.stdout}`.trim(), 400))
}

/** @param {string} id */
function clearIntegrationState(id) {
  for (const processes of [kettuHostProcesses, kettuPairingProcesses]) {
    const processId = processes.get(id)
    if (processId) void signalProcess(id, processId, 'SIGTERM').catch(() => {})
    processes.delete(id)
  }
  kettuStates.delete(id)
  tailscaleStates.delete(id)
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
        { id: 'tailscale', label: t('tailscaleRetry'), icon: 'reload' },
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
        { key: 'repoUrl', type: 'text', label: t('repoUrl'), description: t('repoUrlHint'), required: false, maxLength: 2000 },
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
  const kettuHost = kettuStates.get(id)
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
    { type: 'heading', level: 2, text: t('credsTitle') },
  ]
  if (sandbox.credentials.length === 0) blocks.push({ type: 'notice', tone: 'warning', title: t('credsNone'), text: t('credsNoneText') })
  else blocks.push({ type: 'fields', items: sandbox.credentials.map((credential) => ({
    label: credential.service,
    value: credential.outcome === 'bound' ? t('credsBound') : `${credential.outcome || t('credsUnbound')} · ${t('credsUnboundText')}`,
    tone: credential.outcome === 'bound' ? 'success' : 'warning',
  })) })
  blocks.push(
    { type: 'heading', level: 2, text: t('tailscaleTitle') },
  )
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
  blocks.push({ type: 'heading', level: 2, text: t('kettuTitle') })
  if (!kettuHost) blocks.push({ type: 'text', muted: true, text: t(tailscale?.state === 'connected' ? 'kettuNotChecked' : 'kettuWaiting') })
  else if (kettuHost.state === 'starting') blocks.push({ type: 'progress', label: t('kettuStarting'), since: kettuHost.at })
  else if (kettuHost.state === 'ready') {
    blocks.push({ type: 'notice', tone: 'success', title: t('kettuReady') })
    if (kettuHost.address) blocks.push({ type: 'fields', items: [{ label: t('kettuAddress'), value: kettuHost.address, mono: true }] })
  } else if (kettuHost.state === 'pairing' && kettuHost.link) {
    blocks.push(
      { type: 'notice', tone: 'warning', title: t('kettuPairing'), text: t('kettuPairingHint') },
      ...(kettuHost.qr
        ? [{ type: 'image', src: await qrPngDataUrl(qrCells(kettuHost.qr)), alt: t('kettuQr'), caption: t('kettuQr') }]
        : []),
      { type: 'code', title: t('kettuPair'), code: kettuHost.link },
    )
  } else if (kettuHost.state === 'paired') blocks.push({ type: 'notice', tone: 'success', title: t('kettuPaired'), text: t('kettuPairedText') })
  else if (kettuHost.state === 'unavailable') blocks.push({ type: 'notice', tone: 'info', title: t('kettuUnavailable'), text: t('kettuUnavailableText') })
  else blocks.push({ type: 'notice', tone: 'danger', title: t('kettuError'), text: kettuHost.message })
  /** @type {ViewAction[]} */
  const actions = [
    running
      ? { id: 'stop', label: t('stop'), icon: 'clock' }
      : { id: 'start', label: t('start'), icon: 'play', primary: true },
    { id: 'tailscale', label: t('tailscaleRetry'), icon: 'reload' },
  ]
  if (running && tailscale?.state === 'connected' && (kettuHost?.state === 'ready' || kettuHost?.state === 'paired')) {
    actions.push({ id: 'kettu-pair', label: t('kettuPair'), icon: 'link', primary: true, confirm: t('kettuPairConfirm') })
  }
  actions.push(
    { id: 'refresh', label: t('refresh'), icon: 'reload' },
    { id: 'delete', label: t('delete'), icon: 'trash', destructive: true, confirm: t('deleteConfirm', { name: clip(name, 100) }) },
    { id: 'back', label: t('back'), open: { view: 'sandboxes' } },
  )
  blocks.push({ type: 'buttons', actions })
  const integrating = tailscale?.state === 'checking' || kettuHost?.state === 'starting' || kettuHost?.state === 'pairing'
  return { blocks, refreshSeconds: operation || integrating ? 5 : 15 }
}

/**
 * Reads the wake-schedule settings: the sandbox names to wake on a cadence and the interval in minutes.
 * @returns {Promise<{ names: string[], everyMinutes: number }>}
 */
async function autoStartConfig() {
  const names = parseKitRefs(String(await kettu.call('settings.get', 'autoStartNames') ?? '')).filter(validName)
  const raw = Number(await kettu.call('settings.get', 'autoStartEveryMinutes'))
  const everyMinutes = Number.isFinite(raw) && raw >= 1 ? Math.round(raw) : 1440
  return { names, everyMinutes }
}

/** Schedules or cancels the wake cadence so it matches the settings. Runs only while Kettu runs. */
async function reconcileAutoStartSchedule() {
  const { names, everyMinutes } = await autoStartConfig()
  if (names.length === 0) {
    await kettu.call('background.cancel', 'auto-start').catch(() => {})
    return
  }
  await kettu.call('background.schedule', 'auto-start', { every: `${everyMinutes}m` })
}

/**
 * Gives a sandbox a fresh runtime window: deadline = now + the configured TTL, via the API.
 * @param {string} id
 */
async function renewTimeout(id) {
  const raw = Number(await kettu.call('settings.get', 'ttlMinutes'))
  const minutes = Number.isFinite(raw) && raw > 0 ? raw : 360
  await dockerFetch(`/v0/sandboxes/${encodeURIComponent(id)}/renew-timeout`, {
    method: 'POST',
    body: JSON.stringify({ timeout_seconds: Math.round(minutes * 60) }),
  })
}

/**
 * The next local-time occurrence of a daily `HH:MM` after `now`, or null when the time is invalid.
 * Constructed per calendar day so daylight-saving shifts keep the wall-clock time.
 * @param {unknown} value
 * @param {number} now
 * @returns {number | null}
 */
function nextOccurrence(value, now) {
  const match = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(String(value ?? '').trim())
  if (!match) return null
  const base = new Date(now)
  const hours = Number(match[1])
  const minutes = Number(match[2])
  let candidate = new Date(base.getFullYear(), base.getMonth(), base.getDate(), hours, minutes, 0, 0)
  if (candidate.getTime() <= now) {
    candidate = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 1, hours, minutes, 0, 0)
  }
  return candidate.getTime()
}

/**
 * Parses the wake-at-times setting: comma- or space-separated daily `HH:MM` times,
 * normalized to `HH:MM`, deduplicated, invalid entries dropped.
 * @param {unknown} value
 * @returns {string[]}
 */
function parseWakeTimes(value) {
  /** @type {string[]} */
  const times = []
  for (const entry of String(value ?? '').split(/[,\s]+/)) {
    const match = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(entry)
    if (!match) continue
    const time = `${match[1].padStart(2, '0')}:${match[2]}`
    if (!times.includes(time)) times.push(time)
  }
  return times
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
      const repoUrl = String(values.repoUrl ?? '').trim()
      const repoName = repoUrl ? repoDirectoryFromUrl(repoUrl) : null
      const ttlMinutes = Number(values.ttlMinutes)
      if (!validName(name)) return { error: t('invalidName') }
      if (kitRefs.length === 0) return { error: t('invalidKits') }
      if (repoUrl && !repoName) return { error: t('invalidRepoUrl') }
      if (!Number.isFinite(ttlMinutes) || ttlMinutes <= 0) return { error: t('invalidTtl') }
      const temporary = `new-${await randomKey()}`
      background(temporary, 'create', t('creating', { name }), async (progress) => {
        const sandbox = await createSandbox({ name, kitRefs, ttlMinutes })
        progress(sandbox.id, t('settingUp', { name }))
        await configureIntegrations(sandbox.id, name)
        if (repoUrl && repoName) {
          progress(sandbox.id, t('cloning', { repo: repoName }))
          await cloneRepository(sandbox.id, repoUrl, repoName)
        }
      })
      return { notice: t('created', { name }), open: { view: 'sandboxes' } }
    }
    const id = String(row || params.id || '')
    if (!id) return { error: t('noAction') }
    const name = id
    if (action === 'start') {
      const sandbox = await getSandbox(id)
      startSandbox(id, sandbox.displayName || id, t)
      return { notice: t('started', { name: sandbox.displayName || id }) }
    }
    if (action === 'stop') {
      background(id, 'stop', t('stopping', { name }), async () => {
        await lifecycle(id, 'stop')
        clearIntegrationState(id)
      })
      return { notice: t('stopped', { name }) }
    }
    if (action === 'delete') {
      background(id, 'delete', t('deleting', { name }), async () => {
        await lifecycle(id, 'delete')
        clearIntegrationState(id)
      })
      return { notice: t('deleted', { name }), ...(view === 'sandbox' ? { open: { view: 'sandboxes' } } : {}) }
    }
    if (action === 'kettu-pair') {
      if (kettuPairingProcesses.has(id)) return { error: t('kettuPairing') }
      background(id, 'kettu-pair', t('kettuPairNotice'), async () => {
        await pairKettu(id)
      })
      return { notice: t('kettuPairNotice') }
    }
    if (action === 'tailscale') {
      background(id, 'tailscale', t('settingUp', { name }), async () => {
        const sandbox = await getSandbox(id)
        await configureIntegrations(id, sandbox.displayName || id)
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
  if (key === 'autoStartNames' || key === 'autoStartEveryMinutes' || key === 'wakeAtTimes') {
    void (async () => {
      await reconcileAutoStartSchedule()
      await reconcileWakeTimes()
    })().catch((error) => console.log(`[sbx-kettu] schedule: ${errorMessage(error)}`))
  }
  refresh()
})

/**
 * Starts the named stopped sandboxes and renews their TTL; shared by the cadence and the daily times.
 * @param {string} logPrefix
 */
async function wakeNamedSandboxes(logPrefix) {
  const { names } = await autoStartConfig()
  for (const sandboxName of names) {
    try {
      const result = await startSandboxByName(sandboxName)
      if (result.started) await renewTimeout(result.sandbox.id)
      console.log(`[sbx-kettu] ${logPrefix}: ${sandboxName}: ${result.started ? 'start requested, timeout renewed' : result.pending ? 'already starting' : 'already running'}`)
    } catch (error) {
      console.log(`[sbx-kettu] ${logPrefix}: ${sandboxName}: ${errorMessage(error)}`)
    }
  }
}

/**
 * Arms one one-shot wake per configured daily time and cancels the ones no longer configured.
 * With no sandbox names configured, every armed time is cancelled.
 */
async function reconcileWakeTimes() {
  const times = parseWakeTimes(await kettu.call('settings.get', 'wakeAtTimes'))
  const { names } = await autoStartConfig()
  const wanted = new Set(names.length === 0 ? [] : times.map((time) => `wake-at-${time.replace(':', '')}`))
  const listed = await kettu.call('background.list').catch(() => null)
  for (const schedule of listed?.schedules ?? []) {
    if (schedule.name.startsWith('wake-at-') && !wanted.has(schedule.name)) {
      await kettu.call('background.cancel', schedule.name).catch(() => {})
    }
  }
  if (names.length === 0) return
  for (const time of times) {
    const at = nextOccurrence(time, Date.now())
    if (at !== null) await kettu.call('background.schedule', `wake-at-${time.replace(':', '')}`, { at })
  }
}

kettu.on('background.wake', ({ name }) => {
  if (name !== 'auto-start' && !name.startsWith('wake-at-')) return
  void (async () => {
    const { names } = await autoStartConfig()
    if (names.length === 0) {
      await kettu.call('background.cancel', name).catch(() => {})
      return
    }
    await wakeNamedSandboxes(name === 'auto-start' ? 'schedule' : name)
    if (name.startsWith('wake-at-')) await reconcileWakeTimes()
  })().catch((error) => console.log(`[sbx-kettu] schedule: ${errorMessage(error)}`))
})

module.exports = {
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
  resolveCapabilities,
  declaredCredentials,
  declaredVolumePaths,
  volumeNameFor,
  ensureManagedVolume,
  sandboxCreateBody,
  createSandbox,
}
