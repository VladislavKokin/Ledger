import { Router } from 'express'
import { authRouter } from './auth.ts'
import { accountsRouter } from './accounts.ts'
import { categoriesRouter } from './categories.ts'
import { operationsRouter } from './operations.ts'
import { userRouter } from './user.ts'

export const apiRouter = Router()

apiRouter.use(authRouter)
apiRouter.use('/accounts', accountsRouter)
apiRouter.use('/categories', categoriesRouter)
apiRouter.use('/operations', operationsRouter)
apiRouter.use('/user', userRouter)
