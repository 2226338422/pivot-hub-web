<template>
  <div class="notify-page">
    <el-card class="notify-card" shadow="never">
      <div class="card-title">通知设置</div>
      <p class="page-tip">选择你希望接收消息的渠道，开关切换后立即生效。</p>

      <div v-loading="loading" class="channel-list">
        <div v-for="item in channels" :key="item.channel" class="channel-row">
          <div class="channel-main">
            <div class="channel-name">
              {{ item.name }}
              <el-tag v-if="item.requireBind && !item.available" size="mini" type="info" class="channel-tag">
                未绑定
              </el-tag>
            </div>
            <div class="channel-detail">{{ item.detail }}</div>
          </div>
          <div class="channel-action">
            <el-switch
              :value="item.enabled"
              :disabled="!item.available || saving"
              @change="value => toggle(item, value)"
            ></el-switch>
            <template v-if="item.channel === 'wxpusher'">
              <el-button v-if="item.available" size="mini" @click="unbind">解绑</el-button>
              <el-button v-else size="mini" type="primary" plain @click="bindVisible = true">绑定</el-button>
            </template>
          </div>
        </div>
        <el-empty v-if="!loading && !channels.length" description="暂无可配置的通知渠道"></el-empty>
      </div>
    </el-card>

    <WxPusherBindDialog :visible.sync="bindVisible" @success="load" />
  </div>
</template>

<script>
import WxPusherBindDialog from './components/WxPusherBindDialog'
import { getNotifySettings, updateNotifySettings } from '@/api/system/notify'
import { unbindWxPusher } from '@/api/system/wxpusher'

export default {
  name: 'NotifySettingsView',
  components: { WxPusherBindDialog },
  data() {
    return {
      loading: false,
      saving: false,
      channels: [],
      bindVisible: false
    }
  },
  mounted() {
    this.load()
  },
  methods: {
    async load() {
      this.loading = true
      try {
        const data = await getNotifySettings()
        this.channels = (data && data.channels) || []
      } catch (e) {
        this.$message.error((e && e.message) || '加载通知设置失败')
      } finally {
        this.loading = false
      }
    },
    async toggle(item, value) {
      const payload = [{ channel: item.channel, enabled: value }]
      this.saving = true
      try {
        await updateNotifySettings(payload)
        item.enabled = value
        this.$message.success('已保存')
      } catch (e) {
        this.$message.error((e && e.message) || '保存失败')
        this.load()
      } finally {
        this.saving = false
      }
    },
    async unbind() {
      try {
        await this.$confirm('解除后将不再接收微信通知，确定解除绑定吗？', '提示', { type: 'warning' })
      } catch (e) {
        return
      }
      try {
        await unbindWxPusher()
        this.$message.success('已解除绑定')
        this.load()
      } catch (e) {
        this.$message.error((e && e.message) || '解除绑定失败')
      }
    }
  }
}
</script>

<style scoped>
.notify-page { padding: 0; }
.notify-card { max-width: 720px; }
.card-title { font-size: 16px; font-weight: 600; color: #303133; margin-bottom: 8px; }
.page-tip { margin: 0 0 16px; color: #909399; font-size: 13px; }
.channel-list { min-height: 80px; }
.channel-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 0;
  border-top: 1px solid #ebeef5;
}
.channel-row:first-child { border-top: none; }
.channel-name { font-size: 14px; color: #303133; display: flex; align-items: center; }
.channel-tag { margin-left: 8px; }
.channel-detail { margin-top: 4px; color: #909399; font-size: 13px; }
.channel-action { display: flex; align-items: center; gap: 12px; }
</style>
