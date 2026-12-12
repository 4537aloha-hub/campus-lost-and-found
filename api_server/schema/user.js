import joi from 'joi'

/**
 * 通用字段校验规则（全中文提示，禁止向前端泄露原生英文或字段名）
 */

// 账号/学号：允许字母、数字与下划线（兼容 admin_01 等管理员账号及学号）
const student_id = joi
    .string()
    .trim()
    .pattern(/^[a-zA-Z0-9_]+$/)
    .min(3)
    .max(20)
    .required()
    .messages({
        'string.base': '账号或学号格式不正确',
        'string.empty': '请输入账号或学号',
        'string.pattern.base': '账号仅支持字母、数字和下划线',
        'string.min': '账号或学号长度不能少于 3 位',
        'string.max': '账号或学号长度不能超过 20 位',
        'any.required': '请输入账号或学号'
    })

const username = joi
    .string()
    .trim()
    .min(2)
    .max(20)
    .required()
    .messages({
        'string.base': '用户名格式不正确',
        'string.empty': '请输入用户名',
        'string.min': '用户名长度不能少于 2 个字符',
        'string.max': '用户名长度不能超过 20 个字符',
        'any.required': '请输入用户名'
    })

const password = joi
    .string()
    .pattern(/^[\S]{6,20}$/)
    .required()
    .messages({
        'string.base': '密码格式不正确',
        'string.empty': '请输入密码',
        'string.pattern.base': '密码需为 6-20 位非空字符',
        'any.required': '请输入密码'
    })

const phone = joi
    .string()
    .allow('', null)
    .pattern(/^1[3-9]\d{9}$/)
    .messages({
        'string.base': '手机号格式不正确',
        'string.pattern.base': '请输入正确的 11 位手机号码'
    })

const email = joi
    .string()
    .trim()
    .email()
    .messages({
        'string.base': '邮箱格式不正确',
        'string.empty': '请输入邮箱地址',
        'string.email': '请输入正确的邮箱格式'
    })

const requiredEmail = email.required().messages({
    'any.required': '请输入邮箱地址'
})

const college = joi
    .string()
    .allow('', null)
    .max(50)
    .messages({
        'string.base': '学院名称格式不正确',
        'string.max': '学院名称长度不能超过 50 个字符'
    })

const major = joi
    .string()
    .allow('', null)
    .max(50)
    .messages({
        'string.base': '专业名称格式不正确',
        'string.max': '专业名称长度不能超过 50 个字符'
    })

const grade = joi
    .string()
    .allow('', null)
    .max(20)
    .messages({
        'string.base': '年级格式不正确',
        'string.max': '年级长度不能超过 20 个字符'
    })

const code = joi
    .string()
    .trim()
    .length(6)
    .required()
    .messages({
        'string.base': '验证码格式不正确',
        'string.empty': '请输入邮箱验证码',
        'string.length': '请输入 6 位邮箱验证码',
        'any.required': '请输入邮箱验证码'
    })

export const reg_schema = {
    body: {
        student_id,
        username,
        password,
        phone,
        email: requiredEmail,
        code,
        college,
        major,
        grade
    }
}

export const login_schema = {
    body: {
        student_id,
        password
    }
}

// 编辑用户信息的验证规则
const editAvatar = joi.string().allow('', null).messages({
    'string.base': '头像地址格式不正确'
})
const editUsername = joi
    .string()
    .trim()
    .min(1)
    .max(20)
    .allow('', null)
    .messages({
        'string.base': '用户名格式不正确',
        'string.min': '用户名不能为空',
        'string.max': '用户名长度不能超过 20 个字符'
    })
const editPhone = joi
    .string()
    .pattern(/^1[3-9]\d{9}$/)
    .allow('', null)
    .messages({
        'string.base': '手机号格式不正确',
        'string.pattern.base': '请输入正确的 11 位手机号码'
    })
const editEmail = joi
    .string()
    .trim()
    .email()
    .allow('', null)
    .messages({
        'string.base': '邮箱格式不正确',
        'string.email': '请输入正确的邮箱格式'
    })
const editCollege = joi.string().max(50).allow('', null).messages({
    'string.base': '学院名称格式不正确',
    'string.max': '学院名称长度不能超过 50 个字符'
})
const editMajor = joi.string().max(50).allow('', null).messages({
    'string.base': '专业名称格式不正确',
    'string.max': '专业名称长度不能超过 50 个字符'
})
const editGrade = joi.string().max(20).allow('', null).messages({
    'string.base': '年级格式不正确',
    'string.max': '年级长度不能超过 20 个字符'
})

export const edit_schema = {
    body: {
        avatar: editAvatar,
        username: editUsername,
        phone: editPhone,
        email: editEmail,
        college: editCollege,
        major: editMajor,
        grade: editGrade
    }
}

// 修改密码的验证规则
export const updatePassword_schema = {
    body: {
        oldPwd: password.messages({
            'string.empty': '请输入原密码',
            'string.pattern.base': '原密码格式不正确（需为 6-20 位非空字符）',
            'any.required': '请输入原密码'
        }),
        // 与旧密码进行对比,不能与旧密码一样
        newPwd: joi
            .not(joi.ref('oldPwd'))
            .concat(password)
            .messages({
                'any.invalid': '新密码不能与原密码相同',
                'string.empty': '请输入新密码',
                'string.pattern.base': '新密码需为 6-20 位非空字符',
                'any.required': '请输入新密码'
            }),
        // 确认两次输入的新密码是否一致
        confirmPwd: joi
            .valid(joi.ref('newPwd'))
            .required()
            .messages({
                'any.only': '两次输入的新密码不一致',
                'any.required': '请再次确认新密码'
            })
    }
}

export const forget_check_student_schema = {
    body: {
        student_id
    }
}

export const forget_verify_email_schema = {
    body: {
        student_id,
        email: requiredEmail
    }
}

export const forget_verify_code_schema = {
    body: {
        student_id,
        email: requiredEmail,
        code
    }
}

export const forget_reset_password_schema = {
    body: {
        student_id,
        email: requiredEmail,
        code,
        password,
        confirmPassword: joi
            .valid(joi.ref('password'))
            .required()
            .messages({
                'any.only': '两次输入的密码不一致',
                'any.required': '请再次确认新密码'
            })
    }
}
