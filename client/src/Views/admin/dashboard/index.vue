<script setup>
import { ref, computed, onMounted, onActivated, onDeactivated, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts/core'
import { LineChart, PieChart } from 'echarts/charts'
import {
  TitleComponent,
  TooltipComponent,
  GridComponent,
  LegendComponent
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import {
  Users,
  Package,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  TrendingUp,
  TrendingDown,
  Minus,
  Activity,
  Inbox,
  RefreshCw
} from 'lucide-vue-next'
import { getStatistics, getActivityList, get7DayStatistics } from '@/api/admin.js'
import { useUserStore } from '@/stores/modules/userstore'

defineOptions({ name: 'AdminDashboard' })

// 按需注册控制台使用到的 ECharts 图表与组件，大幅缩减打包体积
echarts.use([
  LineChart,
  PieChart,
  TitleComponent,
  TooltipComponent,
  GridComponent,
  LegendComponent,
  CanvasRenderer
])

const refreshing = ref(false)

const userStore = useUserStore()
const currentTime = ref('')
const currentHour = ref(new Date().getHours())
let timer = null

const greetingText = computed(() => {
  const hour = currentHour.value
  const name = userStore.userInfo?.username || '管理员'
  let period = '晚上好'
  if (hour >= 5 && hour < 9) period = '早上好'
  else if (hour >= 9 && hour < 12) period = '上午好'
  else if (hour >= 12 && hour < 14) period = '中午好'
  else if (hour >= 14 && hour < 18) period = '下午好'
  return `${period}，${name}`
})

// 图表 DOM 引用
const userTrendRef = ref(null)
const itemTrendRef = ref(null)
const claimPieRef = ref(null)
const auditPieRef = ref(null)
const chartGridRef = ref(null)

// ECharts 实例集合（用于响应式 resize 与销毁）
const chartInstances = []
let resizeObserver = null

const initOrGetChart = (el) => {
  if (!el) return null
  const existing = echarts.getInstanceByDom(el)
  if (existing) return existing
  const chart = echarts.init(el)
  chartInstances.push(chart)
  return chart
}

// 通用折线图配置工厂
const buildLineOption = ({ seriesName, data, lineColor, areaStart, areaEnd }) => ({
  tooltip: {
    trigger: 'axis',
    backgroundColor: '#ffffff',
    borderColor: '#e2e8f0',
    borderWidth: 1,
    padding: [10, 14],
    textStyle: {
      color: '#0f172a',
      fontSize: 13
    },
    extraCssText: 'box-shadow: 0 8px 24px rgba(15, 23, 42, 0.08); border-radius: 10px;',
    axisPointer: {
      type: 'line',
      lineStyle: {
        color: '#cbd5e1',
        type: 'dashed'
      }
    }
  },
  grid: {
    top: 18,
    right: 16,
    bottom: 28,
    left: 38,
    containLabel: false
  },
  xAxis: {
    type: 'category',
    boundaryGap: false,
    data: data.map((item) => item.date),
    axisLine: {
      lineStyle: { color: '#e2e8f0' }
    },
    axisTick: { show: false },
    axisLabel: {
      color: '#94a3b8',
      fontSize: 12,
      margin: 12
    }
  },
  yAxis: {
    type: 'value',
    minInterval: 1,
    splitLine: {
      lineStyle: {
        color: '#f1f5f9',
        type: 'dashed'
      }
    },
    axisLabel: {
      color: '#94a3b8',
      fontSize: 12
    }
  },
  series: [
    {
      name: seriesName,
      type: 'line',
      smooth: true,
      showSymbol: false,
      symbol: 'circle',
      symbolSize: 7,
      data: data.map((item) => item.count),
      lineStyle: {
        width: 2.5,
        color: lineColor
      },
      itemStyle: {
        color: lineColor,
        borderColor: '#ffffff',
        borderWidth: 2
      },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            { offset: 0, color: areaStart },
            { offset: 1, color: areaEnd }
          ]
        }
      }
    }
  ]
})

// 通用环形图配置工厂
const buildDonutOption = ({ total, centerLabel, items, colors }) => ({
  color: colors,
  tooltip: {
    trigger: 'item',
    backgroundColor: '#ffffff',
    borderColor: '#e2e8f0',
    borderWidth: 1,
    padding: [10, 14],
    textStyle: {
      color: '#0f172a',
      fontSize: 13
    },
    extraCssText: 'box-shadow: 0 8px 24px rgba(15, 23, 42, 0.08); border-radius: 10px;',
    formatter: '{b}：<strong>{c}</strong> ({d}%)'
  },
  title: {
    text: String(total),
    subtext: centerLabel,
    left: 'center',
    top: '37%',
    itemGap: 4,
    textStyle: {
      fontSize: 26,
      fontWeight: 700,
      color: '#0f172a'
    },
    subtextStyle: {
      fontSize: 12,
      color: '#94a3b8',
      fontWeight: 500
    }
  },
  legend: {
    bottom: 4,
    left: 'center',
    icon: 'circle',
    itemWidth: 8,
    itemHeight: 8,
    itemGap: 24,
    textStyle: {
      color: '#475569',
      fontSize: 13
    }
  },
  series: [
    {
      type: 'pie',
      radius: ['56%', '74%'],
      center: ['50%', '45%'],
      avoidLabelOverlap: true,
      itemStyle: {
        borderRadius: 6,
        borderColor: '#ffffff',
        borderWidth: 3
      },
      label: { show: false },
      labelLine: { show: false },
      emphasis: {
        scale: true,
        scaleSize: 5
      },
      data: items
    }
  ]
})

// 1. 用户增长趋势图表
const renderUserChart = (data = []) => {
  const chart = initOrGetChart(userTrendRef.value)
  if (!chart) return
  chart.setOption(
    buildLineOption({
      seriesName: '新增用户',
      data,
      lineColor: '#2563eb',
      areaStart: 'rgba(37, 99, 235, 0.2)',
      areaEnd: 'rgba(37, 99, 235, 0.01)'
    })
  )
}

// 2. 物品发布趋势图表
const renderItemChart = (data = []) => {
  const chart = initOrGetChart(itemTrendRef.value)
  if (!chart) return
  chart.setOption(
    buildLineOption({
      seriesName: '发布数量',
      data,
      lineColor: '#10b981',
      areaStart: 'rgba(16, 185, 129, 0.2)',
      areaEnd: 'rgba(16, 185, 129, 0.01)'
    })
  )
}

// 3. 认领物品情况环形图
const renderClaimPie = (claimed = 0, unclaimed = 0) => {
  const chart = initOrGetChart(claimPieRef.value)
  if (!chart) return
  const c = Number(claimed) || 0
  const u = Number(unclaimed) || 0
  chart.setOption(
    buildDonutOption({
      total: c + u,
      centerLabel: '物品总数',
      colors: ['#10b981', '#e2e8f0'],
      items: [
        { value: c, name: '已认领' },
        { value: u, name: '未认领' }
      ]
    })
  )
}

// 4. 审核物品情况环形图
const renderAuditPie = (audited = 0, unaudited = 0) => {
  const chart = initOrGetChart(auditPieRef.value)
  if (!chart) return
  const a = Number(audited) || 0
  const u = Number(unaudited) || 0
  chart.setOption(
    buildDonutOption({
      total: a + u,
      centerLabel: '待/已审核总数',
      colors: ['#2563eb', '#f59e0b'],
      items: [
        { value: a, name: '已审核' },
        { value: u, name: '未审核' }
      ]
    })
  )
}

// 统计数据
const stats = ref({
  todayUsers: '--',
  yesterdayUsers: '--',
  userGrowth: null,
  todayItems: '--',
  yesterdayItems: '--',
  itemGrowth: null,
  claimed: '--',
  claimedRate: null,
  audited: '--',
  auditedRate: null
})

// 活动记录
const activities = ref([])

const updateTime = () => {
  const now = new Date()
  currentHour.value = now.getHours()
  const pad = (n) => String(n).padStart(2, '0')
  currentTime.value = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
}

// 安全计算较昨日趋势（保留接口字段优先，若后端计算为 null/NaN 则由今日/昨日真实值兜底）
const resolveGrowth = (apiValue, todayVal, yesterdayVal) => {
  if (apiValue !== null && apiValue !== undefined && !Number.isNaN(Number(apiValue))) {
    return Math.round(Number(apiValue))
  }
  const t = Number(todayVal)
  const y = Number(yesterdayVal)
  if (Number.isNaN(t) || Number.isNaN(y)) return null
  if (y === 0) return t > 0 ? 100 : 0
  return Math.round(((t - y) / y) * 100)
}

const formatGrowthLabel = (val) => {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return '较昨日 --'
  const num = Number(val)
  if (num > 0) return `+${num}%`
  if (num < 0) return `${num}%`
  return '0%'
}

const getGrowthTone = (val) => {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return 'neutral'
  const num = Number(val)
  if (num > 0) return 'up'
  if (num < 0) return 'down'
  return 'neutral'
}

// 调用 ECharts 图表数据接口
const loadCharts = async () => {
  try {
    const res = await get7DayStatistics()
    if (res.status === 0 && res.data) {
      renderUserChart(res.data.sevenDayUsersCount || [])
      renderItemChart(res.data.sevenDayItemsCount || [])
      renderClaimPie(res.data.claimed, res.data.unclaimed)
      renderAuditPie(res.data.audited, res.data.unaudited)

      // 若统计接口未返回有效比率，基于 7day 全量聚合真实值补充展示占比
      const claimTotal = (Number(res.data.claimed) || 0) + (Number(res.data.unclaimed) || 0)
      if ((stats.value.claimedRate === null || Number.isNaN(Number(stats.value.claimedRate))) && claimTotal > 0) {
        stats.value.claimedRate = Math.round(((Number(res.data.claimed) || 0) / claimTotal) * 100)
      }
      const auditTotal = (Number(res.data.audited) || 0) + (Number(res.data.unaudited) || 0)
      if ((stats.value.auditedRate === null || Number.isNaN(Number(stats.value.auditedRate))) && auditTotal > 0) {
        stats.value.auditedRate = Math.round(((Number(res.data.audited) || 0) / auditTotal) * 100)
      }
    }
  } catch (error) {
    console.error('获取图表统计失败:', error)
  }
}

// 获取统计信息
const loadStatistics = async () => {
  try {
    const response = await getStatistics()
    if (response.status === 0 && response.data) {
      const data = response.data
      const todayU = data.todayUsers?.[0]?.today_count
      const yesterdayU = data.yesterdayUsers?.[0]?.yesterday_count
      stats.value.todayUsers = todayU !== undefined ? todayU : '--'
      stats.value.yesterdayUsers = yesterdayU !== undefined ? yesterdayU : '--'
      stats.value.userGrowth = resolveGrowth(data.growth, todayU, yesterdayU)

      const todayI = data.todayItems?.[0]?.today_count
      const yesterdayI = data.yesterdayItems?.[0]?.yesterday_count
      stats.value.todayItems = todayI !== undefined ? todayI : '--'
      stats.value.yesterdayItems = yesterdayI !== undefined ? yesterdayI : '--'
      stats.value.itemGrowth = resolveGrowth(data.itemGrowth, todayI, yesterdayI)

      const claimedCount = data.claimed?.[0]?.claimed
      stats.value.claimed = claimedCount !== undefined ? claimedCount : '--'
      stats.value.claimedRate =
        data.claimedRate !== null && data.claimedRate !== undefined && !Number.isNaN(Number(data.claimedRate))
          ? Math.round(Number(data.claimedRate))
          : null

      const auditedCount = data.audited?.[0]?.audited
      stats.value.audited = auditedCount !== undefined ? auditedCount : '--'
      stats.value.auditedRate =
        data.auditedRate !== null && data.auditedRate !== undefined && !Number.isNaN(Number(data.auditedRate))
          ? Math.round(Number(data.auditedRate))
          : null
    }
  } catch (error) {
    console.error('获取统计信息失败:', error)
  }
}

// 获取活动记录
const loadActivities = async () => {
  try {
    const response = await getActivityList()
    if (response.status === 0) {
      activities.value = (response.data || []).slice(0, 10)
    }
  } catch (error) {
    console.error('获取活动记录失败:', error)
  }
}

// 格式化相对时间
const formatTime = (timeStr) => {
  if (!timeStr) return '未知'
  const now = new Date()
  const time = new Date(timeStr)
  const diff = now - time
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)

  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes} 分钟前`
  if (hours < 24) return `${hours} 小时前`
  if (days < 7) return `${days} 天前`
  return time.toLocaleDateString('zh-CN')
}

// 获取活动类型元数据（颜色圆点与分类标签）
const getActivityMeta = (activity) => {
  const actionType = activity?.action_type || activity?.type
  const map = {
    publish_item: { label: '发布', tone: 'blue' },
    claim: { label: '认领', tone: 'green' },
    audit_pass: { label: '审核', tone: 'amber' },
    audit_reject: { label: '审核', tone: 'rose' },
    system: { label: '系统', tone: 'slate' }
  }
  return map[actionType] || { label: '动态', tone: 'slate' }
}

// 获取活动类型文本
const getActivityText = (activity) => {
  if (!activity) return ''
  const username = activity.username || activity.user_name || '用户'
  const actionType = activity.action_type || activity.type

  const typeMap = {
    publish_item: `${username} 发布了${activity.target_type === 'lost' ? '失物' : '招领'}信息`,
    claim: `${username} 提交了认领申请`,
    audit_pass: `管理员审核通过了 ${username} 的认领`,
    audit_reject: `管理员拒绝了 ${username} 的认领`,
    system: `${activity.content}`
  }
  return typeMap[actionType] || activity.content || '未知操作'
}

const handleResize = () => {
  chartInstances.forEach((chart) => {
    if (chart && !chart.isDisposed()) {
      chart.resize()
    }
  })
}

const startClock = () => {
  updateTime()
  if (timer) clearInterval(timer)
  timer = setInterval(updateTime, 1000)
}

const stopClock = () => {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

const loadDashboardData = async () => {
  if (refreshing.value) return
  refreshing.value = true
  try {
    await Promise.all([loadStatistics(), loadActivities()])
    await nextTick()
    await loadCharts()
  } finally {
    refreshing.value = false
  }
}

onMounted(async () => {
  startClock()
  window.addEventListener('resize', handleResize)

  await loadDashboardData()

  if (typeof ResizeObserver !== 'undefined' && chartGridRef.value) {
    resizeObserver = new ResizeObserver(() => handleResize())
    resizeObserver.observe(chartGridRef.value)
  }
})

onActivated(() => {
  startClock()
  nextTick(() => handleResize())
})

onDeactivated(() => {
  stopClock()
})

onUnmounted(() => {
  stopClock()
  window.removeEventListener('resize', handleResize)
  if (resizeObserver) resizeObserver.disconnect()
  chartInstances.forEach((chart) => {
    if (chart && !chart.isDisposed()) chart.dispose()
  })
  chartInstances.length = 0
})
</script>

<template>
  <div class="dashboard-page">
    <!-- 顶部紧凑状态栏 -->
    <div class="dashboard-status-bar">
      <div class="greeting-text">{{ greetingText }}</div>
      <div class="status-right">
        <button
          type="button"
          class="ghost-action-btn neutral dashboard-refresh-btn"
          :disabled="refreshing"
          title="刷新统计数据"
          @click="loadDashboardData"
        >
          <RefreshCw :size="14" :stroke-width="1.75" :class="{ spinning: refreshing }" />
          <span>刷新</span>
        </button>
        <div class="time-pill tabular-nums">
          <Clock :size="15" :stroke-width="1.75" class="time-icon" />
          <span>{{ currentTime }}</span>
        </div>
      </div>
    </div>

    <!-- 4 张 KPI 指标卡 -->
    <div class="kpi-grid">
      <!-- 1. 今日新增用户 -->
      <div class="kpi-card saas-card saas-card-hover">
        <div class="kpi-top">
          <span class="kpi-title">今日新增用户</span>
          <span class="kpi-icon blue">
            <Users :size="18" :stroke-width="1.75" />
          </span>
        </div>
        <div class="kpi-value tabular-nums">{{ stats.todayUsers }}</div>
        <div class="kpi-footer">
          <span :class="['trend-pill tabular-nums', getGrowthTone(stats.userGrowth)]">
            <TrendingUp v-if="getGrowthTone(stats.userGrowth) === 'up'" :size="13" :stroke-width="2" />
            <TrendingDown v-else-if="getGrowthTone(stats.userGrowth) === 'down'" :size="13" :stroke-width="2" />
            <Minus v-else :size="13" :stroke-width="2" />
            <span>{{ formatGrowthLabel(stats.userGrowth) }}</span>
          </span>
          <span class="kpi-hint tabular-nums">较昨日（{{ stats.yesterdayUsers }}）</span>
        </div>
      </div>

      <!-- 2. 今日新增物品 -->
      <div class="kpi-card saas-card saas-card-hover">
        <div class="kpi-top">
          <span class="kpi-title">今日新增物品</span>
          <span class="kpi-icon indigo">
            <Package :size="18" :stroke-width="1.75" />
          </span>
        </div>
        <div class="kpi-value tabular-nums">{{ stats.todayItems }}</div>
        <div class="kpi-footer">
          <span :class="['trend-pill tabular-nums', getGrowthTone(stats.itemGrowth)]">
            <TrendingUp v-if="getGrowthTone(stats.itemGrowth) === 'up'" :size="13" :stroke-width="2" />
            <TrendingDown v-else-if="getGrowthTone(stats.itemGrowth) === 'down'" :size="13" :stroke-width="2" />
            <Minus v-else :size="13" :stroke-width="2" />
            <span>{{ formatGrowthLabel(stats.itemGrowth) }}</span>
          </span>
          <span class="kpi-hint tabular-nums">较昨日（{{ stats.yesterdayItems }}）</span>
        </div>
      </div>

      <!-- 3. 已认领数量 -->
      <div class="kpi-card saas-card saas-card-hover">
        <div class="kpi-top">
          <span class="kpi-title">已认领数量</span>
          <span class="kpi-icon green">
            <CheckCircle2 :size="18" :stroke-width="1.75" />
          </span>
        </div>
        <div class="kpi-value tabular-nums">{{ stats.claimed }}</div>
        <div class="kpi-footer">
          <span class="trend-pill up tabular-nums">
            <span>认领率 {{ stats.claimedRate !== null ? `${stats.claimedRate}%` : '--' }}</span>
          </span>
          <span class="kpi-hint">累计成功归还</span>
        </div>
      </div>

      <!-- 4. 已审核数量 -->
      <div class="kpi-card saas-card saas-card-hover">
        <div class="kpi-top">
          <span class="kpi-title">已审核数量</span>
          <span class="kpi-icon amber">
            <ClipboardCheck :size="18" :stroke-width="1.75" />
          </span>
        </div>
        <div class="kpi-value tabular-nums">{{ stats.audited }}</div>
        <div class="kpi-footer">
          <span class="trend-pill blue tabular-nums">
            <span>审核率 {{ stats.auditedRate !== null ? `${stats.auditedRate}%` : '--' }}</span>
          </span>
          <span class="kpi-hint">累计完成审核</span>
        </div>
      </div>
    </div>

    <!-- 趋势折线图与环形图 -->
    <div ref="chartGridRef" class="charts-section">
      <div class="chart-grid">
        <div class="chart-card saas-card">
          <div class="chart-header">
            <div>
              <h3>用户增长趋势</h3>
              <p>近 7 日新增注册用户变化</p>
            </div>
            <span class="saas-pill blue">近 7 日</span>
          </div>
          <div ref="userTrendRef" class="chart-canvas"></div>
        </div>

        <div class="chart-card saas-card">
          <div class="chart-header">
            <div>
              <h3>物品发布趋势</h3>
              <p>近 7 日平台失物与招领发布量</p>
            </div>
            <span class="saas-pill green">近 7 日</span>
          </div>
          <div ref="itemTrendRef" class="chart-canvas"></div>
        </div>
      </div>

      <div class="chart-grid">
        <div class="chart-card saas-card">
          <div class="chart-header">
            <div>
              <h3>物品认领情况</h3>
              <p>已认领与未认领物品分布占比</p>
            </div>
            <span class="saas-pill slate">全量统计</span>
          </div>
          <div ref="claimPieRef" class="chart-canvas donut-canvas"></div>
        </div>

        <div class="chart-card saas-card">
          <div class="chart-header">
            <div>
              <h3>物品审核情况</h3>
              <p>已审核与待审核物品处理进度</p>
            </div>
            <span class="saas-pill slate">全量统计</span>
          </div>
          <div ref="auditPieRef" class="chart-canvas donut-canvas"></div>
        </div>
      </div>
    </div>

    <!-- 近期动态时间轴 -->
    <div class="activity-card saas-card">
      <div class="activity-header">
        <div class="activity-title-group">
          <Activity :size="17" :stroke-width="1.75" class="activity-title-icon" />
          <h3>近期动态</h3>
        </div>
        <span class="activity-count tabular-nums">最近 {{ activities.length }} 条记录</span>
      </div>

      <div v-if="activities.length > 0" class="timeline-list">
        <div
          v-for="activity in activities"
          :key="activity.id"
          class="timeline-item"
        >
          <div class="timeline-axis">
            <span :class="['timeline-dot', getActivityMeta(activity).tone]"></span>
          </div>
          <div class="timeline-body">
            <span :class="['saas-pill event-tag', getActivityMeta(activity).tone]">
              {{ getActivityMeta(activity).label }}
            </span>
            <span class="timeline-text">{{ getActivityText(activity) }}</span>
          </div>
          <span class="timeline-time tabular-nums">
            {{ formatTime(activity.created_at || activity.createdAt) }}
          </span>
        </div>
      </div>

      <div v-else class="empty-activity">
        <Inbox :size="32" :stroke-width="1.5" />
        <span>暂无活动记录</span>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.dashboard-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.dashboard-status-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}

.greeting-text {
  font-size: 16px;
  font-weight: 600;
  color: #0f172a;
  letter-spacing: -0.01em;
}

.status-right {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.dashboard-refresh-btn {
  height: 34px;
  padding: 0 12px;
  border-radius: 999px;
  background: #ffffff;
  border: 1px solid #e2e8f0;

  .spinning {
    animation: spin 0.9s linear infinite;
  }
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.time-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 7px 14px;
  border-radius: 999px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
  font-size: 13px;
  font-weight: 500;
  color: #475569;

  .time-icon {
    color: #2563eb;
  }
}

/* 4 列 KPI 卡片 */
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}

.kpi-card {
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.kpi-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;

  .kpi-title {
    font-size: 13px;
    font-weight: 500;
    color: #64748b;
  }

  .kpi-icon {
    width: 36px;
    height: 36px;
    border-radius: 10px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;

    &.blue {
      background: #eff6ff;
      color: #2563eb;
    }

    &.indigo {
      background: #eef2ff;
      color: #4f46e5;
    }

    &.green {
      background: #ecfdf5;
      color: #10b981;
    }

    &.amber {
      background: #fffbeb;
      color: #f59e0b;
    }
  }
}

.kpi-value {
  font-size: 30px;
  font-weight: 700;
  color: #0f172a;
  line-height: 1.15;
  letter-spacing: -0.02em;
}

.kpi-footer {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.trend-pill {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.5;

  &.up {
    background: #ecfdf5;
    color: #059669;
  }

  &.down {
    background: #fef2f2;
    color: #dc2626;
  }

  &.blue {
    background: #eff6ff;
    color: #2563eb;
  }

  &.neutral {
    background: #f1f5f9;
    color: #64748b;
  }
}

.kpi-hint {
  font-size: 12px;
  color: #94a3b8;
}

/* 图表区 */
.charts-section {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.chart-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.chart-card {
  padding: 20px;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.chart-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;

  h3 {
    margin: 0;
    font-size: 15px;
    font-weight: 600;
    color: #0f172a;
  }

  p {
    margin: 3px 0 0;
    font-size: 12px;
    color: #94a3b8;
  }
}

.chart-canvas {
  width: 100%;
  height: 280px;

  &.donut-canvas {
    height: 260px;
  }
}

/* 近期动态时间轴 */
.activity-card {
  padding: 20px;
}

.activity-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
  padding-bottom: 12px;
  border-bottom: 1px solid #f1f5f9;

  .activity-title-group {
    display: flex;
    align-items: center;
    gap: 8px;

    .activity-title-icon {
      color: #2563eb;
    }

    h3 {
      margin: 0;
      font-size: 15px;
      font-weight: 600;
      color: #0f172a;
    }
  }

  .activity-count {
    font-size: 12px;
    color: #94a3b8;
  }
}

.timeline-list {
  display: flex;
  flex-direction: column;
}

.timeline-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 10px 10px 4px;
  border-radius: 8px;
  transition: background-color 0.2s ease;

  &:hover {
    background: #f8fafc;
  }

  &:not(:last-child) .timeline-axis::after {
    content: '';
    position: absolute;
    top: 22px;
    bottom: -22px;
    left: 50%;
    transform: translateX(-50%);
    width: 1px;
    background: #e2e8f0;
  }
}

.timeline-axis {
  position: relative;
  width: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.timeline-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  z-index: 1;

  &.blue {
    background: #2563eb;
    box-shadow: 0 0 0 3px #eff6ff;
  }

  &.green {
    background: #10b981;
    box-shadow: 0 0 0 3px #ecfdf5;
  }

  &.amber {
    background: #f59e0b;
    box-shadow: 0 0 0 3px #fffbeb;
  }

  &.rose {
    background: #ef4444;
    box-shadow: 0 0 0 3px #fef2f2;
  }

  &.slate {
    background: #94a3b8;
    box-shadow: 0 0 0 3px #f1f5f9;
  }
}

.timeline-body {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 10px;

  .event-tag {
    flex-shrink: 0;
    padding: 2px 8px;
    font-size: 11px;
  }

  .timeline-text {
    font-size: 14px;
    color: #334155;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.timeline-time {
  flex-shrink: 0;
  font-size: 12px;
  color: #94a3b8;
  text-align: right;
}

.empty-activity {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 36px 16px;
  color: #94a3b8;
  font-size: 13px;
}

@media (max-width: 1200px) {
  .kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 960px) {
  .chart-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .kpi-grid {
    grid-template-columns: 1fr;
  }
}
</style>
