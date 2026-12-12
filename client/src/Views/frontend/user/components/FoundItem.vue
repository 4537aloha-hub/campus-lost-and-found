<script setup>
import { onMounted, ref, inject, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Delete, Edit, Plus, View } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import PageContainer from '@/Views/components/PageContainer.vue'
import PublishItem from '@/Views/frontend/user/components/PublishItems.vue'
import Pagination from '@/Views/components/Pagination.vue'
import AppImage from '@/Views/components/AppImage.vue'
import { useUserStore } from '@/stores/modules/userstore'
import { deleteItem, getItemListByUserIdFound } from '@/api/user'
import timeFormat from '@/utils/deteFormat.js'

const router = useRouter()
const userStore = useUserStore()
const publishRefreshTick = inject('publishRefreshTick', null)

const itemList = ref([])
const loading = ref(false)
const dialogRef = ref(null)
const total = ref(0)

const params = ref({
  pageNum: 1,
  pageSize: 10
})

const getFoundItemList = async () => {
  if (!userStore.token) return
  loading.value = true
  try {
    const res = await getItemListByUserIdFound(params.value)
    itemList.value = res?.data?.list || []
    total.value = Number(res?.data?.total || 0)
  } catch (err) {
    ElMessage.error(err?.message || '获取发布列表失败')
  } finally {
    loading.value = false
  }
}

const onPageChange = (pageNum) => {
  params.value.pageNum = pageNum
  getFoundItemList()
}

const handlePublish = () => {
  if (!userStore.token) {
    ElMessage.warning('请先登录')
    return
  }
  dialogRef.value?.open({ defaultType: 'found' })
}

const handleEdit = (row) => {
  if (!userStore.token) {
    ElMessage.warning('请先登录')
    return
  }
  dialogRef.value?.open(row)
}

const handleDelete = async (row) => {
  if (!userStore.token) {
    ElMessage.warning('请先登录')
    return
  }
  try {
    await ElMessageBox.confirm(`确认删除招领物品「${row.title}」吗？删除后无法恢复。`, '删除确认', {
      confirmButtonText: '确认删除',
      cancelButtonText: '取消',
      type: 'warning'
    })
    const res = await deleteItem(row.id)
    if (res.status !== 0) {
      ElMessage.error(res.message || '删除失败')
      return
    }
    ElMessage.success('删除成功')
    getFoundItemList()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error?.message || '删除失败')
    }
  }
}

const isClaimed = (status) => status === 'claimed' || status === 0

const getAuditMeta = (auditStatus) => {
  if (auditStatus === 1) return { text: '已通过', type: 'success' }
  if (auditStatus === 2) return { text: '未通过', type: 'danger' }
  return { text: '审核中', type: 'warning' }
}

if (publishRefreshTick) {
  watch(publishRefreshTick, () => {
    getFoundItemList()
  })
}

onMounted(() => {
  getFoundItemList()
})
</script>

<template>
  <PageContainer title="我发布的招领">
    <template #button>
      <el-button type="primary" round :icon="Plus" @click="handlePublish">
        发布招领
      </el-button>
    </template>

    <template #table>
      <div v-if="!userStore.token" class="empty-wrap">
        <el-empty description="请先登录后查看发布记录">
          <el-button type="primary" round @click="router.push('/login')">前往登录</el-button>
        </el-empty>
      </div>

      <div v-else v-loading="loading">
        <div v-if="!loading && itemList.length === 0" class="empty-wrap">
          <el-empty description="你还没有发布过失物招领信息" :image-size="100">
            <el-button type="primary" round :icon="Plus" @click="handlePublish">
              立即发布一条招领
            </el-button>
          </el-empty>
        </div>

        <template v-else>
          <el-table :data="itemList" style="width: 100%">
            <el-table-column label="物品" min-width="230">
              <template #default="{ row }">
                <div class="item-cell">
                  <div class="thumb-box">
                    <AppImage :src="row.picture" compact preview radius="8px" />
                  </div>
                  <div class="item-meta">
                    <div class="item-title" :title="row.title">{{ row.title }}</div>
                    <div class="item-desc" :title="row.description">
                      {{ row.description || '暂无描述' }}
                    </div>
                  </div>
                </div>
              </template>
            </el-table-column>

            <el-table-column label="认领状态" width="110" align="center">
              <template #default="{ row }">
                <el-tag
                  :type="isClaimed(row.status) ? 'info' : 'success'"
                  effect="light"
                  round
                  size="small"
                >
                  {{ isClaimed(row.status) ? '已认领' : '待认领' }}
                </el-tag>
              </template>
            </el-table-column>

            <el-table-column label="审核状态" width="110" align="center">
              <template #default="{ row }">
                <el-tag
                  :type="getAuditMeta(row.audit_status).type"
                  effect="light"
                  round
                  size="small"
                >
                  {{ getAuditMeta(row.audit_status).text }}
                </el-tag>
              </template>
            </el-table-column>

            <el-table-column label="发布时间" width="155">
              <template #default="{ row }">
                <span class="time-text">{{ timeFormat(row.created_at) }}</span>
              </template>
            </el-table-column>

            <el-table-column label="操作" width="145" align="right">
              <template #default="{ row }">
                <el-tooltip content="查看详情" placement="top">
                  <el-button
                    :icon="View"
                    circle
                    plain
                    size="small"
                    @click="router.push(`/detail/${row.type || 'found'}/${row.id}`)"
                  />
                </el-tooltip>
                <el-tooltip content="编辑信息" placement="top">
                  <el-button
                    :icon="Edit"
                    circle
                    plain
                    type="primary"
                    size="small"
                    @click="handleEdit(row)"
                  />
                </el-tooltip>
                <el-tooltip content="删除" placement="top">
                  <el-button
                    :icon="Delete"
                    circle
                    plain
                    type="danger"
                    size="small"
                    @click="handleDelete(row)"
                  />
                </el-tooltip>
              </template>
            </el-table-column>
          </el-table>

          <Pagination
            :total="total"
            :params="params"
            @page-change="onPageChange"
          />
        </template>
      </div>
    </template>
  </PageContainer>

  <PublishItem ref="dialogRef" @success="getFoundItemList" />
</template>

<style scoped lang="scss">
.empty-wrap {
  padding: 40px 0;
}

.item-cell {
  display: flex;
  align-items: center;
  gap: 12px;

  .thumb-box {
    width: 52px;
    height: 52px;
    flex-shrink: 0;
    border-radius: 8px;
    overflow: hidden;
    border: 1px solid #f1f5f9;
  }

  .item-meta {
    min-width: 0;
    flex: 1;

    .item-title {
      font-size: 14px;
      font-weight: 600;
      color: #0f172a;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .item-desc {
      margin-top: 3px;
      font-size: 12px;
      color: #94a3b8;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }
}

.time-text {
  font-size: 13px;
  color: #64748b;
  font-variant-numeric: tabular-nums;
}
</style>
