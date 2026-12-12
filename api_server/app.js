// 导入express模块
import express from 'express'
// 导入CORS模块 负责处理跨域请求
import cors from 'cors'
// 导入Joi模块 负责数据验证 错误处理
import joi from 'joi'
// 导入全局express-jwt中间件 用于解析token
import { expressjwt } from 'express-jwt';
// 导入全局配置文件
import config from './config.js';
// 导入文件系统模块
import fs from 'fs';
// 导入https模块
import https from 'https';
// 导入path模块 用于处理文件路径
import path from 'path';

// 全局注册中间件
const app = express()

// 经 Nginx/Cloudflare 反代时，让 req.protocol 正确识别 https（图片上传返回 URL 需要）
app.set('trust proxy', 1)

// 使用中间件
// 配置CORS中间件（生产环境通过 CORS_ORIGIN 限制来源，逗号分隔；未配置时保持全开放兼容本地开发）
const allowedOrigins = process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',').map(s => s.trim()) : null
app.use(cors(allowedOrigins ? {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true)
    return callback(new Error('CORS 拒绝该来源'))
  }
} : {}))
// 配置JSON解析中间件 解析请求体中的JSON数据
app.use(express.json())
// 配置URL编码解析中间件 解析请求体中的URL编码数据
app.use(express.urlencoded({ extended: true }))

// 响应数据的中间件（必须在JWT中间件之前）
app.use((req, res, next) => {
  res.cc = function (err, status = 1) {
    res.send({
      status,
      message: err instanceof Error ? err.message : err,
    });
  };
  next();
});

// 配置JWT验证中间件 用于解析请求头中的token
app.use(expressjwt({ secret: config.jwtSecretKey, algorithms: ['HS256'] }).unless({ path: [/^\/api\//, /^\/item\//, /^\/category\//, /^\/subCategory\//, /^\/uploads\//, /^\/notice\//, /^\/banner\//] }))

// 导入用户端路由模块
import userRouter from './router/user.js'
import userinfoRouter from './router/userinfo.js'
import itemRouter from './router/item.js'
import iteminfoRouter from './router/iteminfo.js'
import categoryRouter from './router/category.js'
import uploadRouter from './router/upload.js'
import chatRouter from './router/chat.js'
import emailRouter from './router/email.js'
import noticeRouter from './router/notice.js'
import claimRouter from './router/claim.js'
import bannerRouter from './router/banner.js'

// 导入管理员端路由模块
import adminRouter from './router/admin/user.js'
import adminItemRouter from './router/admin/item.js'
import adminCategoryRouter from './router/admin/cateogory.js'
import adminAuditRouter from './router/admin/audit.js'
import adminAnnouncementRouter from './router/admin/annoucement.js'
import adminActivityRouter from './router/admin/activity.js'
import adminStatisticsRouter from './router/admin/statistics.js'
import adminBannerRouter from './router/admin/banner.js'

// 使用路由模块

// 用户端路由
// 用户路由
app.use('/api', userRouter)
// 用户信息路由
app.use('/my', userinfoRouter)
// 物品路由
app.use('/my', itemRouter)
// 物品信息路由
app.use('/item', iteminfoRouter)
// 获取物品分类树列表路由
app.use('/category', categoryRouter)
// 上传图片路由
app.use('/upload', uploadRouter)
// 图片静态资源访问
app.use('/uploads', express.static(path.resolve('uploads')))
// 聊天路由
app.use('/chat', chatRouter)
// 邮箱路由
app.use('/email', emailRouter)
// 公告路由
app.use('/notice', noticeRouter)
// 认领物品路由
app.use('/claim', claimRouter)
// 轮播图路由
app.use('/banner', bannerRouter)

// 管理员路由
app.use('/admin', adminRouter)
// 管理员物品数据路由
app.use('/admin/item', adminItemRouter)
// 管理员分类数据路由
app.use('/admin/category', adminCategoryRouter)
// 管理员审核数据路由
app.use('/admin/audit', adminAuditRouter)
// 管理员公告数据路由
app.use('/admin/announcement', adminAnnouncementRouter)
// 管理员活动数据路由
app.use('/admin/activity', adminActivityRouter)
// 管理员统计数据路由
app.use('/admin/statistics', adminStatisticsRouter)
// 管理员轮播图数据路由
app.use('/admin/banner', adminBannerRouter)

// // 创建服务器
// app.listen(3000, () => {
//   console.log('服务器已启动,请访问：http://localhost:3000');
// })

// 错误级别中间件
app.use(function (err, req, res, next) {
    // 数据验证失败：去除joi消息中的明文值回显（防止泄露用户输入的密码等敏感字段）
    if (err instanceof joi.ValidationError) {
        const safe = err.message.replace(/ with value "[^"]*"/g, '');
        return res.cc(safe)
    }
    // 捕获身份认证失败的错误
    if (err.name === 'UnauthorizedError') return res.cc('身份认证失败！')
    // 未知错误
    res.cc(err)
});

const PORT = process.env.PORT || 3000;
const USE_HTTPS = process.env.USE_HTTPS === 'true';
if (USE_HTTPS) {
    const options = {
        key: fs.readFileSync("/etc/letsencrypt/live/naruseshiroha.top/privkey.pem"),
        cert: fs.readFileSync("/etc/letsencrypt/live/naruseshiroha.top/fullchain.pem"),
    };
    const server = https.createServer(options, app);
    server.on('error', (err) => {
        console.error(`HTTPS服务器启动失败: (端口:${PORT})`, err.message);
        process.exit(1);
    });
    server.listen(PORT, () => {
        console.log(`HTTPS服务器启动, 端口${PORT}`);
    });
} else {
    app.listen(PORT, '0.0.0.0', () => {
        console.log(`HTTP服务器启动, 端口${PORT}`);
    });
}