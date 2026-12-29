<template>
  <section class="weather-page">
    <header>
      <div>
        <h2>天气助手</h2>
        <p>首个城市为默认城市。</p>
      </div>
      <div class="actions">
        <menu-link menu-code="message_subscription" title="消息订阅" icon="el-icon-bell" />
        <el-button
          type="primary"
          icon="el-icon-plus"
          :disabled="loading || saving || !!loadError"
          :loading="opening"
          @click="openDialog"
        >
          添加城市
        </el-button>
      </div>
    </header>
    <div v-loading="loading" class="weather-list">
      <div v-if="loadError">
        <el-alert :title="loadError" type="error" :closable="false" show-icon />
        <el-button type="text" @click="load">重新加载</el-button>
      </div>
      <el-empty v-else-if="!loading && !cities.length" description="添加城市，查看实时天气和预报" />
      <div v-else class="cards">
        <article v-for="(city, index) in cities" :key="city.uuid">
          <div class="sky" :class="sky(city.live)">
            <div class="location">
              <h3>{{ city.cityName }}</h3>
              <span v-if="index === 0" class="badge">默认</span>
              <el-button
                type="text"
                icon="el-icon-delete"
                :aria-label="'删除' + city.cityName"
                :disabled="loading || saving || opening"
                @click="removeCity(city)"
              >
                删除
              </el-button>
            </div>
            <div v-if="city.live" class="current">
              <strong>{{ measurement(city.live.temperature, '°') }}</strong>
              <div>
                <b>{{ city.live.weather || '—' }}</b>
                <p>
                  {{ wind(city.live.winddirection, city.live.windpower) }} · 湿度 {{ measurement(city.live.humidity, '%') }}
                </p>
              </div>
              <div class="illustration" aria-hidden="true"><i></i></div>
            </div>
            <div v-else class="current">暂无实况</div>
            <small>
              {{ city.province }}
              <template v-if="city.live && city.live.reporttime">
                · {{ city.live.reporttime }} 发布
              </template>
            </small>
          </div>
          <div class="forecast">
            <div v-for="day in city.casts" :key="day.date" class="day">
              <time :datetime="day.date">{{ day.date.slice(5).replace('-', '/') }}</time>
              <span>{{ conditions(day) }}</span>
              <small>{{ wind(day.daywind, day.daypower) }}</small>
              <b>{{ measurement(day.nighttemp, '°') }} / {{ measurement(day.daytemp, '°') }}</b>
            </div>
            <p v-if="!city.casts || !city.casts.length">暂无预报</p>
          </div>
        </article>
      </div>
    </div>
    <weather-city-form-dialog
      :visible.sync="formVisible"
      :saving="saving"
      :city-options="cityOptions"
      @add="addCity"
    />
  </section>
</template>

<script>
import {
  getWeatherDistricts,
  getWeatherList,
  addWeatherCity,
  deleteWeatherCity
} from '@/api/business/life/weather'
import WeatherCityFormDialog from './components/WeatherCityFormDialog.vue'
import MenuLink from '@/components/MenuLink.vue'

function errorMessage(error) {
  return error.response?.data?.msg || error.message || '请求失败，请稍后重试'
}

export default {
  name: 'WeatherView',

  components: {
    MenuLink,
    WeatherCityFormDialog
  },

  data() {
    return {
      cities: [],
      cityOptions: [],
      loading: false,
      opening: false,
      saving: false,
      loadError: '',
      formVisible: false
    }
  },

  mounted() {
    this.load()
  },

  methods: {
    async load() {
      this.loading = true
      this.loadError = ''
      try {
        this.cities = await getWeatherList()
      } catch (error) {
        this.loadError = errorMessage(error)
      } finally {
        this.loading = false
      }
    },

    async openDialog() {
      this.opening = true
      try {
        if (!this.cityOptions.length) this.cityOptions = await getWeatherDistricts()
        this.formVisible = true
      } catch (error) {
        this.$message.error(errorMessage(error))
      } finally {
        this.opening = false
      }
    },

    async addCity(adcode) {
      if (!adcode || this.saving) return
      this.saving = true
      try {
        await addWeatherCity(adcode)
        this.formVisible = false
        this.$message.success('城市已添加')
        await this.load()
      } catch (error) {
        this.$message.error(errorMessage(error))
      } finally {
        this.saving = false
      }
    },

    async removeCity(city) {
      try {
        await this.$confirm(`确定从天气助手中移除「${city.cityName}」吗？`, '删除城市', {
          confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning'
        })
      } catch {
        return
      }
      this.saving = true
      try {
        await deleteWeatherCity(city.uuid)
        this.cities = this.cities.filter(item => item.uuid !== city.uuid)
        this.$message.success('城市已删除')
      } catch (error) {
        this.$message.error(errorMessage(error))
      } finally {
        this.saving = false
      }
    },

    sky(live) {
      const weather = live?.weather || ''
      if (/雪/.test(weather)) return 'snow'
      if (/雨/.test(weather)) return 'rain'
      if (/晴/.test(weather)) return 'sunny'
      return /多云/.test(weather) ? 'partly' : 'cloudy'
    },

    measurement(value, unit) {
      return value == null || value === '' ? '—' : value + unit
    },

    wind(direction, power) {
      const name = direction && !direction.includes('风') ? direction + '风' : direction
      return [name, power == null || power === '' ? '' : power + '级'].filter(Boolean).join(' ') || '—'
    },

    conditions(day) {
      return [...new Set([day.dayweather, day.nightweather].filter(Boolean))].join('转') || '—'
    }
  }
}
</script>

<style scoped>
.weather-page {
  padding: 24px;
  color: #22354c;
}

header,
.location,
.current,
.actions {
  display: flex;
  align-items: center;
}

header {
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 24px;
}

h2,
h3,
p {
  margin: 0;
}

p {
  color: #596f86;
  font-size: 14px;
  margin-top: 6px;
}

.weather-list {
  min-height: 180px;
}

.cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 365px), 1fr));
  gap: 20px;
}

article {
  border-radius: 18px;
  overflow: hidden;
  background: white;
  box-shadow: 0 4px 18px #2449700e;
  border: 1px solid #e4edf6;
}

.sky {
  background: linear-gradient(125deg, #edf6ff, #c7ddf3);
  padding: 14px 22px 18px;
}

.sunny,
.partly {
  background: linear-gradient(125deg, #ecfaff, #b5e2ff);
}

.rain {
  background: linear-gradient(125deg, #e8f1fc, #adc7e2);
}

.location {
  gap: 10px;
}

.location button {
  margin-left: auto;
  color: #435c74;
}

.location button:hover {
  color: #bb3434;
}

.badge {
  font-size: 12px;
  color: #2065ac;
  padding: 3px 9px;
  border-radius: 12px;
  background: #ffffffbc;
}

.current {
  gap: 14px;
  min-height: 88px;
}

strong {
  font-size: 50px;
  font-weight: 500;
  letter-spacing: -2px;
}

small,
.current p {
  font-size: 12px;
  color: #486078;
}

.illustration {
  position: relative;
  margin-left: auto;
  width: 76px;
  height: 78px;
  flex: none;
}

.sunny .illustration::before,
.partly .illustration::before {
  content: '';
  position: absolute;
  right: 6px;
  top: 6px;
  width: 54px;
  height: 54px;
  border-radius: 50%;
  background: linear-gradient(#fff09a, #ffb239);
  box-shadow: 0 0 0 8px #fff6bb55, 0 0 24px #fff9ce;
}

.sunny i {
  display: none;
}

.illustration i {
  position: absolute;
  top: 35px;
  width: 70px;
  height: 24px;
  border-radius: 24px;
  background: linear-gradient(white, #eef7ff);
  filter: drop-shadow(0 4px 5px #436b9222);
}

.illustration i::before,
.illustration i::after {
  content: '';
  position: absolute;
  height: 36px;
  width: 36px;
  border-radius: 50%;
  background: white;
  left: 9px;
  top: -19px;
}

.illustration i::after {
  left: 35px;
  top: -10px;
  width: 26px;
  height: 26px;
}

.rain .illustration::after,
.snow .illustration::after {
  content: '';
  position: absolute;
  bottom: 3px;
  left: 12px;
  width: 4px;
  height: 11px;
  border-radius: 4px;
  background: #498ed8;
  box-shadow: 16px 2px #498ed8, 32px 0 #498ed8;
  transform: skew(-20deg);
}

.snow .illustration::after {
  background: white;
  width: 6px;
  height: 6px;
  box-shadow: 16px 2px white, 32px 0 white;
}

.forecast {
  padding: 12px 20px;
}

.day {
  display: grid;
  grid-template-columns: auto 1fr auto auto;
  gap: 12px;
  align-items: center;
  font-size: 13px;
  padding: 11px 0;
}

.day + .day {
  border-top: 1px solid #eef3f8;
}

.day b {
  min-width: 75px;
  text-align: right;
  font-weight: 500;
}

time {
  color: #637589;
}

@media (max-width: 640px) {
  .weather-page {
    padding: 12px;
  }

  .sky,
  .forecast {
    padding-inline: 14px;
  }

  .day {
    gap: 7px;
  }

  .current {
    gap: 8px;
  }

  strong {
    font-size: 40px;
  }
}
</style>
