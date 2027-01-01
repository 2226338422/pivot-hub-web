<template>
  <el-card v-loading="loading" class="settings-card" shadow="never">
    <header class="settings-header">
      <h1>系统设置</h1>
      <el-tag v-if="loaded" size="small">共 {{ total }} 项配置</el-tag>
      <el-input v-if="total" v-model="keyword" clearable size="small" prefix-icon="el-icon-search"
                :placeholder="activeGroup ? '搜索当前分组的配置' : '搜索全部配置'" class="search" />
    </header>

    <div v-if="loadError">
      <el-alert :title="loadError" type="error" :closable="false" show-icon></el-alert>
      <el-button class="retry-button" size="small" @click="load">重新加载</el-button>
    </div>

    <el-empty v-else-if="loaded && !total" description="暂无有权查看的系统设置" />
    <el-form v-else-if="loaded" @submit.native.prevent="save">
      <div class="layout">
        <nav aria-label="配置分组">
          <button type="button" :class="{ selected: !activeGroup }" @click="selectGroup('')">
            全部配置 <span>{{ total }}</span>
          </button>
          <button v-for="group in groups" :key="group.groupUuid" type="button"
                  :class="{ selected: activeGroup === group.groupUuid }" @click="selectGroup(group.groupUuid)">
            {{ group.groupName }} <span>{{ group.configs.length }}</span>
          </button>
        </nav>
        <main>
          <el-empty v-if="!visibleGroups.length" description="未找到匹配的配置" />
          <section v-for="group in visibleGroups" :key="group.groupUuid">
            <h2><i class="el-icon-folder-opened"></i>{{ group.groupName }} <span>{{ group.configs.length }}</span></h2>
            <el-form-item
              v-for="setting in group.configs"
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
              <el-select
                v-else-if="[configTypes.SINGLE_SELECT, configTypes.MULTI_SELECT].includes(setting.configType) && editable(setting)"
                :id="'setting-' + setting.uuid"
                :multiple="setting.configType === configTypes.MULTI_SELECT"
                :value="setting.configType === configTypes.MULTI_SELECT ? (setting.draft ? setting.draft.split(',') : []) : setting.draft"
                :disabled="saving"
                collapse-tags
                size="small"
                placeholder="请选择"
                @input="setting.draft = Array.isArray($event) ? orderedSelection(setting, $event) : $event"
              >
                <el-option v-for="option in setting.options" :key="option.value" :label="option.label" :value="option.value" />
              </el-select>
              <el-input-number
                v-else-if="setting.configType === configTypes.INTEGER"
                :id="'setting-' + setting.uuid"
                v-model="setting.draft"
                :min="minInteger"
                :max="maxInteger"
                :precision="0"
                size="small"
                :disabled="saving"
              />
              <el-date-picker
                v-else-if="setting.configType === configTypes.DATETIME"
                :id="'setting-' + setting.uuid"
                v-model="setting.draft"
                type="datetime"
                format="yyyy-MM-dd HH:mm:ss"
                value-format="yyyy-MM-dd HH:mm:ss"
                placeholder="请选择日期时间"
                size="small"
                :disabled="saving"
                clearable
              />
              <el-popover v-else-if="setting.configType === configTypes.CUSTOM_MULTI_SELECT"
                          v-model="setting.open" placement="bottom-start" trigger="click" width="300" :disabled="saving">
                <TagsInput v-if="setting.open" :id="'setting-' + setting.uuid" v-model="setting.draft" :disabled="saving" />
                <div class="done"><el-button size="mini" type="text" @click="setting.open = false">完成</el-button></div>
                <button slot="reference" type="button" class="tag-select" :disabled="saving">
                  <el-tag v-for="tag in setting.draft.split(',').filter(Boolean).slice(0, 2)" :key="tag" size="small">{{ tag }}</el-tag>
                  <span v-if="!setting.draft">请选择或输入</span>
                  <span v-else-if="setting.draft.split(',').length > 2">+{{ setting.draft.split(',').length - 2 }}</span>
                  <i class="el-icon-arrow-down"></i>
                </button>
              </el-popover>
              <template v-else-if="editable(setting)">
                <el-input
                  :id="'setting-' + setting.uuid"
                  v-model="setting.draft"
                  :show-password="setting.configKey === 'auth.quick-login.code'"
                  :inputmode="setting.configType === configTypes.DECIMAL ? 'decimal' : undefined"
                  size="small"
                  :disabled="saving"
                />
              </template>
              <div v-else class="setting-value">{{ readOnlyValue(setting) }}</div>
            </el-form-item>
          </section>
        </main>
      </div>
      <footer v-if="settings.some(editable)">
        <span>已修改 {{ changedSettings.length }} 项</span>
        <el-button size="small" :disabled="saving || !changedSettings.length" @click="reset">撤销修改</el-button>
        <el-button type="primary" native-type="submit" size="small" :loading="saving" :disabled="!canSave">保存修改</el-button>
      </footer>
    </el-form>
  </el-card>
</template>

<script>
import { getSystemSettings, saveSystemSettings } from '@/api/system/settings'
import TagsInput, { parseTags } from '@/components/TagsInput.vue'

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
  DATETIME: 7,
  CUSTOM_MULTI_SELECT: 8
})

export default {
  name: 'SystemSettingsView',
  components: { TagsInput },
  data() {
    return {
      groups: [],
      keyword: '',
      activeGroup: '',
      configTypes: CONFIG_TYPES,
      minInteger: MIN_INTEGER,
      maxInteger: MAX_INTEGER,
      loading: false,
      loaded: false,
      loadError: '',
      saving: false,
      active: true
    }
  },
  computed: {
    total() {
      return this.settings.length
    },
    settings() {
      return this.groups.flatMap(group => group.configs)
    },
    visibleGroups() {
      const keyword = this.keyword.trim().toLowerCase()
      const groups = this.groups.filter(group => !this.activeGroup || this.activeGroup === group.groupUuid)
      if (!keyword) return groups
      return groups.map(group => {
        const configs = group.configs.filter(item =>
          [group.groupName, item.configName, item.configKey].join(' ').toLowerCase().includes(keyword))
        return { ...group, configs }
      }).filter(group => group.configs.length)
    },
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
    selectGroup(groupUuid) {
      if (this.activeGroup === groupUuid) return
      this.activeGroup = groupUuid
      this.keyword = ''
    },
    reset() {
      this.settings.forEach(item => {
        item.open = false
        item.draft = item.initialDraft
      })
    },
    editable(setting) {
      if ([CONFIG_TYPES.SINGLE_SELECT, CONFIG_TYPES.MULTI_SELECT].includes(setting.configType)) {
        return Array.isArray(setting.options) && setting.options.length > 0
      }
      return [
        CONFIG_TYPES.TEXT, CONFIG_TYPES.SWITCH,
        CONFIG_TYPES.INTEGER, CONFIG_TYPES.DECIMAL, CONFIG_TYPES.DATETIME,
        CONFIG_TYPES.CUSTOM_MULTI_SELECT
      ].includes(setting.configType)
    },
    orderedSelection(setting, values) {
      const selected = new Set(values)
      return (setting.options || []).map(option => option.value).filter(value => selected.has(value)).join(',')
    },
    initialDraft(setting) {
      const value = setting.configValue ?? ''
      if (setting.configType === CONFIG_TYPES.MULTI_SELECT) {
        return this.orderedSelection(setting, value.split(','))
      }
      if (setting.configType === CONFIG_TYPES.CUSTOM_MULTI_SELECT) return parseTags(value).join(',')
      if (setting.configType === CONFIG_TYPES.SWITCH) return value === 'true' ? 'true' : 'false'
      if (setting.configType === CONFIG_TYPES.INTEGER) {
        const integer = Number(value)
        return /^[+-]?\d+$/.test(value.trim()) && integer >= MIN_INTEGER && integer <= MAX_INTEGER
          ? integer
          : undefined
      }
      if (setting.configType === CONFIG_TYPES.DATETIME) return value.trim() || null
      return value
    },
    validationError(setting) {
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
        const groups = await getSystemSettings()
        this.groups = groups.map(group => ({
          ...group,
          configs: group.configs.map(setting => {
            const draft = this.initialDraft(setting)
            return { ...setting, open: false, draft, initialDraft: draft }
          })
        }))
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
          value: String(setting.draft ?? '')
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
.settings-card {
  --divider: #ebeef5;
  --accent: #409eff;
  --nav-width: 196px;
  --panel-gap: 28px;
  color: #303133;
  font-size: 14px;
}

.settings-header,
footer,
h2,
.tag-select {
  display: flex;
  align-items: center;
  gap: 10px;
}

.settings-header {
  flex-wrap: wrap;
  padding-bottom: 20px;
  border-bottom: 1px solid var(--divider);
}

h1,
h2 {
  margin: 0;
  font-weight: 600;
  line-height: 1.5;
}

h1 {
  font-size: 20px;
}

.search {
  width: 300px;
  max-width: 100%;
  margin-left: auto;
}

.layout {
  display: grid;
  grid-template-columns: var(--nav-width) minmax(0, 1fr);
  column-gap: var(--panel-gap);
  margin: 22px 0;
}

nav {
  padding-right: 16px;
  border-right: 1px solid var(--divider);
}

nav button,
.tag-select {
  box-sizing: border-box;
  width: 100%;
  border: 0;
  border-radius: 5px;
  background: #fff;
  color: #606266;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

nav button {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 42px;
  padding: 10px 14px;
  margin-bottom: 6px;
  overflow-wrap: anywhere;
}

nav button:hover,
nav .selected {
  background: #ecf5ff;
  color: var(--accent);
}

nav .selected {
  font-weight: 600;
}

nav button:focus-visible,
.tag-select:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

main {
  min-width: 0;
}

section + section {
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid var(--divider);
}

h2 {
  margin-bottom: 14px;
  font-size: 16px;
  overflow-wrap: anywhere;
}

h2 i {
  color: var(--accent);
  font-size: 18px;
}

h2 span {
  padding: 1px 8px;
  border-radius: 5px;
  background: #f2f5fa;
  color: #68778c;
  font-size: 12px;
}

.settings-card ::v-deep .el-form-item {
  display: grid;
  grid-template-columns: clamp(150px, 26%, 208px) minmax(0, 500px);
  align-items: center;
  gap: 12px;
  margin: 0;
}

.settings-card ::v-deep .el-form-item + .el-form-item {
  margin-top: 12px;
}

.settings-card ::v-deep .el-form-item::before,
.settings-card ::v-deep .el-form-item::after {
  display: none;
}

.settings-card ::v-deep .el-form-item__label {
  padding: 0;
  line-height: 22px;
  text-align: left;
  overflow-wrap: anywhere;
}

.settings-card ::v-deep .el-form-item__content {
  min-width: 0;
  line-height: 36px;
}

.settings-card ::v-deep .el-form-item__error {
  position: static;
  line-height: 18px;
}

main .el-select,
main .el-input,
main .el-date-editor,
main .el-input-number {
  width: 100%;
}

.tag-select {
  min-height: 34px;
  padding: 4px 10px;
  gap: 6px;
  border: 1px solid #dcdfe6;
  font-size: 13px;
  line-height: 22px;
}

.tag-select:hover:not(:disabled) {
  border-color: #c0c4cc;
}

.tag-select:disabled {
  background: #f5f7fa;
  cursor: not-allowed;
}

.tag-select .el-tag {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tag-select i {
  flex-shrink: 0;
  margin-left: auto;
  color: #909399;
}

.done {
  text-align: right;
}

.setting-value {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.retry-button {
  margin-top: 12px;
}

footer {
  flex-wrap: wrap;
  padding: 18px 0 0 calc(var(--nav-width) + var(--panel-gap));
  border-top: 1px solid var(--divider);
  color: #737e90;
}

footer span {
  margin-right: auto;
}

footer .el-button + .el-button {
  margin-left: 0;
}

@media (max-width: 1000px) {
  .layout {
    display: block;
  }

  nav {
    display: flex;
    gap: 6px;
    overflow-x: auto;
    padding: 0;
    margin-bottom: 16px;
    border: 0;
  }

  nav button {
    flex: none;
    width: auto;
    white-space: nowrap;
  }

  footer {
    padding-left: 0;
  }
}

@media (max-width: 680px) {
  .search {
    width: 100%;
  }

  .settings-card ::v-deep .el-form-item {
    grid-template-columns: minmax(0, 1fr);
    gap: 6px;
  }

  footer span {
    width: 100%;
  }

  footer .el-button {
    flex: 1;
  }
}
</style>
