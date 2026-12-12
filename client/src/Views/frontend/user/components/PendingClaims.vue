<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Check, Close } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import PageContainer from '@/Views/components/PageContainer.vue'
import Pagination from '@/Views/components/Pagination.vue'
import AppImage from '@/Views/components/AppImage.vue'
import { getPendingClaims, approveClaim, rejectClaim } from '@/api/user.js'
import timeFormat from '@/utils/deteFormat.js'

const router = useRouter()
const claims = ref([])
const loading = ref(false)
const total = ref(0)

const params = ref({
  pageNum: 1,
  pageSize: 10
})

const fetchPendingClaims = async () => {
  loading.value = true
  try {
    const res = await getPendingClaims()
    claims.value = res?.data?.list || []
    total.value = Number(res?.data?.total || 0)
  } catch (err) {
    ElMessage.error(err?.message || '获取待处理认领失败')
  } finally {
    loading.value = false
  }
}

const onPageChange = (pageNum) => {
  params.value.pageNum = pageNum
  fetchPendingClaims()
}

const handleApprove = async (row) => {
  try {
    await ElMessageBox.confirm(
      `确认通过「${row.username}」对物品「${row.title}」的认领申请吗？通过后物品状态将标记为已认领。`,
      '确认通过认领',
      {
        confirmButtonText: '确认通过',
        cancelButtonText: '取消',
        type: 'success'
      }
    )
    await approveClaim(row.id)
    ElMessage.success('已通过该认领申请')
    fetchPendingClaims()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error?.message || '操作失败')
    }
  }
}

const handleReject = async (row) => {
  try {
    await ElMessageBox.confirm(
      `确认拒绝「${row.username}」对物品「${row.title}」的认领申请吗？`,
      '确认拒绝申请',
      {
        confirmButtonText: '确认拒绝',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    await rejectClaim(row.id)
    ElMessage.success('已拒绝该认领申请')
    fetchPendingClaims()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error?.message || '操作失败')
    }
  }
}

onMounted(() => {
  fetchPendingClaims()
})
</script>

<template>
  <PageContainer title="待处理认领申请">
    <template #table>
      <div v-loading="loading">
        <div v-if="!loading && claims.length === 0" class="empty-wrap">
          <el-empty description="暂无待处理的认领申请" :image-size="100">
            <el-button type="primary" plain round @click="router.push('/user/found')">
              查看我发布的招领
            </el-button>
          </el-empty>
        </div>

        <template v-else>
          <el-table :data="claims" style="width: 100%">
            <el-table-column label="物品信息" min-width="210">
              <template #default="{ row }">
                <div class="item-cell">
                  <div class="thumb-box">
                    <AppImage :src="row.picture" compact preview radius="8px" />
                  </div>
                  <span class="item-title">{{ row.title }}</span>
                </div>
              </template>
            </el-table-column>

            <el-table-column prop="username" label="申请人" width="130">
              <template #default="{ row }">
                <span class="applicant-name">{{ row.username || '未知用户' }}</span>
              </template>
            </el-table-column>

            <el-table-column label="状态" width="105" align="center">
              <template #default>
                <el-tag type="warning" effect="light" round size="small">待处理</el-tag>
              </template>
            </el-table-column>

            <el-table-column label="申请时间" width="155">
              <template #default="{ row }">
                <span class="time-text">{{ timeFormat(row.created_at) }}</span>
              </template>
            </el-table-column>

            <el-table-column label="审核操作" width="165" align="right">
              <template #default="{ row }">
                <el-button
                  type="success"
                  plain
                  round
                  size="small"
                  :icon="Check"
                  @click="handleApprove(row)"
                >
                  通过
                </el-button>
                <el-button
                  type="danger"
                  plain
                  round
                  size="small"
                  :icon="Close"
                  @click="handleReject(row)"
                >
                  拒绝
                </el-button>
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
    width: 50px;
    height: 50px;
    flex-shrink: 0;
    border-radius: 8px;
    overflow: hidden;
    border: 1px solid #f1f5f9;
  }

  .item-title {
    font-size: 14px;
    font-weight: 600;
    color: #0f172a;
  }
}

.applicant-name {
  font-weight: 500;
  color: #334155;
}

.time-text {
  font-size: 13px;
  color: #64748b;
  font-variant-numeric: tabular-nums;
}
</style>
