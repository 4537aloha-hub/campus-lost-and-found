<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  ArrowLeft,
  Location,
  Clock,
  Phone,
  View,
  Hide,
  CopyDocument,
  ChatDotRound,
  CircleCheck,
  WarningFilled
} from '@element-plus/icons-vue'
import { createSession } from '@/api/chat'
import { applyClaim } from '@/api/user'
import { useUserStore } from '@/stores/modules/userstore'
import timeFormat from '@/utils/deteFormat'
import AppImage from '@/Views/components/AppImage.vue'

const props = defineProps({
  item: {
    type: Object,
    required: true
  }
})

const router = useRouter()
const userStore = useUserStore()

const showFullContact = ref(false)
const claiming = ref(false)
const creatingChat = ref(false)

const isFound = computed(() => props.item.type === 'found')
const isClaimed = computed(() => props.item.status === 'claimed' || props.item.status === 0)
const isOwnItem = computed(() => props.item.user_id === userStore.userInfo?.id)

const typeText = computed(() => (isFound.value ? '失物招领' : '物品遗失'))
const statusText = computed(() => (isClaimed.value ? '已认领' : '待认领'))
const locationLabel = computed(() => (isFound.value ? '拾获地点' : '丢失地点'))
const timeLabel = computed(() => (isFound.value ? '发布/拾获时间' : '发布/丢失时间'))
const displayTime = computed(() => props.item.date || timeFormat(props.item.created_at))

// 联系方式脱敏处理
const maskedContact = computed(() => {
  const raw = (props.item.contact || '').trim()
  if (!raw) return '未提供联系方式'
  if (raw.length <= 4) {
    return `${raw[0]}***`
  }
  if (/^\d{11}$/.test(raw)) {
    return `${raw.slice(0, 3)}****${raw.slice(7)}`
  }
  const head = raw.slice(0, 2)
  const tail = raw.slice(-2)
  return `${head}****${tail}`
})

const displayContact = computed(() => {
  if (!props.item.contact) return '未提供联系方式'
  return showFullContact.value ? props.item.contact : maskedContact.value
})

const toggleContact = () => {
  if (!userStore.token && !showFullContact.value) {
    ElMessage.warning('请先登录后再查看完整联系方式')
    router.push({ path: '/login', query: { redirect: router.currentRoute.value.fullPath } })
    return
  }
  showFullContact.value = !showFullContact.value
}

const copyContact = async () => {
  if (!props.item.contact) return
  try {
    await navigator.clipboard.writeText(props.item.contact)
    ElMessage.success('联系方式已复制到剪贴板')
  } catch {
    ElMessage.info('请手动复制联系方式')
  }
}

const ensureCanOperate = () => {
  if (!userStore.token) {
    ElMessage.warning('请先登录后再进行操作')
    router.push({ path: '/login', query: { redirect: router.currentRoute.value.fullPath } })
    return false
  }
  if (isOwnItem.value) {
    ElMessage.warning('不能对自己发布的物品执行此操作')
    return false
  }
  return true
}

// 在线发起会话
const handleSession = async () => {
  if (!ensureCanOperate()) return
  creatingChat.value = true
  try {
    const res = await createSession({
      item_id: props.item.id,
      target_user_id: props.item.user_id
    })
    if (res.status === 0) {
      router.push({
        name: 'chatpage',
        query: { session_id: res.session_id }
      })
    }
  } catch (err) {
    ElMessage.error(err?.message || '发起会话失败，请稍后重试')
  } finally {
    creatingChat.value = false
  }
}

// 我要认领（招领物品发起认领申请）
const handleApplyClaim = async () => {
  if (!ensureCanOperate()) return
  if (isClaimed.value) {
    ElMessage.info('该物品已被认领')
    return
  }
  try {
    await ElMessageBox.confirm(
      '提交认领申请后，发布者将在个人中心审核您的申请。建议先通过在线会话核对物品细节。确认提交吗？',
      '确认发起认领',
      {
        confirmButtonText: '确认提交',
        cancelButtonText: '先去沟通',
        type: 'info'
      }
    )
    claiming.value = true
    await applyClaim(props.item.id)
    ElMessage.success('认领申请已发送，请等待对方确认')
  } catch (err) {
    if (err === 'cancel') {
      handleSession()
      return
    }
    if (err instanceof Error) {
      ElMessage.error(err.message || '认领申请提交失败')
    }
  } finally {
    claiming.value = false
  }
}

const handlePrimaryAction = () => {
  if (isFound.value) {
    handleApplyClaim()
  } else {
    handleSession()
  }
}

const goBack = () => {
  if (window.history.length > 1) {
    router.back()
  } else {
    router.push(isFound.value ? '/publish' : '/lost')
  }
}
</script>

<template>
  <div class="detail-page">
    <div class="detail-container">
      <!-- 顶部返回条 -->
      <div class="detail-nav">
        <button type="button" class="back-btn" @click="goBack">
          <el-icon><ArrowLeft /></el-icon>
          <span>返回列表</span>
        </button>
        <span class="nav-sep">/</span>
        <span class="nav-current">{{ typeText }}详情</span>
      </div>

      <!-- 主双栏卡片 -->
      <div class="detail-card campus-card">
        <!-- 左侧大图展示 -->
        <div class="media-col">
          <div class="media-frame">
            <AppImage
              :src="item.picture"
              :alt="item.title"
              fit="contain"
              preview
              empty-text="发布者暂未上传物品照片"
              radius="10px"
            />
          </div>
          <p v-if="item.picture" class="preview-tip">点击图片可查看大图细节</p>
        </div>

        <!-- 右侧详情信息 -->
        <div class="info-col">
          <!-- 标签与标题 -->
          <div class="badge-row">
            <el-tag
              :type="isFound ? 'primary' : 'warning'"
              effect="dark"
              round
              class="type-badge"
            >
              {{ typeText }}
            </el-tag>
            <el-tag
              :type="isClaimed ? 'info' : 'success'"
              effect="light"
              round
            >
              {{ statusText }}
            </el-tag>
            <el-tag v-if="isOwnItem" type="info" effect="plain" round>
              我发布的
            </el-tag>
          </div>

          <h1 class="item-title">{{ item.title || '未命名物品' }}</h1>

          <!-- 浅灰信息汇总框 -->
          <div class="meta-box">
            <div class="meta-row">
              <span class="meta-label">
                <el-icon><Location /></el-icon>
                {{ locationLabel }}
              </span>
              <span class="meta-value">{{ item.location || '校内区域（未指定具体位置）' }}</span>
            </div>

            <div class="meta-row">
              <span class="meta-label">
                <el-icon><Clock /></el-icon>
                {{ timeLabel }}
              </span>
              <span class="meta-value">{{ displayTime }}</span>
            </div>

            <div class="meta-row contact-row">
              <span class="meta-label">
                <el-icon><Phone /></el-icon>
                联系方式
              </span>
              <div class="contact-value-wrap">
                <span class="contact-text">{{ displayContact }}</span>
                <template v-if="item.contact">
                  <el-button
                    link
                    type="primary"
                    size="small"
                    :icon="showFullContact ? Hide : View"
                    @click="toggleContact"
                  >
                    {{ showFullContact ? '隐藏号码' : '查看完整号码' }}
                  </el-button>
                  <el-button
                    v-if="showFullContact"
                    link
                    type="info"
                    size="small"
                    :icon="CopyDocument"
                    @click="copyContact"
                  >
                    复制
                  </el-button>
                </template>
              </div>
            </div>
          </div>

          <!-- 物品描述 -->
          <div class="desc-section">
            <h3 class="section-label">物品特征描述</h3>
            <p class="desc-text">
              {{ item.description || '发布者暂未补充更多文字描述，您可通过在线会话进一步核对物品细节。' }}
            </p>
          </div>

          <!-- 安全提示框 -->
          <div class="safety-box">
            <el-icon class="safety-icon"><WarningFilled /></el-icon>
            <div class="safety-content">
              <div class="safety-title">校园安全交接提示</div>
              <div class="safety-text">
                请务必在图书馆大厅、教学楼门厅、校园门卫室等公共场所当面核对物品特征并完成交接，切勿轻信任何预付酬金或转账要求。
              </div>
            </div>
          </div>

          <!-- 底部操作按钮区 -->
          <div class="action-bar">
            <el-button
              type="primary"
              size="large"
              round
              class="primary-action"
              :icon="isFound ? CircleCheck : ChatDotRound"
              :loading="isFound ? claiming : creatingChat"
              :disabled="isOwnItem || (isFound && isClaimed)"
              @click="handlePrimaryAction"
            >
              <template v-if="isOwnItem">本人发布的物品</template>
              <template v-else-if="isFound && isClaimed">该物品已被认领</template>
              <template v-else>{{ isFound ? '我要认领' : '联系失主' }}</template>
            </el-button>

            <el-button
              v-if="isFound"
              size="large"
              round
              plain
              type="primary"
              class="secondary-action"
              :icon="ChatDotRound"
              :loading="creatingChat"
              :disabled="isOwnItem"
              @click="handleSession"
            >
              在线发起会话
            </el-button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.detail-page {
  padding: 24px 24px 56px;
}

.detail-container {
  max-width: 1140px;
  margin: 0 auto;
}

.detail-nav {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
  font-size: 13.5px;
  color: #64748b;

  .back-btn {
    border: none;
    background: transparent;
    padding: 6px 10px;
    margin-left: -10px;
    border-radius: 8px;
    color: #334155;
    font-size: 13.5px;
    font-weight: 500;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    cursor: pointer;
    transition: all 0.2s ease;

    &:hover {
      background: #e2e8f0;
      color: #2563eb;
    }
  }

  .nav-sep {
    color: #cbd5e1;
  }

  .nav-current {
    color: #94a3b8;
  }
}

.detail-card {
  display: grid;
  grid-template-columns: 440px minmax(0, 1fr);
  gap: 36px;
  padding: 28px;
}

.media-col {
  display: flex;
  flex-direction: column;
  align-items: center;

  .media-frame {
    width: 100%;
    aspect-ratio: 1 / 1;
    border-radius: 12px;
    overflow: hidden;
    background: #f8fafc;
    border: 1px solid #f1f5f9;
  }

  .preview-tip {
    margin: 10px 0 0;
    font-size: 12px;
    color: #94a3b8;
  }
}

.info-col {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.badge-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.item-title {
  margin: 0 0 20px;
  font-size: 24px;
  font-weight: 700;
  color: #0f172a;
  line-height: 1.35;
  word-break: break-word;
}

.meta-box {
  background: #f8fafc;
  border: 1px solid #eef2f6;
  border-radius: 12px;
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-bottom: 22px;
}

.meta-row {
  display: flex;
  align-items: center;
  gap: 16px;
  font-size: 14px;

  .meta-label {
    width: 112px;
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: #64748b;
    font-weight: 500;
  }

  .meta-value {
    flex: 1;
    color: #1e293b;
    font-weight: 500;
    word-break: break-word;
  }
}

.contact-value-wrap {
  flex: 1;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;

  .contact-text {
    font-weight: 600;
    color: #0f172a;
    font-variant-numeric: tabular-nums;
    letter-spacing: 0.3px;
  }
}

.desc-section {
  margin-bottom: 22px;

  .section-label {
    margin: 0 0 8px;
    font-size: 14px;
    font-weight: 600;
    color: #334155;
  }

  .desc-text {
    margin: 0;
    font-size: 14.5px;
    line-height: 1.75;
    color: #475569;
    white-space: pre-wrap;
    word-break: break-word;
  }
}

.safety-box {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 16px;
  background: #fffbeb;
  border: 1px solid #fde68a;
  border-radius: 10px;
  margin-top: auto;
  margin-bottom: 22px;

  .safety-icon {
    color: #d97706;
    font-size: 18px;
    margin-top: 2px;
    flex-shrink: 0;
  }

  .safety-title {
    font-size: 13px;
    font-weight: 600;
    color: #92400e;
    margin-bottom: 2px;
  }

  .safety-text {
    font-size: 12.5px;
    line-height: 1.55;
    color: #b45309;
  }
}

.action-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;

  .primary-action {
    min-width: 168px;
    font-weight: 600;
    box-shadow: 0 6px 16px rgba(37, 99, 235, 0.24);
  }

  .secondary-action {
    min-width: 152px;
    font-weight: 500;
  }
}

@media (max-width: 960px) {
  .detail-card {
    grid-template-columns: 1fr;
    gap: 24px;
    padding: 20px;
  }

  .media-col .media-frame {
    max-width: 460px;
    aspect-ratio: 4 / 3;
  }
}

@media (max-width: 600px) {
  .detail-page {
    padding: 14px 14px 36px;
  }

  .meta-row {
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
  }

  .action-bar {
    .primary-action,
    .secondary-action {
      width: 100%;
    }
  }
}
</style>
