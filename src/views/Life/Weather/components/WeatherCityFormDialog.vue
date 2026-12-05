<template>
  <el-dialog
    :title="city ? '编辑天气订阅' : '新增天气订阅'"
    :visible="visible"
    width="480px"
    :close-on-click-modal="false"
    class="weather-city-dialog"
    @update:visible="$emit('update:visible', $event)"
  >
    <el-form ref="form" :model="form" :rules="rules" label-width="100px" @submit.native.prevent="submit">
      <el-form-item label="城市" prop="code">
        <el-select
          v-model="form.code"
          filterable
          :disabled="!!city"
          placeholder="请选择城市"
          no-match-text="没有匹配的城市"
          no-data-text="所有示例城市均已订阅"
          class="city-select"
        >
          <el-option v-for="option in availableCities" :key="option.code" :label="option.name" :value="option.code" />
        </el-select>
      </el-form-item>
      <el-form-item label="恶劣天气提醒">
        <el-switch v-model="form.reminderEnabled" active-text="开启" inactive-text="关闭" />
      </el-form-item>
    </el-form>
    <span slot="footer">
      <el-button @click="close">取消</el-button>
      <el-button type="primary" @click="submit">保存</el-button>
    </span>
  </el-dialog>
</template>

<script>
export default {
  name: 'WeatherCityFormDialog',
  props: {
    visible: Boolean,
    city: { type: Object, default: null },
    cityOptions: { type: Array, default: () => [] },
    subscribedCodes: { type: Array, default: () => [] }
  },
  data() {
    return {
      form: { code: '', reminderEnabled: true },
      rules: {
        code: [{ required: true, message: '请选择城市', trigger: 'change' }]
      }
    }
  },
  computed: {
    availableCities() {
      return this.cityOptions.filter(option => (
        !this.subscribedCodes.includes(option.code) || (this.city && option.code === this.city.code)
      ))
    }
  },
  watch: {
    visible(value) {
      if (value) this.loadForm()
    }
  },
  methods: {
    loadForm() {
      this.form = this.city
        ? { code: this.city.code, reminderEnabled: this.city.reminderEnabled }
        : { code: '', reminderEnabled: true }
      this.$nextTick(() => {
        if (this.$refs.form) this.$refs.form.clearValidate()
      })
    },
    submit() {
      if (!this.$refs.form) return
      this.$refs.form.validate(valid => {
        if (!valid) return
        const option = this.availableCities.find(city => city.code === this.form.code)
        if (!option) {
          this.$message.warning('该城市已订阅，请选择其他城市')
          return
        }
        this.$emit('saved', { ...this.form })
        this.close()
      })
    },
    close() {
      this.$emit('update:visible', false)
    }
  }
}
</script>

<style scoped>
.city-select {
  width: 100%;
}

.weather-city-dialog ::v-deep .el-dialog {
  max-width: calc(100% - 32px);
}
</style>
