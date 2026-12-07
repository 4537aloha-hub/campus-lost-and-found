import axios from "axios";
import { useUserStore} from "@/stores/modules/userstore";
import { useAdminStore } from "@/stores/modules/adminstore";

const request = axios.create({
  baseURL:import.meta.env.VITE_API_BASE_URL,
  timeout:5000,
})

// 文件上传专用实例：经隧道上传耗时较长，单独放宽超时（建议60s），不影响普通业务接口
const uploadRequest = axios.create({
  baseURL:import.meta.env.VITE_API_BASE_URL,
  timeout:60000,
})
// 请求拦截器
request.interceptors.request.use(config=>{
  // 在发送请求之前做些什么
  // 从本地存储中获取token
  const userStore = useUserStore()
  const adminStore = useAdminStore()

  // 优先使用管理员 token，其次使用普通用户 token
  const rawToken = adminStore.adminToken || userStore.token
  if (rawToken) {
    // 有些地方（后端登录返回）已经包含了 'Bearer ' 前缀，避免重复添加
    const authHeader = rawToken.startsWith && rawToken.startsWith('Bearer ') ? rawToken : `Bearer ${rawToken}`
    config.headers.Authorization = authHeader
  }

  return config
},error=>{
  return Promise.reject(error)
})
// 响应拦截器
request.interceptors.response.use(response=>{
  const data = response.data
  if (data && typeof data.status !== 'undefined' && data.status !== 0) {
    return Promise.reject(new Error(data.message || '请求失败'))
  }
  return data
},error=>{
  return Promise.reject(error)
})

// 上传实例复用同一套拦截器（token 注入与响应处理）
uploadRequest.interceptors.request.use(request.interceptors.request.handlers[0].fulfilled, request.interceptors.request.handlers[0].rejected)
uploadRequest.interceptors.response.use(request.interceptors.response.handlers[0].fulfilled, request.interceptors.response.handlers[0].rejected)

export { uploadRequest }
export default request;
