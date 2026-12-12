const HEARTBEAT_INTERVAL_MS = 30000 // 30 秒心跳，防止 Cloudflare Tunnel 空闲断连
const RECONNECT_BASE_MS = 1000 // 初始重连延迟 1s
const RECONNECT_MAX_MS = 30000 // 最大退避延迟 30s
const AUTH_ERROR_CLOSE_CODE = 4001

let ws = null
let activeUser = null
let activeToken = ''
let manualClosed = false
let reconnectAttempt = 0
let reconnectTimer = null
let heartbeatTimer = null
let onlineListenerBound = false

// 全局消息订阅集合：跨断线重连持久有效，组件切换或重建不会丢失监听
const messageListeners = new Set()

const normalizeToken = (rawToken) => {
  if (!rawToken || typeof rawToken !== 'string') return ''
  return rawToken.replace(/^Bearer\s+/i, '').trim()
}

const buildWsUrl = (rawToken) => {
  const base = (import.meta.env.VITE_WS_URL || '').trim()
  if (!base) return ''
  const pureToken = normalizeToken(rawToken)
  if (!pureToken) return base
  const sep = base.includes('?') ? '&' : '?'
  return `${base}${sep}token=${encodeURIComponent(pureToken)}`
}

const clearHeartbeat = () => {
  if (heartbeatTimer) {
    clearInterval(heartbeatTimer)
    heartbeatTimer = null
  }
}

const clearReconnectTimer = () => {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer)
    reconnectTimer = null
  }
}

/**
 * 安全关闭 WebSocket：
 * 严禁在 CONNECTING 状态直接调用 close()（否则触发 "WebSocket is closed before the connection is established"）
 */
const safeCloseSocket = (socket, code = 1000, reason = 'client close') => {
  if (!socket) return
  if (socket.readyState === WebSocket.CONNECTING) {
    socket._pendingClose = true
    socket._pendingCloseCode = code
    socket._pendingCloseReason = reason
    return
  }
  if (socket.readyState === WebSocket.OPEN) {
    try {
      socket.close(code, reason)
    } catch {
      // 忽略已关闭异常
    }
  }
}

const startHeartbeat = (socket) => {
  clearHeartbeat()
  heartbeatTimer = setInterval(() => {
    if (ws !== socket || socket.readyState !== WebSocket.OPEN) {
      clearHeartbeat()
      return
    }
    try {
      socket.send(JSON.stringify({ type: 'ping', ts: Date.now() }))
    } catch {
      // 发送失败交由 onclose 触发重连
    }
  }, HEARTBEAT_INTERVAL_MS)
}

const scheduleReconnect = () => {
  if (manualClosed || !activeUser || !activeToken) return
  if (reconnectTimer) return

  const delay = Math.min(
    RECONNECT_BASE_MS * Math.pow(2, reconnectAttempt),
    RECONNECT_MAX_MS
  )
  reconnectAttempt += 1

  reconnectTimer = setTimeout(() => {
    reconnectTimer = null
    if (manualClosed || !activeUser || !activeToken) return
    openConnection()
  }, delay)
}

const bindOnlineListener = () => {
  if (onlineListenerBound || typeof window === 'undefined') return
  onlineListenerBound = true
  window.addEventListener('online', () => {
    if (manualClosed || !activeUser || !activeToken) return
    if (!ws || ws.readyState === WebSocket.CLOSED || ws.readyState === WebSocket.CLOSING) {
      reconnectAttempt = 0
      clearReconnectTimer()
      openConnection()
    }
  })
}

const openConnection = () => {
  const url = buildWsUrl(activeToken)
  if (!url || !activeUser) return

  // 避免重复并发建连
  if (ws && (ws.readyState === WebSocket.CONNECTING || ws.readyState === WebSocket.OPEN)) {
    return
  }

  let socket
  try {
    socket = new WebSocket(url)
  } catch (err) {
    console.error('创建 WebSocket 实例失败:', err)
    scheduleReconnect()
    return
  }

  ws = socket

  socket.onopen = () => {
    // 若在握手期间已被标记废弃或主动断开，等到 OPEN 后再优雅关闭，避免浏览器报过早关闭错误
    if (socket._pendingClose || manualClosed || ws !== socket) {
      try {
        socket.close(socket._pendingCloseCode || 1000, socket._pendingCloseReason || 'superseded')
      } catch {
        // ignore
      }
      return
    }

    reconnectAttempt = 0
    clearReconnectTimer()

    try {
      socket.send(
        JSON.stringify({
          type: 'login',
          userId: activeUser.id,
          avatar: activeUser.avatar,
          username: activeUser.username,
          token: activeToken
        })
      )
    } catch {
      // ignore
    }

    startHeartbeat(socket)
  }

  socket.onmessage = (event) => {
    let data
    try {
      data = JSON.parse(event.data)
    } catch {
      return
    }

    if (data.type === 'pong' || data.type === 'auth_ok') {
      return
    }

    if (data.type === 'authError') {
      manualClosed = true
      clearHeartbeat()
      clearReconnectTimer()
      safeCloseSocket(socket, AUTH_ERROR_CLOSE_CODE, 'authError')
      return
    }

    messageListeners.forEach((listener) => {
      try {
        listener(data, event)
      } catch (err) {
        console.error('WebSocket 消息订阅回调异常:', err)
      }
    })
  }

  socket.onerror = () => {
    // 浏览器会在 error 后紧接触发 close，重连统一在 onclose 中处理
  }

  socket.onclose = (event) => {
    if (ws === socket) {
      clearHeartbeat()
      ws = null
    }

    if (socket._pendingClose || manualClosed || event?.code === AUTH_ERROR_CLOSE_CODE) {
      return
    }

    scheduleReconnect()
  }
}

/**
 * 建立或复用全局单例 WebSocket 连接
 */
export const connectSocket = (userInfo, token) => {
  const normalizedToken = normalizeToken(token)
  if (!userInfo?.id || !normalizedToken) return

  bindOnlineListener()
  manualClosed = false

  const isSameIdentity =
    activeUser?.id === userInfo.id && activeToken === normalizedToken

  activeUser = {
    id: userInfo.id,
    avatar: userInfo.avatar || '',
    username: userInfo.username || ''
  }
  activeToken = normalizedToken

  // 同一用户且连接已建立或正在握手中：直接复用单例，绝不销毁重建
  if (
    isSameIdentity &&
    ws &&
    (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)
  ) {
    return
  }

  // 仅当切换账号或更新 Token 时，安全替换旧连接
  if (ws) {
    const prev = ws
    ws = null
    clearHeartbeat()
    safeCloseSocket(prev, 1000, 'identity changed')
  }

  reconnectAttempt = 0
  clearReconnectTimer()
  openConnection()
}

/**
 * 主动断开全局单例 WebSocket（用于退出登录）
 */
export const disconnectSocket = () => {
  manualClosed = true
  activeUser = null
  activeToken = ''
  reconnectAttempt = 0
  clearHeartbeat()
  clearReconnectTimer()

  if (ws) {
    const prev = ws
    ws = null
    safeCloseSocket(prev, 1000, 'logout')
  }
}

/**
 * 订阅全局 WebSocket 业务消息，返回取消订阅函数
 */
export const onSocketMessage = (listener) => {
  if (typeof listener !== 'function') return () => {}
  messageListeners.add(listener)
  return () => {
    messageListeners.delete(listener)
  }
}

// 兼容旧调用：等待 WebSocket 就绪（带超时保护，不再死循环）
export const waitSocket = (timeoutMs = 8000) => {
  if (ws && ws.readyState === WebSocket.OPEN) {
    return Promise.resolve(ws)
  }
  return new Promise((resolve, reject) => {
    const start = Date.now()
    const timer = setInterval(() => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        clearInterval(timer)
        resolve(ws)
      } else if (Date.now() - start >= timeoutMs) {
        clearInterval(timer)
        reject(new Error('WebSocket 连接超时'))
      }
    }, 100)
  })
}

export const getSocket = () => ws
