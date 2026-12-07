import mongoose from 'mongoose'
import { Account } from '../../models/Account.ts'
import { Category } from '../../models/Category.ts'
import { Operation } from '../../models/Operation.ts'

export class OperationInputError extends Error {}

export const parseOperationDate = (value: unknown) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null

  const date = new Date(`${value}T00:00:00.000Z`)
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date
}

const operationFields = async (userId: string, input: unknown) => {
  const data = input && typeof input === 'object' && !Array.isArray(input)
    ? input as Record<string, unknown>
    : {}

  if (data.type !== 'income' && data.type !== 'expense') {
    throw new OperationInputError('Выберите тип операции')
  }
  const type: 'income' | 'expense' = data.type
  if (typeof data.amount !== 'number' || !Number.isSafeInteger(data.amount) || data.amount < 1) {
    throw new OperationInputError('Сумма должна быть положительным целым числом рублей')
  }
  if (typeof data.accountId !== 'string' || !mongoose.isObjectIdOrHexString(data.accountId)) {
    throw new OperationInputError('Выберите счёт')
  }
  const isExpense = type === 'expense'
  const categoryId = isExpense && typeof data.categoryId === 'string' ? data.categoryId : null
  if (isExpense && (!categoryId || !mongoose.isObjectIdOrHexString(categoryId))) {
    throw new OperationInputError('Выберите категорию')
  }
  if (typeof data.date !== 'string' || !data.date) {
    throw new OperationInputError('Укажите дату операции')
  }

  const date = parseOperationDate(data.date)
  if (!date) {
    throw new OperationInputError('Некорректная дата операции')
  }
  if (data.comment != null && typeof data.comment !== 'string') {
    throw new OperationInputError('Комментарий должен быть текстом')
  }
  const comment = typeof data.comment === 'string' ? data.comment.trim() : ''
  if (comment.length > 200) throw new OperationInputError('Комментарий должен быть не длиннее 200 символов')

  const [account, category] = await Promise.all([
    Account.exists({ _id: data.accountId, userId }),
    isExpense ? Category.findOne({ _id: categoryId, userId }) : null,
  ])
  if (!account) throw new OperationInputError('Счёт не найден')
  if (isExpense && !category) throw new OperationInputError('Категория не найдена')
  if (category && category.type !== 'expense') {
    throw new OperationInputError('Тип категории не совпадает с типом операции')
  }

  return {
    accountId: data.accountId,
    categoryId,
    type,
    amount: data.amount,
    date,
    comment,
  }
}

export const createOperation = async (userId: string, input: unknown) =>
  Operation.create({ userId, ...await operationFields(userId, input) })

export const updateOperation = async (userId: string, id: string, input: unknown) => {
  const fields = await operationFields(userId, input)
  return Operation.findOneAndUpdate({ _id: id, userId }, fields, { returnDocument: 'after', runValidators: true })
}

export const deleteOperation = (userId: string, id: string) =>
  Operation.findOneAndDelete({ _id: id, userId })
