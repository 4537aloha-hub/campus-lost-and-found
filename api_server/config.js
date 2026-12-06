// 全局配置文件
export default {
    // 加密和解密Token的密钥（生产环境必须通过环境变量 JWT_SECRET 覆盖）
    jwtSecretKey: process.env.JWT_SECRET || 'user_token',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h'
}

// 邮箱配置（授权码通过环境变量注入，不得写死在源码中）
export const emailConfig = {
    host: process.env.SMTP_HOST || 'smtp.qq.com',
    port: Number(process.env.SMTP_PORT || 465),
    secure: true,
    auth: {
        user: process.env.SMTP_USER || '',
        pass: process.env.SMTP_PASS || '', // 邮箱授权码 (服务器用)
    },
}
