// 格式化日期（补零并增加容错）
const pad = (n) => String(n).padStart(2, '0')

const timeFormat = (time, withSeconds = false) => {
  if (!time) return '暂无时间'
  const date = new Date(time)
  if (Number.isNaN(date.getTime())) return String(time)
  const year = date.getFullYear()
  const month = pad(date.getMonth() + 1)
  const day = pad(date.getDate())
  const hour = pad(date.getHours())
  const minute = pad(date.getMinutes())
  const second = pad(date.getSeconds())
  return withSeconds
    ? `${year}-${month}-${day} ${hour}:${minute}:${second}`
    : `${year}-${month}-${day} ${hour}:${minute}`
}

export const shortDateFormat = (time) => {
  if (!time) return ''
  const date = new Date(time)
  if (Number.isNaN(date.getTime())) return String(time)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMin = Math.floor(diffMs / 60000)
  const diffHour = Math.floor(diffMs / 3600000)
  const diffDay = Math.floor(diffMs / 86400000)

  if (diffMin >= 0 && diffMin < 1) return '刚刚'
  if (diffMin >= 1 && diffMin < 60) return `${diffMin}分钟前`
  if (diffHour >= 1 && diffHour < 24) return `${diffHour}小时前`
  if (diffDay >= 1 && diffDay < 7) return `${diffDay}天前`

  const month = pad(date.getMonth() + 1)
  const day = pad(date.getDate())
  if (date.getFullYear() === now.getFullYear()) {
    return `${month}-${day}`
  }
  return `${date.getFullYear()}-${month}-${day}`
}

export default timeFormat
