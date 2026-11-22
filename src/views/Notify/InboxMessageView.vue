<template>
  <section>
    <el-card shadow="never">
      <h2 class="page-title">站内信</h2>
      <div class="message-filters">
        <el-form class="query-controls" @submit.native.prevent="search">
          <span class="filter-heading">查询条件</span>
          <div class="query-field">
            <label for="inbox-message-types">消息类型</label>
            <multi-select
              id="inbox-message-types"
              v-model="filters.messageTypes"
              :options="messageTypeOptions"
              clearable
              :loading="optionsLoading"
              placeholder="全部类型"
            />
          </div>
          <label class="query-field">
            <span>阅读状态</span>
            <el-select v-model="filters.read" class="read-filter" clearable placeholder="全部状态">
              <el-option label="已读" :value="true" />
              <el-option label="未读" :value="false" />
            </el-select>
          </label>
          <label class="query-field create-time-field">
            <span>创建时间</span>
            <el-date-picker
              v-model="filters.createTimeRange"
              class="create-time-range"
              type="datetimerange"
              value-format="yyyy-MM-dd HH:mm:ss"
              range-separator="至"
              start-placeholder="开始时间"
              end-placeholder="结束时间"
            />
          </label>
          <el-button type="primary" native-type="submit">查询</el-button>
          <el-button @click="resetFilters">重置</el-button>
        </el-form>
        <sort-controls
          v-model="sort"
          :fields="sortFields"
          heading="排序条件"
          class="message-sort"
          @change="sortChanged"
        />
      </div>

      <div v-if="optionsError" class="load-error">
        <el-alert :title="optionsError" type="error" :closable="false" show-icon />
        <el-button type="text" :disabled="optionsLoading" @click="loadOptions">
          重新加载筛选选项
        </el-button>
      </div>
      <div v-if="loadError" class="load-error">
        <el-alert :title="loadError" type="error" :closable="false" show-icon />
        <el-button type="text" :disabled="loading" @click="load">重新加载</el-button>
      </div>

      <div class="read-toolbar">
        <div class="read-toolbar-selection">
          <el-button
            type="primary"
            :loading="markingAction === 'selected'"
            :disabled="loading || detailLoading || !!markingAction || !selectedUuids.length"
            @click="submitRead('selected')"
          >
            批量设为已读
          </el-button>
          <span>已选 {{ selectedUuids.length }} 条</span>
        </div>
        <el-button
          type="primary"
          plain
          :loading="markingAction === 'all'"
          :disabled="detailLoading || !!markingAction"
          @click="submitRead('all')"
        >
          一键已读
        </el-button>
      </div>

      <el-table
        ref="messageTable"
        v-loading="loading"
        :data="messages"
        row-key="uuid"
        empty-text="暂无消息"
        @selection-change="updateSelection"
      >
        <el-table-column type="selection" width="48" :selectable="canSelectMessage" />
        <el-table-column prop="title" label="标题" min-width="160" show-overflow-tooltip />
        <el-table-column label="消息类型" min-width="110">
          <template slot-scope="{ row }">{{ messageTypeLabel(row.messageType) }}</template>
        </el-table-column>
        <el-table-column label="阅读状态" width="100">
          <template slot-scope="{ row }">
            <el-tag size="small" :type="row.readTime ? 'info' : ''">
              {{ row.readTime ? '已读' : '未读' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="创建时间" width="180">
          <template slot-scope="{ row }">{{ formatTime(row.createTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="80">
          <template slot-scope="{ row }">
            <el-button type="text" :disabled="detailLoading || !!markingAction" @click="openMessage(row)">
              查看
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        class="pagination"
        background
        :current-page="pageNum"
        :page-size="pageSize"
        :page-sizes="[10, 20, 50]"
        :total="total"
        layout="total, sizes, prev, pager, next"
        @current-change="changePage"
        @size-change="changeSize"
      />
    </el-card>

    <el-dialog title="消息详情" :visible.sync="dialogVisible" width="min(640px, 94vw)">
      <article v-if="message" class="message-detail">
        <h3 class="message-title">{{ message.title }}</h3>
        <p class="message-time">{{ formatTime(message.createTime) }}</p>
        <div class="message-body">{{ message.body }}</div>
      </article>
      <div slot="footer">
        <el-button @click="dialogVisible = false">关闭</el-button>
      </div>
    </el-dialog>
  </section>
</template>

<script>
import {
  getInboxMessage,
  getInboxMessages,
  getMessageTypeOptions,
  markAllInboxMessagesRead,
  markInboxMessagesRead
} from '@/api/system/notify'
import MultiSelect from '@/components/MultiSelect.vue'
import SortControls from '@/components/SortControls.vue'

const emptyFilters = () => ({ messageTypes: [], read: null, createTimeRange: null })

const dateFormatter = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23'
})

export default {
  name: 'InboxMessageView',
  components: { MultiSelect, SortControls },
  data() {
    return {
      messages: [],
      filters: emptyFilters(),
      appliedFilters: {},
      messageTypeOptions: [],
      optionsLoading: false,
      optionsError: '',
      sort: { createTimeOrder: 0 },
      sortFields: [{ key: 'createTimeOrder', label: '创建时间', required: true }],
      pageNum: 1,
      pageSize: 10,
      total: 0,
      loading: false,
      loadSequence: 0,
      loadError: '',
      detailLoading: false,
      selectedUuids: [],
      markingAction: '',
      dialogVisible: false,
      message: null
    }
  },
  mounted() {
    this.loadOptions()
    this.load()
  },
  methods: {
    /** 加载后端提供的消息类型选项。 */
    async loadOptions() {
      this.optionsLoading = true
      this.optionsError = ''
      try {
        this.messageTypeOptions = await getMessageTypeOptions()
      } catch (error) {
        this.optionsError = error.response?.data?.msg || error.message || '消息类型加载失败'
      } finally {
        this.optionsLoading = false
      }
    },
    /** 加载当前页，仅应用最近一次请求的结果。 */
    async load() {
      const sequence = ++this.loadSequence
      this.loading = true
      this.loadError = ''
      this.$refs.messageTable?.clearSelection()
      try {
        const page = await getInboxMessages({
          ...this.appliedFilters,
          ...this.sort,
          pageNum: this.pageNum,
          pageSize: this.pageSize
        })
        if (sequence !== this.loadSequence) return
        this.total = page.total
        const lastPage = Math.max(1, Math.ceil(this.total / this.pageSize))
        if (this.pageNum > lastPage) {
          this.pageNum = lastPage
          return this.load()
        }
        this.messages = page.list
      } catch (error) {
        if (sequence === this.loadSequence) {
          this.messages = []
          this.loadError = error.response?.data?.msg || error.message || '消息加载失败'
        }
      } finally {
        if (sequence === this.loadSequence) this.loading = false
      }
    },
    /** 应用筛选条件并从第一页查询。 */
    search() {
      const { messageTypes, read, createTimeRange } = this.filters
      const [createTimeStart, createTimeEnd] = createTimeRange || []
      this.appliedFilters = {
        messageTypes: [...messageTypes],
        read: typeof read === 'boolean' ? read : null,
        createTimeStart,
        createTimeEnd
      }
      this.pageNum = 1
      return this.load()
    },
    /** 清空筛选后重新查询。 */
    resetFilters() {
      this.filters = emptyFilters()
      return this.search()
    },
    /** 切换创建时间排序并回到第一页。 */
    sortChanged() {
      this.pageNum = 1
      return this.load()
    },
    /** 将消息类型编码显示为选项名称。 */
    messageTypeLabel(value) {
      return this.messageTypeOptions.find(option => option.value === value)?.label || value
    },
    /** 切换当前页。 */
    changePage(pageNum) {
      if (pageNum === this.pageNum) return
      this.pageNum = pageNum
      return this.load()
    },
    /** 调整每页条数并重新加载第一页。 */
    changeSize(pageSize) {
      if (pageSize === this.pageSize) return
      this.pageSize = pageSize
      this.pageNum = 1
      this.load()
    },
    /** 仅允许勾选未读消息。 */
    canSelectMessage(row) {
      return !row.readTime
    },
    /** 记录当前页勾选的消息 UUID。 */
    updateSelection(rows) {
      this.selectedUuids = rows.map(row => row.uuid)
    },
    /** 提交选中消息或全部未读消息的已读操作。 */
    async submitRead(action) {
      const all = action === 'all'
      if (this.markingAction || this.detailLoading || (!all && (this.loading || !this.selectedUuids.length))) return
      this.markingAction = action
      try {
        const updated = all
          ? await markAllInboxMessagesRead()
          : await markInboxMessagesRead(this.selectedUuids)
        if (updated > 0) this.$message.success(`已将 ${updated} 条消息设为已读`)
        else this.$message.info('暂无需要标记的未读消息')
        await this.load()
      } catch (error) {
        this.$message.error(error.response?.data?.msg || error.message || '设置消息已读失败')
      } finally {
        this.markingAction = ''
      }
    },
    /** 打开通用详情弹窗，并将未读消息设为已读。 */
    async openMessage(row) {
      if (this.detailLoading || this.markingAction) return
      this.detailLoading = true
      let failureMessage = '消息详情加载失败'
      try {
        this.message = await getInboxMessage(row.uuid)
        this.dialogVisible = true
        if (!this.message.readTime) {
          failureMessage = '设置消息已读失败'
          await markInboxMessagesRead([row.uuid])
          await this.load()
        }
      } catch (error) {
        this.$message.error(error.response?.data?.msg || error.message || failureMessage)
      } finally {
        this.detailLoading = false
      }
    },
    /** 格式化消息创建时间。 */
    formatTime(value) {
      if (!value) return '—'
      const date = new Date(value)
      return Number.isNaN(date.getTime()) ? '—' : dateFormatter.format(date)
    }
  }
}
</script>

<style scoped>
.page-title {
  margin: 0 0 20px;
  color: #303133;
  font-size: 22px;
}

.message-filters {
  margin-bottom: 16px;
}

.query-controls,
.query-field {
  display: flex;
  align-items: center;
  gap: 8px;
}

.query-controls {
  flex-wrap: wrap;
  gap: 10px 16px;
}

.query-controls .el-button + .el-button {
  margin-left: 0;
}

.filter-heading,
.query-field {
  color: #606f84;
}

.filter-heading {
  min-width: 64px;
}

.query-field {
  max-width: 100%;
  font-size: 13px;
  white-space: nowrap;
}

.read-filter {
  width: 150px;
}

.create-time-field {
  flex-wrap: wrap;
}

.create-time-range.el-date-editor {
  width: 410px;
  max-width: 100%;
  gap: 8px;
}

.create-time-range ::v-deep .el-range-input {
  flex: 1;
  min-width: 0;
  width: 0;
}

.create-time-range ::v-deep .el-range-separator {
  flex: 0 0 20px;
  padding: 0;
  color: #606266;
}

.create-time-range ::v-deep .el-input__icon {
  flex: 0 0 18px;
  margin: 0;
}

.message-sort {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #ebeef5;
}

.load-error {
  margin-bottom: 12px;
}

.read-toolbar,
.read-toolbar-selection {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 12px;
}

.read-toolbar {
  justify-content: space-between;
  padding: 12px 0;
  border-top: 1px solid #ebeef5;
  border-bottom: 1px solid #ebeef5;
}

.read-toolbar-selection {
  color: #606266;
  font-size: 14px;
}

.pagination {
  margin-top: 16px;
  overflow-x: auto;
  text-align: right;
}

.message-title {
  margin: 0;
  color: #303133;
  font-size: 18px;
  overflow-wrap: anywhere;
}

.message-time {
  margin: 8px 0 16px;
  color: #606266;
  font-size: 13px;
}

.message-body {
  border-top: 1px solid #ebeef5;
  padding-top: 16px;
  color: #303133;
  line-height: 1.7;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
</style>
