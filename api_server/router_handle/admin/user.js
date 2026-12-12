import db from "../../db/index.js"

// 获取用户列表
export const getUserListHandler = async (req, res) => {
    try {
        // 同时返回主键 id、学号 student_id 与角色 role，避免前端用学号误当主键操作
        const [users] = await db.query(
            `SELECT id, student_id, username, email, role, status, create_time
             FROM users
             WHERE role = 'student'`
        )
        return res.send({
            status: 0,
            message: '获取用户列表成功',
            data: users
        })
    } catch(err) {
        res.cc('获取用户列表失败', err)
    }
}

// 封禁 / 解封用户
export const forbidUserHandler = async (req, res) => {
    try {
        const userId = req.params.id
        const status = Number(req.body.status)

        if (![0, 1].includes(status)) {
            return res.cc('状态参数错误')
        }

        // 优先按主键 id 精确查找，兼容旧调用传入 student_id 的情况
        let [rows] = await db.query(
            'SELECT id, status FROM users WHERE id = ? LIMIT 1',
            [userId]
        )
        if (rows.length === 0) {
            ;[rows] = await db.query(
                'SELECT id, status FROM users WHERE student_id = ? LIMIT 1',
                [userId]
            )
        }

        if (rows.length === 0) {
            return res.cc('用户不存在')
        }

        await db.query(
            'UPDATE users SET status = ? WHERE id = ?',
            [status, rows[0].id]
        )

        res.send({
            status: 0,
            message: status === 0 ? '封禁成功' : '解封成功'
        })

    } catch (err) {
        console.error(err)
        res.cc(err)
    }
}
