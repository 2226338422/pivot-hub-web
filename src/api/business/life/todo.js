import request from '@/utils/request'
import { getResultData } from '@/utils/result'

export const pageTodos = params =>
  request.get('/business/life/todo/page', { params, silentError: true }).then(getResultData)

export const calendar = month =>
  request.get('/business/life/todo/calendar', { params: { month }, silentError: true }).then(getResultData)

export const detail = uuid =>
  request.get('/business/life/todo/detail', { params: { uuid }, silentError: true }).then(getResultData)

export const addTodo = data =>
  request.post('/business/life/todo/add', data, { silentError: true }).then(getResultData)

export const updateTodo = data =>
  request.put('/business/life/todo/update', data, { silentError: true }).then(getResultData)

export const completeTodo = uuid =>
  request.put('/business/life/todo/complete', { uuid }, { silentError: true }).then(getResultData)

export const undoCompleteTodo = uuid =>
  request.put('/business/life/todo/undo-complete', { uuid }, { silentError: true }).then(getResultData)

export const cancelTodo = uuid =>
  request.put('/business/life/todo/cancel', { uuid }, { silentError: true }).then(getResultData)

export const restoreTodo = uuid =>
  request.put('/business/life/todo/restore', { uuid }, { silentError: true }).then(getResultData)

export const deleteTodo = uuid =>
  request.delete('/business/life/todo/delete', { params: { uuid }, silentError: true }).then(getResultData)
