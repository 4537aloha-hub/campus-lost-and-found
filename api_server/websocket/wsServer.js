import { WebSocketServer } from 'ws';
import fs from 'fs';
import https from 'https';
import jwt from 'jsonwebtoken';
import config from '../config.js';

const WS_PORT = process.env.WS_PORT || 3001;
const USE_HTTPS = process.env.USE_HTTPS === 'true';

let server;
if (USE_HTTPS) {
    const options = {
        key: fs.readFileSync("/etc/letsencrypt/live/naruseshiroha.top/privkey.pem"),
        cert: fs.readFileSync("/etc/letsencrypt/live/naruseshiroha.top/fullchain.pem"),
    };
    server = https.createServer(options);
} else {
    server = (await import('http')).createServer();
}

const wss = new WebSocketServer({
    server,
});

server.on('error', (err) => {
    console.error(`WS服务器启动失败 (端口:${WS_PORT}):`, err.message);
});

server.listen(WS_PORT, '0.0.0.0', () => {
    console.log(`WS启动, 端口${WS_PORT}`);
});

// 保存在线用户 { [userId]: { ws, avatar, username, verified } }
const onlineUsers = {};

const verifyToken = (rawToken) => {
    if (!rawToken || typeof rawToken !== 'string') return null;
    const pure = rawToken.replace(/^Bearer\s+/i, '').trim();
    if (!pure) return null;
    return jwt.verify(pure, config.jwtSecretKey, { algorithms: ['HS256'] });
};

const extractHandshakeToken = (req) => {
    try {
        const url = new URL(req.url || '/', 'http://localhost');
        const queryToken = url.searchParams.get('token');
        if (queryToken) return queryToken;
    } catch {
        // 忽略非法 URL
    }
    const authHeader = req.headers?.authorization;
    if (authHeader) return authHeader;
    return null;
};

// 服务端 30 秒保活检测，清理僵尸连接并防止 Cloudflare Tunnel 空闲断连
const heartbeatInterval = setInterval(() => {
    wss.clients.forEach((client) => {
        if (client.isAlive === false) {
            client.terminate();
            return;
        }
        client.isAlive = false;
        try {
            client.ping();
        } catch {
            // 忽略已断开连接
        }
    });
}, 30000);

wss.on('close', () => {
    clearInterval(heartbeatInterval);
});

wss.on('connection', (ws, req) => {
    ws.isAlive = true;
    ws.on('pong', () => {
        ws.isAlive = true;
    });

    let authenticatedUserId = null;
    const legacyGrace = process.env.WS_REQUIRE_TOKEN !== 'true';

    // 1. 优先支持握手阶段通过 Query (?token=...) 完成 JWT 鉴权
    const handshakeToken = extractHandshakeToken(req);
    if (handshakeToken) {
        try {
            const payload = verifyToken(handshakeToken);
            if (payload?.id) {
                authenticatedUserId = payload.id;
                onlineUsers[payload.id] = {
                    ws,
                    avatar: onlineUsers[payload.id]?.avatar || '',
                    username: onlineUsers[payload.id]?.username || '',
                    verified: true,
                };
                ws.send(JSON.stringify({ type: 'auth_ok', userId: payload.id }));
                console.log('WS握手鉴权成功，用户上线:', payload.id);
            }
        } catch {
            console.warn('WS握手 token 无效或过期');
            ws.send(JSON.stringify({ type: 'authError', message: '登录状态已失效，请重新登录' }));
            ws.close(4001, 'Token invalid');
            return;
        }
    }

    ws.on('message', (message) => {
        ws.isAlive = true;
        let data;
        try {
            data = JSON.parse(message);
        } catch {
            return;
        }

        // 应用层心跳保活
        if (data.type === 'ping') {
            if (ws.readyState === 1) {
                ws.send(JSON.stringify({ type: 'pong', ts: Date.now() }));
            }
            return;
        }

        // 2. 登录消息鉴权 / 补充在线用户信息（兼容已有客户端流程）
        if (data.type === 'login') {
            if (authenticatedUserId) {
                onlineUsers[authenticatedUserId] = {
                    ws,
                    avatar: data.avatar || onlineUsers[authenticatedUserId]?.avatar || '',
                    username: data.username || onlineUsers[authenticatedUserId]?.username || '',
                    verified: true,
                };
                return;
            }

            if (!data.token) {
                if (legacyGrace && data.userId) {
                    console.warn('WS登录缺少token(旧版前端兼容模式)');
                    authenticatedUserId = data.userId;
                    onlineUsers[data.userId] = {
                        ws,
                        avatar: data.avatar,
                        username: data.username,
                        verified: false,
                    };
                    return;
                }
                ws.send(JSON.stringify({ type: 'authError', message: '请先登录' }));
                ws.close(4001, 'Unauthorized');
                return;
            }

            try {
                const payload = verifyToken(data.token);
                authenticatedUserId = payload.id;
                onlineUsers[payload.id] = {
                    ws,
                    avatar: data.avatar,
                    username: data.username,
                    verified: true,
                };
                ws.send(JSON.stringify({ type: 'auth_ok', userId: payload.id }));
                console.log('用户上线(已鉴权)', payload.id);
            } catch {
                console.warn('WS登录token无效或过期');
                ws.send(JSON.stringify({ type: 'authError', message: '登录状态已失效，请重新登录' }));
                ws.close(4001, 'Token invalid');
            }
        }
    });

    ws.on('error', (err) => {
        console.error('WS连接异常:', err?.message || err);
    });

    ws.on('close', () => {
        // 仅清理仍指向当前 ws 实例的在线记录，避免误删用户新建立的连接
        for (const userId in onlineUsers) {
            if (onlineUsers[userId]?.ws === ws) {
                delete onlineUsers[userId];
            }
        }
        console.log('用户下线', authenticatedUserId || '');
    });
});

export {
    wss,
    onlineUsers,
};
