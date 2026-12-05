<template>
  <section class="ledger-page">
    <el-card shadow="never">
      <div class="page-heading">
        <div>
          <h2>记账</h2>
          <p>当前展示示例账单，可查看导入表单和结果明细。</p>
        </div>
        <el-button type="primary" icon="el-icon-upload2" @click="openImport">导入账单</el-button>
      </div>
      <el-form :inline="true" :model="filters" class="search-form" @submit.native.prevent="search">
        <el-form-item label="账单月份">
          <el-date-picker v-model="filters.month" type="month" value-format="yyyy-MM" format="yyyy 年 MM 月" :clearable="false" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="el-icon-search" @click="search">查询</el-button>
          <el-button @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>
      <div class="monthly-summary">
        <span>本月收入 <strong>{{ formatAmount(summary.income) }}</strong> 元</span>
        <span>本月支出 <strong>{{ formatAmount(summary.expense) }}</strong> 元</span>
        <span>本月结余 <strong>{{ formatAmount(summary.income - summary.expense) }}</strong> 元</span>
      </div>
      <div ref="monthlyChart" class="monthly-chart" role="img" :aria-label="chartDescription" />
      <el-table :data="tableBills" border row-key="uuid" empty-text="本月暂无账单">
        <el-table-column prop="txnDate" label="交易日期" width="120" />
        <el-table-column label="类型" width="85">
          <template slot-scope="scope">
            <el-tag size="small" :type="scope.row.type === 1 ? 'success' : 'warning'">
              {{ scope.row.type === 1 ? '收入' : '支出' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="category" label="分类" min-width="90" />
        <el-table-column label="金额（元）" align="right" min-width="130">
          <template slot-scope="scope">{{ formatAmount(scope.row.amountCents) }}</template>
        </el-table-column>
        <el-table-column prop="counterparty" label="交易方" min-width="140" show-overflow-tooltip />
        <el-table-column prop="remark" label="备注" min-width="160" show-overflow-tooltip />
      </el-table>
      <el-pagination
        class="pagination"
        background
        :current-page="query.pageNum"
        :page-size="query.pageSize"
        :page-sizes="[10, 20, 50]"
        :total="filteredBills.length"
        layout="total, sizes, prev, pager, next"
        @current-change="changePage"
        @size-change="changeSize"
      />
      <h3 class="section-title">导入记录</h3>
      <el-table :data="importBatches" border row-key="uuid">
        <el-table-column prop="fileName" label="文件名" min-width="200" show-overflow-tooltip />
        <el-table-column prop="totalCount" label="总行数" width="90" />
        <el-table-column prop="successCount" label="成功行数" width="100" />
        <el-table-column prop="failCount" label="失败行数" width="100" />
        <el-table-column label="状态" width="110">
          <template slot-scope="scope"><el-tag size="small" type="warning">{{ scope.row.statusName }}</el-tag></template>
        </el-table-column>
        <el-table-column label="操作" width="90" fixed="right">
          <template slot-scope="scope"><el-button type="text" @click="openResult(scope.row)">查看结果</el-button></template>
        </el-table-column>
      </el-table>
    </el-card>
    <ledger-import-dialog :visible.sync="importVisible" @submit="submitImport" />
    <ledger-import-result-dialog :visible.sync="resultVisible" :batch="selectedBatch" />
  </section>
</template>

<script>
import * as echarts from 'echarts'
import LedgerImportDialog from './components/LedgerImportDialog.vue'
import LedgerImportResultDialog from './components/LedgerImportResultDialog.vue'
import { createDemoBills, formatAmount, summarizeBills } from './ledgerRender'

export default {
  name: 'LedgerView',
  components: { LedgerImportDialog, LedgerImportResultDialog },
  data() {
    const bills = createDemoBills()
    const month = bills[0].txnDate.slice(0, 7)
    return {
      bills,
      filters: { month },
      query: { month, pageNum: 1, pageSize: 10 },
      importVisible: false,
      resultVisible: false,
      selectedBatch: null,
      importBatches: [{
        uuid: 'batch-1',
        fileName: `${month}账单.xlsx`,
        totalCount: 6,
        successCount: 4,
        failCount: 2,
        statusName: '部分成功',
        errors: [
          { rowNumber: 4, field: '金额', value: 'abc', message: '请输入有效金额' },
          { rowNumber: 7, field: '交易日期', value: `${month.slice(0, 4)}-13-05`, message: '日期格式或取值错误' }
        ]
      }]
    }
  },
  computed: {
    filteredBills() {
      return this.bills.filter(bill => bill.txnDate.startsWith(this.query.month))
    },
    tableBills() {
      const start = (this.query.pageNum - 1) * this.query.pageSize
      return this.filteredBills.slice(start, start + this.query.pageSize)
    },
    summary() {
      return summarizeBills(this.filteredBills)
    },
    chartDescription() {
      return `${this.query.month}收入${formatAmount(this.summary.income)}元，支出${formatAmount(this.summary.expense)}元`
    }
  },
  watch: {
    'query.month'() {
      this.renderChart()
    }
  },
  mounted() {
    this.chart = echarts.init(this.$refs.monthlyChart)
    this.renderChart()
    window.addEventListener('resize', this.resizeChart)
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.resizeChart)
    this.chart?.dispose()
  },
  methods: {
    formatAmount,
    search() {
      this.query.month = this.filters.month
      this.query.pageNum = 1
    },
    resetQuery() {
      this.filters.month = this.bills[0].txnDate.slice(0, 7)
      this.search()
    },
    changePage(page) {
      this.query.pageNum = page
    },
    changeSize(size) {
      this.query.pageSize = size
      this.query.pageNum = 1
    },
    renderChart() {
      if (!this.chart) return
      this.chart.setOption({
        grid: { left: 70, right: 25, top: 30, bottom: 30 },
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          valueFormatter: value => `${formatAmount(Math.round(value * 100))} 元`
        },
        xAxis: { type: 'category', data: ['收入', '支出'], axisTick: { show: false } },
        yAxis: { type: 'value', name: '元' },
        series: [{
          type: 'bar',
          barMaxWidth: 60,
          data: [this.summary.income / 100, this.summary.expense / 100],
          itemStyle: { color: '#409eff' }
        }]
      })
    },
    resizeChart() {
      this.chart?.resize()
    },
    openImport() {
      this.importVisible = true
    },
    submitImport() {
      this.$message.info('文件已选择，账单解析与入库待后端接口接入')
    },
    openResult(batch) {
      this.selectedBatch = batch
      this.resultVisible = true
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

.search-form {
  margin-bottom: 4px;
}

.monthly-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 16px 32px;
  color: #606266;
}

.monthly-summary strong {
  margin: 0 4px;
  color: #303133;
  font-weight: 500;
}

.monthly-chart {
  width: 100%;
  height: 220px;
  margin-bottom: 16px;
}

.pagination {
  margin-top: 20px;
  text-align: right;
  overflow-x: auto;
}

.section-title {
  margin: 24px 0 16px;
  color: #303133;
  font-size: 16px;
}

@media (max-width: 640px) {
  .page-heading {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
