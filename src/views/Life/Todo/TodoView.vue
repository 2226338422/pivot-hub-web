<template>
  <el-card shadow="never">
    <div class="heading">
      <h2>待办清单</h2>
      <el-button type="primary" icon="el-icon-plus" @click="open()">新增待办</el-button>
    </div>
    <el-radio-group v-model="view" size="small">
      <el-radio-button label="list">列表</el-radio-button>
      <el-radio-button label="calendar">日历</el-radio-button>
    </el-radio-group>
    <div v-if="view === 'list'">
      <el-form inline @submit.native.prevent="search">
        <el-form-item label="标题">
          <el-input v-model.trim="title" clearable maxlength="100" placeholder="请输入待办标题" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="statusIndex">
            <el-option v-for="(item,index) in statuses" :key="item.label" :value="index" :label="item.label" />
          </el-select>
        </el-form-item>
        <el-form-item label="截止时间">
          <el-select v-model="period">
            <el-option v-for="item in periods" :key="item.key" :value="item.key" :label="item.label" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="period === 'custom'">
          <el-date-picker v-model="dates" type="daterange" value-format="yyyy-MM-dd"
                          start-placeholder="开始日期" end-placeholder="结束日期" range-separator="至" />
        </el-form-item>
        <el-form-item>
          <el-button native-type="submit" type="primary" icon="el-icon-search">查询</el-button>
          <el-button @click="reset()">重置</el-button>
        </el-form-item>
      </el-form>
      <el-table v-loading="loading" :data="list" border row-key="uuid" empty-text="暂无待办">
        <el-table-column label="标题 / 备注" min-width="200">
          <template slot-scope="{row}">
            <strong :class="{done:row.status === 1}">{{ row.title }}</strong>
            <div class="note">{{ row.remark }}</div>
          </template>
        </el-table-column>
        <el-table-column label="截止时间" width="165">
          <template slot-scope="{row}">
            {{ row.deadline.slice(0,16) }}
            <div v-if="row.autoClose" class="note">到期自动截止</div>
          </template>
        </el-table-column>
        <el-table-column label="提醒时间" width="165">
          <template slot-scope="{row}">
            {{ row.remindEnabled ? row.remindTime.slice(0,16) : '未设置' }}
            <div v-if="row.reminded" class="note">已触发</div>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template slot-scope="{row}">
            <el-tag size="small" :type="['', 'success', 'warning', 'info'][row.status]">{{ stateName(row) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="240" fixed="right">
          <template slot-scope="{row}">
            <el-button v-if="row.status === 0" type="text" @click="edit(row)">编辑</el-button>
            <el-button v-for="action in options(row)" :key="action.label" type="text" :disabled="busy"
                       :class="{ danger: action.danger }" @click="runAction(row, action)">{{ action.label }}</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-pagination background :current-page="pageNum" :page-size="pageSize" :page-sizes="[10,20,50]" :total="total"
                     layout="total, sizes, prev, pager, next" @current-change="load" @size-change="resize" />
    </div>
    <todo-calendar v-else ref="calendar" @pick="reset" @add="open" />
    <todo-form-dialog v-if="visible" :visible.sync="visible" :todo="editing" @saved="refresh" />
  </el-card>
</template>

<script>
import TodoFormDialog from './components/TodoFormDialog.vue'
import TodoCalendar from './components/TodoCalendar.vue'
import {
  pageTodos, detail, completeTodo, undoCompleteTodo, cancelTodo, restoreTodo, deleteTodo
} from '@/api/business/life/todo'

const statuses = [
  { label: '全部状态', params: {} },
  { label: '待完成', params: { status: 0 } },
  { label: '已完成', params: { status: 1 } },
  { label: '已截止', params: { status: 2 } },
  { label: '已取消', params: { status: 3 } }
]

const periods = [
  { label: '全部时间', key: 'all' },
  { label: '今天', key: 'today' },
  { label: '明天', key: 'tomorrow' },
  { label: '近7天', key: 'week' },
  { label: '自定义', key: 'custom' }
]

const statusActions = {
  0: [
    { label: '完成', request: completeTodo },
    { label: '取消待办', request: cancelTodo, confirm: true }
  ],
  1: [{ label: '撤销完成', request: undoCompleteTodo }],
  3: [{ label: '恢复', request: restoreTodo }]
}
const deleteAction = { label: '删除', request: deleteTodo, confirm: true, danger: true }

const pad = n => String(n).padStart(2, '0')
const formatDate = d => [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-')

function deadlineParams(period, start, end) {
  if (period === 'all') return {}
  let last
  if (period === 'custom') {
    if (!start || !end || start > end) return null
    const [year, month, day] = end.split('-').map(Number)
    last = new Date(year, month - 1, day + 1)
  } else {
    const first = new Date()
    if (period === 'tomorrow') first.setDate(first.getDate() + 1)
    start = formatDate(first)
    last = new Date(first)
    last.setDate(last.getDate() + (period === 'week' ? 7 : 1))
  }
  return { deadlineStart: start + ' 00:00:00', deadlineEnd: formatDate(last) + ' 00:00:00' }
}

export default {
  name: 'TodoView',
  components: { TodoFormDialog, TodoCalendar },
  data: () => ({
    statuses, periods, view: 'list', visible: false, editing: {},
    title: '', statusIndex: 0, period: 'all', dates: [], filters: {}, list: [], total: 0, pageNum: 1, pageSize: 10,
    loading: false, busy: false, sequence: 0
  }),
  created() {
    this.load()
  },
  methods: {
    stateName(row) {
      return ['待完成', '已完成', '已截止', '已取消'][row.status]
    },
    options(row) {
      const expired = row.autoClose && Date.parse(row.deadline.replace(' ', 'T')) <= Date.now()
      if (expired) return [deleteAction]
      return [...(statusActions[row.status] || []), deleteAction]
    },
    open(day) { this.editing = day ? { deadline: day + ' 20:00:00' } : {}; this.visible = true },
    async edit(row) {
      try { this.editing = await detail(row.uuid); this.visible = true }
      catch (e) { this.$message.error(e.message) }
    },
    refresh() { if (this.$refs.calendar) this.$refs.calendar.load(); else this.load(this.pageNum) },
    reset(day = '') {
      this.view = 'list'
      this.title = ''
      this.statusIndex = 0
      this.period = day ? 'custom' : 'all'
      this.dates = day ? [day, day] : []
      this.search()
    },
    resize(size) { this.pageSize = size; this.load() },
    search() {
      const dates = deadlineParams(this.period, ...(this.dates || []))
      if (!dates) return this.$message.warning('请选择有效的起止日期')
      this.filters = { title: this.title, ...statuses[this.statusIndex].params, ...dates }
      this.load()
    },
    async load(page = 1) {
      const id = ++this.sequence
      this.loading = true
      try {
        const data = await pageTodos({ ...this.filters, pageNum: page, pageSize: this.pageSize })
        if (id !== this.sequence) return
        if (page > 1 && !data.list.length) return this.load(Math.max(1, data.pages))
        this.list = data.list
        this.total = data.total
        this.pageNum = page
      } catch (e) { this.$message.error(e.message) }
      finally { if (id === this.sequence) this.loading = false }
    },
    async runAction(row, action) {
      if (action.confirm) {
        try { await this.$confirm('确定' + action.label + '「' + row.title + '」？', '提示') }
        catch { return }
      }
      this.busy = true
      try { await action.request(row.uuid); this.$message.success('操作成功') }
      catch (e) { this.$message.error(e.response?.data?.msg || e.message) }
      finally { this.busy = false; this.refresh() }
    }
  }
}
</script>
<style scoped>
.heading {
  display: flex;
  align-items: center;
  gap: 18px;
  flex-wrap: wrap;
  margin-bottom: 20px;
}

h2 {
  margin: 0 auto 0 0;
}

.el-form,
.el-pagination {
  margin-top: 20px;
}

.el-select {
  width: 130px;
}

.el-pagination {
  text-align: right;
  overflow: auto;
}

.note,
.done {
  color: #909399;
}

.note {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  font-size: 13px;
}

.done {
  text-decoration: line-through;
}

.danger {
  color: #f56c6c;
}
</style>
