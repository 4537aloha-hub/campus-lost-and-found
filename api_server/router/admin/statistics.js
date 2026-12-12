// 导入express模块
import express from 'express';
// 导入管理员中间件
import { adminMiddleware } from '../../middlewares/admin.middleware.js'

// 导入Router路由模块
const Router = express.Router();

// 挂载管理员中间件
Router.use(adminMiddleware)

// 导入获取统计信息的处理函数
import {
    getStatisticsHandler,
    get7DayStatisticsHandler,
    getDashboardOverviewHandler,
} from '../../router_handle/admin/statistics.js'

// 聚合控制台总览路由（一次返回 KPI + 4 图表 + 近期动态）
Router.get('/overview', getDashboardOverviewHandler)

// 兼容原有独立统计路由
Router.get('/statistics', getStatisticsHandler)
Router.get('/7day', get7DayStatisticsHandler)

export default Router
