import joi from 'joi'

/**
 * 聊天消息校验规则（全中文提示）
 */

const session_id = joi
    .number()
    .integer()
    .min(1)
    .required()
    .messages({
        'number.base': '会话编号格式不正确',
        'number.integer': '会话编号格式不正确',
        'number.min': '会话不存在或编号无效',
        'any.required': '缺少会话编号'
    })

const content = joi
    .string()
    .trim()
    .min(1)
    .max(255)
    .required()
    .messages({
        'string.base': '消息内容格式不正确',
        'string.empty': '消息内容不能为空',
        'string.min': '消息内容不能为空',
        'string.max': '单条消息长度不能超过 255 个字符',
        'any.required': '请输入消息内容'
    })

// 获取消息的校验规则
export const getMessage_schema = {
    query: {
        session_id
    }
}

// 发送消息的校验规则
export const createSession_schema = {
    body: {
        session_id,
        content
    }
}
