<template>
  <div class="sort-controls">
    <span class="sort-heading">{{ heading }}</span>
    <div v-for="field in fields" :key="field.key" class="sort-field">
      <span>
        {{ field.label }}
        <em v-if="field.required">*</em>
      </span>
      <el-select
        :value="value[field.key]"
        size="small"
        :clearable="!field.required"
        :placeholder="field.required ? '选择排序' : ' '"
        @change="update(field.key, $event)"
      >
        <el-option
          v-for="option in field.options || options"
          :key="option.value"
          :label="option.label"
          :value="option.value"
        />
      </el-select>
    </div>
    <small v-if="showPriority && fields.length > 1" class="sort-hint">
      优先级：{{ priorityText }}
    </small>
  </div>
</template>

<script>
export default {
  name: 'SortControls',
  props: {
    value: { type: Object, required: true },
    fields: { type: Array, required: true },
    heading: { type: String, default: '排序' },
    options: {
      type: Array,
      default: () => [
        { label: '倒序', value: 0 },
        { label: '升序', value: 1 }
      ]
    },
    showPriority: { type: Boolean, default: true }
  },
  computed: {
    priorityText() {
      return this.fields.map((field) => field.label).join(' → ')
    }
  },
  methods: {
    update(key, selection) {
      const order = selection === '' || selection === undefined ? null : selection
      this.$emit('input', { ...this.value, [key]: order })
      this.$emit('change')
    }
  }
}
</script>

<style scoped>
.sort-controls {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px 22px;
}
.sort-heading {
  min-width: 64px;
  color: #606f84;
  white-space: nowrap;
}
.sort-field {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #606f84;
  font-size: 13px;
  white-space: nowrap;
}
.sort-field em {
  color: #f56c6c;
  font-style: normal;
}
.sort-field .el-select {
  width: 160px;
}
.sort-hint {
  flex-basis: 100%;
  margin-left: 86px;
  color: #909cab;
  font-size: 12px;
}
</style>
