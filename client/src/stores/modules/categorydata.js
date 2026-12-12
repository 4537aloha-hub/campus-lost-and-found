import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getCategoryTree } from '@/api/category'
import { getLostItemsByCategoryId } from '@/api/home'

const CACHE_TTL_MS = 5 * 60 * 1000 // 5 分钟内存缓存

export const useCategoryStore = defineStore('category', () => {
  // 1. 分类树数据与缓存时间戳
  const categories = ref([])
  const categoriesLoadedAt = ref(0)
  let categoriesPending = null

  const subCategories = ref([])
  // 2. 物品数据
  const items = ref([])
  // 3. 根据 type 区分物品数据
  const publishItems = ref([])
  const lostItems = ref([])

  // 静态锁 防止并发请求乱序覆盖
  let currentRequestId = 0

  // 是否已搜索或分类选择
  const hasSearched = ref(false)

  // 获取物品分类树（带 5 分钟内存缓存与并发去重）
  const getCategories = async (force = false) => {
    const now = Date.now()
    if (
      !force &&
      categories.value.length > 0 &&
      now - categoriesLoadedAt.value < CACHE_TTL_MS
    ) {
      return categories.value
    }

    if (categoriesPending && !force) {
      return categoriesPending
    }

    categoriesPending = getCategoryTree()
      .then((res) => {
        const list = Array.isArray(res?.data) ? res.data : []
        categories.value = list
        categoriesLoadedAt.value = Date.now()
        return list
      })
      .finally(() => {
        categoriesPending = null
      })

    return categoriesPending
  }

  const invalidateCategories = () => {
    categoriesLoadedAt.value = 0
  }

  // 选中分类功能
  const activeCategoryId = ref(null) // null = 空/全部
  const activeSubCategoryId = ref(null) // null = 空/全部

  // 按照物品的 type 属性过滤物品数据
  const filterItemsByType = () => {
    publishItems.value = items.value.filter((item) => item.type === 'found')
    lostItems.value = items.value.filter((item) => item.type === 'lost')
  }

  // 获取物品数据
  const getItems = async () => {
    const requestId = ++currentRequestId
    const params = {
      categoryId: activeCategoryId.value,
      subCategoryId: activeSubCategoryId.value,
    }

    const res = await getLostItemsByCategoryId(params)
    if (requestId !== currentRequestId) return
    items.value = res.data
    filterItemsByType()
    hasSearched.value = true
  }

  // 选择一级分类功能
  const selectCategory = async (category) => {
    activeCategoryId.value = category ? category.id : null
    activeSubCategoryId.value = null
    subCategories.value = category ? category.children : []
    hasSearched.value = true
    await getItems()
  }

  // 选择二级分类功能
  const selectSubCategoty = async (subCategory) => {
    activeSubCategoryId.value = subCategory ? subCategory.id : null
    hasSearched.value = true
    await getItems()
  }

  // 重置分类选中状态
  const resetCategory = () => {
    activeCategoryId.value = null
    activeSubCategoryId.value = null
    subCategories.value = []
    hasSearched.value = false
  }

  return {
    categories,
    subCategories,
    activeCategoryId,
    activeSubCategoryId,
    publishItems,
    lostItems,
    hasSearched,
    selectCategory,
    selectSubCategoty,
    getItems,
    getCategories,
    invalidateCategories,
    resetCategory,
  }
})
