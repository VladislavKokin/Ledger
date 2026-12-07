import { Router } from 'express'
import mongoose from 'mongoose'
import validator from 'validator'
import { register, login } from '../controllers/index.ts'
import { mapUser } from '../helpers/helpers/mapUser.ts'
import { sessionCookieOptions, token } from '../helpers/helpers/token.ts'
import { User } from '../models/User.ts'

export const authRouter = Router()

authRouter.post('/register', async (req, res) => {
  const { name, email, password } = req.body ?? {}
  if (typeof name !== 'string' || name.trim().length === 0) {
    res.status(400).send({ error: 'Укажите имя' })
    return
  }
  if (typeof email !== 'string' || !validator.isEmail(email.trim())) {
    res.status(400).send({ error: 'Укажите корректную электронную почту' })
    return
  }
  if (typeof password !== 'string' || Buffer.byteLength(password) > 72 || [...password].length < 8) {
    res.status(400).send({ error: 'Пароль должен содержать не менее 8 символов и занимать не более 72 байт' })
    return
  }

  try {
    const user = await register(name.trim(), email.trim(), password)
    res.status(201).send({ error: null, user: mapUser(user) })
  } catch (error) {
    if (error instanceof mongoose.mongo.MongoServerError && error.code === 11000) {
      res.status(409).send({ error: 'Эта электронная почта уже используется' })
      return
    }
    res.status(500).send({ error: 'Не удалось создать аккаунт' })
  }
})

authRouter.post('/login', async (req, res) => {
  const { email, password } = req.body ?? {}
  const invalidCredentials = 'Неверная электронная почта или пароль'
  if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
    res.status(400).send({ error: invalidCredentials })
    return
  }

  try {
    const result = await login(email.trim(), password)
    if (!result) {
      res.status(401).send({ error: invalidCredentials })
      return
    }
    res.cookie('token', result.accessToken, { ...sessionCookieOptions(), maxAge: token.maxAge })
      .send({ error: null, user: mapUser(result.user) })
  } catch {
    res.status(500).send({ error: 'Не удалось войти в аккаунт' })
  }
})

authRouter.post('/logout', async (req, res) => {
  const session = token.verify(req.cookies.token)
  try {
    if (session) {
      await User.updateOne({ _id: session.id }, { $pull: { sessions: { id: session.sessionId } } })
    }
    res.clearCookie('token', sessionCookieOptions()).send({ error: null })
  } catch {
    res.status(500).send({ error: 'Не удалось завершить сессию' })
  }
})
