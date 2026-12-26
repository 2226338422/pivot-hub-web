<template>
  <el-drawer class="todo-editor" :title="todo.ruleEdit ? '编辑周期规则' : todo.uuid ? '编辑待办' : '新增待办'"
             :visible="visible" size="min(480px, 100%)" :wrapper-closable="false"
             @close="$emit('update:visible', false)">
    <el-form label-position="top" @submit.native.prevent="submit">
      <div class="editor-content">
        <el-form-item label="标题" required>
          <el-input v-model.trim="title" placeholder="请输入待办标题" maxlength="100" show-word-limit />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="remark" type="textarea" placeholder="补充待办详情（选填）"
                    :rows="4" resize="vertical" maxlength="1000" show-word-limit />
        </el-form-item>
        <div v-if="todo.ruleEdit" class="options">
          <div class="option">
            <i class="el-icon-lock" aria-hidden="true" />
            <div>{{ todo.repeatLabel }}<small>{{ start }} 至 {{ end }} · 重复设置不可修改</small></div>
          </div>
        </div>
        <el-form-item v-if="!todo.uuid" label="重复方式">
          <el-radio-group v-model="repeatType" size="small" @change="days = []">
            <el-radio-button :label="0">不重复</el-radio-button>
            <el-radio-button :label="1">每天</el-radio-button>
            <el-radio-button :label="2">每周</el-radio-button>
            <el-radio-button :label="3">每月</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item v-if="!todo.uuid && repeatType >= 2" :label="repeatType === 2 ? '星期（可多选）' : '日期（可多选）'" required>
          <el-checkbox-group v-model="days" class="day-picker">
            <el-checkbox-button v-for="day in repeatType === 2 ? 7 : 31" :key="day" :label="day">
              {{ repeatType === 2 ? '一二三四五六日'[day - 1] : day }}
            </el-checkbox-button>
            <el-checkbox-button v-if="repeatType === 3" :label="-1" class="last-day">每月最后一天</el-checkbox-button>
          </el-checkbox-group>
          <small v-if="repeatType === 3">当月不存在的日期将跳过。</small>
        </el-form-item>
        <el-form-item v-if="!todo.uuid && repeatType" label="重复日期范围（最长一年）" required>
          <div class="time-pair range">
            <el-date-picker v-model="start" type="date" :editable="false"
                            value-format="yyyy-MM-dd" placeholder="开始日期" />
            <el-date-picker v-model="end" type="date" :editable="false"
                            value-format="yyyy-MM-dd" placeholder="结束日期" />
          </div>
          <small v-if="start && end && start <= end">今天及以后共匹配 {{ count }} 个日期</small>
        </el-form-item>
        <template v-for="field in fields">
          <el-form-item :key="field.key" :label="field.label" required>
            <div class="time-pair" :class="{ clock: repeatType }">
              <el-date-picker v-if="!repeatType" v-model="field.day" type="date" :editable="false"
                              value-format="yyyy-MM-dd" placeholder="选择日期" />
              <el-time-select v-model="field.time" :editable="false" :picker-options="options" placeholder="选择时间" />
            </div>
          </el-form-item>
          <div v-if="field.key === 'deadline'" key="options" class="options">
            <div class="option">
              <i class="el-icon-time" aria-hidden="true" />
              <div>到期自动截止<small>自动截止后无法补标为已完成</small></div>
              <el-switch v-model="autoClose" aria-label="到期自动截止" />
            </div>
            <div class="option">
              <i class="el-icon-bell" aria-hidden="true" />
              <div>开启提醒<small>提醒时间不能晚于截止时间</small></div>
              <el-switch v-model="remindEnabled" aria-label="开启提醒" @change="onReminderChange" />
            </div>
          </div>
        </template>
      </div>
      <footer>
        <el-button @click="$emit('update:visible', false)">取消</el-button>
        <el-button type="primary" native-type="submit" :loading="saving">保存</el-button>
      </footer>
    </el-form>
  </el-drawer>
</template>

<script>
import { addTodo, updateTodo, updateRepeat } from '@/api/business/life/todo'

function nextTime() {
  const date = new Date(Math.ceil((Date.now() + 3600000) / 300000) * 300000)
  const pad = value => String(value).padStart(2, '0')
  const day = [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-')
  return `${day} ${pad(date.getHours())}:${pad(date.getMinutes())}:00`
}

function field(key, label, value) {
  return { key, label, day: value.slice(0,10), time: value.slice(11,16) }
}
export default {
  name: 'TodoFormDialog',
  props: { visible: Boolean, todo: Object },
  data() {
    const t = this.todo
    const due = t.deadline || nextTime()
    return {
      repeatType: t.repeatType || 0,
      days: t.repeatDays ? t.repeatDays.split(',').map(Number) : [],
      start: t.repeatStartDate || due.slice(0,10),
      end: t.repeatEndDate || '',
      title: t.title || '', remark: t.remark || '', autoClose: !!t.autoClose, remindEnabled: !!t.remindEnabled,
      deadline: field('deadline','截止时间',due),
      reminder: field('reminder','提醒时间',t.remindTime || ''),
      saving: false, options: { start: '00:00', step: '00:05', end: '23:55' }
    }
  },
  computed: {
    fields() { return this.remindEnabled ? [this.deadline, this.reminder] : [this.deadline] },
    tooLong() {
      return Date.parse(this.end) - Date.parse(this.start) > 365 * 86400000
    },
    count() {
      if (this.tooLong || !this.deadline.time) return '—'
      let total = 0
      const today = new Date(Date.now() + 8 * 3600000).toISOString().slice(0,10)
      for (const d = new Date(this.start); d.getTime() <= Date.parse(this.end); d.setUTCDate(d.getUTCDate() + 1)) {
        if (d.toISOString().slice(0,10) < today) continue
        if (this.repeatType === 2 && !this.days.includes(d.getUTCDay() || 7)) continue
        if (this.repeatType === 3 && !this.days.includes(d.getUTCDate())) {
          const last = new Date(d.getTime() + 86400000).getUTCDate() === 1
          if (!last || !this.days.includes(-1)) continue
        }
        total++
      }
      return total
    }
  },
  methods: {
    onReminderChange(enabled) {
      if (!enabled || this.reminder.day || this.reminder.time) return
      this.reminder.day = this.deadline.day
      this.reminder.time = this.deadline.time
    },
    async submit() {
      if (this.saving) return
      if (!this.title || this.fields.some(f => (!this.repeatType && !f.day) || !f.time)) return this.$message.warning('请填写标题和时间')
      if (!this.todo.uuid && this.repeatType) {
        if (!this.start || !this.end || this.start > this.end || this.tooLong) return this.$message.warning('请选择一年内的有效起止日期')
        if (this.repeatType >= 2 && !this.days.length) return this.$message.warning('请选择重复日期')
        if (!this.count) return this.$message.warning('该范围内没有今天或以后的待办')
      }
      const value = f => (this.repeatType ? this.start : f.day) + ' ' + f.time + ':00'
      const deadline = value(this.deadline)
      const remindTime = this.remindEnabled ? value(this.reminder) : null
      if (remindTime && remindTime > deadline) return this.$message.warning('提醒时间不能晚于截止时间')
      this.saving = true
      try {
        const data = {
          title: this.title,
          remark: this.remark,
          deadline,
          autoClose: this.autoClose,
          remindEnabled: this.remindEnabled,
          remindTime
        }
        if (this.repeatType) {
          data.repeatType = this.repeatType
          data.repeatDays = this.repeatType >= 2 ? this.days.join(',') : null
          data.repeatStartDate = this.start
          data.repeatEndDate = this.end
        }
        if (this.todo.ruleEdit) {
          await updateRepeat({ ...data, uuid: this.todo.uuid })
        } else if (this.todo.uuid) {
          await updateTodo({ ...data, uuid: this.todo.uuid })
        } else {
          await addTodo(data)
        }
        this.$message.success('保存成功')
        this.$emit('saved')
        this.$emit('update:visible', false)
      } catch (e) { this.$message.error(e.response?.data?.msg || e.message) }
      finally { this.saving = false }
    }
  }
}
</script>
<style scoped>
.todo-editor ::v-deep .el-drawer__header {
  margin: 0;
  padding: 20px 24px;
  border-bottom: 1px solid #ebeef5;
  color: #303133;
  font-size: 18px;
  font-weight: 600;
}

.todo-editor ::v-deep .el-drawer__body {
  min-height: 0;
}

.el-form {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.editor-content {
  flex: 1;
  overflow-y: auto;
  padding: 22px 24px 4px;
}

.el-form-item {
  margin-bottom: 20px;
}

.editor-content ::v-deep .el-form-item__label {
  padding: 0 0 8px;
  line-height: 20px;
  color: #303133;
  font-weight: 500;
}

.editor-content ::v-deep .el-textarea__inner {
  padding: 10px 15px 24px;
  font-family: inherit;
}

.time-pair {
  display: grid;
  grid-template-columns: 3fr 2fr;
  gap: 12px;
}

.time-pair.range { grid-template-columns: 1fr 1fr; }
.time-pair.clock { grid-template-columns: 1fr; }
.day-picker {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 5px;
}
.last-day { grid-column: span 3; }
.day-picker ::v-deep .el-checkbox-button__inner {
  width: 100%;
  padding: 9px 0;
  border: 1px solid #dcdfe6;
  border-radius: 5px;
}
small { color: #667085; }

.time-pair .el-date-editor {
  width: 100%;
  min-width: 0;
}

.options {
  margin-bottom: 20px;
  padding: 0 16px;
  background: #f7f9fc;
  border: 1px solid #ebeef5;
  border-radius: 8px;
}

.option {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 0;
  font-size: 14px;
  line-height: 20px;
}

.option + .option {
  border-top: 1px solid #e4e7ed;
}

.option i {
  color: #409eff;
  font-size: 18px;
}

.option small {
  display: block;
  margin-top: 3px;
  color: #667085;
  font-size: 12px;
}

.option .el-switch {
  margin-left: auto;
  flex-shrink: 0;
}

footer {
  padding: 16px 24px;
  border-top: 1px solid #ebeef5;
  text-align: right;
}

footer .el-button {
  min-width: 88px;
}

@media (max-width: 400px) {
  .editor-content,
  footer {
    padding-inline: 16px;
  }
  .time-pair, .time-pair.range {
    grid-template-columns: 1fr;
    gap: 8px;
  }

}
</style>
