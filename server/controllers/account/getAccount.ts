import { Account } from '../../models/Account.ts'
import { mapAccount } from '../../helpers/helpers/mapAccount.ts'
import { getAccountOperationTotals } from './getAccounts.ts'

export const getAccount = async (userId: string, id: string) => {
  const account = await Account.findOne({ _id: id, userId })

  if (!account) return null

  const totals = await getAccountOperationTotals(userId, id)
  return mapAccount(account, totals.get(id) ?? 0)
}
