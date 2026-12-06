// 邮箱验证码发送限流（内存实现，重启即清零）
// 规则：同一邮箱 60 秒内 1 次，每小时最多 5 次；同一 IP 每小时最多 10 次
const emailLastSent = new Map();  // email -> last ts
const emailHourly = new Map();    // email -> [ts,...]
const ipHourly = new Map();       // ip -> [ts,...]

const HOUR = 3600 * 1000;
const trim = (arr, now) => arr.filter(t => now - t < HOUR);

export function checkEmailRateLimit(email, ip) {
  const now = Date.now();
  const last = emailLastSent.get(email) || 0;
  if (now - last < 60 * 1000) {
    return { ok: false, retryAfter: Math.ceil((60 * 1000 - (now - last)) / 1000), reason: '发送过于频繁，请1分钟后再试' };
  }
  emailHourly.set(email, trim(emailHourly.get(email) || [], now));
  if (emailHourly.get(email).length >= 5) {
    return { ok: false, retryAfter: 3600, reason: '该邮箱一小时内发送次数已达上限' };
  }
  ipHourly.set(ip, trim(ipHourly.get(ip) || [], now));
  if (ipHourly.get(ip).length >= 10) {
    return { ok: false, retryAfter: 3600, reason: '当前网络发送次数已达上限' };
  }
  return { ok: true };
}

export function recordEmailSent(email, ip) {
  const now = Date.now();
  emailLastSent.set(email, now);
  emailHourly.set(email, trim(emailHourly.get(email) || [], now).concat(now));
  ipHourly.set(ip, trim(ipHourly.get(ip) || [], now).concat(now));
}
