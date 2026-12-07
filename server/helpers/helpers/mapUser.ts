import type { AuthUser } from '../../../shared/api/types.ts'
import type { User } from '../../models/User.ts'

export const mapUser = (user: InstanceType<typeof User>): AuthUser => {
    return {
        id: user.id,
        name: user.name,
        email: user.email,
        settings: { theme: user.settings?.theme === 'light' ? 'light' : 'dark' },
    }
}
