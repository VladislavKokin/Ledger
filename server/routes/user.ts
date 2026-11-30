import { Router } from 'express'
import { updateUser, deleteUser } from '../controllers/index.ts'
import { mapUser } from '../helpers/helpers/mapUser.ts'
import { authenticated } from '../middlewares/authenticated.ts'

export const userRouter = Router()

userRouter.patch('/', authenticated, async (req, res) => {
  try {
    const newUser = await updateUser(res.locals.user.id, {
      name: req.body.name,
      settings: req.body.settings,
    })

    res.send({ error: null, user: mapUser(newUser!) })
  } catch (e) {
    res.send({ error: (e as Error).message || 'Unknown error' })
  }
})

userRouter.delete('/', authenticated, async (_req, res) => {
  try {
    await deleteUser(res.locals.user.id)

    res.clearCookie('token').send({ error: null })
  } catch (e) {
    res.send({ error: (e as Error).message || 'Unknown error' })
  }
})
