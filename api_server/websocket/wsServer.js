import { WebSocketServer } from 'ws';
import fs from 'fs';
import https from 'https';
import jwt from 'jsonwebtoken';
import config from '../config.js';

// // 创建WebSocket服务器 端口3001
// const wss = new WebSocketServer({ port: 3001 });
// console.log('WebSocket服务器已启动端口为3001');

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
    server: server
});

server.listen(WS_PORT, '0.0.0.0', () => {
    console.log(`WS启动, 端口${WS_PORT}`);
});


// 保存在线用户 一个对象
const onlineUsers = {};

wss.on('connection', (ws, req) => {
    console.log('客户端连接成功');
    let authenticated = false;
    let legacyGrace = process.env.WS_REQUIRE_TOKEN !== 'true'; // 前端未重部署前的兼容开关

    ws.on('message', (message) => {
        let data;
        try {
            data = JSON.parse(message);
        } catch { return; }

        // 用户上线：必须携带有效JWT，真实身份从Token解析，不信任客户端自报userId
        if(data.type === 'login') {
            if (!data.token) {
                if (legacyGrace) {
                    console.warn('WS登录缺少token(旧版前端兼容模式)');
                    authenticated = true;
                    onlineUsers[data.userId] = { ws, avatar: data.avatar, username: data.username, verified: false };
                    return;
                }
                ws.send(JSON.stringify({ type: 'authError', message: '请先登录' }));
                ws.close();
                return;
            }
            try {
                const payload = jwt.verify(data.token.replace(/^Bearer\s+/i, ''), config.jwtSecretKey, { algorithms: ['HS256'] });
                authenticated = true;
                onlineUsers[payload.id] = {
                    ws,
                    avatar: data.avatar,
                    username: data.username,
                    verified: true,
                };
                console.log('用户上线(已鉴权)', payload.id);
            } catch (e) {
                console.warn('WS登录token无效或过期');
                ws.send(JSON.stringify({ type: 'authError', message: '登录状态已失效，请重新登录' }));
                ws.close();
            }
        }
    })

    ws.on('close', () => {
          // 检查用户是否在在线用户列表中 不在则清理
          for (const userId in onlineUsers) {
            if (onlineUsers[userId].ws === ws) {
                delete onlineUsers[userId]
            }
        }
        console.log('用户下线');
    })
})

export {
    wss,
    onlineUsers,
}
