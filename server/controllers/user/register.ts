import bcrypt from 'bcrypt'
import { User } from '../../models/User.ts'

export const register = async (name: string, email: string, password: string) => {
    const passwordHash = await bcrypt.hash(password, 10)
    return User.create({ name, email, password: passwordHash })
}
