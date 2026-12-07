import { Router, type Response } from 'express'
import mongoose from 'mongoose'
import { createCategory, updateCategory, deleteCategory } from '../controllers/index.ts'
import { CategoryInputError } from '../controllers/category/categoryFields.ts'
import { mapCategory } from '../helpers/helpers/mapCategory.ts'
import { authenticated, authenticatedWrite } from '../middlewares/authenticated.ts'
import { Category } from '../models/Category.ts'

export const categoriesRouter = Router()

const handleCategoryError = (res: Response, error: unknown, fallback: string) => {
  if (error instanceof CategoryInputError) {
    res.status(400).send({ error: error.message })
    return
  }
  console.error(fallback, error)
  res.status(500).send({ error: fallback })
}

categoriesRouter.post('/', authenticatedWrite(async (req, res) => {
  try {
    const category = await createCategory(res.locals.user.id, req.body)
    res.status(201).send({ error: null, category: mapCategory(category) })
  } catch (error) {
    handleCategoryError(res, error, 'Не удалось создать категорию')
  }
}))

categoriesRouter.get('/', authenticated, async (_req, res) => {
  try {
    const categories = await Category.find({ userId: res.locals.user.id, type: 'expense' }).sort({ createdAt: 1 })
    res.send({ error: null, categories: categories.map(mapCategory) })
  } catch (error) {
    handleCategoryError(res, error, 'Не удалось загрузить категории')
  }
})

categoriesRouter.patch('/:id', authenticatedWrite(async (req, res) => {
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
  } catch (error) {
    handleCategoryError(res, error, 'Не удалось обновить категорию')
  }
}))

categoriesRouter.delete('/:id', authenticatedWrite(async (req, res) => {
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
      res.status(409).send({ error: 'Чтобы удалить категорию, сначала перенесите или удалите её операции в истории' })
      return
    }

    res.send({ error: null })
  } catch {
    res.status(500).send({ error: 'Не удалось удалить категорию' })
  }
}))
