import jwt from 'jsonwebtoken'
import type { CookieOptions } from 'express'
import mongoose from 'mongoose'

const sessionLifetime = 30 * 24 * 60 * 60 * 1000

export const requireJwtSecret = () => {
    const secret = process.env.JWT_SECRET?.trim()
    if (!secret) throw new Error('Переменная окружения JWT_SECRET обязательна')
    return secret
}

export const sessionCookieOptions = (): CookieOptions => ({
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.COOKIE_SECURE === 'true'
        || (process.env.NODE_ENV === 'production' && process.env.COOKIE_SECURE !== 'false'),
    path: '/',
})

export type SessionClaims = { id: string; sessionId: string }

export const token = {
    maxAge: sessionLifetime,
    generate: (data: SessionClaims) => jwt.sign(data, requireJwtSecret(), {
        algorithm: 'HS256',
        expiresIn: sessionLifetime / 1000,
    }),
    verify: (value: unknown): SessionClaims | null => {
        if (typeof value !== 'string') return null

        const secret = requireJwtSecret()
        try {
            const data = jwt.verify(value, secret, { algorithms: ['HS256'] })
            if (
                typeof data !== 'object'
                || typeof data.id !== 'string'
                || !mongoose.isObjectIdOrHexString(data.id)
                || typeof data.sessionId !== 'string'
            ) {
                return null
            }
            return { id: data.id, sessionId: data.sessionId }
        } catch {
            return null
        }
    },
}
