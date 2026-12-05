<template>
  <section class="todo-page">
    <el-card shadow="never">
      <div class="page-heading">
        <div>
          <h2>待办清单</h2>
          <p>当前展示示例数据，可查看列表、日历和新增编辑表单。</p>
        </div>
        <el-button type="primary" icon="el-icon-plus" @click="openCreate()">新增待办</el-button>
      </div>
      <el-form :inline="true" :model="filters" class="search-form" @submit.native.prevent="search">
        <el-form-item label="标题">
          <el-input v-model="filters.title" clearable placeholder="请输入待办标题" @keyup.enter.native="search" />
        </el-form-item>
        <el-form-item label="范围">
          <el-select v-model="filters.range">
            <el-option label="全部" value="all" />
            <el-option label="今天" value="today" />
            <el-option label="近 7 天" value="week" />
            <el-option label="已完成" value="done" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="el-icon-search" @click="search">查询</el-button>
          <el-button @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>
      <div class="view-toolbar">
        <el-radio-group v-model="view" size="small">
          <el-radio-button label="list">列表</el-radio-button>
          <el-radio-button label="calendar">日历</el-radio-button>
        </el-radio-group>
      </div>
      <template v-if="view === 'list'">
        <el-table :data="tableTodos" border row-key="uuid" empty-text="暂无待办">
          <el-table-column label="完成" width="65" align="center">
            <template slot-scope="scope">
              <el-checkbox
                :value="scope.row.status === 1"
                :disabled="scope.row.status === 2"
                :aria-label="'完成' + scope.row.title"
                @change="changeStatus(scope.row, $event)"
              />
            </template>
          </el-table-column>
          <el-table-column prop="title" label="标题" min-width="180" show-overflow-tooltip />
          <el-table-column prop="content" label="备注" min-width="180" show-overflow-tooltip />
          <el-table-column label="截止时间" width="165">
            <template slot-scope="scope">{{ scope.row.dueTime.slice(0, 16) }}</template>
          </el-table-column>
          <el-table-column label="优先级" width="90">
            <template slot-scope="scope">
              <el-tag size="small" :type="priorityType(scope.row.priority)">{{ priorityLabel(scope.row.priority) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="提醒时间" width="165">
            <template slot-scope="scope">{{ scope.row.remindAt ? scope.row.remindAt.slice(0, 16) : '未设置' }}</template>
          </el-table-column>
          <el-table-column label="状态" width="90">
            <template slot-scope="scope">
              <el-tag size="small" :type="statusType(scope.row.status)">{{ statusLabel(scope.row.status) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="120" fixed="right">
            <template slot-scope="scope">
              <el-button type="text" @click="openEdit(scope.row)">编辑</el-button>
              <el-button type="text" class="delete-button" @click="removeTodo(scope.row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination
          class="pagination"
          background
          :current-page="query.pageNum"
          :page-size="query.pageSize"
          :page-sizes="[10, 20, 50]"
          :total="filteredTodos.length"
          layout="total, sizes, prev, pager, next"
          @current-change="changePage"
          @size-change="changeSize"
        />
      </template>
      <el-calendar v-else v-model="calendarDate" class="todo-calendar">
        <template slot="dateCell" slot-scope="{ data }">
          <div class="calendar-day-heading">
            <span>{{ Number(data.day.slice(-2)) }}</span>
            <el-button type="text" icon="el-icon-plus" :aria-label="data.day + '新增待办'" @click.stop="openCreate(data.day)" />
          </div>
          <button
            v-for="todo in todosOnDate(data.day)"
            :key="todo.uuid"
            type="button"
            class="calendar-todo"
            :class="{ 'is-done': todo.status === 1 }"
            :title="todo.title"
            @click.stop="openEdit(todo)"
          >
            {{ todo.dueTime.slice(11, 16) }} {{ todo.title }}
          </button>
        </template>
      </el-calendar>
    </el-card>
    <todo-form-dialog :visible.sync="formVisible" :todo="editingTodo" @saved="saveTodo" />
  </section>
</template>

<script>
import TodoFormDialog from './components/TodoFormDialog.vue'
import { createDemoTodos, filterTodos, formatDate } from './todoRender'

export default {
  name: 'TodoView',
  components: { TodoFormDialog },
  data() {
    return {
      todos: createDemoTodos(),
      filters: { title: '', range: 'all' },
      query: { title: '', range: 'all', pageNum: 1, pageSize: 10 },
      view: 'list',
      calendarDate: new Date(),
      formVisible: false,
      editingTodo: null
    }
  },
  computed: {
    filteredTodos() {
      return filterTodos(this.todos, this.query.range).filter(todo => todo.title.includes(this.query.title))
    },
    tableTodos() {
      const start = (this.query.pageNum - 1) * this.query.pageSize
      return this.filteredTodos.slice(start, start + this.query.pageSize)
    }
  },
  methods: {
    search() {
      this.query.title = this.filters.title.trim()
      this.query.range = this.filters.range
      this.query.pageNum = 1
    },
    resetQuery() {
      this.filters = { title: '', range: 'all' }
      this.search()
    },
    changePage(page) {
      this.query.pageNum = page
    },
    changeSize(size) {
      this.query.pageSize = size
      this.query.pageNum = 1
    },
    priorityLabel(value) {
      return { 1: '低', 2: '中', 3: '高' }[value]
    },
    priorityType(value) {
      return { 1: 'info', 2: 'warning', 3: 'danger' }[value]
    },
    statusLabel(value) {
      return { 0: '待办', 1: '已完成', 2: '已取消' }[value]
    },
    statusType(value) {
      return { 0: '', 1: 'success', 2: 'info' }[value]
    },
    todosOnDate(day) {
      return this.filteredTodos.filter(todo => todo.dueTime.startsWith(day))
    },
    openCreate(day) {
      this.editingTodo = { dueTime: `${day || formatDate(new Date())} 18:00:00` }
      this.formVisible = true
    },
    openEdit(todo) {
      this.editingTodo = { ...todo }
      this.formVisible = true
    },
    saveTodo(todo) {
      const index = this.todos.findIndex(item => item.uuid === todo.uuid)
      if (index < 0) this.todos.push({ ...todo, uuid: `demo-${Date.now()}` })
      else this.$set(this.todos, index, todo)
      this.query.pageNum = 1
      this.$message.success('已保存当前页面数据')
    },
    changeStatus(todo, completed) {
      todo.status = completed ? 1 : 0
      this.query.pageNum = 1
    },
    async removeTodo(todo) {
      try {
        await this.$confirm(`确定删除待办「${todo.title}」？`, '删除待办', {
          type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消'
        })
      } catch (error) {
        return
      }
      this.todos = this.todos.filter(item => item.uuid !== todo.uuid)
      this.query.pageNum = 1
      this.$message.success('待办已从当前页面删除')
    }
  }
}
</script>

<style scoped>
.page-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 24px;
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
  margin-bottom: 4px;
}

.view-toolbar {
  margin-bottom: 16px;
}

.pagination {
  margin-top: 20px;
  text-align: right;
  overflow-x: auto;
}

.delete-button {
  color: #f56c6c;
}

.todo-calendar ::v-deep .el-calendar-day {
  min-height: 110px;
  height: auto;
}

.calendar-day-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.calendar-day-heading .el-button {
  padding: 0;
}

.calendar-todo {
  display: block;
  width: 100%;
  margin-top: 6px;
  padding: 4px;
  border: 0;
  background: #ecf5ff;
  color: #409eff;
  text-align: left;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;
}

.is-done {
  color: #909399;
  text-decoration: line-through;
}

@media (max-width: 640px) {
  .page-heading {
    flex-direction: column;
    align-items: flex-start;
  }

  .todo-calendar {
    overflow-x: auto;
  }

  .todo-calendar ::v-deep .el-calendar-table {
    min-width: 630px;
  }
}
</style>
