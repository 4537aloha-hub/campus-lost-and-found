import { generateCaptcha, verifyCode, saveCode, verifyCodeWithoutConsume } from '../utils/captcha.js'
import { sendEmailCode } from '../utils/mailer.js'
import db from '../db/index.js'

// 发送验证码
export const sendEmailCodeService = async (email, type) => {

    // 生成验证码
    const code = generateCaptcha()

    await saveCode(email, code, type)
    try {
        await sendEmailCode(email, code, type)
    } catch (e) {
        // SMTP发送失败时清除本次留下的无效验证码记录，避免残留可被误用的未消费验证码
        await db.query(
            `delete from email_codes where email = ? and type = ? and is_used = 0 order by id desc limit 1`,
            [email, type]
        )
        throw e
    }

}

// 验证验证码并消耗
export const verifyEmailCodeService = async (email, code, type) => {
    return verifyCode(email, code, type)
}

// 验证验证码但不消耗，用于忘记密码校验后继续重置密码
export const verifyEmailCodeNoConsumeService = async (email, code, type) => {
    return verifyCodeWithoutConsume(email, code, type)
}

// 绑定邮箱
export const bindEmailService = async (userId, email, code) => {
    const valid = await verifyCode(email, code, 'bind')
    if(!valid) throw new Error('验证码错误或过期')
    
    // 绑定用户邮箱
    await db.query(
        `UPDATE users SET email = ? WHERE id = ?`, [email, userId]
    )
}