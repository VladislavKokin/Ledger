import chalk from 'chalk'
import express, { type ErrorRequestHandler } from 'express'
import mongoose from 'mongoose'
import cookieParser from 'cookie-parser'
import { fileURLToPath } from 'node:url'
import type { ViteDevServer } from 'vite'
import { requireJwtSecret } from './server/helpers/helpers/token.ts'
import { User } from './server/models/User.ts'
import { apiRouter } from './server/routes/index.ts'
import { createPagesRouter } from './server/routes/pages.ts'

let vite: ViteDevServer | undefined

const handleApiError: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error)

  if (error?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Некорректный JSON' })
  } else if (error?.type === 'entity.too.large') {
    res.status(413).json({ error: 'Запрос слишком большой' })
  } else {
    console.error(error)
    res.status(500).json({ error: 'Внутренняя ошибка сервера' })
  }
}

const handlePageError: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error)

  console.error(error)
  res.status(500).type('text').send('Не удалось загрузить страницу')
}

const start = async () => {
  try {
    process.loadEnvFile()
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
  }

  requireJwtSecret()
  const uri = process.env.MONGODB_URI?.trim()
  if (!uri) throw new Error('Укажите MONGODB_URI в окружении или в .env')

  const port = Number(process.env.PORT ?? 5173)
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT должен быть целым числом от 1 до 65535')
  }

  const app = express()
  app.disable('x-powered-by')
  app.use(cookieParser())
  app.use('/api', express.json(), apiRouter, (_req, res) => {
    res.status(404).json({ error: 'Маршрут API не найден' })
  })
  app.use('/api', handleApiError)

  if (process.env.NODE_ENV === 'production') {
    const clientDir = fileURLToPath(new URL('../client/', import.meta.url))
    app.use(express.static(clientDir, { index: false }))
  } else {
    const { createServer } = await import('vite')
    vite = await createServer({
      configLoader: 'native',
      server: { middlewareMode: true },
      appType: 'custom',
    })
    app.use(vite.middlewares)
  }

  app.use(await createPagesRouter(vite))
  app.use(handlePageError)

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 })
  } catch {
    throw new Error('Не удалось подключиться к MongoDB. Проверьте MONGODB_URI и доступность базы.')
  }
  try {
    await User.init()
  } catch {
    throw new Error('Не удалось подготовить коллекцию пользователей MongoDB')
  }

  await new Promise<void>((resolve, reject) => {
    app.listen(port, (error) => {
      if (error) reject(error)
      else resolve()
    })
  })
  console.log(chalk.green(`Listening on port ${port}`))
}

try {
  await start()
} catch (error) {
  console.error(chalk.red(error instanceof Error ? error.message : 'Не удалось запустить сервер'))
  process.exitCode = 1
  await Promise.allSettled([vite?.close(), mongoose.disconnect()])
}
