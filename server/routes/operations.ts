import { Router, type Response } from 'express'
import mongoose from 'mongoose'
import {
  createOperation,
  deleteOperation,
  getOperationSummary,
  getOperations,
  OperationInputError,
  parseOperationListParams,
  updateOperation,
} from '../controllers/index.ts'
import { mapOperation } from '../helpers/helpers/mapOperation.ts'
import { authenticated, authenticatedWrite } from '../middlewares/authenticated.ts'

export const operationsRouter = Router()

const handleOperationError = (res: Response, error: unknown, fallback: string) => {
  if (error instanceof OperationInputError) {
    res.status(400).send({ error: error.message })
    return
  }
  console.error(fallback, error)
  res.status(500).send({ error: fallback })
}

const operationId = (id: unknown) => {
  if (typeof id !== 'string' || !mongoose.isObjectIdOrHexString(id)) {
    throw new OperationInputError('Неверный идентификатор операции')
  }
  return id
}

operationsRouter.post('/', authenticatedWrite(async (req, res) => {
  try {
    const operation = await createOperation(res.locals.user.id, req.body)
    res.status(201).send({ error: null, operation: mapOperation(operation) })
  } catch (error) {
    handleOperationError(res, error, 'Не удалось создать операцию')
  }
}))

operationsRouter.get('/', authenticated, async (req, res) => {
  try {
    const params = parseOperationListParams(req.query)
    const { operations, hasMore } = await getOperations(res.locals.user.id, params)
    res.send({ error: null, operations: operations.map(mapOperation), hasMore })
  } catch (error) {
    handleOperationError(res, error, 'Не удалось загрузить операции')
  }
})

operationsRouter.get('/summary', authenticated, async (req, res) => {
  try {
    const summary = await getOperationSummary(res.locals.user.id, req.query.month)
    res.send({ error: null, ...summary })
  } catch (error) {
    handleOperationError(res, error, 'Не удалось загрузить аналитику')
  }
})

operationsRouter.put('/:id', authenticatedWrite(async (req, res) => {
  try {
    const operation = await updateOperation(res.locals.user.id, operationId(req.params.id), req.body)
    if (!operation) {
      res.status(404).send({ error: 'Операция не найдена' })
      return
    }
    res.send({ error: null, operation: mapOperation(operation) })
  } catch (error) {
    handleOperationError(res, error, 'Не удалось обновить операцию')
  }
}))

operationsRouter.delete('/:id', authenticatedWrite(async (req, res) => {
  try {
    const operation = await deleteOperation(res.locals.user.id, operationId(req.params.id))
    if (!operation) {
      res.status(404).send({ error: 'Операция не найдена' })
      return
    }
    res.send({ error: null })
  } catch (error) {
    handleOperationError(res, error, 'Не удалось удалить операцию')
  }
}))
