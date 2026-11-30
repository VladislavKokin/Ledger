import mongoose from 'mongoose'
import { Account } from '../../models/Account.ts'
import { Category } from '../../models/Category.ts'
import { Operation } from '../../models/Operation.ts'

export const createOperation = async (userId: string, input: unknown) => {
  const data = input && typeof input === 'object' && !Array.isArray(input)
    ? input as Record<string, unknown>
    : {}

  if (data.type !== 'income' && data.type !== 'expense') {
    throw new Error('Выберите тип операции')
  }
  if (typeof data.amount !== 'number' || !Number.isSafeInteger(data.amount) || data.amount < 1) {
    throw new Error('Сумма должна быть положительным целым числом рублей')
  }
  if (typeof data.accountId !== 'string' || !mongoose.isValidObjectId(data.accountId)) {
    throw new Error('Выберите счёт')
  }
  const isExpense = data.type === 'expense'
  const categoryId = isExpense && typeof data.categoryId === 'string' ? data.categoryId : null
  if (isExpense && (!categoryId || !mongoose.isValidObjectId(categoryId))) {
    throw new Error('Выберите категорию')
  }
  if (typeof data.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(data.date)) {
    throw new Error('Укажите дату операции')
  }

  const date = new Date(`${data.date}T00:00:00.000Z`)
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== data.date) {
    throw new Error('Некорректная дата операции')
  }
  if (data.comment != null && typeof data.comment !== 'string') {
    throw new Error('Комментарий должен быть текстом')
  }
  const comment = typeof data.comment === 'string' ? data.comment.trim() : ''
  if (comment.length > 200) throw new Error('Комментарий должен быть не длиннее 200 символов')

  const [account, category] = await Promise.all([
    Account.exists({ _id: data.accountId, userId }),
    isExpense ? Category.findOne({ _id: categoryId, userId }) : null,
  ])
  if (!account) throw new Error('Счёт не найден')
  if (isExpense && !category) throw new Error('Категория не найдена')
  if (category && category.type !== 'expense') throw new Error('Тип категории не совпадает с типом операции')

  return Operation.create({
    userId,
    accountId: data.accountId,
    categoryId,
    type: data.type,
    amount: data.amount,
    date,
    comment,
  })
}
