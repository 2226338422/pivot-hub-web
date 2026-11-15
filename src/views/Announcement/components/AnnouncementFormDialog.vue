<template>
  <el-dialog
    :title="announcementId ? '编辑草稿' : '新建公告'"
    :visible="visible"
    width="680px"
    :close-on-click-modal="false"
    :close-on-press-escape="!saving"
    :show-close="!saving"
    @update:visible="$emit('update:visible', $event)"
  >
    <div v-loading="loading">
      <el-alert
        v-if="error"
        :title="error"
        type="error"
        :closable="false"
        show-icon
        class="form-error"
      />
      <el-form
        ref="form"
        :model="form"
        :rules="rules"
        label-width="80px"
        :disabled="loading || saving"
      >
        <el-form-item label="标题" prop="title">
          <el-input
            v-model="form.title"
            maxlength="20"
            show-word-limit
            placeholder="请输入公告标题"
          />
        </el-form-item>
        <el-form-item label="正文" prop="content">
          <el-input
            v-model="form.content"
            type="textarea"
            :rows="8"
            maxlength="500"
            show-word-limit
            placeholder="请输入公告正文"
          />
        </el-form-item>
        <el-form-item label="图片">
          <div class="image-grid">
            <div v-for="(fileId, index) in form.fileIds" :key="fileId" class="image-item">
              <el-image
                :src="imageUrls[fileId] || ''"
                :preview-src-list="previewUrls"
                fit="cover"
                class="image-preview"
              >
                <div slot="error" class="image-error">图片加载失败</div>
              </el-image>
              <div class="image-actions">
                <el-button
                  type="text"
                  :disabled="index === 0 || saving"
                  @click="moveImage(index, -1)"
                >
                  前移
                </el-button>
                <el-button
                  type="text"
                  :disabled="index === form.fileIds.length - 1 || saving"
                  @click="moveImage(index, 1)"
                >
                  后移
                </el-button>
                <el-button
                  type="text"
                  class="remove-image"
                  :disabled="saving"
                  @click="removeImage(index)"
                >
                  移除
                </el-button>
              </div>
            </div>
          </div>
          <FileUpload
            v-if="form.fileIds.length < 9"
            ref="fileUpload"
            module="Announcement"
            type="announcement_file"
            acl="public"
            accept="image/jpeg,image/png,image/webp"
            :max-size="5"
            @success="onFileUploaded"
          >
            <template #default="{ uploading }">
              <el-button size="small" :loading="uploading" :disabled="loading || saving">
                添加图片（{{ form.fileIds.length }}/9）
              </el-button>
            </template>
          </FileUpload>
          <p class="image-hint">支持 JPG、PNG、WebP，单张不超过 5 MB，最多 9 张。</p>
        </el-form-item>
      </el-form>
    </div>
    <span slot="footer">
      <el-button :disabled="saving" @click="$emit('update:visible', false)">取消</el-button>
      <el-button type="primary" :loading="saving" :disabled="loading || loadFailed" @click="submit">
        保存草稿
      </el-button>
    </span>
  </el-dialog>
</template>

<script>
import {
  createAnnouncement,
  getAnnouncementManageDetail,
  updateAnnouncement
} from '@/api/system/announcement'
import FileUpload from '@/components/FileUpload.vue'
import { fileUrl, fileUrls } from '@/utils/fileUrl'

export default {
  name: 'AnnouncementFormDialog',
  components: { FileUpload },
  props: { visible: Boolean, announcementId: { type: String, default: '' } },
  data() {
    return {
      form: { title: '', content: '', fileIds: [] },
      imageUrls: {},
      loading: false,
      saving: false,
      loadFailed: false,
      error: '',
      requestId: 0,
      rules: {
        title: [
          { required: true, whitespace: true, message: '请输入公告标题', trigger: 'blur' },
          { max: 20, message: '公告标题最多20字', trigger: 'blur' }
        ],
        content: [
          { required: true, whitespace: true, message: '请输入公告正文', trigger: 'blur' },
          { max: 500, message: '公告正文最多500字', trigger: 'blur' }
        ]
      }
    }
  },
  computed: {
    previewUrls() {
      return this.form.fileIds.map((id) => this.imageUrls[id]).filter(Boolean)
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
      const requestId = ++this.requestId
      this.form = { title: '', content: '', fileIds: [] }
      this.imageUrls = {}
      this.error = ''
      this.loadFailed = false
      this.loading = !!this.announcementId
      await this.$nextTick()
      if (this.$refs.form) this.$refs.form.clearValidate()
      if (!this.announcementId) return
      try {
        const data = await getAnnouncementManageDetail(this.announcementId)
        if (requestId !== this.requestId || !this.visible) return
        if (!data || data.status !== 0) throw new Error('只有草稿可以编辑')
        const fileIds = Array.isArray(data.fileIds) ? data.fileIds : []
        this.form = { title: data.title || '', content: data.content || '', fileIds }
        const urls = await fileUrls(fileIds)
        if (requestId === this.requestId && this.visible) this.imageUrls = urls
      } catch (error) {
        if (requestId === this.requestId && this.visible) {
          this.loadFailed = true
          this.error = (error && error.message) || '草稿加载失败'
        }
      } finally {
        if (requestId === this.requestId) this.loading = false
      }
    },
    submit() {
      if (this.saving || this.loading || this.loadFailed || !this.$refs.form) return
      if (this.$refs.fileUpload && this.$refs.fileUpload.uploading) {
        this.error = '请等待图片上传完成'
        return
      }
      this.$refs.form.validate((valid) => {
        if (valid) this.save()
      })
    },
    async save() {
      if (this.saving) return
      const requestId = this.requestId
      this.saving = true
      this.error = ''
      try {
        const data = {
          title: this.form.title.trim(),
          content: this.form.content.trim(),
          fileIds: [...this.form.fileIds]
        }
        if (this.announcementId) await updateAnnouncement(this.announcementId, data)
        else await createAnnouncement(data)
        if (requestId !== this.requestId || !this.visible) return
        this.$emit('saved')
        this.$emit('update:visible', false)
      } catch (error) {
        if (requestId === this.requestId && this.visible)
          this.error = (error && error.message) || '保存失败'
      } finally {
        this.saving = false
      }
    },
    async onFileUploaded(file) {
      if (!this.visible || this.form.fileIds.length >= 9) return
      this.form.fileIds.push(file.uuid)
      const url = await fileUrl(file.uuid)
      if (this.form.fileIds.includes(file.uuid)) this.$set(this.imageUrls, file.uuid, url)
    },
    removeImage(index) {
      this.form.fileIds.splice(index, 1)
    },
    moveImage(index, direction) {
      const target = index + direction
      if (target < 0 || target >= this.form.fileIds.length) return
      const ids = [...this.form.fileIds]
      const moved = ids[index]
      ids[index] = ids[target]
      ids[target] = moved
      this.form.fileIds = ids
    }
  }
}
</script>

<style scoped>
.form-error {
  margin-bottom: 16px;
}
.image-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 12px;
}
.image-item {
  width: 140px;
}
.image-preview {
  width: 140px;
  height: 96px;
  border-radius: 4px;
  background: #f5f7fa;
}
.image-error {
  font-size: 12px;
  color: #909399;
  text-align: center;
  line-height: 96px;
}
.image-actions {
  display: flex;
  justify-content: space-between;
}
.image-actions .el-button {
  padding: 4px 0;
  font-size: 12px;
}
.remove-image {
  color: #f56c6c;
}
.image-hint {
  margin: 4px 0 0;
  color: #909399;
  font-size: 12px;
}
</style>
