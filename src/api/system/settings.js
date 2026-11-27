import request from '@/utils/request'
import { getResultData } from '@/utils/result'

const settingsPath = '/system/settings'

export const getSystemSettings = () =>
  request.get(settingsPath, { silentError: true }).then(getResultData)

export const saveSystemSettings = items =>
  request.put(settingsPath, { items }, { silentError: true }).then(getResultData)
