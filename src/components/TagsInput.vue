<template>
  <div class="tags-input" :class="{ 'is-disabled': disabled }" @click.self="$refs.input.focus()">
    <el-tag
      v-for="tag in tags"
      :key="tag"
      size="small"
      :closable="!disabled"
      @close="remove(tag)"
    >{{ tag }}</el-tag>
    <input
      ref="input"
      v-bind="$attrs"
      v-model="pending"
      :disabled="disabled"
      :placeholder="placeholder"
      @keydown="onKeydown"
      @paste="onPaste"
      @blur="add(pending)"
    />
  </div>
</template>

<script>
export function parseTags(value) {
  return [...new Set(value.split(/[,，\s]+/).filter(Boolean))]
}

export default {
  name: 'TagsInput',
  inheritAttrs: false,
  props: {
    placeholder: { type: String, default: '输入后按回车添加，支持批量粘贴' },
    value: { type: String, default: '' },
    disabled: Boolean
  },
  data() {
    return { pending: '' }
  },
  computed: {
    tags() {
      return parseTags(this.value)
    }
  },
  methods: {
    add(text) {
      if (this.disabled || !text) return
      this.$emit('input', parseTags(this.value + ',' + text).join(','))
      this.pending = ''
    },
    remove(tag) {
      if (!this.disabled) this.$emit('input', this.tags.filter(item => item !== tag).join(','))
    },
    onKeydown(event) {
      if (event.isComposing || event.keyCode === 229) return
      if (['Enter', ',', '，'].includes(event.key)) {
        event.preventDefault()
        this.add(this.pending)
      }
    },
    onPaste(event) {
      const text = event.clipboardData.getData('text/plain')
      if (!text) return
      event.preventDefault()
      const { selectionStart, selectionEnd } = event.target
      this.add(this.pending.slice(0, selectionStart) + text + this.pending.slice(selectionEnd))
    }
  }
}
</script>

<style scoped>
.tags-input {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
  padding: 4px 8px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  cursor: text;
}
.tags-input:focus-within { border-color: #409eff; }
.tags-input.is-disabled { background: #f5f7fa; cursor: not-allowed; }
.tags-input .el-tag { max-width: 100%; height: auto; white-space: normal; overflow-wrap: anywhere; }
.tags-input input {
  flex: 1 1 220px;
  min-width: 0;
  height: 22px;
  border: none;
  outline: none;
  background: transparent;
  color: #606266;
  font-size: 13px;
}
</style>
