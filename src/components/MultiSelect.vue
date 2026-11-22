<template>
  <el-select
    class="multi-select"
    v-bind="$attrs"
    :value="value"
    multiple
    collapse-tags
    v-on="$listeners"
  >
    <el-option
      v-for="option in options"
      :key="option.value"
      :value="option.value"
      :label="option.label"
      :title="option.label"
    />
  </el-select>
</template>

<script>
export default {
  name: 'MultiSelect',
  inheritAttrs: false,
  props: {
    value: { type: Array, default: () => [] },
    options: { type: Array, default: () => [] }
  }
}
</script>

<style scoped>
.multi-select {
  width: 180px;
}

.multi-select ::v-deep .el-select__tags {
  box-sizing: border-box;
  flex-wrap: nowrap;
  padding-left: 8px;
}

.multi-select ::v-deep .el-select__tags > span {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  max-width: 100%;
}

.multi-select ::v-deep .el-select__tags .el-tag {
  display: inline-flex;
  align-items: center;
  min-width: 0;
  margin: 0;
  border-color: #d9ecff;
  background-color: #ecf5ff;
  color: #275f98;
}

.multi-select ::v-deep .el-select__tags .el-tag + .el-tag {
  flex-shrink: 0;
  padding: 0 5px;
}

.multi-select ::v-deep .el-select__tags-text {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.multi-select ::v-deep .el-tag .el-tag__close {
  flex-shrink: 0;
  top: 0;
  right: 0;
  margin-left: 4px;
}
</style>
