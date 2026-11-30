import { Router } from 'express'
import mongoose from 'mongoose'
import { createCategory, updateCategory, deleteCategory } from '../controllers/index.ts'
import { mapCategory } from '../helpers/helpers/mapCategory.ts'
import { authenticated } from '../middlewares/authenticated.ts'
import { Category } from '../models/Category.ts'

export const categoriesRouter = Router()

categoriesRouter.post('/', authenticated, async (req, res) => {
  try {
    const category = await createCategory(res.locals.user.id, req.body)
    res.send({ error: null, category: mapCategory(category) })
  } catch (e) {
    res.send({ error: (e as Error).message || 'Unknown error' })
  }
})

categoriesRouter.get('/', authenticated, async (_req, res) => {
  const categories = await Category.find({ userId: res.locals.user.id, type: 'expense' }).sort({ createdAt: 1 })
  res.send({ error: null, categories: categories.map(mapCategory) })
})

categoriesRouter.patch('/:id', authenticated, async (req, res) => {
  const id = req.params.id
  if (typeof id !== 'string' || !mongoose.isValidObjectId(id)) {
    res.status(400).send({ error: 'Неверный идентификатор категории' })
    return
  }

  try {
    const category = await updateCategory(res.locals.user.id, id, req.body)
    if (!category) {
      res.status(404).send({ error: 'Категория не найдена' })
      return
    }

    res.send({ error: null, category: mapCategory(category) })
  } catch (e) {
    res.status(400).send({ error: (e as Error).message || 'Не удалось обновить категорию' })
  }
})

categoriesRouter.delete('/:id', authenticated, async (req, res) => {
  const id = req.params.id
  if (typeof id !== 'string' || !mongoose.isValidObjectId(id)) {
    res.status(400).send({ error: 'Неверный идентификатор категории' })
    return
  }

  try {
    const result = await deleteCategory(res.locals.user.id, id)
    if (result === 'not-found') {
      res.status(404).send({ error: 'Категория не найдена' })
      return
    }
    if (result === 'in-use') {
      res.status(409).send({ error: 'Нельзя удалить категорию с операциями' })
      return
    }

    res.send({ error: null })
  } catch {
    res.status(500).send({ error: 'Не удалось удалить категорию' })
  }
})
