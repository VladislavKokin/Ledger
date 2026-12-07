import { Category } from '../../models/Category.ts'
import { CategoryInputError, parseCategoryFields } from './categoryFields.ts'

export const createCategory = async (
  userId: string,
  data: unknown,
) => {
  const fields = parseCategoryFields(data)
  const type = data && typeof data === 'object' && 'type' in data ? data.type : undefined

  if (type !== undefined && type !== 'expense') throw new CategoryInputError('Можно создавать только категории расходов')

  return Category.create({ userId, ...fields, type: 'expense' })
}
