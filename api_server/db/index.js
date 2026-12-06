// 导入数据库模块mysql2
import mysql from 'mysql2/promise'

// 连接数据库（连接参数全部支持环境变量覆盖）
const db = await mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '123456',
  database: process.env.DB_NAME || 'campus_lost_and_found'
})


// 导出数据库对象 ES6模块化语法
export default db
