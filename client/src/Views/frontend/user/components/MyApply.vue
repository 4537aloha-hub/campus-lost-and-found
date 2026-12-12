<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import PageContainer from '@/Views/components/PageContainer.vue'
import Pagination from '@/Views/components/Pagination.vue'
import AppImage from '@/Views/components/AppImage.vue'
import { getMyClaims } from '@/api/user.js'
import timeFormat from '@/utils/deteFormat.js'

const router = useRouter()
const myClaims = ref([])
const loading = ref(false)
const total = ref(0)

const params = ref({
  pageNum: 1,
  pageSize: 10
})

const statusMetaMap = {
  pending: { text: '审核中', type: 'warning' },
  approved: { text: '已通过', type: 'success' },
  rejected: { text: '已拒绝', type: 'danger' },
  cancelled: { text: '已取消', type: 'info' }
}

const getStatusMeta = (status) => statusMetaMap[status] || { text: status || '未知', type: 'info' }

const fetchMyClaims = async () => {
  loading.value = true
  try {
    const res = await getMyClaims()
    myClaims.value = res?.data?.list || []
    total.value = Number(res?.data?.total || 0)
  } catch (err) {
    ElMessage.error(err?.message || '获取我的认领申请失败')
  } finally {
    loading.value = false
  }
}

const onPageChange = (pageNum) => {
  params.value.pageNum = pageNum
  fetchMyClaims()
}

onMounted(() => {
  fetchMyClaims()
})
</script>

<template>
  <PageContainer title="我的认领申请">
    <template #table>
      <div v-loading="loading">
        <div v-if="!loading && myClaims.length === 0" class="empty-wrap">
          <el-empty description="你还没有发起过任何认领申请" :image-size="100">
            <el-button type="primary" round @click="router.push('/publish')">
              去失物招领大厅逛逛
            </el-button>
          </el-empty>
        </div>

        <template v-else>
          <el-table :data="myClaims" style="width: 100%">
            <el-table-column label="物品信息" min-width="230">
              <template #default="{ row }">
                <div class="item-cell">
                  <div class="thumb-box">
                    <AppImage :src="row.picture" compact preview radius="8px" />
                  </div>
                  <div class="item-meta">
                    <div class="item-title">{{ row.title }}</div>
                    <div class="item-desc" :title="row.description">
                      {{ row.description || '暂无描述' }}
                    </div>
                  </div>
                </div>
              </template>
            </el-table-column>

            <el-table-column label="信息类型" width="100" align="center">
              <template #default="{ row }">
                <el-tag
                  :type="row.type === 'found' ? 'primary' : 'warning'"
                  effect="plain"
                  round
                  size="small"
                >
                  {{ row.type === 'found' ? '失物招领' : '物品遗失' }}
                </el-tag>
              </template>
            </el-table-column>

            <el-table-column label="申请时间" width="155">
              <template #default="{ row }">
                <span class="time-text">{{ timeFormat(row.created_at) }}</span>
              </template>
            </el-table-column>

            <el-table-column label="审核状态" width="105" align="center">
              <template #default="{ row }">
                <el-tag
                  :type="getStatusMeta(row.status).type"
                  effect="light"
                  round
                  size="small"
                >
                  {{ getStatusMeta(row.status).text }}
                </el-tag>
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

  .item-meta {
    min-width: 0;
    flex: 1;

    .item-title {
      font-size: 14px;
      font-weight: 600;
      color: #0f172a;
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
