/**
 * 邮箱脱敏：保留前缀前 1-3 位 + *** + @域名
 * 例如：4537aloha@gmail.com -> 453***@gmail.com
 */
export const maskEmail = (email) => {
  if (!email || typeof email !== 'string') return ''
  const trimmed = email.trim()
  const atIndex = trimmed.indexOf('@')
  if (atIndex <= 0) return trimmed

  const localPart = trimmed.slice(0, atIndex)
  const domainPart = trimmed.slice(atIndex)

  let visibleLen = 3
  if (localPart.length <= 2) {
    visibleLen = 1
  } else if (localPart.length === 3) {
    visibleLen = 2
  }

  return `${localPart.slice(0, visibleLen)}***${domainPart}`
}
