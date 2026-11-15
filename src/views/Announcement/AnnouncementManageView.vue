<template>
  <div class="announcement-page">
    <el-card shadow="never">
      <div class="page-heading">
        <div>
          <h2>公告管理</h2>
          <p>创建草稿，发布或撤回公告。</p>
        </div>
        <el-button type="primary" icon="el-icon-plus" @click="openCreate">新建公告</el-button>
      </div>
      <div class="search-form">
        <div class="query-controls">
          <span class="filter-heading">查询条件</span>
          <label class="query-field">
            <span>标题</span>
            <el-input
              v-model="filters.title"
              clearable
              placeholder="搜索公告标题"
              @keyup.enter.native="search"
            />
          </label>
          <label class="query-field">
            <span>状态</span>
            <el-select v-model="filters.status" clearable placeholder="全部状态">
              <el-option label="草稿" :value="0" />
              <el-option label="已发布" :value="1" />
              <el-option label="已撤回" :value="2" />
            </el-select>
          </label>
          <el-button type="primary" @click="search">查询</el-button>
          <el-button @click="reset">重置</el-button>
        </div>
        <sort-controls
          v-model="query"
          :fields="sortFields"
          heading="排序条件"
          class="manage-sort"
          @change="sortChanged"
        />
      </div>
      <el-alert
        v-if="error"
        :title="error"
        type="error"
        :closable="false"
        show-icon
        class="error"
      />
      <el-button v-if="error" type="text" @click="load">重新加载</el-button>
      <el-table v-loading="loading" :data="items" border empty-text="暂无公告">
        <el-table-column prop="title" label="标题" min-width="230" show-overflow-tooltip />
        <el-table-column label="状态" width="110">
          <template slot-scope="scope">
            <el-tag :type="statusType(scope.row.status)" size="small">
              {{ statusName(scope.row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="创建时间" width="180">
          <template slot-scope="scope">{{ formatTime(scope.row.createTime) }}</template>
        </el-table-column>
        <el-table-column label="发布时间" width="180">
          <template slot-scope="scope">{{ formatTime(scope.row.publishTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="220" fixed="right">
          <template slot-scope="scope">
            <el-button type="text" @click="openDetail(scope.row)">查看</el-button>
            <el-button v-if="scope.row.status === 0" type="text" @click="openEdit(scope.row)">
              编辑
            </el-button>
            <el-button
              v-if="scope.row.status === 0"
              type="text"
              :disabled="!!actionId"
              @click="changeStatus(scope.row, 'publish')"
            >
              发布
            </el-button>
            <el-button
              v-if="scope.row.status === 1"
              type="text"
              class="danger"
              :disabled="!!actionId"
              @click="changeStatus(scope.row, 'withdraw')"
            >
              撤回
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-pagination
        class="pagination"
        background
        :current-page="query.pageNum"
        :page-size="query.pageSize"
        :page-sizes="[10, 20, 50]"
        :total="total"
        layout="total, sizes, prev, pager, next"
        @current-change="changePage"
        @size-change="changeSize"
      />
    </el-card>
    <announcement-form-dialog
      :visible.sync="formVisible"
      :announcement-id="editingId"
      @saved="saved"
    />
    <announcement-detail-dialog :visible.sync="detailVisible" :announcement-id="detailId" />
  </div>
</template>

<script>
import {
  getAnnouncementManagePage,
  publishAnnouncement,
  withdrawAnnouncement
} from '@/api/system/announcement'
import AnnouncementDetailDialog from './components/AnnouncementDetailDialog.vue'
import AnnouncementFormDialog from './components/AnnouncementFormDialog.vue'
import SortControls from '@/components/SortControls.vue'

export default {
  name: 'AnnouncementManageView',
  components: { AnnouncementDetailDialog, AnnouncementFormDialog, SortControls },
  data() {
    return {
      query: {
        title: '',
        status: null,
        publishTimeOrder: 0,
        createTimeOrder: null,
        updateTimeOrder: null,
        pageNum: 1,
        pageSize: 10
      },
      filters: { title: '', status: null },
      sortFields: [
        { key: 'publishTimeOrder', label: '发布时间', required: true },
        { key: 'createTimeOrder', label: '创建时间' },
        { key: 'updateTimeOrder', label: '更新时间' }
      ],
      items: [],
      total: 0,
      loading: false,
      error: '',
      requestId: 0,
      actionId: '',
      formVisible: false,
      editingId: '',
      detailVisible: false,
      detailId: ''
    }
  },
  created() {
    this.load()
  },
  beforeDestroy() {
    this.requestId += 1
  },
  methods: {
    async load() {
      const requestId = ++this.requestId
      this.loading = true
      this.error = ''
      try {
        const page = await getAnnouncementManagePage({ ...this.query })
        if (requestId !== this.requestId) return
        if (!page || !Array.isArray(page.list)) throw new Error('公告管理数据格式不正确')
        this.items = page.list
        this.total = Number(page.total) || 0
      } catch (error) {
        if (requestId === this.requestId) {
          this.items = []
          this.total = 0
          this.error = (error && error.message) || '公告加载失败'
        }
      } finally {
        if (requestId === this.requestId) this.loading = false
      }
    },
    search() {
      this.query.title = this.filters.title
      this.query.status = this.filters.status
      this.query.pageNum = 1
      this.load()
    },
    reset() {
      this.filters.title = ''
      this.filters.status = null
      this.query.title = ''
      this.query.status = null
      this.query.pageNum = 1
      this.load()
    },
    sortChanged() {
      this.query.pageNum = 1
      this.load()
    },
    changePage(value) {
      this.query.pageNum = value
      this.load()
    },
    changeSize(value) {
      this.query.pageSize = value
      this.query.pageNum = 1
      this.load()
    },
    openCreate() {
      this.editingId = ''
      this.formVisible = true
    },
    openEdit(row) {
      this.editingId = row.uuid
      this.formVisible = true
    },
    openDetail(row) {
      this.detailId = row.uuid
      this.detailVisible = true
    },
    saved() {
      this.$message.success('草稿已保存')
      this.load()
    },
    async changeStatus(row, action) {
      if (this.actionId) return
      const label = action === 'publish' ? '发布' : '撤回'
      try {
        await this.$confirm(`确定${label}「${row.title}」吗？`, `${label}公告`, { type: 'warning' })
      } catch (error) {
        return
      }
      this.actionId = row.uuid
      try {
        if (action === 'publish') await publishAnnouncement(row.uuid)
        else await withdrawAnnouncement(row.uuid)
        this.$message.success(`公告已${label}`)
        await this.load()
      } catch (error) {
        this.$message.error((error && error.message) || `${label}失败`)
      } finally {
        this.actionId = ''
      }
    },
    statusName(value) {
      return { 0: '草稿', 1: '已发布', 2: '已撤回' }[value] || '未知'
    },
    statusType(value) {
      return { 0: 'info', 1: 'success', 2: 'warning' }[value] || 'info'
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
.page-heading {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 20px;
}
.page-heading h2 {
  margin: 0 0 8px;
  color: #303133;
}
.page-heading p {
  margin: 0;
  color: #909399;
  font-size: 14px;
}
.search-form {
  margin-bottom: 18px;
}
.query-controls {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  padding-bottom: 16px;
  border-bottom: 1px solid #ebeef2;
}
.filter-heading {
  min-width: 64px;
  color: #606f84;
  white-space: nowrap;
}
.query-field {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #606f84;
  white-space: nowrap;
}
.query-field .el-input {
  width: 220px;
}
.query-field .el-select {
  width: 180px;
}
.manage-sort {
  padding-top: 16px;
}
.error {
  margin-bottom: 12px;
}
.pagination {
  margin-top: 20px;
  text-align: right;
  overflow-x: auto;
}
.danger {
  color: #f56c6c;
}
@media (max-width: 640px) {
  .page-heading {
    flex-direction: column;
  }
}
</style>
