import type { UpdateUserData } from '../../../shared/api/types.ts'
import { User } from '../../models/User.ts'

export const updateUser = (id: string, userData: UpdateUserData) => {
    return User.findByIdAndUpdate(id, { $set: userData }, { returnDocument: 'after', runValidators: true })
}
