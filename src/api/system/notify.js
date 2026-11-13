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
