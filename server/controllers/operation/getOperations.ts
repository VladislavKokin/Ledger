import mongoose from 'mongoose'
import type { OperationSummary, OperationListParams } from '../../../shared/api/types.ts'
import { Operation } from '../../models/Operation.ts'
import { OperationInputError, parseOperationDate } from './createOperation.ts'

const parsePositiveInteger = (value: unknown, fallback: number) => {
  if (value === undefined) return fallback
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) return NaN
  return Number(value)
}

export const parseOperationListParams = (query: Record<string, unknown>): OperationListParams => {
  const page = parsePositiveInteger(query.page, 1)
  const limit = parsePositiveInteger(query.limit, 25)
  if (!Number.isSafeInteger(page) || !Number.isSafeInteger((page - 1) * limit) || !Number.isInteger(limit) || limit > 100) {
    throw new OperationInputError('Недопустимый номер или размер страницы')
  }

  const { accountId, categoryId, from, to } = query
  if (accountId !== undefined && (typeof accountId !== 'string' || !mongoose.isObjectIdOrHexString(accountId))) {
    throw new OperationInputError('Неверный идентификатор счёта')
  }
  if (categoryId !== undefined && (typeof categoryId !== 'string' || !mongoose.isObjectIdOrHexString(categoryId))) {
    throw new OperationInputError('Неверный идентификатор категории')
  }
  if (from !== undefined && (typeof from !== 'string' || !parseOperationDate(from))) {
    throw new OperationInputError('Некорректная начальная дата')
  }
  if (to !== undefined && (typeof to !== 'string' || !parseOperationDate(to))) {
    throw new OperationInputError('Некорректная конечная дата')
  }
  if (from && to && from > to) {
    throw new OperationInputError('Начальная дата должна быть раньше конечной или совпадать с ней')
  }

  return { page, limit, accountId, categoryId, from, to }
}

export const getOperations = async (userId: string, { page, limit, accountId, categoryId, from, to }: OperationListParams) => {
  const date: { $gte?: Date; $lt?: Date } = {}
  if (from) date.$gte = new Date(`${from}T00:00:00.000Z`)
  if (to) {
    const end = new Date(`${to}T00:00:00.000Z`)
    end.setUTCDate(end.getUTCDate() + 1)
    date.$lt = end
  }

  const operations = await Operation.find({
    userId,
    ...(accountId && { accountId }),
    ...(categoryId && { categoryId }),
    ...(from || to ? { date } : {}),
  }).sort({ date: -1, _id: -1 }).skip((page - 1) * limit).limit(limit + 1)

  return { operations: operations.slice(0, limit), hasMore: operations.length > limit }
}

export const getOperationSummary = async (userId: string, month: unknown): Promise<OperationSummary> => {
  if (typeof month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    throw new OperationInputError('Укажите месяц в формате ГГГГ-ММ')
  }

  const yearStart = new Date(`${month.slice(0, 4)}-01-01T00:00:00.000Z`)
  const yearEnd = new Date(yearStart)
  yearEnd.setUTCFullYear(yearEnd.getUTCFullYear() + 1)
  const monthStart = new Date(`${month}-01T00:00:00.000Z`)
  const monthEnd = new Date(monthStart)
  monthEnd.setUTCMonth(monthEnd.getUTCMonth() + 1)

  const [summary] = await Operation.aggregate<OperationSummary>([
    { $match: { userId: new mongoose.Types.ObjectId(userId), date: { $gte: yearStart, $lt: yearEnd } } },
    {
      $facet: {
        monthlyTotals: [
          {
            $group: {
              _id: { $dateToString: { date: '$date', format: '%Y-%m' } },
              income: { $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] } },
              expense: { $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] } },
            },
          },
          { $project: { _id: 0, month: '$_id', income: 1, expense: 1 } },
          { $sort: { month: 1 } },
        ],
        categoryTotals: [
          { $match: { type: 'expense', date: { $gte: monthStart, $lt: monthEnd } } },
          { $group: { _id: '$categoryId', amount: { $sum: '$amount' } } },
          { $project: { _id: 0, categoryId: { $toString: '$_id' }, amount: 1 } },
        ],
      },
    },
  ])
  return summary ?? { monthlyTotals: [], categoryTotals: [] }
}
