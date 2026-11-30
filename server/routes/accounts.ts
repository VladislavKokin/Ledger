import { Router } from 'express'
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
import { authenticated } from '../middlewares/authenticated.ts'

export const accountsRouter = Router()

accountsRouter.post('/', authenticated, async (req, res) => {
  try {
    const account = await createAccount(res.locals.user.id, req.body)

    res.status(201).send({ error: null, account: mapAccount(account) })
  } catch (e) {
    res.status(400).send({
      error: (e as Error).message || 'Не удалось создать счёт',
    })
  }
})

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

accountsRouter.patch('/:id', authenticated, async (req, res) => {
  const id = req.params.id

  if (typeof id !== 'string' || !mongoose.isValidObjectId(id)) {
    res.status(400).send({ error: 'Неверный идентификатор счёта' })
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
  } catch (e) {
    res.status(400).send({
      error: (e as Error).message || 'Не удалось обновить счёт',
    })
  }
})

accountsRouter.delete('/:id', authenticated, async (req, res) => {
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
      res.status(409).send({ error: 'Нельзя удалить счёт с операциями' })
      return
    }

    res.send({ error: null })
  } catch {
    res.status(500).send({ error: 'Не удалось удалить счёт' })
  }
})
