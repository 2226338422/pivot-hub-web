<template>
  <el-dialog
    title="公告详情"
    :visible="visible"
    width="680px"
    @update:visible="$emit('update:visible', $event)"
  >
    <div v-loading="loading" class="detail-body">
      <el-alert v-if="error" :title="error" type="error" :closable="false" show-icon />
      <el-button v-if="error" type="text" @click="load">重新加载</el-button>
      <template v-if="announcement">
        <h2>{{ announcement.title }}</h2>
        <p class="meta">
          {{ announcement.publisherName || '系统' }} ·
          {{ formatTime(announcement.publishTime || announcement.createTime) }}
        </p>
        <div class="content">{{ announcement.content }}</div>
        <div v-if="announcement.fileIds && announcement.fileIds.length" class="images">
          <el-image
            v-for="fileId in announcement.fileIds"
            :key="fileId"
            :src="imageUrls[fileId] || ''"
            :preview-src-list="previewUrls"
            fit="cover"
            class="image"
          >
            <div slot="error" class="image-error">图片暂不可用</div>
          </el-image>
        </div>
      </template>
    </div>
  </el-dialog>
</template>

<script>
import { getAnnouncementManageDetail } from '@/api/system/announcement'
import { fileUrls } from '@/utils/fileUrl'

export default {
  name: 'AnnouncementDetailDialog',
  props: { visible: Boolean, announcementId: { type: String, default: '' } },
  data() {
    return { announcement: null, imageUrls: {}, loading: false, error: '', requestId: 0 }
  },
  computed: {
    previewUrls() {
      return ((this.announcement && this.announcement.fileIds) || [])
        .map((id) => this.imageUrls[id])
        .filter(Boolean)
    }
  },
  watch: {
    visible(value) {
      if (value) this.load()
      else this.requestId += 1
    },
    announcementId() {
      if (this.visible) this.load()
    }
  },
  beforeDestroy() {
    this.requestId += 1
  },
  methods: {
    async load() {
      if (!this.announcementId) return
      const requestId = ++this.requestId
      this.announcement = null
      this.imageUrls = {}
      this.error = ''
      this.loading = true
      try {
        const data = await getAnnouncementManageDetail(this.announcementId)
        if (requestId !== this.requestId || !this.visible) return
        this.announcement = data
        const urls = await fileUrls((data && data.fileIds) || [])
        if (requestId === this.requestId && this.visible) this.imageUrls = urls
      } catch (error) {
        if (requestId === this.requestId && this.visible)
          this.error = (error && error.message) || '公告详情加载失败'
      } finally {
        if (requestId === this.requestId) this.loading = false
      }
    },
    formatTime(value) {
      if (!value) return '—'
      const date = new Date(value)
      return Number.isNaN(date.getTime()) ? value : date.toLocaleString('zh-CN', { hour12: false })
    }
  }
}
</script>

<style scoped>
.detail-body {
  min-height: 120px;
}
h2 {
  margin: 0 0 12px;
  color: #303133;
  overflow-wrap: anywhere;
}
.meta {
  margin: 0 0 20px;
  color: #909399;
  font-size: 13px;
}
.content {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  line-height: 1.8;
  color: #303133;
}
.images {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin-top: 18px;
}
.image {
  width: 100%;
  height: 120px;
  border-radius: 4px;
}
.image-error {
  color: #909399;
  text-align: center;
  line-height: 120px;
  font-size: 12px;
}
</style>
