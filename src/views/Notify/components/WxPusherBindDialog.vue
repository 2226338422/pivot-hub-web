<template>
  <el-dialog
    title="绑定微信通知"
    :visible="visible"
    width="420px"
    :close-on-click-modal="false"
    append-to-body
    @close="close"
  >
    <div class="bind-body">
      <template v-if="url">
        <div class="qrcode-box">
          <img :src="url" alt="绑定二维码" class="qrcode-img" />
        </div>
        <p class="tip">用微信扫码关注后，本页会自动完成绑定。</p>
        <div class="link-row">
          <el-input :value="shortUrl" readonly size="small"></el-input>
          <el-button size="small" @click="copyLink">复制链接</el-button>
        </div>
      </template>
      <div v-else class="loading-box">
        <i class="el-icon-loading"></i>
        <span>{{ loading ? '正在获取二维码…' : '暂未获取到二维码，请稍后重试' }}</span>
      </div>
    </div>
    <div slot="footer">
      <el-button size="small" @click="close">取消</el-button>
    </div>
  </el-dialog>
</template>

<script>
import { getBindQrcode, getWxPusherStatus } from '@/api/system/wxpusher'

const POLL_INTERVAL = 3000

export default {
  name: 'WxPusherBindDialog',
  props: {
    visible: { type: Boolean, default: false }
  },
  data() {
    return {
      url: '',
      shortUrl: '',
      expiresIn: 0,
      loading: false,
      pollTimer: null,
      expireTimer: null
    }
  },
  watch: {
    visible(value) {
      if (value) {
        this.loadQrcode()
      } else {
        this.clearTimers()
      }
    }
  },
  methods: {
    async loadQrcode() {
      this.loading = true
      this.url = ''
      this.shortUrl = ''
      try {
        const data = await getBindQrcode()
        if (data && data.bound) {
          this.handleBound()
          return
        }
        this.url = (data && data.url) || ''
        this.shortUrl = (data && data.shortUrl) || this.url
        this.expiresIn = (data && data.expiresIn) || 1800
        this.startPolling()
        this.startExpire()
      } catch (e) {
        this.$message.error((e && e.message) || '获取绑定二维码失败')
      } finally {
        this.loading = false
      }
    },
    startPolling() {
      this.clearPoll()
      this.pollTimer = setInterval(async () => {
        try {
          const bound = await getWxPusherStatus()
          if (bound) {
            this.handleBound()
          }
        } catch (e) {
          // 轮询失败静默忽略，下个周期再试
        }
      }, POLL_INTERVAL)
    },
    startExpire() {
      this.clearExpire()
      const ms = (this.expiresIn || 1800) * 1000
      this.expireTimer = setTimeout(() => {
        // 二维码到期仍未绑定，重新获取
        this.loadQrcode()
      }, ms)
    },
    handleBound() {
      this.clearTimers()
      this.$message.success('绑定成功')
      this.$emit('success')
      this.close()
    },
    copyLink() {
      if (!this.shortUrl) return
      navigator.clipboard
        .writeText(this.shortUrl)
        .then(() => {
          this.$message.success('链接已复制，粘贴到微信打开即可')
        })
        .catch(() => {
          this.$message.error('复制失败，请手动复制')
        })
    },
    clearPoll() {
      if (this.pollTimer) {
        clearInterval(this.pollTimer)
        this.pollTimer = null
      }
    },
    clearExpire() {
      if (this.expireTimer) {
        clearTimeout(this.expireTimer)
        this.expireTimer = null
      }
    },
    clearTimers() {
      this.clearPoll()
      this.clearExpire()
    },
    close() {
      this.clearTimers()
      this.$emit('update:visible', false)
    }
  },
  beforeDestroy() {
    this.clearTimers()
  }
}
</script>

<style scoped>
.bind-body { min-height: 260px; }
.qrcode-box { display: flex; justify-content: center; margin-bottom: 12px; }
.qrcode-img { width: 200px; height: 200px; display: block; border: 1px solid #ebeef5; border-radius: 4px; }
.tip { color: #909399; font-size: 13px; line-height: 1.6; margin: 0 0 12px; text-align: center; }
.link-row { display: flex; gap: 8px; }
.loading-box { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 260px; color: #909399; font-size: 13px; gap: 8px; }
</style>
