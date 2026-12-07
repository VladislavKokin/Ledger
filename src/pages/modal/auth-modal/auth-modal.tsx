import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useSelector } from 'react-redux'
import { Link, Navigate } from 'react-router'
import { ROUTES } from '../../../../shared/routes/routes'
import { Modal } from '../../../../shared/ui/Modal/Modal'
import { selectUser } from '../../../store/auth-slice'
import { Authorization, Registration } from './components'
import form from '../modal.module.css'
import styles from './auth-modal.module.css'

export type AuthModalMode = 'auth' | 'register' | null
type AuthMode = NonNullable<AuthModalMode>

type AuthModalProps = {
    mode: AuthModalMode
    onChange: (mode: AuthModalMode) => void
}

type AuthPanelProps = {
    mode: AuthMode
    onChange: (mode: AuthMode) => void
    onSuccess?: () => void
}

const tabs = [
    { mode: 'auth', label: 'Вход' },
    { mode: 'register', label: 'Регистрация' },
] as const

const AuthPanel = ({ mode, onChange, onSuccess }: AuthPanelProps) => {
    const offset = mode === 'register' ? 16 : -16

    return (
        <div className={form.root}>
            <div className={styles.brand}>
                <i>₽</i>Мои финансы
            </div>
            <div
                className={`${styles.tabs} ${mode === 'register' ? styles.tabsRegister : ''}`}
                role="tablist"
                aria-label="Вход или регистрация"
            >
                {tabs.map((tab) => (
                    <button
                        key={tab.mode}
                        type="button"
                        role="tab"
                        aria-selected={mode === tab.mode}
                        className={`${styles.tab} ${mode === tab.mode ? styles.tabActive : ''}`}
                        onClick={() => onChange(tab.mode)}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>
            <AnimatePresence mode="wait" initial={false}>
                <motion.div
                    key={mode}
                    initial={{ opacity: 0, x: offset }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: offset }}
                    transition={{ duration: 0.15 }}
                >
                    {mode === 'auth'
                        ? <Authorization onSwitch={() => onChange('register')} onSuccess={onSuccess} />
                        : <Registration onSwitch={() => onChange('auth')} />}
                </motion.div>
            </AnimatePresence>
        </div>
    )
}

export const AuthModal = ({ mode, onChange }: AuthModalProps) => (
    <Modal isOpen={mode !== null} onClose={() => onChange(null)}>
        {mode && <AuthPanel mode={mode} onChange={onChange} onSuccess={() => onChange(null)} />}
    </Modal>
)

export const AuthPage = () => {
    const [mode, setMode] = useState<AuthMode>('auth')
    const user = useSelector(selectUser)

    if (user) return <Navigate to={ROUTES.MAIN} replace />

    return (
        <main className={styles.page} aria-label="Вход в Ledger">
            <div className={styles.pageCard}>
                <AuthPanel mode={mode} onChange={setMode} />
                <Link className="btn btn-quiet" to={ROUTES.MAIN}>На главную</Link>
            </div>
        </main>
    )
}
