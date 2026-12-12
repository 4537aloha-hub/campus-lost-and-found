<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Check,
  X,
  User,
  MapPin,
  Clock,
  Image as ImageIcon,
  CheckCircle2,
  XCircle,
  Inbox,
  RefreshCw
} from 'lucide-vue-next'
import dayjs from 'dayjs'
import { auditPass, auditReject } from '@/api/audit'
import { getItemData } from '@/api/admin'
import { useAdminStore } from '@/stores/modules/adminstore'

defineOptions({ name: 'AdminClaims' })

const adminStore = useAdminStore()

const activeTab = ref('pending')
const items = ref([])
const loading = ref(true)

// 分页
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

// 状态映射
const statusMap = {
  pending: 0,
  approved: 1,
  rejected: 2
}

const tabs = [
  { key: 'pending', label: '待审核', showCount: true },
  { key: 'approved', label: '已通过' },
  { key: 'rejected', label: '未通过' }
]

const pendingCount = computed(() => adminStore.pendingAuditCount || 0)

const hasValidPicture = (src) => {
  if (!src || typeof src !== 'string') return false
  const trimmed = src.trim()
  return Boolean(trimmed && trimmed !== 'null' && trimmed !== 'undefined')
}

const getStatusText = (status) => {
  const map = {
    0: '待审核',
    1: '已通过',
    2: '未通过'
  }
  return map[status] || '--'
}

const getStatusPillClass = (status) => {
  const map = {
    0: 'amber',
    1: 'green',
    2: 'rose'
  }
  return map[status] || 'slate'
}

const getItemTypeText = (type) => {
  return type === 'lost' ? '失物' : '招领'
}

const formatDateTime = (val) => {
  if (!val) return '--'
  return dayjs(val).format('YYYY-MM-DD HH:mm')
}

// 加载数据
const loadItems = async () => {
  loading.value = true
  try {
    const res = await getItemData({
      page: currentPage.value,
      size: pageSize.value,
      audit_status: statusMap[activeTab.value]
    })

    if (res.status === 0 && res.data) {
      items.value = res.data.list || []
      total.value = Number(res.data.total || 0)
      if (activeTab.value === 'pending') {
        adminStore.setPendingAuditCount(total.value)
      }
    }
  } catch (err) {
    console.error(err)
  } finally {
    loading.value = false
  }
}

// 审核通过
const approveClaim = async (id) => {
  try {
    await ElMessageBox.confirm('确认审核通过该条申请吗？', '通过确认', {
      confirmButtonText: '确认通过',
      cancelButtonText: '取消',
      type: 'warning'
    })

    const res = await auditPass(id)
    if (res.status === 0) {
      ElMessage.success(res.message || '审核已通过')
      await Promise.all([loadItems(), adminStore.fetchPendingAuditCount()])
    } else {
      ElMessage.error(res.message || '审核失败')
    }
  } catch (err) {
    if (err !== 'cancel' && err !== 'close') {
      if (!err?.isThrottled) console.error(err)
      if (!err?._toastShown) ElMessage.error(err?.message || '操作失败')
    }
  }
}

// 审核拒绝
const rejectClaim = async (id) => {
  try {
    await ElMessageBox.confirm('确认拒绝该条申请吗？', '拒绝确认', {
      confirmButtonText: '确认拒绝',
      cancelButtonText: '取消',
      type: 'warning'
    })

    const res = await auditReject(id)
    if (res.status === 0) {
      ElMessage.success(res.message || '已拒绝该申请')
      await Promise.all([loadItems(), adminStore.fetchPendingAuditCount()])
    } else {
      ElMessage.error(res.message || '操作失败')
    }
  } catch (err) {
    if (err !== 'cancel' && err !== 'close') {
      if (!err?.isThrottled) console.error(err)
      if (!err?._toastShown) ElMessage.error(err?.message || '操作失败')
    }
  }
}

// 标签切换
const handleTabChange = (tab) => {
  if (activeTab.value === tab) return
  activeTab.value = tab
  currentPage.value = 1
  loadItems()
}

// 页码切换
const handlePageChange = (page) => {
  currentPage.value = page
  loadItems()
}

// 页大小切换
const handleSizeChange = (size) => {
  pageSize.value = size
  currentPage.value = 1
  loadItems()
}

// 刷新列表与角标
const handleRefresh = () => {
  Promise.all([loadItems(), adminStore.fetchPendingAuditCount()])
}

onMounted(() => {
  loadItems()
  adminStore.fetchPendingAuditCount()
})
</script>

<template>
  <div class="claims-page">
    <!-- 首行：分段控制器 + 刷新按钮 -->
    <div class="claims-topbar">
      <div class="segmented-control" role="tablist" aria-label="审核状态筛选">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          type="button"
          role="tab"
          :aria-selected="activeTab === tab.key"
          :class="['segment-btn', { active: activeTab === tab.key }]"
          @click="handleTabChange(tab.key)"
        >
          <span>{{ tab.label }}</span>
          <span
            v-if="tab.showCount && pendingCount > 0"
            class="segment-badge tabular-nums"
          >
            {{ pendingCount > 99 ? '99+' : pendingCount }}
          </span>
        </button>
      </div>

      <button
        v-throttle="800"
        type="button"
        class="refresh-btn"
        :disabled="loading"
        @click="handleRefresh"
      >
        <RefreshCw :size="14" :stroke-width="1.75" :class="{ spinning: loading }" />
        <span>刷新</span>
      </button>
    </div>

    <!-- 2 列响应式卡片网格 -->
    <div v-loading="loading" class="claims-content">
      <div v-if="items.length > 0" class="claims-grid">
        <article
          v-for="item in items"
          :key="item.id"
          class="claim-card saas-card saas-card-hover"
        >
          <!-- 顶部：物品编号 + 状态胶囊 -->
          <div class="card-top">
            <span class="item-id tabular-nums">#{{ item.id }}</span>
            <span :class="['saas-pill', getStatusPillClass(item.audit_status)]">
              {{ getStatusText(item.audit_status) }}
            </span>
          </div>

          <!-- 中部：56x56 缩略图 + 信息与描述 -->
          <div class="card-middle">
            <div class="thumb-wrap">
              <el-image
                v-if="hasValidPicture(item.picture)"
                :src="item.picture"
                :preview-src-list="[item.picture]"
                fit="cover"
                lazy
                loading="lazy"
                preview-teleported
                hide-on-click-modal
                class="thumb-img"
              >
                <template #error>
                  <div class="thumb-placeholder">
                    <ImageIcon :size="20" :stroke-width="1.5" />
                  </div>
                </template>
              </el-image>
              <div v-else class="thumb-placeholder">
                <ImageIcon :size="20" :stroke-width="1.5" />
              </div>
            </div>

            <div class="card-info">
              <div class="title-line">
                <h3 class="item-name" :title="item.title">{{ item.title || '未命名物品' }}</h3>
                <span :class="['saas-pill type-pill', item.type === 'lost' ? 'rose' : 'green']">
                  {{ getItemTypeText(item.type) }}
                </span>
              </div>

              <div class="meta-line">
                <span class="meta-item">
                  <User :size="13" :stroke-width="1.75" />
                  <span>{{ item.username || '未知用户' }}</span>
                </span>
                <span v-if="item.location" class="meta-item">
                  <MapPin :size="13" :stroke-width="1.75" />
                  <span class="meta-loc" :title="item.location">{{ item.location }}</span>
                </span>
              </div>

              <p class="item-desc" :title="item.description">
                {{ item.description || '暂无详细描述' }}
              </p>
            </div>
          </div>

          <!-- 底部：提交时间 + 审核操作或处理结果 -->
          <div class="card-footer">
            <span class="submit-time tabular-nums">
              <Clock :size="13" :stroke-width="1.75" />
              <span>{{ formatDateTime(item.created_at) }}</span>
            </span>

            <div v-if="item.audit_status === 0" class="card-actions">
              <button
                type="button"
                class="btn-audit reject"
                @click="rejectClaim(item.id)"
              >
                <X :size="14" :stroke-width="2" />
                <span>拒绝</span>
              </button>
              <button
                type="button"
                class="btn-audit approve"
                @click="approveClaim(item.id)"
              >
                <Check :size="14" :stroke-width="2" />
                <span>通过</span>
              </button>
            </div>

            <div v-else class="audit-result">
              <template v-if="item.audit_status === 1">
                <CheckCircle2 :size="14" :stroke-width="1.75" class="result-icon approved" />
                <span class="result-text approved">已通过</span>
              </template>
              <template v-else>
                <XCircle :size="14" :stroke-width="1.75" class="result-icon rejected" />
                <span class="result-text rejected">已拒绝</span>
              </template>
              <span v-if="item.updated_at || item.audit_time" class="result-time tabular-nums">
                · {{ formatDateTime(item.audit_time || item.updated_at) }}
              </span>
            </div>
          </div>
        </article>
      </div>

      <!-- 空状态 -->
      <div v-else-if="!loading" class="empty-state saas-card">
        <Inbox :size="36" :stroke-width="1.5" />
        <div class="empty-text">
          暂无{{ activeTab === 'pending' ? '待审核' : activeTab === 'approved' ? '已通过' : '未通过' }}的认领请求
        </div>
      </div>
    </div>

    <!-- 分页组件（仅多页时渲染，透明悬浮并整体右对齐） -->
    <div v-if="total > pageSize" class="saas-pagination is-floating claims-pagination">
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :page-sizes="[10, 20, 50]"
        layout="total, sizes, prev, pager, next"
        :total="total"
        @current-change="handlePageChange"
        @size-change="handleSizeChange"
      />
    </div>
  </div>
</template>

<style scoped lang="scss">
.claims-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.claims-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}

.refresh-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 34px;
  padding: 0 12px;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
  background: #ffffff;
  color: #475569;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover:not(:disabled) {
    border-color: #cbd5e1;
    background: #f8fafc;
    color: #2563eb;
  }

  &:disabled {
    opacity: 0.65;
    cursor: not-allowed;
  }

  .spinning {
    animation: claim-spin 0.8s linear infinite;
  }
}

@keyframes claim-spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

/* 现代分段控制器 */
.segmented-control {
  display: inline-flex;
  align-items: center;
  padding: 4px;
  border-radius: 10px;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
  gap: 4px;
}

.segment-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 14px;
  border: none;
  border-radius: 7px;
  background: transparent;
  color: #64748b;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;

  &:hover:not(.active) {
    color: #0f172a;
  }

  &.active {
    background: #ffffff;
    color: #0f172a;
    font-weight: 600;
    box-shadow: 0 1px 3px rgba(15, 23, 42, 0.08);
  }

  .segment-badge {
    min-width: 19px;
    height: 19px;
    padding: 0 6px;
    border-radius: 999px;
    background: #ef4444;
    color: #ffffff;
    font-size: 11px;
    font-weight: 600;
    line-height: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
}

.claims-content {
  min-height: 220px;
}

/* 2 列紧凑网格 */
.claims-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.claim-card {
  display: flex;
  flex-direction: column;
  padding: 16px 18px 14px;
  min-width: 0;
}

.card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;

  .item-id {
    font-size: 13px;
    font-weight: 600;
    color: #94a3b8;
  }
}

.card-middle {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  flex: 1;
  min-width: 0;
  margin-bottom: 14px;
}

.thumb-wrap {
  width: 56px;
  height: 56px;
  border-radius: 10px;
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
    color: #94a3b8;
    background: #f8fafc;
  }
}

.card-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.title-line {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;

  .item-name {
    margin: 0;
    font-size: 15px;
    font-weight: 600;
    color: #0f172a;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .type-pill {
    flex-shrink: 0;
    padding: 2px 8px;
    font-size: 11px;
  }
}

.meta-line {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  font-size: 12px;
  color: #64748b;

  .meta-item {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
  }

  .meta-loc {
    max-width: 180px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.item-desc {
  margin: 2px 0 0;
  font-size: 13px;
  color: #475569;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
}

.card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 12px;
  border-top: 1px solid #f1f5f9;
}

.submit-time {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: #94a3b8;
  white-space: nowrap;
}

.card-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-audit {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 30px;
  padding: 0 12px;
  border-radius: 7px;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;

  &.approve {
    border: 1px solid #10b981;
    background: #10b981;
    color: #ffffff;

    &:hover {
      background: #059669;
      border-color: #059669;
    }
  }

  &.reject {
    border: 1px solid #fecaca;
    background: #fef2f2;
    color: #ef4444;

    &:hover {
      background: #fee2e2;
      border-color: #fca5a5;
      color: #dc2626;
    }
  }
}

.audit-result {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  font-weight: 500;

  .result-icon.approved,
  .result-text.approved {
    color: #059669;
  }

  .result-icon.rejected,
  .result-text.rejected {
    color: #dc2626;
  }

  .result-time {
    color: #94a3b8;
    font-weight: 400;
  }
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 56px 20px;
  color: #94a3b8;

  .empty-text {
    font-size: 14px;
  }
}

.claims-pagination {
  margin-top: 8px !important;
}

@media (max-width: 1024px) {
  .claims-grid {
    grid-template-columns: 1fr;
  }
}
</style>
