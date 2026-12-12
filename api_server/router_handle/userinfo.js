// 导入数据库模块
import db from '../db/index.js';
// 导入bcryptjs模块
import bcrypt from 'bcryptjs';

// 公共并发查询：用户基础信息 + 个人中心统计数（已发布总数 / 待处理认领总数）
const queryUserProfileWithStats = async (userId) => {
    const [[userRows], [itemCountRows], [pendingCountRows]] = await Promise.all([
        db.query(
            `SELECT id, student_id, username, phone, email, avatar, college, major, role, grade, create_time
             FROM users
             WHERE id = ?
             LIMIT 1`,
            [userId]
        ),
        db.query(
            `SELECT COUNT(*) AS total
             FROM items
             WHERE user_id = ? AND is_deleted = 0 AND type IN ('lost', 'found')`,
            [userId]
        ),
        db.query(
            `SELECT COUNT(*) AS total
             FROM claims
             WHERE receiver_id = ? AND status = 'pending'`,
            [userId]
        ),
    ]);

    if (!userRows || userRows.length !== 1) {
        return null;
    }

    const rawUser = userRows[0];
    const userInfo = {
        ...rawUser,
        created_at: rawUser.create_time,
    };
    const stats = {
        publishedTotal: Number(itemCountRows?.[0]?.total || 0),
        pendingTotal: Number(pendingCountRows?.[0]?.total || 0),
    };

    return { userInfo, stats };
};

// 获取用户信息的处理函数（并行查库，同时附带 stats 以减少前端往返请求）
export const getUserInfoHandler = async (req, res) => {
    if (!req.auth || !req.auth.id) {
        return res.cc('身份验证失败，未获取到用户 ID！');
    }

    try {
        const result = await queryUserProfileWithStats(req.auth.id);
        if (!result) {
            return res.cc('获取用户信息失败！');
        }

        res.send({
            status: 0,
            message: '获取用户基本信息成功',
            data: {
                ...result.userInfo,
                stats: result.stats,
            },
        });
    } catch (err) {
        return res.cc(err);
    }
}

// 个人中心聚合接口：一次并发查询返回用户资料与侧栏统计数
export const getUserOverviewHandler = async (req, res) => {
    if (!req.auth || !req.auth.id) {
        return res.cc('身份验证失败，未获取到用户 ID！');
    }

    try {
        const result = await queryUserProfileWithStats(req.auth.id);
        if (!result) {
            return res.cc('获取用户信息失败！');
        }

        res.send({
            status: 0,
            message: '获取个人中心概览成功',
            data: result,
        });
    } catch (err) {
        return res.cc(err);
    }
}

// 更新用户资料的处理函数
export const updateUserInfoHandler = async (req, res) => {
    try{
        // 查询用户id信息
        const userId = req.auth.id;

        // 要更新的数据
        const updateData = req.body;

        // 防止空更新
        if(Object.keys(updateData).length === 0)
            return res.cc('没有更新的数据');

        // 查询该用户是否存在
        const [user] = await db.query(`select * from users where id= ?`, [userId]);

        // 如果用户不存在 则返回错误
        if(user.length === 0)
            return res.cc('用户不存在');

        // 执行更新操作
        const [result] = await db.query(`update users set ? where id= ?`, [updateData, userId]);

        // 检查更新操作是否成功
        if(result.affectedRows !== 1)
            return res.cc('更新用户资料失败');

        // 返回更新成功
        res.send({
            status: 0,
            message: '更新用户资料成功'
        })
        
    }catch(err){
        res.cc(err);
    }
}

// 修改用户密码的处理函数
export const updatePasswordHandler = async (req, res) => {
    try{
        // 查询用户id
        const userId = req.auth.id;

        // 查询该用户是否存在
        const [user] = await db.query(`select * from users where id= ?`, [userId]);

        // 如果用户不存在 则返回错误
        if(user.length === 0)
            return res.cc('用户不存在');
        
        // 判断旧密码是否正确
        const CompareResult = bcrypt.compareSync(req.body.oldPwd, user[0].password);

        // 如果旧密码不正确 则返回错误
        if(!CompareResult)
            return res.cc('旧密码错误,请重新输入');

        // 如果旧密码正确 则进行密码更新 并对新密码进行哈希值加密
        const [result] = await db.query(`update users set password= ? where id= ?`, [bcrypt.hashSync(req.body.newPwd, 10), userId]);

        // 检查更新操作是否成功
        if(result.affectedRows !== 1)
            return res.cc('更新密码失败');

        // 返回更新成功
        res.send({
            status: 0,
            message: '更新密码成功'
        })

    }catch(err){
        res.cc(err)
    } 
}
