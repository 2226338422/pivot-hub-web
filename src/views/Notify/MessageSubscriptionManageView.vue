<template>
  <section class="subscription-page">
    <el-card class="subscription-card" shadow="never">
      <h2 class="page-title">消息订阅管理</h2>
      <p class="page-tip">选择要订阅的消息类型，切换后立即保存。</p>

      <div v-loading="loading" class="subscription-list">
        <template v-if="loadError">
          <el-alert :title="loadError" type="error" :closable="false" show-icon />
          <el-button type="text" @click="load">重新加载</el-button>
        </template>
        <template v-else>
          <div v-for="item in subscriptions" :key="item.messageType" class="subscription-row">
            <div>
              <div class="subscription-name">{{ item.name }}</div>
              <div v-if="item.detail" class="subscription-detail">{{ item.detail }}</div>
            </div>
            <el-switch
              :value="item.enabled"
              :disabled="saving || loading"
              :aria-label="item.name"
              @change="toggle(item, $event)"
            />
          </div>
          <el-empty v-if="!loading && !subscriptions.length" description="暂无可配置的消息订阅" />
        </template>
      </div>
    </el-card>
  </section>
</template>

<script>
import { getMessageSubscriptions, updateMessageSubscription } from '@/api/system/notify'

export default {
  name: 'MessageSubscriptionManageView',
  data() {
    return {
      subscriptions: [],
      loading: false,
      saving: false,
      loadError: ''
    }
  },
  mounted() {
    this.load()
  },
  methods: {
    /** 加载当前用户有权配置的消息订阅。 */
    async load() {
      if (this.loading) return
      this.loading = true
      this.loadError = ''
      try {
        this.subscriptions = await getMessageSubscriptions()
      } catch (error) {
        this.loadError = error.response?.data?.msg || error.message || '加载消息订阅失败'
      } finally {
        this.loading = false
      }
    },
    /** 保存单项订阅，成功后更新开关。 */
    async toggle(item, enabled) {
      if (this.saving || this.loading) return
      this.saving = true
      try {
        await updateMessageSubscription({ messageType: item.messageType, enabled })
        item.enabled = enabled
        this.$message.success('已保存')
      } catch (error) {
        this.$message.error(error.response?.data?.msg || error.message || '保存消息订阅失败')
      } finally {
        this.saving = false
      }
    }
  }
}
</script>

<style scoped>
.subscription-card {
  max-width: 720px;
}

.page-title {
  margin: 0 0 8px;
  color: #303133;
  font-size: 22px;
}

.page-tip {
  margin: 0 0 16px;
  color: #606266;
  font-size: 14px;
}

.subscription-list {
  min-height: 80px;
}

.subscription-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 0;
  border-top: 1px solid #ebeef5;
}

.subscription-name {
  color: #303133;
  font-size: 14px;
  font-weight: 600;
}

.subscription-detail {
  margin-top: 4px;
  color: #606266;
  font-size: 13px;
  line-height: 1.5;
}
</style>
