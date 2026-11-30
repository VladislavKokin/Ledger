import type { Operation } from '../../models/Operation.ts'

export const mapOperation = (operation: InstanceType<typeof Operation>) => ({
  id: operation.id,
  accountId: operation.accountId.toString(),
  categoryId: operation.type === 'expense' ? operation.categoryId?.toString() ?? null : null,
  type: operation.type,
  amount: operation.amount,
  date: operation.date.toISOString().slice(0, 10),
  comment: operation.comment,
})
