import { Router } from 'express'
import { register, login } from '../controllers/index.ts'
import { mapUser } from '../helpers/helpers/mapUser.ts'

export const authRouter = Router()

authRouter.post('/register', async (req, res) => {
  try {
    const { user, accessToken } = await register(req.body.name, req.body.email, req.body.password)

    res.cookie('token', accessToken, { httpOnly: true }).send({ error: null, user: mapUser(user) })
  } catch (e) {
    res.send({ error: (e as Error).message || 'Unknown error' })
  }
})

authRouter.post('/login', async (req, res) => {
  try {
    const { user, token } = await login(req.body.email, req.body.password)

    res.cookie('token', token, { httpOnly: true }).send({ error: null, user: mapUser(user) })
  } catch (e) {
    res.send({ error: (e as Error).message || 'Unknown error' })
  }
})

authRouter.post('/logout', async (_req, res) => {
  res.cookie('token', '', { httpOnly: true }).send({})
})
