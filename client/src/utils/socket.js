let ws = null

// 等待 WebSocket 连接建立
export const waitSocket = () => {
  return new Promise((resolve) => {
    const timer = setInterval(() => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        clearInterval(timer)
        resolve(ws)
      }
    }, 100)
  })
}

// 创建 WebSocket 连接
// token: 登录时获得的 JWT，服务端将验证签名并以此确定真实身份
export const connectSocket = (userInfo, token) => {
  if (!userInfo) return

  if (ws) {
    const prev = ws
    ws = null
    prev.close()
  }

  const WS_URL = import.meta.env.VITE_WS_URL
  const socket = new WebSocket(WS_URL)
  ws = socket

  socket.onopen = () => {
    if (ws !== socket || socket.readyState !== WebSocket.OPEN) return
    console.log('WebSocket连接成功')

    socket.send(
      JSON.stringify({
        type: 'login',
        userId: userInfo.id,
        avatar: userInfo.avatar,
        username: userInfo.username,
        token
      })
    )
  }

  socket.onerror = (err) => {
    console.error('WebSocket错误', err)
  }

  socket.onclose = () => {
    console.log('WebSocket关闭')
    if (ws === socket) {
      ws = null
    }
  }
}

export const getSocket = () => ws
