import request from '@/utils/request'
import { getResultData } from '@/utils/result'

/** 按筛选条件和游标查询已发布公告。 */
export const getAnnouncementFeed = params =>
  request.get('/system/announcement/feed', { params, silentError: true }).then(getResultData)

/** 查询最近发布公告的标题和发布时间。 */
export const getLatestAnnouncement = () =>
  request.get('/system/announcement/latest', { silentError: true }).then(getResultData)

/** 分页查询公告管理列表。 */
export const getAnnouncementManagePage = params =>
  request.get('/system/announcement/manage/page', { params, silentError: true }).then(getResultData)

/** 按公告ID查询管理详情。 */
export const getAnnouncementManageDetail = id =>
  request.get('/system/announcement/manage/detail', { params: { id }, silentError: true }).then(getResultData)

/** 创建公告草稿。 */
export const createAnnouncement = data =>
  request.post('/system/announcement/manage/create', data, { silentError: true }).then(getResultData)

/** 更新公告草稿。 */
export const updateAnnouncement = (id, data) =>
  request.put('/system/announcement/manage/update', data, { params: { id }, silentError: true }).then(getResultData)

/** 发布公告草稿。 */
export const publishAnnouncement = id =>
  request.post('/system/announcement/manage/publish', null, { params: { id }, silentError: true }).then(getResultData)

/** 撤回已发布公告。 */
export const withdrawAnnouncement = id =>
  request.post('/system/announcement/manage/withdraw', null, { params: { id }, silentError: true }).then(getResultData)
