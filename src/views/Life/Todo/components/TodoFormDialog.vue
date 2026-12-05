<template>
  <el-dialog
    :title="form.uuid ? '编辑待办' : '新增待办'"
    :visible="visible"
    width="min(560px, 94vw)"
    :close-on-click-modal="false"
    @update:visible="$emit('update:visible', $event)"
  >
    <el-alert v-if="formError" :title="formError" type="error" :closable="false" show-icon class="form-error" />
    <el-form ref="form" :model="form" :rules="rules" label-width="90px" @submit.native.prevent="submit">
      <el-form-item label="标题" prop="title">
        <el-input v-model="form.title" maxlength="200" show-word-limit placeholder="请输入待办标题" />
      </el-form-item>
      <el-form-item label="备注">
        <el-input v-model="form.content" type="textarea" :rows="3" maxlength="1000" show-word-limit />
      </el-form-item>
      <el-form-item label="截止时间" prop="dueTime">
        <el-date-picker v-model="form.dueTime" type="datetime" value-format="yyyy-MM-dd HH:mm:ss" placeholder="请选择截止时间" />
      </el-form-item>
      <el-form-item label="优先级">
        <el-select v-model="form.priority">
          <el-option label="低" :value="1" />
          <el-option label="中" :value="2" />
          <el-option label="高" :value="3" />
        </el-select>
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="form.status">
          <el-option label="待办" :value="0" />
          <el-option label="已完成" :value="1" />
          <el-option label="已取消" :value="2" />
        </el-select>
      </el-form-item>
      <el-form-item label="到期提醒">
        <el-switch v-model="reminderEnabled" active-text="开启" inactive-text="关闭" />
      </el-form-item>
      <el-form-item v-if="reminderEnabled" label="提醒时间">
        <el-date-picker v-model="form.remindAt" type="datetime" value-format="yyyy-MM-dd HH:mm:ss" placeholder="请选择提醒时间" />
      </el-form-item>
    </el-form>
    <span slot="footer">
      <el-button @click="$emit('update:visible', false)">取消</el-button>
      <el-button type="primary" @click="submit">保存</el-button>
    </span>
  </el-dialog>
</template>

<script>
const emptyForm = () => ({
  uuid: '', title: '', content: '', dueTime: '', priority: 2, status: 0, remindAt: ''
})

export default {
  name: 'TodoFormDialog',
  props: {
    visible: Boolean,
    todo: { type: Object, default: null }
  },
  data() {
    return {
      form: emptyForm(),
      reminderEnabled: false,
      formError: '',
      rules: {
        title: [{ required: true, whitespace: true, message: '请输入待办标题', trigger: 'blur' }],
        dueTime: [{ required: true, message: '请选择截止时间', trigger: 'change' }]
      }
    }
  },
  watch: {
    visible(value) {
      if (value) this.loadForm()
    }
  },
  methods: {
    loadForm() {
      this.form = { ...emptyForm(), ...this.todo }
      this.reminderEnabled = Boolean(this.form.remindAt)
      this.formError = ''
      this.$nextTick(() => this.$refs.form?.clearValidate())
    },
    submit() {
      this.$refs.form.validate(valid => {
        if (!valid) return
        this.formError = ''
        if (this.reminderEnabled && !this.form.remindAt) {
          this.formError = '请选择提醒时间'
          return
        }
        if (this.reminderEnabled && this.form.remindAt > this.form.dueTime) {
          this.formError = '提醒时间不能晚于截止时间'
          return
        }
        this.$emit('saved', {
          ...this.form,
          title: this.form.title.trim(),
          remindAt: this.reminderEnabled ? this.form.remindAt : ''
        })
        this.$emit('update:visible', false)
      })
    }
  }
}
</script>

<style scoped>
.form-error {
  margin-bottom: 16px;
}

.el-date-editor,
.el-select {
  width: 100%;
}
</style>
