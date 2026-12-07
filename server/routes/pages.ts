import { readFile } from 'node:fs/promises'
import { Router, type Request, type Response } from 'express'
import type { EnvironmentModuleNode, ViteDevServer } from 'vite'
import { ROUTES } from '../../shared/routes/routes.ts'
import type { AuthUser } from '../../shared/api/types.ts'
import { mapUser } from '../helpers/helpers/mapUser.ts'
import { findSessionUser } from '../middlewares/authenticated.ts'

type Render = (url: string, user: AuthUser | null) => { html: string; state: unknown }

const serverEntry = '/src/entry-server.tsx'

const collectStyles = async (vite: ViteDevServer) => {
  const seen = new Set<EnvironmentModuleNode>()
  const links: string[] = []

  const walk = (mod?: EnvironmentModuleNode) => {
    if (!mod || seen.has(mod)) return
    seen.add(mod)
    if (mod.url.endsWith('.css')) links.push('<link rel="stylesheet" href="' + mod.url + '" />')
    mod.importedModules.forEach(walk)
  }

  walk(await vite.environments.ssr.moduleGraph.getModuleByUrl(serverEntry))
  return links.join('')
}

const loadDevPage = async (vite: ViteDevServer, url: string) => {
  const template = await vite.transformIndexHtml(url, await readFile(new URL('../../index.html', import.meta.url), 'utf-8'))
  const { render } = await vite.ssrLoadModule(serverEntry) as { render: Render }
  const styles = await collectStyles(vite)
  return { template, render, styles }
}

const loadProductionPage = async () => {
  const [template, { render }] = await Promise.all([
    readFile(new URL('../client/index.html', import.meta.url), 'utf-8'),
    import(new URL('./entry-server.js', import.meta.url).href) as Promise<{ render: Render }>,
  ])
  return () => ({ template, render, styles: '' })
}

export const createPagesRouter = async (vite?: ViteDevServer) => {
  const router = Router()
  const loadPage = vite ? (url: string) => loadDevPage(vite, url) : await loadProductionPage()

  const renderApp = (status: number) => async (req: Request, res: Response) => {
    const user = await findSessionUser(req.cookies.token)
    res.set('Cache-Control', 'private, no-store')

    if (user && /^\/login\/?$/i.test(req.path)) {
      res.redirect(ROUTES.MAIN)
      return
    }

    const url = req.originalUrl
    const { template, render, styles } = await loadPage(url)
    const authUser = user ? mapUser(user) : null
    const { html: appHtml, state } = render(url, authUser)
    const stateScript = '<script>window.__PRELOADED_STATE__ = ' + JSON.stringify(state).replace(/</g, '\\u003c') + '</script>'
    const theme = authUser?.settings.theme
    const html = template
      .replace('<html lang="ru">', () => theme ? '<html lang="ru" data-theme="' + theme + '">' : '<html lang="ru">')
      .replace('</head>', () => styles + stateScript + '</head>')
      .replace('<!--app-html-->', () => appHtml)

    res.status(status).type('html').send(html)
  }

  router.get(Object.values(ROUTES), renderApp(200))
  router.get(/.*/, renderApp(404))

  return router
}
