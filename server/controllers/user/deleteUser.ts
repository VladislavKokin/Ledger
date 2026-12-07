import { Account } from '../../models/Account.ts'
import { Category } from '../../models/Category.ts'
import { Operation } from '../../models/Operation.ts'
import { User } from '../../models/User.ts'

export const deleteUser = async (userId: string) => {
    // Keep the user available to retry until every dependent collection is cleared.
    await Operation.deleteMany({ userId })
    await Account.deleteMany({ userId })
    await Category.deleteMany({ userId })
    await User.deleteOne({ _id: userId })
}
