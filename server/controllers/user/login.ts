import { randomUUID } from 'node:crypto'
import bcrypt from 'bcrypt'
import { User } from '../../models/User.ts'
import { token } from '../../helpers/helpers/token.ts'

// Use the same bcrypt cost for unknown email addresses.
const dummyPasswordHash = '$2b$10$Zai3LmfLUkHGGTGe9XshbuLlpYl6eCj3dfD2UDPdt9p.M7m6pOSru'

export const login = async (email: string, password: string) => {
    const user = await User.findOne({ email })
    const isPasswordMatch = await bcrypt.compare(password, user?.password ?? dummyPasswordHash)
    if (!user || !isPasswordMatch) return null

    const sessionId = randomUUID()
    const now = new Date()
    const expiresAt = new Date(now.getTime() + token.maxAge)
    const result = await User.updateOne({ _id: user._id }, [{
        $set: {
            sessions: {
                $concatArrays: [
                    {
                        $filter: {
                            input: { $ifNull: ['$sessions', []] },
                            as: 'session',
                            cond: { $gt: ['$$session.expiresAt', now] },
                        },
                    },
                    [{ id: sessionId, expiresAt }],
                ],
            },
        },
    }], { updatePipeline: true })
    if (result.matchedCount === 0) return null

    return { user, accessToken: token.generate({ id: user.id, sessionId }) }
}
