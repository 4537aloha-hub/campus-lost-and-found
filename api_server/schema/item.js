import joi from 'joi'

/**
 * 物品相关参数校验规则（全中文提示）
 */

// 定义发布物品的验证规则
const title = joi
    .string()
    .trim()
    .min(1)
    .max(30)
    .required()
    .messages({
        'string.base': '物品名称格式不正确',
        'string.empty': '请输入物品名称',
        'string.min': '物品名称不能为空',
        'string.max': '物品名称长度不能超过 30 个字符',
        'any.required': '请输入物品名称'
    })

const type = joi
    .string()
    .valid('lost', 'found')
    .required()
    .messages({
        'string.base': '信息类型格式不正确',
        'any.only': '请选择正确的信息类型（寻物或招领）',
        'any.required': '请选择信息类型'
    })

const description = joi
    .string()
    .allow('', null)
    .max(1000)
    .messages({
        'string.base': '物品描述格式不正确',
        'string.max': '物品描述长度不能超过 1000 个字符'
    })

// 图片可以为空，支持常见图片格式
const picture = joi
    .string()
    .allow('', null)
    .pattern(/\.(jpe?g|png|webp|gif)(\?.*)?$/i)
    .messages({
        'string.base': '图片地址格式不正确',
        'string.pattern.base': '图片仅支持 jpg、png、webp 或 gif 格式'
    })

const category_id = joi.number().integer().min(1).messages({
    'number.base': '请选择有效的物品主分类',
    'number.integer': '物品主分类参数不正确',
    'number.min': '请选择有效的物品主分类'
})

const sub_category_id = joi.number().integer().min(1).allow(null).messages({
    'number.base': '请选择有效的物品子分类',
    'number.integer': '物品子分类参数不正确',
    'number.min': '请选择有效的物品子分类'
})

const location = joi
    .string()
    .allow('', null)
    .max(100)
    .messages({
        'string.base': '地点格式不正确',
        'string.max': '地点长度不能超过 100 个字符'
    })

// 联系方式长度必须在 1-40 之间，必填项
const contact = joi
    .string()
    .trim()
    .min(1)
    .max(40)
    .required()
    .messages({
        'string.base': '联系方式格式不正确',
        'string.empty': '请填写联系方式',
        'string.min': '请填写联系方式',
        'string.max': '联系方式长度不能超过 40 个字符',
        'any.required': '请填写联系方式'
    })

export const publishItem_schema = {
    body: {
        title,
        type,
        description,
        picture,
        category_id,
        sub_category_id,
        location,
        contact
    }
}

// 定义根据用户id获取物品列表的验证规则
const id = joi
    .number()
    .integer()
    .min(1)
    .required()
    .messages({
        'number.base': '参数编号格式不正确',
        'number.integer': '参数编号格式不正确',
        'number.min': '参数编号无效',
        'any.required': '缺少必要的编号参数'
    })

export const getItemListByUserId_schema = {
    params: {
        id
    }
}

// 定义编辑物品的验证规则
const editTitle = joi
    .string()
    .trim()
    .min(2)
    .max(30)
    .messages({
        'string.base': '物品名称格式不正确',
        'string.empty': '请输入物品名称',
        'string.min': '物品名称长度不能少于 2 个字符',
        'string.max': '物品名称长度不能超过 30 个字符'
    })
const editType = joi
    .string()
    .valid('lost', 'found')
    .messages({
        'string.base': '信息类型格式不正确',
        'any.only': '请选择正确的信息类型（寻物或招领）'
    })
const editDescription = joi
    .string()
    .allow('', null)
    .max(1000)
    .messages({
        'string.base': '物品描述格式不正确',
        'string.max': '物品描述长度不能超过 1000 个字符'
    })
const editPicture = joi.string().allow('', null).messages({
    'string.base': '图片地址格式不正确'
})
const editCategory_id = joi.number().integer().min(1).messages({
    'number.base': '请选择有效的物品主分类',
    'number.integer': '物品主分类参数不正确',
    'number.min': '请选择有效的物品主分类'
})
const editSub_category_id = joi.number().integer().min(1).allow(null).messages({
    'number.base': '请选择有效的物品子分类',
    'number.integer': '物品子分类参数不正确',
    'number.min': '请选择有效的物品子分类'
})
const editLocation = joi
    .string()
    .allow('', null)
    .max(100)
    .messages({
        'string.base': '地点格式不正确',
        'string.max': '地点长度不能超过 100 个字符'
    })
const editContact = joi
    .string()
    .trim()
    .min(1)
    .max(40)
    .messages({
        'string.base': '联系方式格式不正确',
        'string.empty': '请填写联系方式',
        'string.min': '请填写联系方式',
        'string.max': '联系方式长度不能超过 40 个字符'
    })

export const editItem_schema = {
    body: {
        title: editTitle,
        type: editType,
        description: editDescription,
        picture: editPicture,
        category_id: editCategory_id,
        sub_category_id: editSub_category_id,
        location: editLocation,
        contact: editContact
    }
}

// 定义全局搜索物品名称的验证规则
export const searchItem_schema = {
    body: {
        title: joi
            .string()
            .trim()
            .min(1)
            .max(30)
            .required()
            .messages({
                'string.base': '搜索关键词格式不正确',
                'string.empty': '请输入搜索关键词',
                'string.min': '请输入搜索关键词',
                'string.max': '搜索关键词长度不能超过 30 个字符',
                'any.required': '请输入搜索关键词'
            })
    }
}
