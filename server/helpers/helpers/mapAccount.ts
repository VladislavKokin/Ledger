import type { Account } from '../../models/Account.ts'

export const mapAccount = (account: InstanceType<typeof Account>, operationTotal = 0) => ({
  id: account.id,
  name: account.name,
  type: account.type,
  initialBalance: account.initialBalance,
  balance: account.initialBalance + operationTotal,
})
