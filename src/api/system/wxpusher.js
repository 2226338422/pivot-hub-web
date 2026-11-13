import request from '@/utils/request'
import { getResultData } from '@/utils/result'

export const getBindQrcode = () =>
  request.get('/system/wxpusher/qrcode', { silentError: true }).then(getResultData)

export const getWxPusherStatus = () =>
  request.get('/system/wxpusher/status', { silentError: true }).then(getResultData)

export const unbindWxPusher = () =>
  request.delete('/system/wxpusher/unbind', { silentError: true }).then(getResultData)
