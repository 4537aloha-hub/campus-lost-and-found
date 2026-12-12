import { defineStore } from "pinia";
import { ref } from "vue";
import { getItemData } from "@/api/admin";

export const useAdminStore = defineStore("admin", () => {

    const adminInfo = ref(null)
    const adminToken = ref('')
    const pendingAuditCount = ref(0)

    // 获取用户信息
    const FetAdminInfo = async () => {
      const res = await getUserInfo();
      console.log('用户信息获取成功', res);
      userInfo.value = res.data
    }

    const setAdminToken = (tokenValue) => {
      adminToken.value = tokenValue
    }

    // 保存用户信息
    const setAdminInfo = (data) => {
      adminInfo.value = data
    }

    let pendingAuditPromise = null

    // 获取当前待审核数量（用于侧边栏、顶栏消息铃铛及认领审核页同步，非阻塞静默拉取）
    const fetchPendingAuditCount = async () => {
      if (pendingAuditPromise) return pendingAuditPromise
      pendingAuditPromise = getItemData(
        {
          page: 1,
          size: 1,
          audit_status: 0
        },
        { silentError: true }
      )
        .then((res) => {
          if (res && res.status === 0 && res.data) {
            pendingAuditCount.value = Number(res.data.total || 0)
          }
        })
        .catch((err) => {
          console.error('获取待审核数量失败:', err)
        })
        .finally(() => {
          pendingAuditPromise = null
        })
      return pendingAuditPromise
    }

    const setPendingAuditCount = (count) => {
      pendingAuditCount.value = Math.max(0, Number(count || 0))
    }

    return {
      adminInfo,
      adminToken,
      pendingAuditCount,
      setAdminToken,
      setAdminInfo,
      FetAdminInfo,
      fetchPendingAuditCount,
      setPendingAuditCount,
    }
})
