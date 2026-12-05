<template>
  <el-dialog
    title="导入账单"
    :visible="visible"
    width="min(600px, 94vw)"
    :close-on-click-modal="false"
    @update:visible="$emit('update:visible', $event)"
  >
    <el-form label-width="90px" @submit.native.prevent="submit">
      <el-form-item label="导入模板">
        <el-button size="small" icon="el-icon-download" disabled>下载模板</el-button>
        <p class="field-hint">模板包含交易日期、类型、分类、金额、交易方、备注。</p>
      </el-form-item>
      <el-form-item label="账单文件" required>
        <el-upload
          action=""
          accept=".xlsx"
          :auto-upload="false"
          :limit="1"
          :file-list="fileList"
          :on-change="selectFile"
          :on-remove="removeFile"
          :on-exceed="fileLimitExceeded"
        >
          <el-button size="small" type="primary">选择文件</el-button>
          <p slot="tip" class="el-upload__tip">支持 .xlsx 文件，文件处理与下载待接口接入。</p>
        </el-upload>
      </el-form-item>
    </el-form>
    <span slot="footer">
      <el-button @click="$emit('update:visible', false)">取消</el-button>
      <el-button type="primary" :disabled="!fileList.length" @click="submit">导入</el-button>
    </span>
  </el-dialog>
</template>

<script>
export default {
  name: 'LedgerImportDialog',
  props: { visible: Boolean },
  data() {
    return { fileList: [] }
  },
  watch: {
    visible(value) {
      if (value) this.fileList = []
    }
  },
  methods: {
    selectFile(file) {
      if (!/\.xlsx$/i.test(file.name)) {
        this.fileList = []
        this.$message.warning('请选择 .xlsx 格式的文件')
        return
      }
      this.fileList = [file]
    },
    removeFile() {
      this.fileList = []
    },
    fileLimitExceeded() {
      this.$message.info('每次选择一个文件，请先移除当前文件')
    },
    submit() {
      if (!this.fileList.length) return
      this.$emit('submit', this.fileList[0])
    }
  }
}
</script>

<style scoped>
.field-hint {
  margin: 6px 0 0;
  color: #909399;
  font-size: 12px;
  line-height: 1.6;
}
</style>
