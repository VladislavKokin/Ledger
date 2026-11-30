import fs from 'node:fs/promises'
import { Router, type Request, type Response } from 'express'
import type { EnvironmentModuleNode, ViteDevServer } from 'vite'
import { ROUTES } from '../../shared/routes/routes.ts'
import { mapUser } from '../helpers/helpers/mapUser.ts'
import { token } from '../helpers/index.ts'
import { User } from '../models/User.ts'

const getUser = async (value: string) => {
  try {
    const tokenData = token.verify(value) as { id: string }

    return await User.findOne({ _id: tokenData.id })
  } catch {
    return null
  }
}

export const createPagesRouter = (vite: ViteDevServer) => {
  const router = Router()

  const collectStyles = async (entry: string) => {
    const seen = new Set<EnvironmentModuleNode>()
    const links: string[] = []

    const walk = (mod?: EnvironmentModuleNode) => {
      if (!mod || seen.has(mod)) return
      seen.add(mod)
      if (mod.url.endsWith('.css')) links.push(`<link rel="stylesheet" href="${mod.url}" />`)
      mod.importedModules.forEach(walk)
    }

    walk(await vite.environments.ssr.moduleGraph.getModuleByUrl(entry))
    return links.join('')
  }

  const renderApp = (status: number) => async (req: Request, res: Response) => {
    const url = req.originalUrl
    const template = await vite.transformIndexHtml(url, await fs.readFile('./index.html', 'utf-8'))
    const { render } = await vite.ssrLoadModule('/src/entry-server.tsx')
    const user = await getUser(req.cookies.token)
    const { html: appHtml, state } = render(url, user ? mapUser(user) : null)
    const stateScript = `<script>window.__PRELOADED_STATE__ = ${JSON.stringify(state).replace(/</g, '\\u003c')}</script>`
    const styles = await collectStyles('/src/entry-server.tsx')
    const html = template.replace('</head>', `${styles}${stateScript}</head>`).replace('<!--app-html-->', appHtml)
    res.status(status).set({ 'Content-Type': 'text/html' }).send(html)
  }

  router.get(Object.values(ROUTES), renderApp(200))
  router.use('*all', renderApp(404))

  return router
}
