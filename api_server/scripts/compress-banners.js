/**
 * 存量轮播图批量压缩为 WebP 并同步更新数据库 banners.image_url
 *
 * 用法（在 api_server 目录执行）：
 *   node scripts/compress-banners.js                 # 压缩 ./uploads/banners 并同步更新数据库
 *   node scripts/compress-banners.js --no-db         # 仅压缩本地图片，不连接数据库
 *   node scripts/compress-banners.js --dir /path/to  # 指定轮播图目录
 *
 * 云端容器执行示例：
 *   docker exec clf-api node scripts/compress-banners.js
 */
import fs from 'fs/promises'
import path from 'path'
import sharp from 'sharp'

const MAX_WIDTH = 1440
const INITIAL_QUALITY = 80
const TARGET_MAX_BYTES = 150 * 1024 // 150 KB

const args = process.argv.slice(2)
const skipDb = args.includes('--no-db')
const dirArgIdx = args.indexOf('--dir')
const bannersDir =
  dirArgIdx !== -1 && args[dirArgIdx + 1]
    ? path.resolve(args[dirArgIdx + 1])
    : path.resolve('uploads/banners')

const formatKB = (bytes) => `${(bytes / 1024).toFixed(1)} KB`

const compressToWebpBuffer = async (inputBuffer) => {
  let quality = INITIAL_QUALITY
  let buf = await sharp(inputBuffer)
    .rotate()
    .resize({ width: MAX_WIDTH, withoutEnlargement: true })
    .webp({ quality, effort: 5 })
    .toBuffer()

  while (buf.length > TARGET_MAX_BYTES && quality > 50) {
    quality = Math.max(50, quality - 6)
    buf = await sharp(inputBuffer)
      .rotate()
      .resize({ width: MAX_WIDTH, withoutEnlargement: true })
      .webp({ quality, effort: 5 })
      .toBuffer()
  }

  return { buf, quality }
}

const main = async () => {
  console.log(`扫描轮播图目录: ${bannersDir}`)
  const entries = await fs.readdir(bannersDir, { withFileTypes: true })
  const targets = entries.filter(
    (e) => e.isFile() && /\.(png|jpe?g|bmp)$/i.test(e.name)
  )

  if (targets.length === 0) {
    console.log('未发现需要转换的 PNG/JPG 轮播图。')
    return
  }

  const renamedPairs = []

  for (const entry of targets) {
    const oldPath = path.join(bannersDir, entry.name)
    const parsed = path.parse(entry.name)
    const newName = `${parsed.name}.webp`
    const newPath = path.join(bannersDir, newName)

    const rawBuffer = await fs.readFile(oldPath)
    const { buf, quality } = await compressToWebpBuffer(rawBuffer)
    await fs.writeFile(newPath, buf)
    await fs.unlink(oldPath)

    const ratio = (((rawBuffer.length - buf.length) / rawBuffer.length) * 100).toFixed(1)
    console.log(
      `✓ ${entry.name} (${formatKB(rawBuffer.length)}) -> ${newName} (${formatKB(buf.length)}, q=${quality}, -${ratio}%)`
    )
    renamedPairs.push({ oldName: entry.name, newName })
  }

  if (skipDb) {
    console.log('已跳过数据库更新（--no-db）。')
    return
  }

  // 同步更新 MySQL banners 表中的 image_url（同时兼容原始文件名与 URL 编码文件名）
  const { default: db } = await import('../db/index.js')
  let totalUpdated = 0
  try {
    for (const { oldName, newName } of renamedPairs) {
      const encodedOld = encodeURIComponent(oldName)
      const encodedNew = encodeURIComponent(newName)

      const [r1] = await db.query(
        `UPDATE banners SET image_url = REPLACE(image_url, ?, ?) WHERE image_url LIKE ?`,
        [oldName, newName, `%${oldName}%`]
      )
      totalUpdated += r1.affectedRows || 0

      if (encodedOld !== oldName) {
        const [r2] = await db.query(
          `UPDATE banners SET image_url = REPLACE(image_url, ?, ?) WHERE image_url LIKE ?`,
          [encodedOld, encodedNew, `%${encodedOld}%`]
        )
        totalUpdated += r2.affectedRows || 0
      }
    }
    console.log(`数据库 banners 表同步完成，共更新 ${totalUpdated} 条记录。`)
  } finally {
    await db.end()
  }
}

main().catch((err) => {
  console.error('压缩脚本执行失败:', err)
  process.exit(1)
})
