import { Router } from 'express'
import type { UpdateUserData } from '../../shared/api/types.ts'
import { updateUser, deleteUser } from '../controllers/index.ts'
import { mapUser } from '../helpers/helpers/mapUser.ts'
import { sessionCookieOptions } from '../helpers/helpers/token.ts'
import { authenticatedWrite } from '../middlewares/authenticated.ts'

export const userRouter = Router()

userRouter.patch('/', authenticatedWrite(async (req, res) => {
  const { name, settings } = req.body ?? {}
  const changes: UpdateUserData = {}
  if (name !== undefined) {
    if (typeof name !== 'string' || !name.trim()) {
      res.status(400).send({ error: 'Укажите имя' })
      return
    }
    changes.name = name.trim()
  }
  if (settings !== undefined) {
    if (settings?.theme !== 'dark' && settings?.theme !== 'light') {
      res.status(400).send({ error: 'Выберите светлую или тёмную тему' })
      return
    }
    changes.settings = { theme: settings.theme }
  }
  if (!changes.name && !changes.settings) {
    res.status(400).send({ error: 'Укажите данные для обновления' })
    return
  }

  try {
    const user = await updateUser(res.locals.user.id, changes)
    if (!user) {
      res.status(401).send({ error: 'Сессия недействительна, войдите снова' })
      return
    }
    res.send({ error: null, user: mapUser(user) })
  } catch {
    res.status(500).send({ error: 'Не удалось обновить настройки' })
  }
}))

userRouter.delete('/', authenticatedWrite(async (_req, res) => {
  try {
    await deleteUser(res.locals.user.id)
    res.clearCookie('token', sessionCookieOptions()).send({ error: null })
  } catch {
    res.status(500).send({ error: 'Не удалось удалить аккаунт' })
  }
}))
