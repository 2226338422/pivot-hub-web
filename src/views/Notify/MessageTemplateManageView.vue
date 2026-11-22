<template>
  <section class="template-page">
    <el-card shadow="never">
      <h2 class="page-title">消息模板管理</h2>
      <el-form class="search-bar" @submit.native.prevent="search">
        <el-input
          v-model="keyWord"
          class="search-input"
          aria-label="搜索消息类型编码或名称"
          placeholder="搜索消息类型编码或名称"
          clearable
          @clear="search"
        />
        <el-button type="primary" native-type="submit">查询</el-button>
      </el-form>
      <el-alert
        v-if="loadError"
        :title="loadError"
        type="error"
        :closable="false"
        show-icon
      />
      <el-button v-if="loadError" type="text" :disabled="loading" @click="load">
        重新加载
      </el-button>

      <el-table v-loading="loading" :data="templates" row-key="uuid" empty-text="暂无消息模板">
        <el-table-column prop="messageTypeName" label="消息类型" min-width="120" />
        <el-table-column prop="bodyTemplate" label="正文模板" min-width="300" show-overflow-tooltip />
        <el-table-column label="更新时间" width="180">
          <template slot-scope="{ row }">{{ formatTime(row.updateTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="120">
          <template slot-scope="{ row }">
            <el-button type="text" :disabled="detailLoading" @click="openTemplate(row, true)">
              查看
            </el-button>
            <el-button type="text" :disabled="detailLoading" @click="openTemplate(row, false)">
              编辑
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-pagination
        class="pagination"
        background
        :current-page="pageNum"
        :page-size="pageSize"
        :page-sizes="[10, 20, 50]"
        :total="total"
        layout="total, sizes, prev, pager, next"
        @current-change="changePage"
        @size-change="changeSize"
      />
    </el-card>

    <el-dialog
      :title="readOnly ? '消息模板详情' : '编辑消息模板'"
      :visible.sync="dialogVisible"
      width="min(720px, 94vw)"
      :close-on-click-modal="false"
      :close-on-press-escape="!saving"
      :show-close="!saving"
    >
      <el-form label-position="top" :model="form" :disabled="saving" @submit.native.prevent>
        <p class="template-identity">
          <span>{{ form.messageTypeName }}</span>
        </p>
        <el-alert
          v-if="saveError"
          :title="saveError"
          type="error"
          :closable="false"
          show-icon
          class="save-error"
        />
        <el-form-item label="正文模板" :required="!readOnly">
          <el-input
            v-model="form.bodyTemplate"
            type="textarea"
            :rows="6"
            :maxlength="500"
            :readonly="readOnly"
            :show-word-limit="!readOnly"
          />
          <p v-if="!readOnly" class="field-tip">
            占位符使用 {arg_1}、{arg_2} 等，正文模板和明细模板分别从 {arg_1} 开始编号。
          </p>
        </el-form-item>
        <el-form-item label="单条明细模板">
          <el-input
            v-model="form.itemTemplate"
            type="textarea"
            :rows="3"
            :maxlength="500"
            :readonly="readOnly"
            :show-word-limit="!readOnly"
            :placeholder="readOnly ? '无明细模板' : '可留空'"
          />
        </el-form-item>
      </el-form>
      <div slot="footer">
        <el-button :disabled="saving" @click="dialogVisible = false">
          {{ readOnly ? '关闭' : '取消' }}
        </el-button>
        <el-button
          v-if="!readOnly"
          type="primary"
          :loading="saving"
          :disabled="!form.bodyTemplate.trim()"
          @click="save"
        >
          保存
        </el-button>
      </div>
    </el-dialog>
  </section>
</template>

<script>
import { getMessageTemplate, getMessageTemplates, updateMessageTemplate } from '@/api/system/notify'

const dateFormatter = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23'
})

export default {
  name: 'MessageTemplateManageView',
  data() {
    return {
      templates: [],
      keyWord: '',
      searchKeyWord: '',
      pageNum: 1,
      pageSize: 10,
      total: 0,
      loading: false,
      loadSequence: 0,
      loadError: '',
      detailLoading: false,
      saving: false,
      saveError: '',
      dialogVisible: false,
      readOnly: true,
      form: { uuid: '', messageTypeName: '', bodyTemplate: '', itemTemplate: '' }
    }
  },
  mounted() {
    this.load()
  },
  methods: {
    /** 加载当前页，仅应用最近一次查询的结果。 */
    async load() {
      const sequence = ++this.loadSequence
      this.loading = true
      this.loadError = ''
      try {
        const page = await getMessageTemplates({
          keyWord: this.searchKeyWord,
          pageNum: this.pageNum,
          pageSize: this.pageSize
        })
        if (sequence !== this.loadSequence) return
        this.templates = page.list
        this.total = page.total
      } catch (error) {
        if (sequence === this.loadSequence) {
          this.loadError = this.errorMessage(error, '消息模板加载失败')
        }
      } finally {
        if (sequence === this.loadSequence) this.loading = false
      }
    },
    /** 应用关键词并从第一页开始查询。 */
    search() {
      this.searchKeyWord = this.keyWord
      this.pageNum = 1
      this.load()
    },
    /** 切换当前页。 */
    changePage(pageNum) {
      if (pageNum === this.pageNum) return
      this.pageNum = pageNum
      this.load()
    },
    /** 调整每页条数后重新加载第一页。 */
    changeSize(pageSize) {
      if (pageSize === this.pageSize) return
      this.pageSize = pageSize
      this.pageNum = 1
      this.load()
    },
    /** 查询最新的模板详情，并按查看或编辑模式打开。 */
    async openTemplate(row, readOnly) {
      if (this.detailLoading) return
      this.detailLoading = true
      try {
        const template = await getMessageTemplate(row.uuid)
        this.form = {
          uuid: template.uuid,
          messageTypeName: template.messageTypeName,
          bodyTemplate: template.bodyTemplate,
          itemTemplate: template.itemTemplate || ''
        }
        this.readOnly = readOnly
        this.saveError = ''
        this.dialogVisible = true
      } catch (error) {
        this.$message.error(this.errorMessage(error, '消息模板详情加载失败'))
      } finally {
        this.detailLoading = false
      }
    },
    /** 保存当前编辑内容并刷新列表。 */
    async save() {
      if (this.readOnly || this.saving || !this.form.bodyTemplate.trim()) return
      const { uuid, bodyTemplate, itemTemplate } = this.form
      this.saving = true
      this.saveError = ''
      try {
        await updateMessageTemplate({ uuid, bodyTemplate, itemTemplate })
        this.dialogVisible = false
        this.$message.success('模板已保存')
        await this.load()
      } catch (error) {
        this.saveError = this.errorMessage(error, '消息模板保存失败')
      } finally {
        this.saving = false
      }
    },
    /** 优先展示后端返回的业务错误。 */
    errorMessage(error, fallback) {
      return error.response?.data?.msg || error.message || fallback
    },
    /** 格式化模板更新时间。 */
    formatTime(value) {
      if (!value) return '—'
      const date = new Date(value)
      return Number.isNaN(date.getTime()) ? '—' : dateFormatter.format(date)
    }
  }
}
</script>

<style scoped>
.page-title {
  margin: 0 0 20px;
  color: #303133;
  font-size: 22px;
}

.search-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
}

.search-input {
  width: 300px;
  max-width: 100%;
}

.pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}

.template-identity {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 16px;
  color: #606266;
}

.field-tip {
  margin: 8px 0 0;
  color: #606266;
  font-size: 13px;
  line-height: 1.5;
}

.save-error {
  margin-bottom: 16px;
}
</style>
