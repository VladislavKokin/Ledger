import type { Request, Response, RequestHandler } from 'express'
import { token, type SessionClaims } from '../helpers/helpers/token.ts'
import { User } from '../models/User.ts'

const findActiveSessionUser = (session: SessionClaims) => User.findOne({
    _id: session.id,
    sessions: { $elemMatch: { id: session.sessionId, expiresAt: { $gt: new Date() } } },
}).select('-password')

export const findSessionUser = async (value: unknown) => {
    const session = token.verify(value)
    return session ? findActiveSessionUser(session) : null
}

const unauthorized = (res: Response) => {
    res.status(401).send({ error: 'Сессия недействительна, войдите снова' })
}

export const authenticated: RequestHandler = async (req, res, next) => {
    const user = await findSessionUser(req.cookies.token)
    if (!user) return unauthorized(res)

    res.locals.user = user
    next()
}

const pendingWrites = new Map<string, Promise<void>>()

export const authenticatedWrite = (
    write: (req: Request, res: Response) => Promise<void>,
): RequestHandler => async (req, res) => {
    const session = token.verify(req.cookies.token)
    if (!session) return unauthorized(res)

    // Keep writes serialized while related collections are being updated or deleted.
    const previousWrite = pendingWrites.get(session.id) ?? Promise.resolve()
    const currentWrite = previousWrite.then(async () => {
        const user = await findActiveSessionUser(session)
        if (!user) return unauthorized(res)

        res.locals.user = user
        await write(req, res)
    })
    const completed = currentWrite.catch(() => {})
    pendingWrites.set(session.id, completed)
    try {
        await currentWrite
    } finally {
        if (pendingWrites.get(session.id) === completed) pendingWrites.delete(session.id)
    }
}
