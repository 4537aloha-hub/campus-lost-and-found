<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Plus,
  Search,
  RotateCcw,
  Pin,
  PinOff,
  Eye,
  EyeOff,
  Pencil,
  Trash2,
  User,
  Clock,
  Megaphone
} from 'lucide-vue-next'
import dayjs from 'dayjs'

defineOptions({ name: 'AdminNotices' })
import {
  addAnnouncement,
  getAnnouncementList,
  updateAnnouncement,
  deleteAnnouncement,
  topAnnouncement,
  hideAnnouncement
} from '@/api/annoucement.js'

const MAX_CONTENT_LEN = 500

// 列表数据与加载态
const notices = ref([])
const loading = ref(true)
const submitting = ref(false)

// 筛选条件
const statusTab = ref('all') // all | published | hidden | topped
const searchKeyword = ref('')
const priorityFilter = ref('')

// 弹窗状态
const showAddModal = ref(false)
const showEditModal = ref(false)

// 表单数据
const newNotice = reactive({
  title: '',
  priority: 'normal',
  content: ''
})

const editNotice = reactive({
  id: '',
  title: '',
  priority: 'normal',
  content: '',
  status: 1,
  is_top: 0
})

// 分段筛选选项
const statusTabs = [
  { key: 'all', label: '全部' },
  { key: 'published', label: '已发布' },
  { key: 'hidden', label: '已隐藏' },
  { key: 'topped', label: '已置顶' }
]

// 3 档优先级选项
const priorityOptions = [
  { value: 'normal', label: '普通', tone: 'blue' },
  { value: 'important', label: '重要', tone: 'amber' },
  { value: 'urgent', label: '紧急', tone: 'rose' }
]

const priorityMap = {
  normal: '普通',
  important: '重要',
  urgent: '紧急'
}

const getPriorityTone = (priority) => {
  const map = {
    urgent: 'rose',
    important: 'amber',
    normal: 'blue'
  }
  return map[priority] || 'blue'
}

const getAccentClass = (notice) => {
  if (notice.status === 0) return 'accent-hidden'
  if (notice.priority === 'urgent') return 'accent-urgent'
  if (notice.priority === 'important') return 'accent-important'
  return 'accent-normal'
}

const formatTime = (notice) => {
  const raw = notice.createTime || notice.created_at || notice.create_time
  if (!raw) return '暂无时间'
  const parsed = dayjs(raw)
  return parsed.isValid() ? parsed.format('YYYY-MM-DD HH:mm') : String(raw)
}

// 各状态计数（轻量展示在分段器中）
const tabCounts = computed(() => ({
  all: notices.value.length,
  published: notices.value.filter((n) => n.status === 1).length,
  hidden: notices.value.filter((n) => n.status === 0).length,
  topped: notices.value.filter((n) => Number(n.is_top) === 1).length
}))

const hasActiveFilter = computed(() => {
  return Boolean(statusTab.value !== 'all' || searchKeyword.value.trim() || priorityFilter.value)
})

// 筛选并按置顶优先排序的公告列表
const filteredNotices = computed(() => {
  const kw = searchKeyword.value.trim().toLowerCase()
  return notices.value
    .filter((item) => {
      if (statusTab.value === 'published' && item.status !== 1) return false
      if (statusTab.value === 'hidden' && item.status !== 0) return false
      if (statusTab.value === 'topped' && Number(item.is_top) !== 1) return false

      if (priorityFilter.value && (item.priority || 'normal') !== priorityFilter.value) {
        return false
      }

      if (kw) {
        const title = String(item.title || '').toLowerCase()
        const content = String(item.content || '').toLowerCase()
        if (!title.includes(kw) && !content.includes(kw)) return false
      }

      return true
    })
    .sort((a, b) => Number(b.is_top || 0) - Number(a.is_top || 0))
})

const resetFilters = () => {
  statusTab.value = 'all'
  searchKeyword.value = ''
  priorityFilter.value = ''
}

// 加载公告列表
const loadNotices = async () => {
  loading.value = true
  try {
    const response = await getAnnouncementList()
    const rawList = response?.data?.list || []
    notices.value = rawList.map((item) => ({
      ...item,
      priority: item.priority || 'normal',
      priorityText: priorityMap[item.priority] || '普通',
      statusText: item.status === 1 ? '已发布' : '已隐藏',
      statusClass: item.status === 1 ? 'published' : 'hidden'
    }))
  } catch (error) {
    console.error('获取公告列表失败:', error)
  } finally {
    loading.value = false
  }
}

// 重置表单
const resetForm = (form) => {
  if ('id' in form) form.id = ''
  form.title = ''
  form.priority = 'normal'
  form.content = ''
  if ('status' in form) form.status = 1
  if ('is_top' in form) form.is_top = 0
}

// 打开新增弹窗
const openAddModal = () => {
  resetForm(newNotice)
  showAddModal.value = true
}

// 新增公告
const addNotice = async () => {
  if (!newNotice.title.trim()) {
    return ElMessage.warning('请输入公告标题')
  }
  if (!newNotice.content.trim()) {
    return ElMessage.warning('请输入公告内容')
  }

  submitting.value = true
  try {
    const response = await addAnnouncement({
      title: newNotice.title.trim(),
      priority: newNotice.priority,
      content: newNotice.content.trim()
    })
    if (response.status === 0) {
      ElMessage.success('公告发布成功')
      await loadNotices()
      showAddModal.value = false
      resetForm(newNotice)
    } else {
      ElMessage.error(response.message || '发布公告失败')
    }
  } catch (error) {
    if (!error?.isThrottled) console.error('新增公告失败:', error)
    if (!error?._toastShown) ElMessage.error(error?.message || '发布公告失败')
  } finally {
    submitting.value = false
  }
}

// 打开编辑公告弹窗
const openEditModal = (notice) => {
  editNotice.id = notice.id
  editNotice.title = notice.title || ''
  editNotice.priority = notice.priority || 'normal'
  editNotice.content = notice.content || ''
  editNotice.status = notice.status ?? 1
  editNotice.is_top = Number(notice.is_top) === 1 ? 1 : 0
  showEditModal.value = true
}

// 保存编辑
const saveEdit = async () => {
  if (!editNotice.title.trim()) {
    return ElMessage.warning('请输入公告标题')
  }
  if (!editNotice.content.trim()) {
    return ElMessage.warning('请输入公告内容')
  }

  submitting.value = true
  try {
    const response = await updateAnnouncement({
      id: editNotice.id,
      title: editNotice.title.trim(),
      priority: editNotice.priority,
      content: editNotice.content.trim(),
      status: editNotice.status,
      is_top: editNotice.is_top
    })
    if (response.status === 0) {
      ElMessage.success('公告修改成功')
      await loadNotices()
      showEditModal.value = false
      resetForm(editNotice)
    } else {
      ElMessage.error(response.message || '修改公告失败')
    }
  } catch (error) {
    if (!error?.isThrottled) console.error('修改公告失败:', error)
    if (!error?._toastShown) ElMessage.error(error?.message || '修改公告失败')
  } finally {
    submitting.value = false
  }
}

// 置顶 / 取消置顶公告
const topNotice = async (notice) => {
  const isTopped = Number(notice.is_top) === 1
  try {
    await ElMessageBox.confirm(
      isTopped ? '确定要取消置顶这条公告吗？' : '确定要置顶这条公告吗？',
      isTopped ? '取消置顶' : '置顶确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    const response = isTopped
      ? await updateAnnouncement({
          id: notice.id,
          title: notice.title,
          priority: notice.priority || 'normal',
          content: notice.content,
          status: notice.status ?? 1,
          is_top: 0
        })
      : await topAnnouncement(notice.id)

    if (response.status === 0) {
      ElMessage.success(isTopped ? '已取消置顶' : '公告已置顶')
      await loadNotices()
    } else {
      ElMessage.error(response.message || '操作失败')
    }
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') {
      console.error('置顶操作失败:', error)
    }
  }
}

// 隐藏 / 发布公告
const toggleNotice = async (notice) => {
  const isPublished = notice.status === 1
  try {
    await ElMessageBox.confirm(
      `确定要${isPublished ? '隐藏' : '重新发布'}这条公告吗？`,
      '状态切换确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    const response = isPublished
      ? await hideAnnouncement(notice.id)
      : await updateAnnouncement({
          id: notice.id,
          title: notice.title,
          priority: notice.priority || 'normal',
          content: notice.content,
          status: 1,
          is_top: Number(notice.is_top) === 1 ? 1 : 0
        })

    if (response.status === 0) {
      ElMessage.success(isPublished ? '公告已隐藏' : '公告已发布')
      await loadNotices()
    } else {
      ElMessage.error(response.message || '操作失败')
    }
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') {
      console.error('切换公告状态失败:', error)
    }
  }
}

// 删除公告
const deleteNotice = async (id) => {
  try {
    await ElMessageBox.confirm('确定要删除这条公告吗？删除后将不再展示。', '删除确认', {
      confirmButtonText: '确定删除',
      cancelButtonText: '取消',
      type: 'warning'
    })
    const response = await deleteAnnouncement(id)
    if (response.status === 0) {
      ElMessage.success('公告删除成功')
      await loadNotices()
    } else {
      ElMessage.error(response.message || '删除失败')
    }
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') {
      console.error('删除公告失败:', error)
    }
  }
}

onMounted(() => {
  loadNotices()
})
</script>

<template>
  <div class="notices-page">
    <!-- 首行单行紧凑工具栏：分段状态筛选 + 搜索/优先级 + 发布公告 -->
    <div class="saas-toolbar notice-toolbar">
      <div class="toolbar-left">
        <div class="segmented-control" role="tablist" aria-label="公告状态筛选">
          <button
            v-for="tab in statusTabs"
            :key="tab.key"
            type="button"
            role="tab"
            :aria-selected="statusTab === tab.key"
            :class="['segment-btn', { active: statusTab === tab.key }]"
            @click="statusTab = tab.key"
          >
            <span>{{ tab.label }}</span>
            <span class="segment-count tabular-nums">{{ tabCounts[tab.key] }}</span>
          </button>
        </div>

        <el-input
          v-model="searchKeyword"
          placeholder="搜索公告标题或内容..."
          clearable
          class="notice-search"
        >
          <template #prefix>
            <Search :size="15" :stroke-width="1.75" class="input-icon" />
          </template>
        </el-input>

        <el-select
          v-model="priorityFilter"
          placeholder="优先级"
          clearable
          class="priority-select"
        >
          <el-option label="紧急" value="urgent" />
          <el-option label="重要" value="important" />
          <el-option label="普通" value="normal" />
        </el-select>

        <button
          v-if="hasActiveFilter"
          type="button"
          class="ghost-action-btn neutral"
          @click="resetFilters"
        >
          <RotateCcw :size="14" :stroke-width="1.75" />
          <span>重置</span>
        </button>
      </div>

      <el-button type="primary" class="primary-icon-btn publish-btn" @click="openAddModal">
        <Plus :size="16" :stroke-width="2" />
        <span>发布公告</span>
      </el-button>
    </div>

    <!-- 公告单列卡片列表 -->
    <div v-loading="loading" class="notice-list-wrap">
      <div v-if="filteredNotices.length > 0" class="notice-list">
        <article
          v-for="notice in filteredNotices"
          :key="notice.id"
          :class="['notice-card saas-card', getAccentClass(notice)]"
        >
          <!-- 顶部行：优先级 + 置顶标签 + 标题 + 状态胶囊 -->
          <div class="notice-top">
            <div class="notice-title-row">
              <span :class="['saas-pill priority-pill', getPriorityTone(notice.priority)]">
                {{ notice.priorityText }}
              </span>
              <span v-if="Number(notice.is_top) === 1" class="saas-pill amber top-pill">
                <Pin :size="11" :stroke-width="2" />
                <span>置顶</span>
              </span>
              <h3 class="notice-title" :title="notice.title">{{ notice.title }}</h3>
            </div>

            <span
              :class="[
                'status-pill-badge',
                notice.status === 1 ? 'published' : 'hidden'
              ]"
            >
              <span class="dot"></span>
              <span>{{ notice.statusText }}</span>
            </span>
          </div>

          <!-- 中部：正文两行预览 -->
          <p class="notice-content">{{ notice.content }}</p>

          <!-- 底部操作栏 -->
          <div class="notice-footer">
            <div class="notice-meta">
              <span class="meta-item">
                <User :size="13" :stroke-width="1.75" />
                <span>{{ notice.author || '管理员' }}</span>
              </span>
              <span class="meta-sep">·</span>
              <span class="meta-item tabular-nums">
                <Clock :size="13" :stroke-width="1.75" />
                <span>{{ formatTime(notice) }}</span>
              </span>
            </div>

            <div class="notice-actions">
              <button
                type="button"
                class="ghost-action-btn amber-hover"
                @click="topNotice(notice)"
              >
                <PinOff v-if="Number(notice.is_top) === 1" :size="14" :stroke-width="1.75" />
                <Pin v-else :size="14" :stroke-width="1.75" />
                <span>{{ Number(notice.is_top) === 1 ? '取消置顶' : '置顶' }}</span>
              </button>

              <button
                type="button"
                :class="[
                  'ghost-action-btn',
                  notice.status === 1 ? 'neutral' : 'success'
                ]"
                @click="toggleNotice(notice)"
              >
                <EyeOff v-if="notice.status === 1" :size="14" :stroke-width="1.75" />
                <Eye v-else :size="14" :stroke-width="1.75" />
                <span>{{ notice.status === 1 ? '隐藏' : '发布' }}</span>
              </button>

              <button
                type="button"
                class="ghost-action-btn primary"
                @click="openEditModal(notice)"
              >
                <Pencil :size="14" :stroke-width="1.75" />
                <span>编辑</span>
              </button>

              <button
                type="button"
                class="ghost-action-btn danger"
                @click="deleteNotice(notice.id)"
              >
                <Trash2 :size="14" :stroke-width="1.75" />
                <span>删除</span>
              </button>
            </div>
          </div>
        </article>
      </div>

      <!-- 空状态 -->
      <div v-else-if="!loading" class="empty-card saas-card">
        <Megaphone :size="36" :stroke-width="1.5" />
        <p>{{ hasActiveFilter ? '没有符合筛选条件的公告' : '暂无公告，点击右上角「发布公告」创建第一条通知' }}</p>
      </div>
    </div>

    <!-- 发布公告弹窗 -->
    <el-dialog
      v-model="showAddModal"
      title="发布公告"
      width="520px"
      class="admin-saas-dialog notice-dialog"
      :close-on-click-modal="false"
      destroy-on-close
    >
      <el-form label-position="top" class="notice-form" @submit.prevent="addNotice">
        <el-form-item label="公告标题" required>
          <el-input
            v-model="newNotice.title"
            placeholder="请输入清晰简洁的公告标题"
            maxlength="80"
          />
        </el-form-item>

        <el-form-item label="优先级">
          <div class="priority-segmented">
            <button
              v-for="opt in priorityOptions"
              :key="opt.value"
              type="button"
              :class="[
                'priority-option',
                opt.tone,
                { active: newNotice.priority === opt.value }
              ]"
              @click="newNotice.priority = opt.value"
            >
              <span class="opt-dot"></span>
              <span>{{ opt.label }}</span>
            </button>
          </div>
        </el-form-item>

        <el-form-item label="公告内容" required>
          <div class="textarea-wrapper">
            <el-input
              v-model="newNotice.content"
              type="textarea"
              :rows="5"
              :maxlength="MAX_CONTENT_LEN"
              placeholder="请输入公告正文内容..."
              resize="none"
            />
            <span class="char-counter tabular-nums">
              {{ newNotice.content.length }} / {{ MAX_CONTENT_LEN }}
            </span>
          </div>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="showAddModal = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="addNotice">
          发布公告
        </el-button>
      </template>
    </el-dialog>

    <!-- 编辑公告弹窗 -->
    <el-dialog
      v-model="showEditModal"
      title="编辑公告"
      width="520px"
      class="admin-saas-dialog notice-dialog"
      :close-on-click-modal="false"
      destroy-on-close
    >
      <el-form label-position="top" class="notice-form" @submit.prevent="saveEdit">
        <el-form-item label="公告标题" required>
          <el-input
            v-model="editNotice.title"
            placeholder="请输入公告标题"
            maxlength="80"
          />
        </el-form-item>

        <el-form-item label="优先级">
          <div class="priority-segmented">
            <button
              v-for="opt in priorityOptions"
              :key="opt.value"
              type="button"
              :class="[
                'priority-option',
                opt.tone,
                { active: editNotice.priority === opt.value }
              ]"
              @click="editNotice.priority = opt.value"
            >
              <span class="opt-dot"></span>
              <span>{{ opt.label }}</span>
            </button>
          </div>
        </el-form-item>

        <el-form-item label="公告内容" required>
          <div class="textarea-wrapper">
            <el-input
              v-model="editNotice.content"
              type="textarea"
              :rows="5"
              :maxlength="MAX_CONTENT_LEN"
              placeholder="请输入公告正文内容..."
              resize="none"
            />
            <span class="char-counter tabular-nums">
              {{ editNotice.content.length }} / {{ MAX_CONTENT_LEN }}
            </span>
          </div>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="showEditModal = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="saveEdit">
          保存修改
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped lang="scss">
.notices-page {
  display: flex;
  flex-direction: column;
}

.primary-icon-btn {
  :deep(> span) {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
}

/* 顶部筛选工具栏 */
.notice-toolbar {
  padding: 12px 16px;
  gap: 12px;
}

.segmented-control {
  display: inline-flex;
  align-items: center;
  padding: 4px;
  border-radius: 10px;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
  gap: 4px;
  flex-shrink: 0;
}

.segment-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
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

    .segment-count {
      background: #eff6ff;
      color: #2563eb;
    }
  }

  .segment-count {
    font-size: 11px;
    padding: 1px 6px;
    border-radius: 999px;
    background: rgba(148, 163, 184, 0.16);
    color: #64748b;
    font-weight: 600;
    transition: all 0.2s ease;
  }
}

.toolbar-left {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  flex: 1;
  min-width: 0;
}

.notice-search {
  width: 210px;
}

.priority-select {
  width: 112px;
}

.publish-btn {
  flex-shrink: 0;
}

.input-icon {
  color: #94a3b8;
}

/* 公告卡片列表 */
.notice-list-wrap {
  min-height: 200px;
}

.notice-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.notice-card {
  position: relative;
  padding: 18px 20px 14px 21px;
  overflow: hidden;
  border-left-width: 3px;
  transition: all 0.2s ease;

  &:hover {
    border-color: #cbd5e1;
    box-shadow: 0 6px 16px -4px rgba(15, 23, 42, 0.07), 0 2px 6px -1px rgba(15, 23, 42, 0.03);
    transform: translateY(-1px);
  }

  &.accent-urgent {
    border-left-color: #ef4444;
    &:hover {
      border-left-color: #ef4444;
    }
  }

  &.accent-important {
    border-left-color: #f59e0b;
    &:hover {
      border-left-color: #f59e0b;
    }
  }

  &.accent-normal {
    border-left-color: #2563eb;
    &:hover {
      border-left-color: #2563eb;
    }
  }

  &.accent-hidden {
    border-left-color: #cbd5e1;
    &:hover {
      border-left-color: #94a3b8;
    }
  }
}

.notice-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 10px;
}

.notice-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1;

  .priority-pill,
  .top-pill {
    flex-shrink: 0;
    padding: 2px 8px;
    font-size: 11px;
  }

  .notice-title {
    margin: 0;
    font-size: 15px;
    font-weight: 600;
    color: #0f172a;
    line-height: 1.4;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.status-pill-badge {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;

  .dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
  }

  &.published {
    background: #ecfdf5;
    color: #059669;

    .dot {
      background: #10b981;
    }
  }

  &.hidden {
    background: #f1f5f9;
    color: #64748b;

    .dot {
      background: #94a3b8;
    }
  }
}

.notice-content {
  margin: 0 0 14px;
  font-size: 14px;
  color: #475569;
  line-height: 1.65;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
}

.notice-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding-top: 12px;
  border-top: 1px solid #f1f5f9;
}

.notice-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #94a3b8;

  .meta-item {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }

  .meta-sep {
    color: #cbd5e1;
  }
}

.notice-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}

.amber-hover {
  color: #64748b;

  &:hover {
    background: #fffbeb;
    color: #d97706;
  }
}

.empty-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 56px 20px;
  color: #94a3b8;

  p {
    margin: 0;
    font-size: 14px;
  }
}

/* 弹窗内部表单样式 */
.notice-form {
  :deep(.el-form-item) {
    margin-bottom: 18px;

    &:last-child {
      margin-bottom: 4px;
    }
  }

  :deep(.el-form-item__label) {
    font-size: 13px;
    font-weight: 600;
    color: #334155;
    padding-bottom: 6px;
  }

  :deep(.el-textarea__inner) {
    border-radius: 10px;
    border: 1px solid #e2e8f0;
    box-shadow: none;
    padding: 10px 14px 28px;
    font-size: 14px;
    line-height: 1.6;
    color: #0f172a;
    transition: all 0.2s ease;

    &:hover {
      border-color: #cbd5e1;
    }

    &:focus {
      border-color: #2563eb;
      box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
    }
  }
}

.priority-segmented {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  width: 100%;
}

.priority-option {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 38px;
  border-radius: 9px;
  border: 1px solid #e2e8f0;
  background: #ffffff;
  color: #475569;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;

  .opt-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
  }

  &.blue .opt-dot {
    background: #2563eb;
  }

  &.amber .opt-dot {
    background: #f59e0b;
  }

  &.rose .opt-dot {
    background: #ef4444;
  }

  &:hover:not(.active) {
    background: #f8fafc;
    border-color: #cbd5e1;
  }

  &.active.blue {
    background: #eff6ff;
    border-color: #2563eb;
    color: #2563eb;
    font-weight: 600;
  }

  &.active.amber {
    background: #fffbeb;
    border-color: #f59e0b;
    color: #d97706;
    font-weight: 600;
  }

  &.active.rose {
    background: #fef2f2;
    border-color: #ef4444;
    color: #dc2626;
    font-weight: 600;
  }
}

.textarea-wrapper {
  position: relative;
  width: 100%;

  .char-counter {
    position: absolute;
    right: 12px;
    bottom: 8px;
    font-size: 12px;
    color: #94a3b8;
    pointer-events: none;
    background: rgba(255, 255, 255, 0.9);
    padding: 0 4px;
    border-radius: 4px;
  }
}

@media (max-width: 1080px) {
  .notice-toolbar {
    flex-direction: column;
    align-items: stretch;
  }

  .toolbar-left {
    width: 100%;
  }

  .segmented-control {
    overflow-x: auto;
  }

  .notice-search {
    flex: 1;
    min-width: 160px;
  }

  .publish-btn {
    align-self: flex-end;
  }
}
</style>
