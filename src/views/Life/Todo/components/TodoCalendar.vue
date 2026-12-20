<template>
  <div class="todo-calendar">
    <div class="calendar-nav">
      <el-date-picker v-model="date" type="month" format="yyyy 年 M 月" size="small"
                      :clearable="false" :editable="false" aria-label="选择年月" />
    </div>
    <el-calendar v-model="date">
      <template slot="dateCell" slot-scope="{ data }">
        <div class="day">
          <span>{{ Number(data.day.slice(-2)) }}</span>
          <el-button type="text" icon="el-icon-plus" :aria-label="data.day + '新增待办'" @click.stop="$emit('add', data.day)" />
        </div>
        <el-button v-if="counts[data.day]" size="mini" type="primary" plain @click.stop="$emit('pick', data.day)">
          {{ counts[data.day] }} 条待办
        </el-button>
      </template>
    </el-calendar>
  </div>
</template>

<script>
import { calendar } from '@/api/business/life/todo'

export default {
  name: 'TodoCalendar',
  data: () => ({ date: new Date(), counts: {} }),
  computed: {
    month() {
      const month = String(this.date.getMonth() + 1).padStart(2, '0')
      return `${this.date.getFullYear()}-${month}`
    }
  },
  watch: { month: { immediate: true, handler: 'load' } },
  methods: {
    async load() {
      const month = this.month
      this.counts = {}
      try {
        const rows = await calendar(month)
        if (month === this.month) this.counts = Object.fromEntries(rows.map(r => [r.day, r.total]))
      } catch (e) { this.$message.error(e.message) }
    }
  }
}
</script>

<style scoped>
.calendar-nav {
  padding: 12px 0;
  border-bottom: 1px solid #ebeef5;
}

.calendar-nav .el-date-editor {
  width: 164px;
}

.todo-calendar ::v-deep .el-calendar__header {
  display: none;
}

.day {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.day button {
  padding: 4px;
}
</style>
