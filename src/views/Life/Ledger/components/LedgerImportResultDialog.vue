<template>
  <el-dialog
    title="导入结果"
    :visible="visible"
    width="min(720px, 94vw)"
    @update:visible="$emit('update:visible', $event)"
  >
    <template v-if="batch">
      <el-descriptions :column="2" border>
        <el-descriptions-item label="文件名" :span="2">{{ batch.fileName }}</el-descriptions-item>
        <el-descriptions-item label="总行数">{{ batch.totalCount }}</el-descriptions-item>
        <el-descriptions-item label="状态">{{ batch.statusName }}</el-descriptions-item>
        <el-descriptions-item label="成功行数">{{ batch.successCount }}</el-descriptions-item>
        <el-descriptions-item label="失败行数">{{ batch.failCount }}</el-descriptions-item>
      </el-descriptions>
      <div class="detail-heading">
        <h3>错误明细</h3>
        <el-button size="small" icon="el-icon-download" disabled>下载错误明细</el-button>
      </div>
      <el-table :data="batch.errors" border row-key="rowNumber" empty-text="暂无错误明细">
        <el-table-column prop="rowNumber" label="Excel 行号" width="100" />
        <el-table-column prop="field" label="字段" width="100" />
        <el-table-column prop="value" label="原始值" min-width="110" />
        <el-table-column prop="message" label="失败原因" min-width="160" />
      </el-table>
    </template>
    <span slot="footer"><el-button @click="$emit('update:visible', false)">关闭</el-button></span>
  </el-dialog>
</template>

<script>
export default {
  name: 'LedgerImportResultDialog',
  props: {
    visible: Boolean,
    batch: { type: Object, default: null }
  }
}
</script>

<style scoped>
.detail-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin: 20px 0 12px;
}

.detail-heading h3 {
  margin: 0;
  color: #303133;
  font-size: 16px;
}
</style>
