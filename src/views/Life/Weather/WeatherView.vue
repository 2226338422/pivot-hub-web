<template>
  <section class="weather-page">
    <el-card shadow="never">
      <div class="page-heading">
        <div>
          <h2>天气订阅</h2>
          <p>管理城市天气订阅和恶劣天气提醒。</p>
        </div>
        <el-button type="primary" icon="el-icon-plus" @click="openCreate">新增订阅</el-button>
      </div>
      <p class="data-tip">当前展示示例数据</p>
      <el-table :data="cities" border row-key="code" empty-text="暂无城市订阅" class="city-table">
        <el-table-column prop="name" label="城市" min-width="100" />
        <el-table-column prop="weather" label="天气" width="90" />
        <el-table-column label="气温" width="100">
          <template slot-scope="scope">{{ scope.row.temperature }}°C</template>
        </el-table-column>
        <el-table-column prop="wind" label="风向风力" min-width="120" />
        <el-table-column label="湿度" width="90">
          <template slot-scope="scope">{{ scope.row.humidity }}%</template>
        </el-table-column>
        <el-table-column label="更新时间" min-width="180">
          <template slot-scope="scope">{{ formatTime(scope.row.updatedAt) }}</template>
        </el-table-column>
        <el-table-column label="恶劣天气提醒" width="140" align="center">
          <template slot-scope="scope">
            <el-switch
              v-model="scope.row.reminderEnabled"
              :aria-label="scope.row.name + '恶劣天气提醒'"
              @change="changeReminder(scope.row)"
            />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="130" fixed="right">
          <template slot-scope="scope">
            <el-button type="text" @click="openEdit(scope.row)">编辑</el-button>
            <el-button type="text" class="delete-button" @click="removeCity(scope.row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <h3 class="section-heading">天气提醒记录</h3>
      <el-form :inline="true" :model="query" class="search-form" @submit.native.prevent="search">
        <el-form-item label="城市">
          <el-select v-model="query.cityCode" clearable placeholder="全部城市">
            <el-option v-for="city in cityOptions" :key="city.code" :label="city.name" :value="city.code" />
          </el-select>
        </el-form-item>
        <el-form-item label="提醒类型">
          <el-select v-model="query.type" clearable placeholder="全部类型">
            <el-option label="低温提醒" value="cold" />
            <el-option label="大风提醒" value="wind" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="el-icon-search" @click="search">查询</el-button>
          <el-button @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>
      <el-table :data="visibleAlerts" border row-key="id" empty-text="暂无天气提醒记录">
        <el-table-column prop="cityName" label="城市" width="110" />
        <el-table-column label="提醒类型" width="120">
          <template slot-scope="scope">{{ scope.row.type === 'cold' ? '低温提醒' : '大风提醒' }}</template>
        </el-table-column>
        <el-table-column prop="content" label="提醒内容" min-width="260" show-overflow-tooltip />
        <el-table-column label="提醒时间" width="180">
          <template slot-scope="scope">{{ formatTime(scope.row.createdAt) }}</template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template slot-scope="scope"><el-tag type="success" size="small">{{ scope.row.status }}</el-tag></template>
        </el-table-column>
      </el-table>
    </el-card>
    <weather-city-form-dialog
      :visible.sync="formVisible"
      :city="editingCity"
      :city-options="cityOptions"
      :subscribed-codes="subscribedCodes"
      @saved="saved"
    />
  </section>
</template>

<script>
import WeatherCityFormDialog from './components/WeatherCityFormDialog.vue'

export default {
  name: 'WeatherView',
  components: { WeatherCityFormDialog },
  data() {
    const cityOptions = [
      { code: '330100', name: '杭州', weather: '多云', temperature: 12, wind: '东北风 3 级', humidity: 65 },
      { code: '310100', name: '上海', weather: '阴', temperature: 10, wind: '北风 6 级', humidity: 72 },
      { code: '110100', name: '北京', weather: '晴', temperature: -2, wind: '北风 3 级', humidity: 28 },
      { code: '440300', name: '深圳', weather: '晴', temperature: 21, wind: '东北风 3 级', humidity: 58 },
      { code: '510100', name: '成都', weather: '阴', temperature: 9, wind: '北风 1 级', humidity: 80 },
      { code: '320100', name: '南京', weather: '多云', temperature: 8, wind: '东北风 3 级', humidity: 62 }
    ]
    const updatedAt = Date.now()
    return {
      cityOptions,
      cities: cityOptions.slice(0, 3).map(city => ({
        ...city,
        reminderEnabled: city.code !== '330100',
        updatedAt
      })),
      alerts: [
        {
          id: 'demo-beijing-cold',
          cityCode: '110100',
          cityName: '北京',
          type: 'cold',
          content: '当前气温 -2°C，天气寒冷，外出注意保暖。',
          createdAt: updatedAt - 30 * 60 * 1000,
          status: '已推送'
        },
        {
          id: 'demo-shanghai-wind',
          cityCode: '310100',
          cityName: '上海',
          type: 'wind',
          content: '当前北风 6 级，请收好阳台物品，留意出行安全。',
          createdAt: updatedAt - 90 * 60 * 1000,
          status: '已推送'
        }
      ],
      query: { cityCode: '', type: '' },
      filters: { cityCode: '', type: '' },
      formVisible: false,
      editingCity: null
    }
  },
  computed: {
    subscribedCodes() {
      return this.cities.map(city => city.code)
    },
    visibleAlerts() {
      return this.alerts.filter(alert => (
        (!this.filters.cityCode || alert.cityCode === this.filters.cityCode) &&
        (!this.filters.type || alert.type === this.filters.type)
      ))
    }
  },
  methods: {
    openCreate() {
      this.editingCity = null
      this.formVisible = true
    },
    openEdit(city) {
      this.editingCity = city
      this.formVisible = true
    },
    saved(form) {
      if (this.editingCity) {
        const index = this.cities.findIndex(city => city.code === this.editingCity.code)
        if (index < 0) return
        this.$set(this.cities, index, {
          ...this.cities[index],
          reminderEnabled: form.reminderEnabled
        })
        this.$message.success('天气订阅已更新')
        return
      }
      const option = this.cityOptions.find(city => city.code === form.code)
      if (!option || this.subscribedCodes.includes(form.code)) {
        this.$message.warning('该城市已订阅，请选择其他城市')
        return
      }
      this.cities.push({
        ...option,
        reminderEnabled: form.reminderEnabled,
        updatedAt: Date.now()
      })
      this.$message.success('天气订阅已新增')
    },
    async removeCity(city) {
      try {
        await this.$confirm(`确定删除「${city.name}」天气订阅吗？`, '删除天气订阅', {
          type: 'warning',
          confirmButtonText: '删除',
          cancelButtonText: '取消'
        })
      } catch (error) {
        return
      }
      this.cities = this.cities.filter(item => item.code !== city.code)
      this.$message.success('天气订阅已删除')
    },
    changeReminder(city) {
      this.$message.success(`${city.name}天气提醒已${city.reminderEnabled ? '开启' : '关闭'}`)
    },
    search() {
      this.filters = { ...this.query }
    },
    resetQuery() {
      this.query = { cityCode: '', type: '' }
      this.search()
    },
    formatTime(value) {
      if (!value) return '—'
      return new Date(value).toLocaleString('zh-CN', {
        timeZone: 'Asia/Shanghai',
        hour12: false
      })
    }
  }
}
</script>

<style scoped>
.page-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 24px;
}

.page-heading h2 {
  margin: 0 0 8px;
  color: #303133;
}

.page-heading p {
  margin: 0;
  color: #909399;
  font-size: 14px;
}

.data-tip {
  margin: 0 0 16px;
  color: #909399;
  font-size: 13px;
}

.city-table {
  width: 100%;
}

.section-heading {
  margin: 28px 0 18px;
  color: #303133;
  font-size: 16px;
  font-weight: 500;
}

.search-form {
  margin-bottom: 4px;
}

.search-form .el-select {
  width: 180px;
}

.delete-button {
  color: #f56c6c;
}

@media (max-width: 640px) {
  .page-heading {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
