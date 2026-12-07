import { Router, type Response } from 'express'
import mongoose from 'mongoose'
import {
  createAccount,
  getAccounts,
  getAccount,
  getAccountOperationTotals,
  updateAccount,
  deleteAccount,
} from '../controllers/index.ts'
import { mapAccount } from '../helpers/helpers/mapAccount.ts'
import { authenticated, authenticatedWrite } from '../middlewares/authenticated.ts'

export const accountsRouter = Router()

const handleAccountWriteError = (res: Response, error: unknown, fallback: string) => {
  if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError) {
    res.status(400).send({ error: 'Проверьте название, тип счёта и начальный остаток' })
    return
  }
  console.error(fallback, error)
  res.status(500).send({ error: fallback })
}

accountsRouter.post('/', authenticatedWrite(async (req, res) => {
  try {
    const account = await createAccount(res.locals.user.id, req.body ?? {})

    res.status(201).send({ error: null, account: mapAccount(account) })
  } catch (error) {
    handleAccountWriteError(res, error, 'Не удалось создать счёт')
  }
}))

accountsRouter.get('/', authenticated, async (_req, res) => {
  try {
    const accounts = await getAccounts(res.locals.user.id)
    res.send({ error: null, accounts })
  } catch {
    res.status(500).send({ error: 'Не удалось загрузить счета' })
  }
})

accountsRouter.get('/:id', authenticated, async (req, res) => {
  const id = req.params.id

  if (typeof id !== 'string' || !mongoose.isValidObjectId(id)) {
    res.status(400).send({ error: 'Неверный идентификатор счёта' })
    return
  }

  try {
    const account = await getAccount(res.locals.user.id, id)

    if (!account) {
      res.status(404).send({ error: 'Счёт не найден' })
      return
    }

    res.send({ error: null, account })
  } catch {
    res.status(500).send({ error: 'Не удалось загрузить счёт' })
  }
})

accountsRouter.patch('/:id', authenticatedWrite(async (req, res) => {
  const id = req.params.id

  if (typeof id !== 'string' || !mongoose.isValidObjectId(id)) {
    res.status(400).send({ error: 'Неверный идентификатор счёта' })
    return
  }

  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    res.status(400).send({ error: 'Укажите данные счёта' })
    return
  }

  try {
    const account = await updateAccount(res.locals.user.id, id, req.body)

    if (!account) {
      res.status(404).send({ error: 'Счёт не найден' })
      return
    }

    const totals = await getAccountOperationTotals(res.locals.user.id, id)
    res.send({ error: null, account: mapAccount(account, totals.get(id) ?? 0) })
  } catch (error) {
    handleAccountWriteError(res, error, 'Не удалось обновить счёт')
  }
}))

accountsRouter.delete('/:id', authenticatedWrite(async (req, res) => {
  const id = req.params.id

  if (typeof id !== 'string' || !mongoose.isValidObjectId(id)) {
    res.status(400).send({ error: 'Неверный идентификатор счёта' })
    return
  }

  try {
    const result = await deleteAccount(res.locals.user.id, id)

    if (result === 'not-found') {
      res.status(404).send({ error: 'Счёт не найден' })
      return
    }

    if (result === 'in-use') {
      res.status(409).send({ error: 'Чтобы удалить счёт, сначала перенесите или удалите его операции в истории' })
      return
    }

    res.send({ error: null })
  } catch {
    res.status(500).send({ error: 'Не удалось удалить счёт' })
  }
}))
