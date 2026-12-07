import { useState } from 'react'
import { Link } from 'react-router'
import { ROUTES } from '../../../../../../../shared/routes/routes'
import { AuthModal, type AuthModalMode } from '../../../../../modal/auth-modal/auth-modal'
import styles from './header.module.css'

export const Header = () => {
    const [isModalWindow, setIsModalWindow] = useState<AuthModalMode>(null)

    return (
      <header className={styles.header}>
        <div className={`container ${styles.headerInner}`}>
          <a className={styles.logo} href="#top">
            <i>₽</i>Мои финансы
          </a>
          <nav className={styles.nav} aria-label="Разделы страницы">
            <a href="#features">Возможности</a>
            <a href="#how">Как начать</a>
            <a href="#devices">Устройства</a>
            <a href="#faq">Вопросы</a>
          </nav>
          <div className={styles.headerActions}>
            <Link to={ROUTES.LOGIN} className="btn btn-quiet">Войти</Link>
            <button
              type="button"
              className="btn btn-lime"
              onClick={() => setIsModalWindow("register")}
            >
              Создать аккаунт
            </button>
          </div>
        </div>
        <AuthModal mode={isModalWindow} onChange={setIsModalWindow} />
      </header>
    );
}
