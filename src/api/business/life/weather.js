import request from '@/utils/request'
import { getResultData } from '@/utils/result'

const base = '/business/life/weather'

export const getWeatherDistricts = () =>
  request.get(`${base}/districts`, { silentError: true }).then(getResultData)

export const getWeatherList = () =>
  request.get(`${base}/list`, { silentError: true }).then(getResultData)

export const addWeatherCity = adcode =>
  request.post(`${base}/add`, { adcode }, { silentError: true }).then(getResultData)

export const deleteWeatherCity = uuid =>
  request.delete(`${base}/delete`, { params: { uuid }, silentError: true }).then(getResultData)
