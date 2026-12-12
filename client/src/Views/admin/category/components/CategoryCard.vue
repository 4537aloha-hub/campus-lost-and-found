<script setup>
import { computed } from 'vue'
import { Folder, Pencil, Trash2 } from 'lucide-vue-next'

const props = defineProps({
  category: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['edit', 'delete'])

const childrenList = computed(() => {
  return Array.isArray(props.category?.children) ? props.category.children : []
})

const visibleChildren = computed(() => childrenList.value.slice(0, 4))
const overflowCount = computed(() => Math.max(0, childrenList.value.length - 4))

const edit = () => {
  emit('edit', props.category)
}

const remove = () => {
  emit('delete', props.category.id)
}
</script>

<template>
  <div class="category-card saas-card saas-card-hover">
    <!-- 顶部：线性图标 + 主分类名 + 子分类数量胶囊 -->
    <div class="cat-header">
      <div class="cat-title-group">
        <span class="cat-icon-box">
          <Folder :size="17" :stroke-width="1.75" />
        </span>
        <span class="cat-name" :title="category.name">{{ category.name }}</span>
      </div>
      <span class="cat-count-pill tabular-nums">{{ childrenList.length }} 项</span>
    </div>

    <!-- 中部：固定高度子分类 Tag 区，超出 4 个折叠为 +N -->
    <div class="cat-children">
      <template v-if="childrenList.length > 0">
        <span
          v-for="item in visibleChildren"
          :key="item.id"
          class="sub-tag"
          :title="item.name"
        >
          {{ item.name }}
        </span>
        <span v-if="overflowCount > 0" class="sub-tag more tabular-nums">
          +{{ overflowCount }}
        </span>
      </template>
      <span v-else class="empty-sub">暂无子分类</span>
    </div>

    <!-- 底部：1px 浅分割线 + 右侧轻量编辑/删除按钮 -->
    <div class="cat-footer">
      <button type="button" class="ghost-action-btn primary" @click="edit">
        <Pencil :size="14" :stroke-width="1.75" />
        <span>编辑</span>
      </button>
      <button type="button" class="ghost-action-btn danger" @click="remove">
        <Trash2 :size="14" :stroke-width="1.75" />
        <span>删除</span>
      </button>
    </div>
  </div>
</template>

<style scoped lang="scss">
.category-card {
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 18px 20px 14px;
}

.cat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.cat-title-group {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;

  .cat-icon-box {
    width: 34px;
    height: 34px;
    border-radius: 9px;
    background: #eff6ff;
    color: #2563eb;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .cat-name {
    font-size: 15px;
    font-weight: 600;
    color: #0f172a;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.cat-count-pill {
  flex-shrink: 0;
  padding: 3px 9px;
  border-radius: 999px;
  background: #f1f5f9;
  color: #64748b;
  font-size: 12px;
  font-weight: 500;
}

.cat-children {
  flex: 1;
  min-height: 64px;
  display: flex;
  flex-wrap: wrap;
  align-content: flex-start;
  gap: 8px;
  margin-bottom: 14px;
}

.sub-tag {
  display: inline-flex;
  align-items: center;
  max-width: 140px;
  padding: 4px 10px;
  border-radius: 7px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  color: #475569;
  font-size: 12px;
  font-weight: 500;
  line-height: 1.3;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  &.more {
    background: #eff6ff;
    border-color: #dbeafe;
    color: #2563eb;
    font-weight: 600;
  }
}

.empty-sub {
  font-size: 13px;
  color: #94a3b8;
  line-height: 28px;
}

.cat-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  padding-top: 12px;
  border-top: 1px solid #f1f5f9;
}
</style>
