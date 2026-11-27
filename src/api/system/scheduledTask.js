import request from '@/utils/request'

export const getScheduledTaskPage = params => request.get('/system/scheduled-tasks/page', { params })

export const getScheduledTaskRuns = (taskCode, params) =>
  request.get(`/system/scheduled-tasks/${encodeURIComponent(taskCode)}/runs`, { params })

export const getScheduledTaskRunDetail = runId =>
  request.get(`/system/scheduled-tasks/runs/${encodeURIComponent(runId)}`)

export const runScheduledTask = taskCode =>
  request.post('/system/scheduled-tasks/run', null, { params: { taskCode }, silentError: true })
