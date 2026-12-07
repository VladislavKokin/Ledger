import { useEffect } from 'react'
import { useSelector } from 'react-redux'
import { MainPage } from './pages/main-page/main-page'
import { Home, History, Accounts, AccountDetails, Categories } from './pages/main-page/components/dashboard/components'
import { AuthPage } from './pages/modal/auth-modal/auth-modal'
import { AnimatedBackground } from '../shared/ui/AnimatedBackground/AnimatedBackground'
import { ROUTES } from '../shared/routes/routes'
import { Routes, Route } from 'react-router'
import { selectUser } from './store/auth-slice'

export const App = () => {
  const theme = useSelector(selectUser)?.settings.theme

  useEffect(() => {
    if (theme) document.documentElement.dataset.theme = theme
    else delete document.documentElement.dataset.theme
  }, [theme])

  return (
    <>
      <AnimatedBackground />
      <Routes>
        <Route path={ROUTES.MAIN} element={<MainPage />}>
          <Route index element={<Home />} />
          <Route path={ROUTES.HISTORY} element={<History />} />
          <Route path={ROUTES.ACCOUNTS} element={<Accounts />} />
          <Route path={ROUTES.ACCOUNT} element={<AccountDetails />} />
          <Route path={ROUTES.CATEGORIES} element={<Categories />} />
        </Route>
        <Route path={ROUTES.LOGIN} element={<AuthPage />} />
        <Route path="*" element={<h1>Страница не найдена</h1>} />
      </Routes>
    </>
  )
}
