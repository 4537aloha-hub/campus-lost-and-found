import { sendEmailCodeService, bindEmailService, verifyEmailCodeService } from '../services/email.service.js'
import { checkEmailRateLimit, recordEmailSent } from '../utils/emailRateLimit.js'

// 发送验证码
export const sendEmailCodeHandler = async (req, res) => {
    const { email, type } = req.body

    if(!email) return res.cc('请输入邮箱')

    // 频率限制：同邮箱 60s/次、5次/小时；同 IP 10次/小时
    const ip = req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown'
    const limit = checkEmailRateLimit(email, String(ip).split(',')[0].trim())
    if (!limit.ok) return res.status(429).cc(limit.reason)

    try {
        await sendEmailCodeService(email, type)
        recordEmailSent(email, String(ip).split(',')[0].trim())
        res.send(
            {
                code: 0,
                msg: '发送成功'
            })
    } catch (error) {
        // 不在日志中输出验证码与授权码；SMTP 故障返回 502，响应体结构保持 {status,message} 兼容前端
        console.error('发送验证码失败:', error.message)
        res.status(502).cc('邮件服务暂不可用，请稍后重试或联系管理员')
    }
}

// 绑定邮箱
export const bindEmailHandler = async (req, res) => {
    const {email, code} = req.body
    const userId = req.auth.id

    await bindEmailService(userId, email, code)
    res.send({msg: '绑定成功'})
}

// 验证邮箱验证码
export const verifyEmailCodeHandler = async (req, res) => {
    const {email, code, type} = req.body

    const valid = await verifyEmailCodeService(email, code, type)
    if(!valid) return res.cc('验证码错误或过期')
    
    res.send(
        {
            code: 0,
            msg: '验证成功' 
        }
    )
}

// 修改邮箱
export const updateEmailHandler = async (req, res) => {
    const {newEmail, code} = req.body
    const userId = req.auth.id

    if(!req.session.emailVerified) return res.cc('请先验证邮箱')

    await updateEmailService(userId, newEmail, code)
    res.send({msg: '修改成功'})
}