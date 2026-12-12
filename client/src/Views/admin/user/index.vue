<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Search, RotateCcw, Ban, UserCheck } from 'lucide-vue-next'
import { getUserList, forbidUser } from '@/api/admin.js'
import dayjs from 'dayjs'

defineOptions({ name: 'AdminUsers' })

// 筛选条件
const filters = reactive({
  keyword: '',
  role: '',
  status: ''
})

// 原始数据与加载状态
const rawList = ref([])
const isServerPaged = ref(false)
const serverTotal = ref(0)
const loading = ref(true)

// 分页参数
const currentPage = ref(1)
const pageSize = ref(10)

// 客户端过滤后的列表（兼容后端全量返回与分页返回两种格式）
const filteredList = computed(() => {
  if (isServerPaged.value) return rawList.value
  const kw = filters.keyword.trim().toLowerCase()
  return rawList.value.filter((row) => {
    if (kw) {
      const name = String(row.username || '').toLowerCase()
      const email = String(row.email || '').toLowerCase()
      const idStr = String(row.id || '').toLowerCase()
      const stuIdStr = String(row.student_id || '').toLowerCase()
      if (
        !name.includes(kw) &&
        !email.includes(kw) &&
        !idStr.includes(kw) &&
        !stuIdStr.includes(kw)
      ) {
        return false
      }
    }
    if (filters.role) {
      const isAdmin = row.role === 'admin'
      if (filters.role === 'admin' && !isAdmin) return false
      if (filters.role === 'student' && isAdmin) return false
    }
    if (filters.status !== '' && filters.status !== null && filters.status !== undefined) {
      const normalized = row.status === 0 ? '0' : '1'
      if (normalized !== String(filters.status)) return false
    }
    return true
  })
})

const total = computed(() => {
  return isServerPaged.value ? serverTotal.value : filteredList.value.length
})

const tableData = computed(() => {
  if (isServerPaged.value) return rawList.value
  const start = (currentPage.value - 1) * pageSize.value
  return filteredList.value.slice(start, start + pageSize.value)
})

const hasActiveFilter = computed(() => {
  return Boolean(filters.keyword.trim() || filters.role || filters.status !== '')
})

// 首字母柔和浅底色板
const avatarPalettes = [
  { bg: '#eff6ff', color: '#2563eb' },
  { bg: '#ecfdf5', color: '#059669' },
  { bg: '#fffbeb', color: '#d97706' },
  { bg: '#eef2ff', color: '#4f46e5' },
  { bg: '#fef2f2', color: '#dc2626' },
  { bg: '#f0f9ff', color: '#0284c7' }
]

const getAvatarInitial = (username) => {
  if (!username) return 'U'
  return String(username).trim().slice(0, 1).toUpperCase()
}

const getAvatarStyle = (username) => {
  const str = String(username || 'U')
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash)
  }
  const palette = avatarPalettes[Math.abs(hash) % avatarPalettes.length]
  return {
    backgroundColor: palette.bg,
    color: palette.color
  }
}

// 加载用户列表
const loadUserList = async () => {
  loading.value = true
  try {
    const response = await getUserList({
      page: currentPage.value,
      size: pageSize.value,
      keyword: filters.keyword,
      role: filters.role,
      status: filters.status
    })
    if (response.data) {
      if (Array.isArray(response.data)) {
        isServerPaged.value = false
        rawList.value = response.data
        serverTotal.value = response.data.length
      } else {
        isServerPaged.value = true
        rawList.value = response.data.list || []
        serverTotal.value = response.data.total ?? rawList.value.length
      }
    }
  } catch (error) {
    console.error('获取用户列表失败:', error)
  } finally {
    loading.value = false
  }
}

// 分页改变
const handlePageChange = (page) => {
  currentPage.value = page
  if (isServerPaged.value) loadUserList()
}

// 每页条数改变
const handleSizeChange = (size) => {
  pageSize.value = size
  currentPage.value = 1
  if (isServerPaged.value) loadUserList()
}

// 搜索与筛选
const handleSearch = () => {
  currentPage.value = 1
  if (isServerPaged.value) loadUserList()
}

// 重置筛选
const handleReset = () => {
  filters.keyword = ''
  filters.role = ''
  filters.status = ''
  currentPage.value = 1
  if (isServerPaged.value) loadUserList()
}

// 封禁/解封用户（带单行防重复点击保护与不重复弹错）
const forbiddingIds = ref(new Set())

const handleForbidUser = async (id, newStatus) => {
  if (forbiddingIds.value.has(id)) {
    ElMessage({ message: '操作正在处理中，请勿重复点击', type: 'warning', grouping: true })
    return
  }

  forbiddingIds.value.add(id)
  try {
    await forbidUser(id, newStatus)
    ElMessage.success(newStatus === 0 ? '用户封禁成功' : '用户解封成功')
    await loadUserList()
  } catch (error) {
    if (!error?.isThrottled) {
      console.error('封禁/解封失败:', error)
    }
    if (!error?._toastShown) {
      ElMessage.error(error?.message || '操作失败')
    }
  } finally {
    forbiddingIds.value.delete(id)
  }
}

onMounted(() => {
  loadUserList()
})
</script>

<template>
  <div class="users-page">
    <!-- 首行筛选与搜索工具栏 -->
    <div class="saas-toolbar">
      <div class="toolbar-filters">
        <el-input
          v-model="filters.keyword"
          placeholder="搜索用户名或邮箱..."
          clearable
          class="search-input"
          @input="handleSearch"
          @keyup.enter="handleSearch"
        >
          <template #prefix>
            <Search :size="15" :stroke-width="1.75" class="input-icon" />
          </template>
        </el-input>

        <el-select
          v-model="filters.role"
          placeholder="全部角色"
          clearable
          class="filter-select"
          @change="handleSearch"
        >
          <el-option label="管理员" value="admin" />
          <el-option label="普通用户" value="student" />
        </el-select>

        <el-select
          v-model="filters.status"
          placeholder="全部状态"
          clearable
          class="filter-select"
          @change="handleSearch"
        >
          <el-option label="正常" value="1" />
          <el-option label="已封禁" value="0" />
        </el-select>

        <button
          v-if="hasActiveFilter"
          type="button"
          class="ghost-action-btn neutral"
          @click="handleReset"
        >
          <RotateCcw :size="14" :stroke-width="1.75" />
          <span>重置筛选</span>
        </button>
      </div>

      <span class="toolbar-count tabular-nums">共 {{ total }} 位用户</span>
    </div>

    <!-- 用户表格卡片 -->
    <div class="saas-table-card">
      <el-table
        v-loading="loading"
        :data="tableData"
        style="width: 100%"
      >
        <template #empty>
          <span v-if="!loading" class="table-empty-text">暂无匹配的用户数据</span>
          <div v-else class="table-loading-placeholder"></div>
        </template>
        <el-table-column prop="id" label="ID / 学号" width="110">
          <template #default="{ row }">
            <span class="cell-id tabular-nums">#{{ row.student_id || row.id }}</span>
          </template>
        </el-table-column>

        <el-table-column prop="username" label="用户名" min-width="150">
          <template #default="{ row }">
            <div class="user-cell">
              <span class="initial-avatar" :style="getAvatarStyle(row.username)">
                {{ getAvatarInitial(row.username) }}
              </span>
              <span class="user-name-text">{{ row.username || '未命名用户' }}</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="email" label="邮箱" min-width="175" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="cell-email">{{ row.email || '--' }}</span>
          </template>
        </el-table-column>

        <el-table-column prop="role" label="角色" width="104">
          <template #default="{ row }">
            <span :class="['saas-pill', row.role === 'admin' ? 'amber' : 'blue']">
              {{ row.role === 'admin' ? '管理员' : '普通用户' }}
            </span>
          </template>
        </el-table-column>

        <el-table-column label="注册时间" width="168">
          <template #default="{ row }">
            <span class="cell-time tabular-nums">
              {{ row.create_time ? dayjs(row.create_time).format('YYYY-MM-DD HH:mm:ss') : '--' }}
            </span>
          </template>
        </el-table-column>

        <el-table-column label="状态" width="104">
          <template #default="{ row }">
            <span :class="['status-dot-badge', row.status === 0 ? 'danger' : 'success']">
              <span class="dot"></span>
              <span>{{ row.status === 0 ? '已封禁' : '正常' }}</span>
            </span>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="116" fixed="right" align="right">
          <template #default="{ row }">
            <div class="action-group">
              <button
                v-throttle="1000"
                type="button"
                :disabled="forbiddingIds.has(row.id)"
                :class="['ghost-action-btn', row.status === 0 ? 'success' : 'danger']"
                @click="handleForbidUser(row.id, row.status === 0 ? 1 : 0)"
              >
                <UserCheck v-if="row.status === 0" :size="15" :stroke-width="1.75" />
                <Ban v-else :size="15" :stroke-width="1.75" />
                <span>{{ row.status === 0 ? '解封' : '封禁' }}</span>
              </button>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页组件 -->
      <div class="saas-pagination">
        <el-pagination
          :current-page="currentPage"
          :page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next"
          :total="total"
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
        />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.users-page {
  display: flex;
  flex-direction: column;
}

.toolbar-count {
  font-size: 13px;
  color: #94a3b8;
  white-space: nowrap;
}

.toolbar-filters {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  flex: 1;
}

.search-input {
  width: 260px;
}

.filter-select {
  width: 140px;
}

.input-icon {
  color: #94a3b8;
}

.cell-id {
  color: #94a3b8;
  font-size: 13px;
  font-weight: 500;
}

.user-cell {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;

  .initial-avatar {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 13px;
    font-weight: 600;
    flex-shrink: 0;
  }

  .user-name-text {
    font-weight: 500;
    color: #0f172a;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.cell-email {
  color: #475569;
  font-size: 13px;
}

.cell-time {
  color: #94a3b8;
  font-size: 13px;
}

.action-group {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  flex-wrap: nowrap;
  white-space: nowrap;

  .ghost-action-btn {
    white-space: nowrap;
    flex-shrink: 0;
  }
}

@media (max-width: 768px) {
  .search-input {
    width: 100%;
  }

  .filter-select {
    flex: 1;
    min-width: 120px;
  }
}
</style>
