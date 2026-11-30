import mongoose from 'mongoose'
import { Account } from '../../models/Account.ts'
import { Operation } from '../../models/Operation.ts'
import { mapAccount } from '../../helpers/helpers/mapAccount.ts'

export const getAccountOperationTotals = async (userId: string, accountId?: string) => {
  const totals = await Operation.aggregate<{ _id: mongoose.Types.ObjectId; total: number }>([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(userId),
        ...(accountId ? { accountId: new mongoose.Types.ObjectId(accountId) } : {}),
      },
    },
    {
      $group: {
        _id: '$accountId',
        total: {
          $sum: {
            $cond: [{ $eq: ['$type', 'income'] }, '$amount', { $multiply: ['$amount', -1] }],
          },
        },
      },
    },
  ])

  return new Map(totals.map((item) => [item._id.toString(), item.total]))
}

export const getAccounts = async (userId: string) => {
  const [accounts, totals] = await Promise.all([
    Account.find({ userId }).sort({ createdAt: 1 }),
    getAccountOperationTotals(userId),
  ])

  return accounts.map((account) => mapAccount(account, totals.get(account.id) ?? 0))
}
