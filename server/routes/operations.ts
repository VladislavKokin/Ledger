import { Router } from 'express'
import { createOperation, getOperations } from '../controllers/index.ts'
import { mapOperation } from '../helpers/helpers/mapOperation.ts'
import { authenticated } from '../middlewares/authenticated.ts'

export const operationsRouter = Router()

operationsRouter.post('/', authenticated, async (req, res) => {
  try {
    const operation = await createOperation(res.locals.user.id, req.body)
    res.status(201).send({ error: null, operation: mapOperation(operation) })
  } catch (e) {
    res.status(400).send({ error: (e as Error).message || 'Не удалось создать операцию' })
  }
})

operationsRouter.get('/', authenticated, async (_req, res) => {
  try {
    const operations = await getOperations(res.locals.user.id)
    res.send({ error: null, operations: operations.map(mapOperation) })
  } catch {
    res.status(500).send({ error: 'Не удалось загрузить операции' })
  }
})
