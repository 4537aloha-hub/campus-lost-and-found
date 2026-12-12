import multer from 'multer'
import { compressAndSaveImage } from '../middlewares/imageCompress.middleware.js'

// 安全限制：仅允许图片类型，单文件最大 10MB
const imageFilter = (req, file, cb) => {
  if (/^image\/(jpeg|png|gif|webp|bmp|svg\+xml)$/i.test(file.mimetype)) {
    cb(null, true)
  } else {
    cb(new Error('仅支持上传图片文件'))
  }
}

const uploadLimits = { fileSize: 10 * 1024 * 1024 }

// 统一使用内存缓冲接收，经 sharp 自动缩放并转 WebP 压缩后再落盘，杜绝原图直存
const memoryUpload = multer({
  storage: multer.memoryStorage(),
  fileFilter: imageFilter,
  limits: uploadLimits,
})

// 上传物品图片：最大宽度 1080px，WebP 质量 80
export const uploadImage = [
  memoryUpload.single('file'),
  compressAndSaveImage({
    dir: 'items',
    maxWidth: 1080,
    quality: 80,
  }),
  (req, res) => {
    const url = `${req.protocol}://${req.get('host')}/uploads/items/${req.file.filename}`
    res.send({
      status: 0,
      message: '上传成功',
      url,
    })
  },
]

// 上传用户头像：最大宽度 512px，WebP 质量 80
export const uploadAvatar = [
  memoryUpload.single('file'),
  compressAndSaveImage({
    dir: 'avatars',
    maxWidth: 512,
    quality: 80,
  }),
  (req, res) => {
    const url = `${req.protocol}://${req.get('host')}/uploads/avatars/${req.file.filename}`
    res.send({
      status: 0,
      message: '上传成功',
      url,
    })
  },
]

// 上传轮播图：最大宽度 1440px，WebP 质量 80（并控制单张 <= 150KB）
export const uploadBannerImage = [
  memoryUpload.single('file'),
  compressAndSaveImage({
    dir: 'banners',
    maxWidth: 1440,
    quality: 80,
    maxBytes: 150 * 1024,
  }),
  (req, res) => {
    const url = `${req.protocol}://${req.get('host')}/uploads/banners/${req.file.filename}`
    res.send({
      status: 0,
      message: '上传成功',
      url,
    })
  },
]
