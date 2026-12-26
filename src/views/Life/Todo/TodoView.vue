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
          <el-select v-model="statusIndex" @change="onStatus">
            <el-option v-for="(item,index) in statuses" :key="item.label" :value="index" :label="item.label" />
          </el-select>
        </el-form-item>
        <el-form-item label="截止时间">
          <el-select v-model="period">
            <el-option v-for="item in periods" :key="item.key" :value="item.key" :label="item.label" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="period === 'custom'">
          <el-date-picker v-model="dates" type="daterange" @change="onDates" value-format="yyyy-MM-dd"
                          start-placeholder="开始日期" end-placeholder="结束日期" range-separator="至" />
        </el-form-item>
        <el-form-item>
          <el-checkbox v-model="latest" @change="search">周期待办仅显示最近一期</el-checkbox>
        </el-form-item>
        <el-form-item>
          <el-button native-type="submit" type="primary" icon="el-icon-search">查询</el-button>
          <el-button @click="reset()">重置</el-button>
        </el-form-item>
      </el-form>
      <el-table v-loading="loading" :data="list" border row-key="uuid" empty-text="暂无待办">
        <el-table-column label="标题 / 备注" min-width="200">
          <template slot-scope="{row}">
            <div class="todo-title">
              <strong :class="{done:row.status === 1}">{{ row.title }}</strong>
              <button v-if="row.repeatUuid" type="button" class="repeat-badge"
                      title="查看周期规则" :aria-label="'查看「' + row.title + '」的周期规则'" @click="showRule(row)">
                <i class="el-icon-refresh" aria-hidden="true"></i>周期
              </button>
            </div>
            <div v-if="row.remark" class="note">{{ row.remark }}</div>
          </template>
        </el-table-column>
        <el-table-column label="截止时间" width="185">
          <template slot-scope="{row}">
            {{ row.deadline.slice(0,16) }}
            <div v-if="row.autoClose" class="note">到期自动截止</div>
          </template>
        </el-table-column>
        <el-table-column label="提醒时间" width="185">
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
        <el-table-column label="操作" width="400" fixed="right" class-name="todo-actions">
          <template slot-scope="{row}">
            <el-button v-if="!row.repeatUuid && row.status === 0 && !expired(row)" type="text" :disabled="busy" @click="edit(row)">编辑</el-button>
            <el-button v-if="row.repeatUuid" type="text" :disabled="busy" @click="edit(row, true)">编辑周期规则</el-button>
            <el-button v-for="action in options(row)" :key="action.label" type="text" :disabled="busy"
                       :class="{ danger: action.danger }" @click="choose(row, action)">{{ action.label }}</el-button>
            <el-dropdown v-if="row.repeatUuid || canMute(row)" trigger="click" class="more" @command="choose(row, $event)">
              <el-button type="text" :disabled="busy">更多<i class="el-icon-arrow-down" /></el-button>
              <el-dropdown-menu slot="dropdown">
                <el-dropdown-item v-if="row.repeatUuid" :command="ruleAction">查看周期规则</el-dropdown-item>
                <el-dropdown-item v-if="canMute(row)" :command="muteAction">取消提醒</el-dropdown-item>
                <el-dropdown-item :command="deleteAction"><span class="danger">删除</span></el-dropdown-item>
              </el-dropdown-menu>
            </el-dropdown>
          </template>
        </el-table-column>
      </el-table>
      <el-pagination background :current-page="pageNum" :page-size="pageSize" :page-sizes="[10,20,50]" :total="total"
                     layout="total, sizes, prev, pager, next" @current-change="load" @size-change="resize" />
    </div>
    <todo-calendar v-else ref="calendar" @pick="reset" @add="open" />
    <el-dialog v-if="choice" :visible="true" :title="choice.action.label + '「' + choice.row.title + '」'"
               width="min(420px, 94%)" append-to-body @close="choice = null">
      <el-radio-group v-if="choice.action === muteAction" v-model="scope" class="mute-scope">
        <el-radio :label="1" :disabled="!canMuteCurrent(choice.row)">仅取消该批次提醒</el-radio>
        <el-radio :label="2">取消所有未到期提醒</el-radio>
      </el-radio-group>
      <el-radio-group v-else v-model="scope">
        <el-radio :label="1">仅本次</el-radio>
        <el-radio :label="2">所有未到期</el-radio>
      </el-radio-group>
      <p v-if="choice.action === muteAction" class="note">
        {{ scope === 2 ? '取消所有未到期且尚未触发的提醒，并关闭周期规则的提醒。' : '仅影响当前这条待办。' }}
      </p>
      <p v-else-if="scope === 2" class="note">{{ choice.action.hint }}</p>
      <div slot="footer">
        <el-button @click="choice = null">返回</el-button>
        <el-button :type="choice.action.danger ? 'danger' : 'primary'" @click="applyChoice">确定</el-button>
      </div>
    </el-dialog>
    <todo-form-dialog v-if="visible" :visible.sync="visible" :todo="editing" @saved="refresh" />
  </el-card>
</template>

<script>
import TodoFormDialog from './components/TodoFormDialog.vue'
import TodoCalendar from './components/TodoCalendar.vue'
import {
  pageTodos, detail, repeatDetail, cancelReminder, completeTodo, undoCompleteTodo, cancelTodo, restoreTodo, deleteTodo,
  cancelRepeat, restoreRepeat, deleteRepeat, cancelRepeatReminder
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
    { label: '取消待办', request: cancelTodo, repeatRequest: cancelRepeat, confirm: true, hint: '取消周期规则和所有未到期的待完成记录。' }
  ],
  1: [{ label: '撤销完成', request: undoCompleteTodo }],
  3: [{ label: '恢复', request: restoreTodo, repeatRequest: restoreRepeat, hint: '恢复该周期所有未到期的已取消待办，包括单独取消的期次，并重新启用规则。' }]
}
const ruleAction = { label: '查看周期规则' }
const muteAction = { label: '取消提醒', request: cancelReminder, repeatRequest: cancelRepeatReminder, confirm: true }
const deleteAction = { label: '删除', request: deleteTodo, repeatRequest: deleteRepeat, hint: '删除周期规则和所有未到期记录，包括提前完成的期次。无法恢复。', confirm: true, danger: true }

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
    latest: true, choice: null, scope: 1,
    deleteAction, ruleAction, muteAction,
    statuses, periods, view: 'list', visible: false, editing: {},
    title: '', statusIndex: 0, period: 'all', dates: [], filters: { onlyLatestRepeat: true }, list: [], total: 0, pageNum: 1, pageSize: 10,
    loading: false, busy: false, sequence: 0
  }),
  created() {
    this.load()
  },
  methods: {
    stateName(row) {
      return ['待完成', '已完成', '已截止', '已取消'][row.status]
    },
    onStatus(index) {
      if (statuses[index].params.status === 2) this.latest = false
    },
    onDates(range) {
      if (range && range[1] < formatDate(new Date())) this.latest = false
    },
    canMute(row) {
      return !!row.repeatUuid || this.canMuteCurrent(row)
    },
    canMuteCurrent(row) {
      return row.remindEnabled && !row.reminded && (row.status === 0 || row.status === 2)
    },
    expired(row) {
      return row.autoClose && Date.parse(row.deadline.replace(' ', 'T') + '+08:00') <= Date.now()
    },
    options(row) {
      const actions = this.expired(row) ? [] : statusActions[row.status] || []
      return row.repeatUuid || this.canMute(row) ? actions : [...actions, deleteAction]
    },
    choose(row, action) {
      if (this.busy) return
      if (action === ruleAction) return this.showRule(row)
      if (row.repeatUuid && action.repeatRequest) {
        this.scope = action === muteAction && !this.canMuteCurrent(row) ? 2 : 1
        this.choice = { row, action }
      } else {
        this.runAction(row, action, 1)
      }
    },
    applyChoice() {
      const { row, action } = this.choice
      this.choice = null
      this.runAction(row, action, this.scope)
    },
    repeatLabel(rule) {
      const days = (rule.repeatDays || '').split(',').map(Number)
      if (rule.repeatType === 2) return '每周' + days.map(d => '一二三四五六日'[d - 1]).join('、')
      if (rule.repeatType === 3) return '每月' + days.map(d => d === -1 ? '最后一天' : d + '日').join('、')
      return '每天'
    },
    async showRule(row) {
      try {
        const rule = await repeatDetail(row.uuid)
        const text = this.repeatLabel(rule)
        const reminder = rule.remindEnabled ? '当天 ' + rule.remindTime.slice(11,16) + ' 提醒' : '未开启提醒'
        this.$alert(rule.repeatStartDate + ' 至 ' + rule.repeatEndDate + '，' + text + ' ' +
          rule.deadline.slice(11,16) + ' 截止，' + reminder + (['（生效）', '（已取消）', '（已删除）'][rule.status] || ''), '周期规则')
          .catch(() => {})
      } catch (e) { this.$message.error(e.message) }
    },
    open(day) { this.editing = day ? { deadline: day + ' 20:00:00' } : {}; this.visible = true },
    async edit(row, ruleEdit = false) {
      this.busy = true
      try {
        if (ruleEdit) {
          const rule = await repeatDetail(row.uuid)
          if (rule.status === 2) return this.$message.warning('周期规则已删除')
          this.editing = { ...rule, ruleEdit, repeatLabel: this.repeatLabel(rule), uuid: row.uuid }
        } else {
          this.editing = await detail(row.uuid)
        }
        this.visible = true
      } catch (e) { this.$message.error(e.message) }
      finally { this.busy = false }
    },
    refresh() { if (this.$refs.calendar) this.$refs.calendar.load(); else this.load(this.pageNum) },
    reset(day = '') {
      this.view = 'list'
      this.latest = !day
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
      this.filters = { onlyLatestRepeat: this.latest, title: this.title, ...statuses[this.statusIndex].params, ...dates }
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
    async runAction(row, action, scope) {
      if (action.confirm && !(row.repeatUuid && action.repeatRequest)) {
        const message = '确定' + action.label + '「' + row.title + '」？'
        try { await this.$confirm(message, '提示') }
        catch { return }
      }
      this.busy = true
      const request = scope === 2 && row.repeatUuid ? action.repeatRequest : action.request
      try { await request(row.uuid); this.$message.success('操作成功') }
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

.todo-title {
  display: flex;
  align-items: center;
  gap: 8px;
}

.todo-title strong {
  min-width: 0;
  word-break: normal;
  overflow-wrap: anywhere;
}

.repeat-badge {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  gap: 4px;
  padding: 0 7px;
  border: 1px solid #cce1fa;
  border-radius: 12px;
  background: #eff6ff;
  color: #2563a8;
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  line-height: 20px;
  cursor: pointer;
}

.repeat-badge:hover,
.repeat-badge:focus-visible {
  background: #deeeff;
  border-color: #80baff;
}

.todo-title + .note {
  margin-top: 4px;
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

.mute-scope {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
}
.mute-scope .el-radio { margin: 0; }

::v-deep .todo-actions .el-button + .el-button,
.more { margin-left: 20px; }

.danger {
  color: #f56c6c;
}
</style>
