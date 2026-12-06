import multer from 'multer'

// 文件名的处理
const filenameHandler = (req, file, cb) => {
    // 解决文件名中文乱码问题
    const originalname = Buffer.from(file.originalname, 'latin1').toString('utf8')
    // 安全校验：去除路径分隔符与危险字符，防止路径穿越
    const safeName = originalname.replace(/[\/\\:*?"<>|]/g, '_')
    cb(null, Date.now() + '-' + safeName)
}

// 安全限制：仅允许图片类型，单文件最大 10MB
const imageFilter = (req, file, cb) => {
    if (/^image\/(jpeg|png|gif|webp|bmp|svg\+xml)$/i.test(file.mimetype)) {
        cb(null, true)
    } else {
        cb(new Error('仅支持上传图片文件'))
    }
}
const uploadLimits = { fileSize: 10 * 1024 * 1024 }

// 物品图片存储
const itemStorage = multer.diskStorage({
  // 设置上传文件存放的目录
  destination: function (req, file, cb) {
    cb(null, './uploads/items')
    },
  filename: filenameHandler
  }
)

// 用户头像存储
const avatarStorage = multer.diskStorage({
  // 存放目录
  destination: function (req, file, cb) {
    cb(null, './uploads/avatars')
    },
  filename: filenameHandler
  }
)

// 轮播图图片存储
const bannerStorage = multer.diskStorage({
  // 存放目录
  destination: function (req, file, cb) {
    cb(null, './uploads/banners')
    },
  filename: filenameHandler
  }
)

const itemUpload = multer({ storage: itemStorage, fileFilter: imageFilter, limits: uploadLimits })
const avatarUpload = multer({ storage: avatarStorage, fileFilter: imageFilter, limits: uploadLimits })
const bannerUpload = multer({ storage: bannerStorage, fileFilter: imageFilter, limits: uploadLimits })

// 上传物品图片的处理函数
export const uploadImage = [
  itemUpload.single('file'),
  (req,res)=>{

    const url = `${req.protocol}://${req.get('host')}/uploads/items/${req.file.filename}`

    res.send({
      status:0,
      message:'上传成功',
      url
    })

  }
]

// 上传用户头像的处理函数
export const uploadAvatar = [
  avatarUpload.single('file'),
  (req,res)=>{

    const url = `${req.protocol}://${req.get('host')}/uploads/avatars/${req.file.filename}`

    res.send({
      status:0,
      message:'上传成功',
      url
    })

  }
]

// 上传轮播图图片的处理函数
export const uploadBannerImage = [
  bannerUpload.single('file'),
  (req,res)=>{

    const url = `${req.protocol}://${req.get('host')}/uploads/banners/${req.file.filename}`

    res.send({
      status:0,
      message:'上传成功',
      url
    })

  }
]