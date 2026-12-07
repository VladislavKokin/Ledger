const ICONS = new Set([
  'cart', 'bus', 'house', 'home', 'cup', 'film', 'bank', 'card', 'cash', 'wallet',
  'case', 'tag', 'mobile', 'tablet', 'monitor', 'calendar', 'shield', 'history', 'dots',
])
const COLORS = new Set(['blue', 'orange', 'teal', 'amber', 'pink', 'green'])

export class CategoryInputError extends Error {}

export const parseCategoryFields = (input: unknown) => {
  const data = input && typeof input === 'object' ? input as Record<string, unknown> : {}
  const name = typeof data.name === 'string' ? data.name.trim() : ''

  if (!name) throw new CategoryInputError('Введите название')
  if (name.length > 40) throw new CategoryInputError('Название должно быть не длиннее 40 символов')
  if (typeof data.icon !== 'string' || !ICONS.has(data.icon)) throw new CategoryInputError('Неверная иконка')
  if (typeof data.color !== 'string' || !COLORS.has(data.color)) throw new CategoryInputError('Неверный цвет')

  return { name, icon: data.icon, color: data.color }
}
