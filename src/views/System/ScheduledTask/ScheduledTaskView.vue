<template>
  <div class="scheduled-task-page">
    <el-card shadow="never">
      <div class="page-heading">
        <h2>定时任务</h2>
        <p>查看系统定时任务及执行记录。</p>
      </div>

      <el-form :inline="true" :model="query" class="search-form" @submit.native.prevent="search">
        <el-form-item label="任务名称">
          <el-input v-model="query.name" clearable placeholder="请输入任务名称" @keyup.enter.native="search" />
        </el-form-item>
        <el-form-item label="任务编码">
          <el-input v-model="query.code" clearable placeholder="请输入任务编码" @keyup.enter.native="search" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="query.status" clearable placeholder="全部">
            <el-option label="启用" :value="1" />
            <el-option label="停用" :value="0" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="el-icon-search" @click="search">查询</el-button>
          <el-button @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>

      <el-alert v-if="loadError" :title="loadError" type="error" :closable="false" show-icon class="error-alert" />
      <el-button v-if="loadError" type="text" :disabled="loading" @click="loadTasks">重新加载</el-button>

      <el-table v-loading="loading" :data="tasks" border empty-text="暂无定时任务" class="task-table">
        <el-table-column prop="taskCode" label="任务编码" min-width="160" show-overflow-tooltip />
        <el-table-column prop="taskName" label="任务名称" min-width="150" show-overflow-tooltip />
        <el-table-column prop="serviceName" label="所属服务" min-width="120" show-overflow-tooltip />
        <el-table-column prop="cron" label="Cron" min-width="150" show-overflow-tooltip />
        <el-table-column label="状态" width="90" align="center">
          <template slot-scope="scope">
            <el-tag v-if="scope.row.status === 1" size="small">启用</el-tag>
            <el-tag v-else size="small" type="info">停用</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="最近执行" min-width="190">
          <template slot-scope="scope">
            <span v-if="scope.row.latestStartedTime">
              {{ formatTime(scope.row.latestStartedTime) }}
              <el-tag
                v-if="scope.row.latestRunStatus != null"
                :type="runStatusType(scope.row.latestRunStatus)"
                size="mini"
                class="run-status"
              >
                {{ runStatusText(scope.row.latestRunStatus) }}
              </el-tag>
            </span>
            <span v-else>—</span>
          </template>
        </el-table-column>
        <el-table-column prop="latestResultSummary" label="最近结果" min-width="150" show-overflow-tooltip>
          <template slot-scope="scope">{{ scope.row.latestResultSummary || '—' }}</template>
        </el-table-column>
        <el-table-column label="操作" width="175" fixed="right">
          <template slot-scope="scope">
            <el-button
              v-if="scope.row.serviceName === 'system' || scope.row.serviceName === 'business'"
              type="text"
              :disabled="scope.row.status !== 1 || !!runningTaskCode"
              :loading="runningTaskCode === scope.row.taskCode"
              @click="runTaskNow(scope.row)"
            >手动执行</el-button>
            <el-button type="text" @click="openRuns(scope.row)">执行记录</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        class="pagination"
        background
        :current-page="query.pageNum"
        :page-size="query.pageSize"
        :page-sizes="[10, 20, 50, 100]"
        :total="total"
        layout="total, sizes, prev, pager, next"
        @current-change="changePage"
        @size-change="changeSize"
      />
    </el-card>

    <el-dialog
      :title="runTask ? `${runTask.taskName} · 执行记录` : '执行记录'"
      :visible.sync="runsVisible"
      width="min(960px, 94vw)"
      :close-on-click-modal="false"
    >
      <el-alert v-if="runsError" :title="runsError" type="error" :closable="false" show-icon class="error-alert" />
      <el-table v-loading="runsLoading" :data="runs" border empty-text="暂无执行记录">
        <el-table-column label="开始时间" min-width="170">
          <template slot-scope="scope">{{ formatTime(scope.row.startedTime) }}</template>
        </el-table-column>
        <el-table-column label="结束时间" min-width="170">
          <template slot-scope="scope">{{ formatTime(scope.row.finishedTime) }}</template>
        </el-table-column>
        <el-table-column label="状态" width="100" align="center">
          <template slot-scope="scope">
            <el-tag :type="runStatusType(scope.row.status)" size="small">
              {{ runStatusText(scope.row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="resultSummary" label="执行结果" min-width="180" show-overflow-tooltip>
          <template slot-scope="scope">{{ scope.row.resultSummary || '—' }}</template>
        </el-table-column>
        <el-table-column label="操作" width="80">
          <template slot-scope="scope">
            <el-button type="text" :disabled="detailLoading" @click="openRunDetail(scope.row.uuid)">详情</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-pagination
        class="pagination"
        background
        :current-page="runQuery.pageNum"
        :page-size="runQuery.pageSize"
        :page-sizes="[10, 20, 50]"
        :total="runTotal"
        layout="total, sizes, prev, pager, next"
        @current-change="changeRunPage"
        @size-change="changeRunSize"
      />
      <div slot="footer"><el-button @click="runsVisible = false">关闭</el-button></div>
    </el-dialog>

    <el-dialog
      title="执行记录详情"
      :visible.sync="detailVisible"
      width="min(760px, 94vw)"
      append-to-body
    >
      <el-descriptions v-if="runDetail" :column="2" border>
        <el-descriptions-item label="执行状态">{{ runStatusText(runDetail.status) }}</el-descriptions-item>
        <el-descriptions-item label="执行结果">{{ runDetail.resultSummary || '—' }}</el-descriptions-item>
        <el-descriptions-item label="开始时间">{{ formatTime(runDetail.startedTime) }}</el-descriptions-item>
        <el-descriptions-item label="结束时间">{{ formatTime(runDetail.finishedTime) }}</el-descriptions-item>
        <el-descriptions-item label="失败原因" :span="2">{{ runDetail.errorMessage || '—' }}</el-descriptions-item>
        <el-descriptions-item label="结果明细" :span="2">
          <pre class="result-json">{{ formatJson(runDetail.resultJson) }}</pre>
        </el-descriptions-item>
      </el-descriptions>
      <div slot="footer"><el-button @click="detailVisible = false">关闭</el-button></div>
    </el-dialog>
  </div>
</template>

<script>
import { getScheduledTaskPage, getScheduledTaskRunDetail, getScheduledTaskRuns, runScheduledTask } from '@/api/system/scheduledTask'
import { getResultData } from '@/utils/result'

export default {
  name: 'ScheduledTaskView',
  data() {
    return {
      query: { name: '', code: '', status: '', pageNum: 1, pageSize: 10 },
      tasks: [], total: 0, loading: false, loadError: '', loadSeq: 0,
      runningTaskCode: '',
      runsVisible: false, runTask: null, runs: [], runTotal: 0,
      runQuery: { pageNum: 1, pageSize: 10 }, runsLoading: false, runsError: '', runSeq: 0,
      detailVisible: false, detailLoading: false, runDetail: null, pageActive: true
    }
  },
  computed: {
    authVersion() { return this.$store.state.common.authVersion }
  },
  watch: {
    authVersion() {
      this.loadSeq += 1
      this.runSeq += 1
      this.tasks = []
      this.total = 0
      this.loading = false
      this.runsLoading = false
      this.runsVisible = false
      this.detailVisible = false
    }
  },
  created() { this.loadTasks() },
  beforeDestroy() { this.pageActive = false; this.loadSeq += 1; this.runSeq += 1 },
  methods: {
    async loadTasks() {
      const seq = ++this.loadSeq
      const authVersion = this.authVersion
      this.loading = true
      this.loadError = ''
      try {
        const params = { ...this.query }
        if (params.status === '') delete params.status
        const page = getResultData(await getScheduledTaskPage(params))
        if (seq !== this.loadSeq || authVersion !== this.authVersion) return
        if (!page || !Array.isArray(page.list) || typeof page.total !== 'number') throw new Error('定时任务列表数据格式不正确')
        this.tasks = page.list
        this.total = page.total
      } catch (error) {
        if (seq === this.loadSeq && authVersion === this.authVersion && !error.authChanged) {
          this.tasks = []
          this.total = 0
          this.loadError = this.errorMessage(error, '定时任务加载失败')
        }
      } finally {
        if (seq === this.loadSeq && authVersion === this.authVersion) this.loading = false
      }
    },
    search() { this.query.pageNum = 1; this.loadTasks() },
    resetQuery() { this.query.name = ''; this.query.code = ''; this.query.status = ''; this.search() },
    changePage(page) { this.query.pageNum = page; this.loadTasks() },
    changeSize(size) { this.query.pageSize = size; this.search() },
    async runTaskNow(task) {
      if (this.runningTaskCode || task.status !== 1) return
      const authVersion = this.authVersion
      let requested = false
      this.runningTaskCode = task.taskCode
      try {
        await this.$confirm(`确定立即执行「${task.taskName}」一次吗？符合条件的提醒将正常发送。`, '手动执行', {
          type: 'warning', confirmButtonText: '执行', cancelButtonText: '取消'
        })
        if (!this.pageActive || authVersion !== this.authVersion) return
        requested = true
        const status = getResultData(await runScheduledTask(task.taskCode))
        if (!this.pageActive || authVersion !== this.authVersion) return
        if (status === 1) this.$message.success('任务执行完成')
        else this.$message.warning('任务执行失败，请查看执行记录')
      } catch (error) {
        if (this.pageActive && authVersion === this.authVersion && error !== 'cancel' && error !== 'close' && !error.authChanged) {
          this.$message.error(this.errorMessage(error, '手动执行请求失败，请查看执行记录'))
        }
      } finally {
        this.runningTaskCode = ''
        if (requested && this.pageActive && authVersion === this.authVersion) {
          this.loadTasks()
          if (this.runsVisible && this.runTask.taskCode === task.taskCode) this.loadRuns()
        }
      }
    },
    openRuns(task) {
      this.runTask = task
      this.runQuery.pageNum = 1
      this.runs = []
      this.runTotal = 0
      this.runsVisible = true
      this.loadRuns()
    },
    async loadRuns() {
      if (!this.runTask) return
      const seq = ++this.runSeq
      this.runsLoading = true
      this.runsError = ''
      try {
        const page = getResultData(await getScheduledTaskRuns(this.runTask.taskCode, { ...this.runQuery }))
        if (seq !== this.runSeq || !this.runsVisible) return
        if (!page || !Array.isArray(page.list) || typeof page.total !== 'number') throw new Error('执行记录数据格式不正确')
        this.runs = page.list
        this.runTotal = page.total
      } catch (error) {
        if (seq === this.runSeq && this.runsVisible && !error.authChanged) {
          this.runs = []
          this.runTotal = 0
          this.runsError = this.errorMessage(error, '执行记录加载失败')
        }
      } finally {
        if (seq === this.runSeq) this.runsLoading = false
      }
    },
    changeRunPage(page) { this.runQuery.pageNum = page; this.loadRuns() },
    changeRunSize(size) { this.runQuery.pageSize = size; this.runQuery.pageNum = 1; this.loadRuns() },
    async openRunDetail(runId) {
      if (this.detailLoading) return
      this.detailLoading = true
      try {
        this.runDetail = getResultData(await getScheduledTaskRunDetail(runId))
        this.detailVisible = true
      } catch (error) {
        if (!error.authChanged) this.$message.error(this.errorMessage(error, '执行记录详情加载失败'))
      } finally {
        this.detailLoading = false
      }
    },
    runStatusText(status) {
      return { 0: '执行中', 1: '成功', 2: '失败' }[status] || '—'
    },
    runStatusType(status) {
      return { 0: 'warning', 1: 'success', 2: 'danger' }[status] || 'info'
    },
    formatTime(value) {
      if (!value) return '—'
      const date = new Date(value)
      return Number.isNaN(date.getTime()) ? value : date.toLocaleString('zh-CN', { hour12: false })
    },
    formatJson(value) {
      if (!value) return '—'
      try { return JSON.stringify(typeof value === 'string' ? JSON.parse(value) : value, null, 2) } catch (error) { return value }
    },
    errorMessage(error, fallback) {
      return (error.response && error.response.data && error.response.data.msg) || error.message || fallback
    }
  }
}
</script>

<style scoped>
.page-heading { margin-bottom: 24px; }
.page-heading h2 { margin: 0 0 8px; color: #303133; }
.page-heading p { margin: 0; color: #909399; font-size: 14px; }
.search-form { margin-bottom: 4px; }
.error-alert { margin-bottom: 12px; }
.task-table { width: 100%; }
.run-status { margin-left: 6px; }
.pagination { margin-top: 20px; text-align: right; overflow-x: auto; }
.result-json { margin: 0; max-height: 360px; overflow: auto; white-space: pre-wrap; word-break: break-all; }
</style>
