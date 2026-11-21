import request from '@/utils/request'
import { getResultData } from '@/utils/result'

/** 查询当前用户的通知渠道设置。 */
export const getNotifySettings = () =>
  request.get('/system/notify/settings', { silentError: true }).then(getResultData)

/**
 * 保存通知渠道开关。
 * @param {Array<{channel:string, enabled:boolean}>} channels
 */
export const updateNotifySettings = channels =>
  request.put('/system/notify/settings', { channels }, { silentError: true }).then(getResultData)

/** 查询当前用户可配置的消息订阅。 */
export const getMessageSubscriptions = () =>
  request.get('/system/notify/subscriptions', { silentError: true }).then(getResultData)

/** 保存指定消息类型的订阅开关。 */
export const updateMessageSubscription = data =>
  request.put('/system/notify/subscriptions', data, { silentError: true }).then(getResultData)

/** 分页查询消息模板。 */
export const getMessageTemplates = params =>
  request.get('/system/notify/templates', { params, silentError: true }).then(getResultData)

/** 按 UUID 查询消息模板详情。 */
export const getMessageTemplate = uuid =>
  request.get(`/system/notify/templates/${encodeURIComponent(uuid)}`, { silentError: true }).then(getResultData)

/** 保存指定模板的正文和明细模板。 */
export const updateMessageTemplate = data =>
  request.put('/system/notify/templates', data, { silentError: true }).then(getResultData)
