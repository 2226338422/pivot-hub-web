<template>
  <el-dialog
    title="添加城市"
    :visible="visible"
    width="min(420px, 92vw)"
    :show-close="!saving"
    :close-on-press-escape="!saving"
    :close-on-click-modal="false"
    @update:visible="$emit('update:visible', $event)"
    @open="adcode = ''"
  >
    <el-select
      v-model="adcode"
      filterable
      :disabled="saving"
      placeholder="搜索省份、城市或区县"
      no-match-text="没有匹配的地区"
      no-data-text="暂无地区数据"
    >
      <el-option
        v-for="city in cityOptions"
        :key="city.adcode"
        :label="city.province + ' · ' + city.cityName"
        :value="city.adcode"
      />
    </el-select>
    <span slot="footer">
      <el-button :disabled="saving" @click="$emit('update:visible', false)">取消</el-button>
      <el-button
        type="primary"
        :loading="saving"
        :disabled="!adcode"
        @click="$emit('add', adcode)"
      >
        添加
      </el-button>
    </span>
  </el-dialog>
</template>

<script>
export default {
  name: 'WeatherCityFormDialog',

  props: {
    visible: Boolean,
    saving: Boolean,
    cityOptions: {
      type: Array,
      default: () => []
    }
  },

  data() {
    return { adcode: '' }
  }
}
</script>

<style scoped>
.el-select {
  width: 100%;
}
</style>
