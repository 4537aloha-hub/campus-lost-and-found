import fs from 'fs/promises'
import path from 'path'
import sharp from 'sharp'

const UPLOADS_ROOT = path.resolve('uploads')

/**
 * 清洗上传文件名并统一替换为 .webp 后缀
 * 解决中文乱码与路径穿越风险
 */
const buildSafeFilename = (originalname, targetExt = '.webp') => {
  const decoded = Buffer.from(originalname || 'image', 'latin1').toString('utf8')
  const parsed = path.parse(decoded)
  const baseName = (parsed.name || 'image')
    .replace(/[\/\\:*?"<>|]/g, '_')
    .replace(/\s+/g, '_')
    .slice(0, 60)
  return `${Date.now()}-${baseName}${targetExt}`
}

/**
 * 通用图片压缩并落盘中间件工厂
 * - 接收 multer.memoryStorage() 提供的 req.file.buffer
 * - 自动根据 EXIF 旋转校正方向，按 maxWidth 等比缩放（不放大原图），转为 WebP 落盘
 *
 * @param {object} options
 * @param {string} options.dir       uploads 下子目录名（items / avatars / banners）
 * @param {number} options.maxWidth  最大宽度（px），默认 1080
 * @param {number} options.quality   WebP 质量（1-100），默认 80
 * @param {number} [options.maxBytes] 可选单张体积上限（字节），超出时自动微调质量兜底
 */
export const compressAndSaveImage = ({
  dir,
  maxWidth = 1080,
  quality = 80,
  maxBytes = 0,
}) => {
  return async (req, res, next) => {
    try {
      if (!req.file || !req.file.buffer) {
        return res.cc('请先选择需要上传的图片文件')
      }

      const targetDir = path.join(UPLOADS_ROOT, dir)
      await fs.mkdir(targetDir, { recursive: true })

      // SVG 矢量图不走栅格化压缩，直接安全落盘
      if (/^image\/svg\+xml$/i.test(req.file.mimetype)) {
        const filename = buildSafeFilename(req.file.originalname, '.svg')
        const outputPath = path.join(targetDir, filename)
        await fs.writeFile(outputPath, req.file.buffer)
        req.file.filename = filename
        req.file.path = outputPath
        req.file.size = req.file.buffer.length
        return next()
      }

      const encodeWebp = (q) =>
        sharp(req.file.buffer)
          .rotate()
          .resize({
            width: maxWidth,
            withoutEnlargement: true,
          })
          .webp({
            quality: q,
            effort: 4,
          })
          .toBuffer()

      let currentQuality = quality
      let outputBuffer = await encodeWebp(currentQuality)

      // 若配置了体积上限（如轮播图 <= 150KB），超出时渐进微调质量直至满足或触及底线
      while (maxBytes > 0 && outputBuffer.length > maxBytes && currentQuality > 50) {
        currentQuality = Math.max(50, currentQuality - 8)
        outputBuffer = await encodeWebp(currentQuality)
      }

      const filename = buildSafeFilename(req.file.originalname, '.webp')
      const outputPath = path.join(targetDir, filename)
      await fs.writeFile(outputPath, outputBuffer)

      req.file.filename = filename
      req.file.path = outputPath
      req.file.mimetype = 'image/webp'
      req.file.size = outputBuffer.length

      next()
    } catch (err) {
      next(err)
    }
  }
}
