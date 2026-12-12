import db from "../../db/index.js"

// 格式化本地日期 YYYY-MM-DD，避免 toISOString() 因 UTC 偏移导致日期错位
const formatLocalDate = (input) => {
    const d = input instanceof Date ? input : new Date(input)
    if (Number.isNaN(d.getTime())) return ''
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${y}-${m}-${day}`
}

const calcGrowth = (today, yesterday) => {
    if (yesterday === 0) return today > 0 ? 100 : 0
    return Math.round(((today - yesterday) / yesterday) * 100)
}

const fillSevenDays = (rows = []) => {
    const countMap = new Map()
    for (const row of rows) {
        const key = typeof row.date === 'string' ? row.date.slice(0, 10) : formatLocalDate(row.date)
        if (key) countMap.set(key, Number(row.count || 0))
    }

    const result = []
    for (let i = 6; i >= 0; i--) {
        const d = new Date()
        d.setDate(d.getDate() - i)
        const key = formatLocalDate(d)
        result.push({
            date: key.slice(5),
            count: countMap.get(key) || 0,
        })
    }
    return result
}

// 公共并发查询：用户与物品核心 KPI + 环形图聚合统计（仅 2 条并行 SQL）
const queryCoreCounts = async () => {
    const [[userRows], [itemRows]] = await Promise.all([
        db.query(`
            SELECT
                SUM(CASE WHEN DATE(create_time) = CURDATE() THEN 1 ELSE 0 END) AS today_users,
                SUM(CASE WHEN DATE(create_time) = CURDATE() - INTERVAL 1 DAY THEN 1 ELSE 0 END) AS yesterday_users
            FROM users
        `),
        db.query(`
            SELECT
                COUNT(*) AS total_items,
                SUM(CASE WHEN DATE(created_at) = CURDATE() THEN 1 ELSE 0 END) AS today_items,
                SUM(CASE WHEN DATE(created_at) = CURDATE() - INTERVAL 1 DAY THEN 1 ELSE 0 END) AS yesterday_items,
                SUM(CASE WHEN status = 'claimed' THEN 1 ELSE 0 END) AS claimed_items,
                SUM(CASE WHEN audit_status = 1 THEN 1 ELSE 0 END) AS audited_strict,
                SUM(CASE WHEN audit_status = 1 OR status = 2 THEN 1 ELSE 0 END) AS audited_items
            FROM items
        `),
    ])

    const u = userRows[0] || {}
    const it = itemRows[0] || {}

    const todayUsersNum = Number(u.today_users || 0)
    const yesterdayUsersNum = Number(u.yesterday_users || 0)
    const totalItemsNum = Number(it.total_items || 0)
    const todayItemsNum = Number(it.today_items || 0)
    const yesterdayItemsNum = Number(it.yesterday_items || 0)
    const claimedNum = Number(it.claimed_items || 0)
    const auditedStrictNum = Number(it.audited_strict || 0)
    const auditedNum = Number(it.audited_items || 0)

    const growth = calcGrowth(todayUsersNum, yesterdayUsersNum)
    const itemGrowth = calcGrowth(todayItemsNum, yesterdayItemsNum)
    const claimedRate = totalItemsNum > 0 ? Math.round((claimedNum / totalItemsNum) * 100) : 0
    const auditedRate = totalItemsNum > 0 ? Math.round((auditedNum / totalItemsNum) * 100) : 0

    return {
        statistics: {
            todayUsers: [{ today_count: todayUsersNum }],
            yesterdayUsers: [{ yesterday_count: yesterdayUsersNum }],
            growth,
            todayItems: [{ today_count: todayItemsNum }],
            yesterdayItems: [{ yesterday_count: yesterdayItemsNum }],
            itemGrowth,
            claimed: [{ claimed: claimedNum }],
            claimedRate,
            audited: [{ audited: auditedNum }],
            auditedRate,
        },
        pieSummary: {
            claimed: claimedNum,
            unclaimed: Math.max(0, totalItemsNum - claimedNum),
            audited: auditedStrictNum,
            unaudited: Math.max(0, totalItemsNum - auditedStrictNum),
        },
    }
}

// 聚合接口：一次请求并行查库返回控制台全部数据（KPI + 4 图表 + 近期动态）
export const getDashboardOverviewHandler = async (req, res) => {
    try {
        const [core, [sevenDayUsersRows], [sevenDayItemsRows], [activityRows]] = await Promise.all([
            queryCoreCounts(),
            db.query(`
                SELECT DATE(create_time) AS date, COUNT(*) AS count
                FROM users
                WHERE create_time >= CURDATE() - INTERVAL 7 DAY
                GROUP BY DATE(create_time)
                ORDER BY DATE(create_time)
            `),
            db.query(`
                SELECT DATE(created_at) AS date, COUNT(*) AS count
                FROM items
                WHERE created_at >= CURDATE() - INTERVAL 7 DAY
                GROUP BY DATE(created_at)
                ORDER BY DATE(created_at)
            `),
            db.query(`SELECT * FROM v_activities_user LIMIT 10`),
        ])

        res.send({
            status: 0,
            message: '获取控制台总览数据成功',
            data: {
                statistics: core.statistics,
                charts: {
                    sevenDayUsersCount: fillSevenDays(sevenDayUsersRows),
                    sevenDayItemsCount: fillSevenDays(sevenDayItemsRows),
                    ...core.pieSummary,
                },
                activities: activityRows || [],
            },
        })
    } catch (err) {
        res.cc(err)
    }
}

// 兼容旧接口：获取统计信息（并行查库）
export const getStatisticsHandler = async (req, res) => {
    try {
        const core = await queryCoreCounts()
        res.send({
            status: 0,
            message: '获取统计信息成功',
            data: core.statistics,
        })
    } catch (err) {
        res.cc(err)
    }
}

// 兼容旧接口：统计 7 天数据信息与饼图数据（并行查库）
export const get7DayStatisticsHandler = async (req, res) => {
    try {
        const [core, [sevenDayUsersRows], [sevenDayItemsRows]] = await Promise.all([
            queryCoreCounts(),
            db.query(`
                SELECT DATE(create_time) AS date, COUNT(*) AS count
                FROM users
                WHERE create_time >= CURDATE() - INTERVAL 7 DAY
                GROUP BY DATE(create_time)
                ORDER BY DATE(create_time)
            `),
            db.query(`
                SELECT DATE(created_at) AS date, COUNT(*) AS count
                FROM items
                WHERE created_at >= CURDATE() - INTERVAL 7 DAY
                GROUP BY DATE(created_at)
                ORDER BY DATE(created_at)
            `),
        ])

        res.send({
            status: 0,
            message: '获取7天数据信息成功',
            data: {
                sevenDayUsersCount: fillSevenDays(sevenDayUsersRows),
                sevenDayItemsCount: fillSevenDays(sevenDayItemsRows),
                ...core.pieSummary,
            },
        })
    } catch (err) {
        res.cc(err)
    }
}
