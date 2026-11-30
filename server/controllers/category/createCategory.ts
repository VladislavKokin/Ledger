import { Category } from '../../models/Category.ts'
import { parseCategoryFields } from './categoryFields.ts'

export const createCategory = async (
  userId: string,
  data: unknown,
) => {
  const fields = parseCategoryFields(data)
  const type = data && typeof data === 'object' && 'type' in data ? data.type : undefined

  if (type !== undefined && type !== 'expense') throw new Error('Можно создавать только категории расходов')

  return Category.create({ userId, ...fields, type: 'expense' })
}
