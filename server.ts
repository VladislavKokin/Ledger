import chalk from 'chalk'
import express from 'express'
import mongoose from 'mongoose'
import cookieParser from 'cookie-parser'
import { createServer as createViteServer } from 'vite'
import { apiRouter } from './server/routes/index.ts'
import { createPagesRouter } from './server/routes/pages.ts'

process.loadEnvFile()

const app = express()
const PORT = 5173

const vite = await createViteServer({
  server: { middlewareMode: true },
  appType: 'custom',
})

app.use(vite.middlewares)
app.use(express.json())
app.use(cookieParser())
app.use('/api', apiRouter)
app.use(createPagesRouter(vite))

mongoose.connect(process.env.MONGODB_URI!).then(() => {
  app.listen(PORT, () => console.log(chalk.green(`Listening on port ${PORT}`)))
})
