<template>
  <div class="announcement-page">
    <div class="feed-shell">
      <header class="page-heading">
        <span class="heading-icon"><i class="el-icon-bell" /></span>
        <div>
          <h2>公告列表</h2>
          <p>查看已发布的系统公告，及时获取平台重要动态。</p>
        </div>
      </header>

      <div v-if="latest" class="latest-strip">
        <span class="latest-label">
          <i class="el-icon-bell" />
          最新公告
        </span>
        <strong class="latest-title" :title="latest.title">{{ latest.title }}</strong>
        <time class="latest-time">{{ formatTime(latest.publishTime) }}</time>
      </div>

      <div class="feed-filters">
        <div class="query-controls">
          <span class="filter-heading">查询条件</span>
          <el-input
            v-model="filters.title"
            size="small"
            clearable
            placeholder="搜索公告标题"
            prefix-icon="el-icon-search"
            class="search-input"
            @keyup.enter.native="search"
          />
          <div class="batch-control">
            <span>每批加载</span>
            <el-select v-model="query.limit" size="small" @change="refresh">
              <el-option label="10 条" :value="10" />
              <el-option label="20 条" :value="20" />
              <el-option label="50 条" :value="50" />
            </el-select>
          </div>
          <el-button size="small" type="primary" @click="search">查询</el-button>
        </div>
        <sort-controls
          v-model="query"
          :fields="sortFields"
          heading="排序条件"
          class="sort-row"
          @change="refresh"
        />
      </div>

      <el-alert
        v-if="error"
        :title="error"
        type="error"
        :closable="false"
        show-icon
        class="feed-error"
      />
      <el-empty v-if="!loading && !items.length && !error" description="暂无公告" />
      <div v-loading="loading && !items.length" class="feed-list">
        <article v-for="item in items" :key="item.uuid" class="announcement-card">
          <div class="card-heading">
            <h3>{{ item.title }}</h3>
            <span v-if="item.fileIds && item.fileIds.length" class="image-count">
              图片 {{ item.fileIds.length }} 张
            </span>
          </div>
          <div class="announcement-content">{{ item.content }}</div>
          <div v-if="item.fileIds && item.fileIds.length" class="image-grid">
            <el-image
              v-for="fileId in item.fileIds"
              :key="fileId"
              :src="imageUrls[fileId] || ''"
              :preview-src-list="previewUrls(item)"
              fit="cover"
              class="announcement-image"
            >
              <div slot="error" class="image-error">图片暂不可用</div>
            </el-image>
          </div>
          <p class="announcement-time">发布于 {{ formatTime(item.publishTime) }}</p>
        </article>
      </div>
      <div ref="loadTrigger" v-show="hasMore" class="load-trigger">
        <el-button type="text" :loading="loading" :disabled="loading" @click="loadMore">
          加载更多
        </el-button>
      </div>
      <p v-if="items.length && !hasMore" class="feed-end">已加载全部公告</p>
    </div>
  </div>
</template>

<script>
import { getAnnouncementFeed, getLatestAnnouncement } from '@/api/system/announcement'
import { fileUrls } from '@/utils/fileUrl'
import SortControls from '@/components/SortControls.vue'

export default {
  name: 'AnnouncementListView',
  components: { SortControls },
  data() {
    return {
      query: { title: '', publishTimeOrder: 0, limit: 10 },
      filters: { title: '' },
      sortFields: [{ key: 'publishTimeOrder', label: '发布时间', required: true }],
      items: [],
      nextCursorId: null,
      hasMore: true,
      latest: null,
      latestRequestId: 0,
      imageUrls: {},
      loading: false,
      error: '',
      requestId: 0,
      observer: null
    }
  },
  created() {
    this.refresh()
  },
  mounted() {
    if (typeof IntersectionObserver === 'undefined') return
    this.observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) this.loadMore()
      },
      { rootMargin: '180px' }
    )
    this.observer.observe(this.$refs.loadTrigger)
  },
  beforeDestroy() {
    this.requestId += 1
    this.latestRequestId += 1
    if (this.observer) this.observer.disconnect()
  },
  methods: {
    search() {
      this.query.title = this.filters.title
      this.refresh()
    },
    refresh() {
      this.requestId += 1
      this.loadLatest()
      this.items = []
      this.nextCursorId = null
      this.hasMore = true
      this.imageUrls = {}
      this.loadBatch(null)
    },
    async loadLatest() {
      const requestId = ++this.latestRequestId
      try {
        const latest = await getLatestAnnouncement()
        if (requestId === this.latestRequestId) this.latest = latest && latest.title ? latest : null
      } catch (error) {
        if (requestId === this.latestRequestId) this.latest = null
      }
    },
    loadMore() {
      if (this.loading || !this.hasMore) return
      this.loadBatch(this.nextCursorId)
    },
    async loadBatch(cursorId) {
      const requestId = ++this.requestId
      this.loading = true
      this.error = ''
      try {
        const params = cursorId ? { ...this.query, cursorId } : { ...this.query }
        const page = await getAnnouncementFeed(params)
        if (requestId !== this.requestId) return
        if (
          !page ||
          !Array.isArray(page.list) ||
          typeof page.hasMore !== 'boolean' ||
          (page.hasMore && !page.nextCursorId)
        )
          throw new Error('公告列表数据格式不正确')
        const nextItems =
          cursorId === null
            ? page.list
            : [
                ...this.items,
                ...page.list.filter((row) => !this.items.some((item) => item.uuid === row.uuid))
              ]
        const ids = nextItems.flatMap((item) => (Array.isArray(item.fileIds) ? item.fileIds : []))
        const urls = await fileUrls(ids)
        if (requestId !== this.requestId) return
        this.items = nextItems
        this.imageUrls = { ...this.imageUrls, ...urls }
        this.nextCursorId = page.nextCursorId || null
        this.hasMore = page.hasMore
      } catch (error) {
        if (requestId === this.requestId) this.error = (error && error.message) || '公告加载失败'
      } finally {
        if (requestId === this.requestId) this.loading = false
      }
    },
    previewUrls(item) {
      return (item.fileIds || []).map((id) => this.imageUrls[id]).filter(Boolean)
    },
    formatTime(value) {
      if (!value) return '—'
      const date = new Date(value)
      return Number.isNaN(date.getTime()) ? value : date.toLocaleString('zh-CN', { hour12: false })
    }
  }
}
</script>

<style scoped>
.announcement-page {
  min-height: calc(100vh - 110px);
  padding: 26px 20px 42px;
  background: linear-gradient(160deg, #edf4ff 0, #f5f7fb 360px, #f5f7fb 100%);
}
.feed-shell {
  max-width: 1120px;
  margin: 0 auto;
}
.page-heading {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 22px;
}
.heading-icon {
  display: grid;
  place-items: center;
  width: 56px;
  height: 56px;
  flex: none;
  border-radius: 14px;
  background: #dceaff;
  color: #2879ec;
  font-size: 27px;
}
.page-heading h2 {
  margin: 0 0 6px;
  color: #1f2d43;
  font-size: 26px;
}
.page-heading p {
  margin: 0;
  color: #6d7b91;
  font-size: 14px;
}
.latest-strip {
  display: flex;
  align-items: center;
  gap: 20px;
  min-height: 48px;
  padding: 0 20px;
  margin-bottom: 18px;
  border-left: 4px solid #3287fa;
  border-radius: 8px;
  background: #e3edff;
  color: #2b3e5d;
}
.latest-label {
  flex: none;
  color: #1769d6;
  font-weight: 600;
  white-space: nowrap;
}
.latest-label i {
  margin-right: 5px;
}
.latest-title {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 14px;
}
.latest-time {
  flex: none;
  color: #61748f;
  font-size: 13px;
  white-space: nowrap;
}
.feed-filters {
  margin-bottom: 20px;
}
.query-controls {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  padding-bottom: 14px;
  border-bottom: 1px solid #dce4ef;
}
.filter-heading {
  min-width: 64px;
  color: #606f84;
  white-space: nowrap;
}
.sort-row {
  padding-top: 14px;
}
.batch-control {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #606f84;
}
.batch-control .el-select {
  width: 110px;
}
.search-input {
  width: 270px;
}
.feed-error {
  margin-bottom: 16px;
}
.feed-list {
  min-height: 80px;
}
.announcement-card {
  padding: 20px 26px 16px;
  margin-bottom: 16px;
  border: 1px solid #e3e9f2;
  border-radius: 10px;
  background: #fff;
  box-shadow: 0 7px 24px rgba(38, 78, 138, 0.07);
}
.card-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 10px;
}
.card-heading h3 {
  position: relative;
  margin: 0;
  padding-left: 14px;
  color: #243348;
  font-size: 19px;
  overflow-wrap: anywhere;
}
.card-heading h3::before {
  content: '';
  position: absolute;
  left: 0;
  top: 3px;
  bottom: 3px;
  width: 4px;
  border-radius: 3px;
  background: #3287fa;
}
.image-count {
  flex: none;
  padding: 3px 10px;
  border-radius: 12px;
  background: #edf4ff;
  color: #5b759a;
  font-size: 12px;
}
.announcement-content {
  color: #53637a;
  line-height: 1.75;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  padding-left: 14px;
}
.image-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 240px));
  max-width: 744px;
  gap: 12px;
  margin: 16px 0 0 14px;
}
.announcement-image {
  width: 100%;
  max-width: 240px;
  aspect-ratio: 3 / 2;
  border-radius: 6px;
  background: #f5f7fa;
}
.image-error {
  display: grid;
  place-items: center;
  height: 100%;
  color: #909399;
  font-size: 12px;
}
.announcement-time {
  margin: 16px 0 0;
  padding: 12px 0 0 14px;
  border-top: 1px solid #e8edf5;
  font-size: 12px;
  color: #8b98aa;
}
.load-trigger {
  padding: 2px 0;
  border-radius: 8px;
  background: #e6efff;
  text-align: center;
}
.feed-end {
  padding: 10px 0;
  color: #8b98aa;
  text-align: center;
  font-size: 13px;
}
@media (max-width: 900px) {
  .image-grid {
    grid-template-columns: repeat(2, minmax(0, 240px));
  }
}
@media (max-width: 620px) {
  .announcement-page {
    padding: 18px 8px 30px;
  }
  .page-heading h2 {
    font-size: 22px;
  }
  .latest-strip {
    flex-wrap: wrap;
    gap: 4px 12px;
    padding: 10px 14px;
  }
  .latest-title {
    flex-basis: calc(100% - 110px);
  }
  .latest-time {
    margin-left: auto;
  }
  .announcement-card {
    padding: 16px;
  }
  .image-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    margin-left: 0;
  }
  .search-input {
    flex: 1 1 220px;
  }
}
</style>
