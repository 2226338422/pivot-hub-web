export function createDemoBills(date = new Date()) {
  const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
  return [
    {
      uuid: 'bill-1',
      txnDate: `${month}-05`,
      type: 2,
      category: '购物',
      amountCents: 18650,
      counterparty: '线上商城',
      remark: '日用品'
    },
    {
      uuid: 'bill-2',
      txnDate: `${month}-04`,
      type: 2,
      category: '出行',
      amountCents: 2600,
      counterparty: '网约车',
      remark: '下班打车'
    },
    {
      uuid: 'bill-3',
      txnDate: `${month}-02`,
      type: 2,
      category: '餐饮',
      amountCents: 3800,
      counterparty: '社区餐厅',
      remark: '午餐'
    },
    {
      uuid: 'bill-4',
      txnDate: `${month}-01`,
      type: 1,
      category: '工资',
      amountCents: 1250000,
      counterparty: '工资账户',
      remark: '月度工资'
    }
  ]
}

export function formatAmount(cents) {
  return (cents / 100).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })
}

export function summarizeBills(bills) {
  return bills.reduce((summary, bill) => {
    if (bill.type === 1) summary.income += bill.amountCents
    else summary.expense += bill.amountCents
    return summary
  }, { income: 0, expense: 0 })
}
