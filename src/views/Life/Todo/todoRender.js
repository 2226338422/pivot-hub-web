export function formatDate(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function createDemoTodos() {
  const dateAt = (offset, time) => {
    const date = new Date()
    date.setDate(date.getDate() + offset)
    return `${formatDate(date)} ${time}:00`
  }
  return [
    {
      uuid: 'demo-1',
      title: '整理本月账单',
      content: '下载账单后，按模板整理再导入。',
      dueTime: dateAt(0, '20:00'),
      priority: 2,
      status: 0,
      remindAt: dateAt(0, '19:30')
    },
    {
      uuid: 'demo-2',
      title: '取快递',
      content: '下班后顺路去驿站。',
      dueTime: dateAt(0, '18:30'),
      priority: 1,
      status: 0,
      remindAt: ''
    },
    {
      uuid: 'demo-3',
      title: '周末采购',
      content: '牛奶、水果和日用品。',
      dueTime: dateAt(2, '10:00'),
      priority: 1,
      status: 0,
      remindAt: dateAt(2, '09:00')
    },
    {
      uuid: 'demo-4',
      title: '预约车辆保养',
      content: '',
      dueTime: dateAt(5, '09:00'),
      priority: 3,
      status: 0,
      remindAt: dateAt(4, '18:00')
    },
    {
      uuid: 'demo-5',
      title: '缴纳水电费',
      content: '本月已缴清。',
      dueTime: dateAt(-1, '12:00'),
      priority: 2,
      status: 1,
      remindAt: ''
    }
  ]
}

export function filterTodos(todos, filter, today = new Date()) {
  if (filter === 'done') return todos.filter(todo => todo.status === 1)
  if (filter === 'all') return todos
  const start = formatDate(today)
  const endDate = new Date(today)
  endDate.setDate(endDate.getDate() + 6)
  const end = filter === 'today' ? start : formatDate(endDate)
  return todos.filter(todo => (
    todo.status === 0 &&
    todo.dueTime.slice(0, 10) >= start &&
    todo.dueTime.slice(0, 10) <= end
  ))
}
