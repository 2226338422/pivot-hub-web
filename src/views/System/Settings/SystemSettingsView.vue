<template>
  <el-card v-loading="loading" class="settings-card" shadow="never">
    <h1 class="settings-title">系统设置</h1>

    <div v-if="loadError">
      <el-alert :title="loadError" type="error" :closable="false" show-icon></el-alert>
      <el-button class="retry-button" size="small" @click="load">重新加载</el-button>
    </div>

    <el-empty v-else-if="loaded && !settings.length" description="暂无有权查看的系统设置" />
    <el-form v-else-if="loaded" label-position="top" @submit.native.prevent="save">
      <el-form-item
        v-for="setting in settings"
        :key="setting.uuid"
        :label="setting.configName || setting.configKey"
        :for="'setting-' + setting.uuid"
        :error="setting.draft !== setting.initialDraft ? validationError(setting) : ''"
      >
        <el-switch
          v-if="setting.configType === configTypes.SWITCH"
          :id="'setting-' + setting.uuid"
          v-model="setting.draft"
          active-value="true"
          inactive-value="false"
          :disabled="saving"
        />
        <template v-else-if="setting.configType === configTypes.INTEGER">
          <el-input-number
            :id="'setting-' + setting.uuid"
            v-model="setting.draft"
            :min="integerMin(setting)"
            :max="maxInteger"
            :precision="0"
            size="small"
            :disabled="saving"
          />
          <span v-if="setting.configKey === typhoonIntervalKey" class="setting-unit">天</span>
        </template>
        <el-date-picker
          v-else-if="setting.configType === configTypes.DATETIME"
          :id="'setting-' + setting.uuid"
          v-model="setting.draft"
          type="datetime"
          format="yyyy-MM-dd HH:mm:ss"
          value-format="yyyy-MM-dd HH:mm:ss"
          placeholder="北京时间，留空使用任务实际执行时间"
          size="small"
          :disabled="saving"
          clearable
        />
        <template v-else-if="editable(setting)">
          <el-input
            :id="'setting-' + setting.uuid"
            v-model="setting.draft"
            :inputmode="setting.configType === configTypes.DECIMAL ? 'decimal' : undefined"
            size="small"
            :disabled="saving"
          />
        </template>
        <div v-else class="setting-value">{{ readOnlyValue(setting) }}</div>
      </el-form-item>
      <el-button
        v-if="settings.some(editable)"
        type="primary"
        native-type="submit"
        size="small"
        :loading="saving"
        :disabled="!canSave"
      >
        保存
      </el-button>
    </el-form>
  </el-card>
</template>

<script>
import { getSystemSettings, saveSystemSettings } from '@/api/system/settings'

const TYPHOON_INTERVAL_KEY = 'typhoon.forecast.interval_days'
const MIN_INTEGER = -2147483648
const MAX_INTEGER = 2147483647
const DECIMAL_PATTERN = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/
const CONFIG_TYPES = Object.freeze({
  TEXT: 1,
  SWITCH: 2,
  INTEGER: 3,
  DECIMAL: 4,
  SINGLE_SELECT: 5,
  MULTI_SELECT: 6,
  DATETIME: 7
})

export default {
  name: 'SystemSettingsView',
  data() {
    return {
      settings: [],
      configTypes: CONFIG_TYPES,
      typhoonIntervalKey: TYPHOON_INTERVAL_KEY,
      maxInteger: MAX_INTEGER,
      loading: false,
      loaded: false,
      loadError: '',
      saving: false,
      active: true
    }
  },
  computed: {
    changedSettings() {
      return this.settings.filter(setting => this.editable(setting) && setting.draft !== setting.initialDraft)
    },
    canSave() {
      return this.changedSettings.length > 0 && this.changedSettings.every(setting => !this.validationError(setting))
    }
  },
  mounted() {
    this.load()
  },
  beforeDestroy() {
    this.active = false
  },
  methods: {
    editable(setting) {
      return [
        CONFIG_TYPES.TEXT, CONFIG_TYPES.SWITCH,
        CONFIG_TYPES.INTEGER, CONFIG_TYPES.DECIMAL, CONFIG_TYPES.DATETIME
      ].includes(setting.configType)
    },
    integerMin(setting) {
      return setting.configKey === TYPHOON_INTERVAL_KEY ? 1 : MIN_INTEGER
    },
    initialDraft(setting) {
      const value = setting.configValue ?? ''
      if (setting.configType === CONFIG_TYPES.SWITCH) return value === 'true' ? 'true' : 'false'
      if (setting.configType === CONFIG_TYPES.INTEGER) {
        const integer = Number(value)
        return /^[+-]?\d+$/.test(value.trim()) && integer >= this.integerMin(setting) && integer <= MAX_INTEGER
          ? integer
          : undefined
      }
      if (setting.configType === CONFIG_TYPES.DATETIME) return value.trim() || null
      return value
    },
    validationError(setting) {
      if (setting.configKey === TYPHOON_INTERVAL_KEY) {
        const value = String(setting.draft).trim()
        return /^[+]?[0-9]+$/.test(value) && Number(value) > 0 && Number(value) <= MAX_INTEGER
          ? ''
          : '请输入有效的正整数'
      }
      if (setting.configType === CONFIG_TYPES.INTEGER && !Number.isInteger(setting.draft)) {
        return '请输入整数'
      }
      if (setting.configType === CONFIG_TYPES.DECIMAL && !DECIMAL_PATTERN.test(setting.draft.trim())) {
        return '请输入有效的小数'
      }
      if (setting.configType === CONFIG_TYPES.DATETIME && setting.draft) {
        const parsed = new Date(`${setting.draft.replace(' ', 'T')}+08:00`)
        if (Number.isNaN(parsed.getTime())) return '请输入有效的日期时间'
      }
      return ''
    },
    readOnlyValue(setting) {
      if ([CONFIG_TYPES.SINGLE_SELECT, CONFIG_TYPES.MULTI_SELECT].includes(setting.configType)) {
        return setting.configValue == null ? '暂无可用选项' : setting.configValue
      }
      return setting.configValue ?? '未设置'
    },
    async load() {
      if (this.loading) return
      this.loading = true
      this.loadError = ''
      try {
        const settings = await getSystemSettings()
        this.settings = settings.map(setting => {
          const draft = this.initialDraft(setting)
          return { ...setting, draft, initialDraft: draft }
        })
        this.loaded = true
      } catch (error) {
        if (!error.authChanged) this.loadError = error.response?.data?.msg || '加载系统设置失败'
      } finally {
        this.loading = false
      }
    },
    async save() {
      if (!this.loaded || !this.canSave || this.saving) return
      this.saving = true
      try {
        const changes = this.changedSettings
        await saveSystemSettings(changes.map(setting => ({
          key: setting.configKey,
          value: setting.configType === CONFIG_TYPES.DATETIME ? (setting.draft || '') : String(setting.draft)
        })))
        changes.forEach(setting => { setting.initialDraft = setting.draft })
        if (this.active) this.$message.success('系统设置已保存')
      } catch (error) {
        if (this.active && !error.authChanged) this.$message.error(error.response?.data?.msg || '保存系统设置失败')
      } finally {
        this.saving = false
      }
    }
  }
}
</script>

<style scoped>
.settings-card { max-width: 720px; min-height: 100px; }
.settings-title { margin: 0 0 20px; color: #303133; font-size: 16px; font-weight: 600; }
.setting-unit { margin-left: 8px; }
.setting-value { white-space: pre-wrap; overflow-wrap: anywhere; }
.retry-button { margin-top: 12px; }
</style>
