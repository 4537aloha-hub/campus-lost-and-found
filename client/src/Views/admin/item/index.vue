<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Search,
  RotateCcw,
  Eye,
  Trash2,
  Image as ImageIcon
} from 'lucide-vue-next'
import dayjs from 'dayjs'
import { getItemData, deleteItem, restoreItem } from '@/api/admin.js'
import AdminItemDetailDialog from './componenets/AdminItemDetailDialog.vue'

defineOptions({ name: 'AdminItems' })

// 分页参数
const currentPage = ref(1)
const pageSize = ref(20)
const total = ref(0)
const loading = ref(true)

// 筛选条件
const filters = reactive({
  type: '',
  status: '',
  audit_status: '',
  is_deleted: '',
  search: ''
})

// 表格数据
const tableData = ref([])

// 详情抽屉相关
const detailDialogVisible = ref(false)
const selectedItem = ref(null)

const hasActiveFilter = computed(() => {
  return Boolean(
    filters.type ||
    filters.status ||
    filters.audit_status !== '' ||
    filters.is_deleted !== '' ||
    filters.search.trim()
  )
})

const hasValidPicture = (src) => {
  if (!src || typeof src !== 'string') return false
  const trimmed = src.trim()
  return Boolean(trimmed && trimmed !== 'null' && trimmed !== 'undefined')
}

// 获取状态文本
const getStatusText = (status) => {
  const statusMap = {
    unclaimed: '未认领',
    claimed: '已认领',
    completed: '已完成',
    is_deleted: '已删除'
  }
  return statusMap[status] || status || '--'
}

// 获取状态语义色
const getStatusDotClass = (status) => {
  const map = {
    unclaimed: 'warning',
    claimed: 'success',
    completed: 'success'
  }
  return map[status] || 'muted'
}

// 删除或恢复物品（管理员）
const handleDeleteOrRestore = async (item) => {
  try {
    const isRestore = item.is_deleted == 1

    await ElMessageBox.confirm(
      isRestore ? '确定恢复该物品吗？' : '确定删除该物品吗？',
      isRestore ? '恢复物品' : '删除物品',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    const res = isRestore ? await restoreItem(item.id) : await deleteItem(item.id)

    if (res.status !== 0) {
      ElMessage.error(res.message)
      return false
    }

    ElMessage.success(res.message)
    await loadItemList()
    return true
  } catch (err) {
    if (err !== 'cancel' && err !== 'close' && !err?._toastShown) {
      ElMessage.error(err.message || '操作失败')
    }
    return false
  }
}

// 抽屉内触发删除/恢复
const handleDrawerAction = async (item) => {
  const ok = await handleDeleteOrRestore(item)
  if (ok) {
    detailDialogVisible.value = false
  }
}

// 获取物品列表
const loadItemList = async () => {
  loading.value = true
  try {
    const params = {
      page: currentPage.value,
      size: pageSize.value
    }

    if (filters.type) params.type = filters.type
    if (filters.status) params.status = filters.status
    if (filters.audit_status !== '' && filters.audit_status !== null && filters.audit_status !== undefined) {
      params.audit_status = filters.audit_status
    }
    if (filters.is_deleted !== '' && filters.is_deleted !== null && filters.is_deleted !== undefined) {
      params.is_deleted = filters.is_deleted
    }
    if (filters.search.trim()) params.keyword = filters.search.trim()

    const response = await getItemData(params)
    if (response.data) {
      tableData.value = response.data.list || response.data
      total.value = response.data.total ?? tableData.value.length
    }
  } catch (error) {
    console.error('获取物品列表失败:', error)
  } finally {
    loading.value = false
  }
}

// 搜索
const handleSearch = () => {
  currentPage.value = 1
  loadItemList()
}

// 重置
const handleReset = () => {
  filters.type = ''
  filters.status = ''
  filters.audit_status = ''
  filters.is_deleted = ''
  filters.search = ''
  currentPage.value = 1
  loadItemList()
}

// 分页改变
const handlePageChange = (page) => {
  currentPage.value = page
  loadItemList()
}

// 每页条数改变
const handleSizeChange = (size) => {
  pageSize.value = size
  currentPage.value = 1
  loadItemList()
}

// 打开详情抽屉
const handleShowDetail = (item) => {
  selectedItem.value = item
  detailDialogVisible.value = true
}

// 关闭详情抽屉
const handleCloseDialog = () => {
  detailDialogVisible.value = false
}

onMounted(() => {
  loadItemList()
})
</script>

<template>
  <div class="items-page">
    <!-- 首行单行紧凑筛选工具栏 -->
    <div class="saas-toolbar item-toolbar">
      <div class="toolbar-row">
        <el-select
          v-model="filters.type"
          placeholder="全部类型"
          clearable
          class="compact-select"
          @change="handleSearch"
        >
          <el-option label="失物" value="lost" />
          <el-option label="招领" value="found" />
        </el-select>

        <el-select
          v-model="filters.status"
          placeholder="全部状态"
          clearable
          class="compact-select"
          @change="handleSearch"
        >
          <el-option label="未认领" value="unclaimed" />
          <el-option label="已认领" value="claimed" />
        </el-select>

        <el-select
          v-model="filters.audit_status"
          placeholder="审核状态"
          clearable
          class="compact-select"
          @change="handleSearch"
        >
          <el-option label="待审核" value="0" />
          <el-option label="已通过" value="1" />
          <el-option label="未通过" value="2" />
        </el-select>

        <el-select
          v-model="filters.is_deleted"
          placeholder="删除状态"
          clearable
          class="compact-select"
          @change="handleSearch"
        >
          <el-option label="未删除" value="0" />
          <el-option label="已删除" value="1" />
        </el-select>

        <el-input
          v-model="filters.search"
          placeholder="搜索物品名称..."
          clearable
          class="compact-search"
          @keyup.enter="handleSearch"
          @clear="handleSearch"
        >
          <template #prefix>
            <Search :size="15" :stroke-width="1.75" class="input-icon" />
          </template>
        </el-input>

        <el-button type="primary" class="search-btn" @click="handleSearch">搜索</el-button>

        <button
          v-if="hasActiveFilter"
          type="button"
          class="ghost-action-btn neutral reset-btn"
          @click="handleReset"
        >
          <RotateCcw :size="14" :stroke-width="1.75" />
          <span>重置</span>
        </button>
      </div>
    </div>

    <!-- 物品表格 -->
    <div class="saas-table-card">
      <el-table
        v-loading="loading"
        :data="tableData"
        style="width: 100%"
      >
        <template #empty>
          <span v-if="!loading" class="table-empty-text">暂无符合条件的物品</span>
          <div v-else class="table-loading-placeholder"></div>
        </template>
        <el-table-column prop="id" label="ID" width="72">
          <template #default="{ row }">
            <span class="cell-id tabular-nums">#{{ row.id }}</span>
          </template>
        </el-table-column>

        <el-table-column prop="title" label="物品名称" min-width="185">
          <template #default="{ row }">
            <div class="item-name-cell">
              <div class="thumb-box">
                <el-image
                  v-if="hasValidPicture(row.picture)"
                  :src="row.picture"
                  fit="cover"
                  loading="lazy"
                  class="thumb-img"
                >
                  <template #error>
                    <div class="thumb-placeholder">
                      <ImageIcon :size="16" :stroke-width="1.75" />
                    </div>
                  </template>
                </el-image>
                <div v-else class="thumb-placeholder">
                  <ImageIcon :size="16" :stroke-width="1.75" />
                </div>
              </div>
              <span class="item-title-text" :title="row.title">{{ row.title }}</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="类型" width="78">
          <template #default="{ row }">
            <span :class="['saas-pill', row.type === 'lost' ? 'rose' : 'green']">
              {{ row.type === 'lost' ? '失物' : '招领' }}
            </span>
          </template>
        </el-table-column>

        <el-table-column label="地点" min-width="108" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="cell-muted">{{ row.location || '暂无地点' }}</span>
          </template>
        </el-table-column>

        <el-table-column label="状态" width="94">
          <template #default="{ row }">
            <span :class="['status-dot-badge', getStatusDotClass(row.status)]">
              <span class="dot"></span>
              <span>{{ getStatusText(row.status) }}</span>
            </span>
          </template>
        </el-table-column>

        <el-table-column prop="username" label="发布人" width="92" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="cell-publisher">{{ row.username || '--' }}</span>
          </template>
        </el-table-column>

        <el-table-column prop="created_at" label="发布时间" width="144">
          <template #default="{ row }">
            <span class="cell-time tabular-nums">
              {{ row.created_at ? dayjs(row.created_at).format('YYYY-MM-DD HH:mm') : '--' }}
            </span>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="168" fixed="right" align="right">
          <template #default="{ row }">
            <div class="action-group">
              <button
                type="button"
                class="ghost-action-btn primary"
                @click="handleShowDetail(row)"
              >
                <Eye :size="15" :stroke-width="1.75" />
                <span>详情</span>
              </button>
              <button
                type="button"
                :class="['ghost-action-btn', row.is_deleted == 1 ? 'success' : 'danger']"
                @click="handleDeleteOrRestore(row)"
              >
                <RotateCcw v-if="row.is_deleted == 1" :size="15" :stroke-width="1.75" />
                <Trash2 v-else :size="15" :stroke-width="1.75" />
                <span>{{ row.is_deleted == 1 ? '恢复' : '删除' }}</span>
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
          :page-sizes="[10, 20, 50]"
          layout="total, sizes, prev, pager, next"
          :total="total"
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
        />
      </div>
    </div>

    <!-- 物品详情右侧抽屉 -->
    <AdminItemDetailDialog
      :visible="detailDialogVisible"
      :item="selectedItem"
      @close="handleCloseDialog"
      @action="handleDrawerAction"
    />
  </div>
</template>

<style scoped lang="scss">
.items-page {
  display: flex;
  flex-direction: column;
}

.item-toolbar {
  padding: 12px 16px;
}

.toolbar-row {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  flex-wrap: nowrap;
}

.compact-select {
  width: 120px;
  flex-shrink: 0;
}

.compact-search {
  flex: 1;
  min-width: 180px;
  max-width: 280px;
}

.search-btn {
  flex-shrink: 0;
}

.reset-btn {
  flex-shrink: 0;
}

.input-icon {
  color: #94a3b8;
}

.cell-id {
  color: #94a3b8;
  font-size: 13px;
  font-weight: 500;
}

.item-name-cell {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;

  .thumb-box {
    width: 40px;
    height: 40px;
    border-radius: 8px;
    overflow: hidden;
    flex-shrink: 0;
    border: 1px solid #e2e8f0;
    background: #f8fafc;

    .thumb-img {
      width: 100%;
      height: 100%;
      display: block;
    }

    .thumb-placeholder {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #f8fafc;
      color: #94a3b8;
    }
  }

  .item-title-text {
    font-weight: 500;
    color: #0f172a;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.cell-muted {
  color: #475569;
  font-size: 13px;
}

.cell-publisher {
  color: #334155;
  font-size: 13px;
  font-weight: 500;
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

@media (max-width: 1120px) {
  .toolbar-row {
    flex-wrap: wrap;
  }

  .compact-search {
    max-width: none;
  }
}
</style>
