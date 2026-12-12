import axios from "axios";
import { ElMessage } from "element-plus";
import { useUserStore } from "@/stores/modules/userstore";
import { useAdminStore } from "@/stores/modules/adminstore";

const REQUEST_TIMEOUT = 15000; // 15 秒，适配弱网及服务器冷启动波动
const GET_MAX_RETRIES = 1; // GET 请求超时/网络抖动最多自动重试 1 次
const GET_RETRY_DELAY_MS = 1000; // 重试间隔 1000ms
const HAS_CHINESE_RE = /[\u4e00-\u9fa5]/;
const FALLBACK_ERROR_MSG = "输入格式有误或请求异常，请检查后重试";

const request = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: REQUEST_TIMEOUT,
});

// 文件上传专用实例：经隧道上传耗时较长，单独放宽超时（建议60s），不影响普通业务接口
const uploadRequest = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 60000,
});

// ==========================================================================
// 全局防抖 / 防频繁点击保护（覆盖前台普通用户与后台管理员全部写操作）
// ==========================================================================
const WRITE_METHODS = new Set(["post", "put", "delete", "patch"]);
const DEFAULT_THROTTLE_MS = 1000; // 同接口最小点击间隔（毫秒）
const BURST_WINDOW_MS = 2000; // 全局写操作突发窗口
const BURST_MAX_COUNT = 5; // 窗口内允许的最大写操作次数

// 正在进行中的写请求集合（防止重复并发提交）
const pendingWriteMap = new Map();
// 各写接口最近一次触发时间（防止短时间内高频连续点击）
const lastTriggerTimeMap = new Map();
// 全局写操作时间窗口记录（防止跨按钮狂点）
const recentWriteTimestamps = [];

const getRequestKey = (config) => {
  const method = (config.method || "get").toLowerCase();
  const url = (config.url || "").split("?")[0];
  return `${method}:${url}`;
};

const showThrottleWarning = (message) => {
  ElMessage({
    message,
    type: "warning",
    grouping: true,
    duration: 2200,
  });
};

const createThrottledError = (message) => {
  const err = new Error(message);
  err.isThrottled = true;
  err._toastShown = true;
  return err;
};

// 对后端或底层错误信息做中文化兜底：生产环境下拦截未翻译的纯英文报错
const sanitizeDisplayMessage = (rawMsg) => {
  const msg = typeof rawMsg === "string" ? rawMsg.trim() : "";
  if (!msg) return "请求失败，请稍后重试";

  const lower = msg.toLowerCase();
  if (lower.includes("timeout")) {
    return "请求超时，请检查网络后重试";
  }
  if (msg === "Network Error" || lower.includes("network error")) {
    return "网络连接异常，请检查网络或服务状态";
  }

  // 兜底检测：若错误消息不含任何中文字符，说明是未翻译的底层英文报错，生产环境下统一兜底
  if (import.meta.env.PROD && !HAS_CHINESE_RE.test(msg)) {
    return FALLBACK_ERROR_MSG;
  }

  return msg;
};

// 统一提取后端或网络错误信息
const extractErrorMessage = (error) => {
  const resData = error?.response?.data;
  const rawMsg =
    resData?.message ||
    resData?.msg ||
    resData?.error ||
    (typeof resData === "string" && resData.trim() ? resData.trim() : "") ||
    error?.message ||
    "";

  return sanitizeDisplayMessage(rawMsg);
};

// 判断是否属于可安全重试的 GET 超时或网络抖动错误
const shouldRetryGetRequest = (error) => {
  const config = error?.config;
  if (!config || config.skipRetry) return false;

  const method = (config.method || "get").toLowerCase();
  if (method !== "get") return false;

  const retryCount = config._retryCount || 0;
  if (retryCount >= GET_MAX_RETRIES) return false;

  // 主动取消的请求不重试
  if (axios.isCancel(error) || error?.code === "ERR_CANCELED") return false;

  const isTimeout =
    error?.code === "ECONNABORTED" ||
    (typeof error?.message === "string" &&
      error.message.toLowerCase().includes("timeout"));
  const isNetworkError = !error?.response;

  return isTimeout || isNetworkError;
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// 释放正在进行中的请求锁
const releasePendingLock = (config) => {
  if (!config || !config._requestKey) return;
  pendingWriteMap.delete(config._requestKey);
};

// 统一处理 401 / Token 失效：清理登录态并跳转登录页（防并发重复跳转）
let isHandlingAuthExpired = false;

const isAuthExpiredMessage = (msg = "") => {
  return /身份认证失败|登录状态已失效|未登录|token.*(无效|过期)/i.test(String(msg));
};

const handleAuthExpired = (msg = "登录状态已失效，请重新登录") => {
  if (isHandlingAuthExpired) return;
  isHandlingAuthExpired = true;

  try {
    const userStore = useUserStore();
    const adminStore = useAdminStore();
    userStore.token = "";
    userStore.userInfo = null;
    adminStore.adminToken = "";
    adminStore.adminInfo = null;
    localStorage.removeItem("token");
    sessionStorage.removeItem("adminViewFrontend");
  } catch {
    // 忽略 store 未初始化场景
  }

  ElMessage({ message: msg, type: "warning", grouping: true });

  import("@/router/fronted")
    .then(({ default: router }) => {
      const current = router.currentRoute.value;
      if (current?.path !== "/login") {
        router.replace({
          path: "/login",
          query: current?.fullPath ? { redirect: current.fullPath } : undefined,
        });
      }
    })
    .finally(() => {
      setTimeout(() => {
        isHandlingAuthExpired = false;
      }, 1500);
    });
};

// 请求拦截器
const handleRequestFulfilled = (config) => {
  const method = (config.method || "get").toLowerCase();

  // 对所有写操作启用全局防重与频率限制（可通过 config.skipThrottle = true 单独跳过）
  if (WRITE_METHODS.has(method) && !config.skipThrottle) {
    const reqKey = getRequestKey(config);
    const now = Date.now();
    const cooldown =
      typeof config.throttleMs === "number"
        ? config.throttleMs
        : DEFAULT_THROTTLE_MS;

    // 1. 同一接口上一次请求尚未完成 -> 拦截重复提交
    if (pendingWriteMap.has(reqKey)) {
      const msg = "操作正在处理中，请勿重复点击";
      showThrottleWarning(msg);
      return Promise.reject(createThrottledError(msg));
    }

    // 2. 同一接口冷却期内再次触发 -> 提示操作过于频繁
    const lastTime = lastTriggerTimeMap.get(reqKey) || 0;
    if (now - lastTime < cooldown) {
      const msg = "操作过于频繁，请稍后再试";
      showThrottleWarning(msg);
      return Promise.reject(createThrottledError(msg));
    }

    // 3. 全局短时写操作突发频控
    while (
      recentWriteTimestamps.length > 0 &&
      now - recentWriteTimestamps[0] > BURST_WINDOW_MS
    ) {
      recentWriteTimestamps.shift();
    }
    if (recentWriteTimestamps.length >= BURST_MAX_COUNT) {
      const msg = "您的操作过于频繁，请稍作停顿后再试";
      showThrottleWarning(msg);
      return Promise.reject(createThrottledError(msg));
    }

    pendingWriteMap.set(reqKey, now);
    lastTriggerTimeMap.set(reqKey, now);
    recentWriteTimestamps.push(now);
    config._requestKey = reqKey;
  }

  const userStore = useUserStore();
  const adminStore = useAdminStore();

  // 优先使用管理员 token，其次使用普通用户 token
  const rawToken = adminStore.adminToken || userStore.token;
  if (rawToken) {
    const authHeader =
      rawToken.startsWith && rawToken.startsWith("Bearer ")
        ? rawToken
        : `Bearer ${rawToken}`;
    config.headers.Authorization = authHeader;
  }

  return config;
};

const handleRequestRejected = (error) => {
  return Promise.reject(error);
};

// 响应拦截器
const handleResponseFulfilled = (response) => {
  releasePendingLock(response.config);

  const data = response.data;
  // 兼容后端返回 HTTP 200 但业务状态码失败（status !== 0 或 code !== 0）
  const isStatusFail =
    data && typeof data.status !== "undefined" && data.status !== 0;
  const isCodeFail =
    data && typeof data.code !== "undefined" && data.code !== 0;

  if (isStatusFail || isCodeFail) {
    const rawMsg =
      data.message || data.msg || data.error || "请求失败，请稍后重试";
    const msg = sanitizeDisplayMessage(rawMsg);

    // 后端 express-jwt 校验失败返回 status=1 且消息为「身份认证失败」时，统一清理态并跳转登录页
    if (isAuthExpiredMessage(rawMsg)) {
      handleAuthExpired(msg);
      const err = new Error(msg);
      err._toastShown = true;
      err.response = response;
      return Promise.reject(err);
    }

    const shouldToast = !response.config?.silentError;
    if (shouldToast) {
      ElMessage({ message: msg, type: "error", grouping: true });
    }
    const err = new Error(msg);
    err._toastShown = shouldToast;
    err.response = response;
    return Promise.reject(err);
  }

  return data;
};

const createResponseRejectedHandler = (instance) => async (error) => {
  releasePendingLock(error?.config);

  // 全局防抖拦截的错误已经弹过提示，直接透传不再重复报错
  if (error?.isThrottled) {
    return Promise.reject(error);
  }

  // GET 请求遇到超时或网络波动时自动重试 1 次（重试期间不弹报错提示）
  if (shouldRetryGetRequest(error)) {
    const config = error.config;
    config._retryCount = (config._retryCount || 0) + 1;
    await sleep(GET_RETRY_DELAY_MS);
    return instance(config);
  }

  const msg = extractErrorMessage(error);

  // HTTP 401 未授权：统一清理本地登录态并跳转登录页
  if (error?.response?.status === 401 || isAuthExpiredMessage(msg)) {
    handleAuthExpired(msg);
    if (error && typeof error === "object") {
      error._toastShown = true;
      error.message = msg;
    }
    return Promise.reject(error);
  }

  const shouldToast = !error?.config?.silentError;

  if (shouldToast) {
    ElMessage({ message: msg, type: "error", grouping: true });
  }

  if (error && typeof error === "object") {
    error._toastShown = shouldToast;
    error.message = msg;
  }

  return Promise.reject(error);
};

request.interceptors.request.use(handleRequestFulfilled, handleRequestRejected);
request.interceptors.response.use(
  handleResponseFulfilled,
  createResponseRejectedHandler(request)
);

// 上传实例复用同一套拦截器（防抖保护、token 注入与统一错误提示）
uploadRequest.interceptors.request.use(
  handleRequestFulfilled,
  handleRequestRejected
);
uploadRequest.interceptors.response.use(
  handleResponseFulfilled,
  createResponseRejectedHandler(uploadRequest)
);

export { uploadRequest };
export default request;
