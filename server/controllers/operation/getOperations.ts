import { Operation } from '../../models/Operation.ts'

export const getOperations = (userId: string) =>
  Operation.find({ userId }).sort({ date: -1, _id: -1 })
