import type { ChangeEvent, SubmitEvent } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Modal } from '../../../../shared/ui/Modal/Modal'
import { getErrorMessage, useDeleteUserMutation, useLogoutMutation, useUpdateUserMutation } from '../../../../shared/api'
import { ROUTES } from '../../../../shared/routes/routes'
import { selectUser, setUser } from '../../../store/auth-slice'
import form from '../modal.module.css'
import styles from './settings.module.css'

type SettingsProps = {
    isOpen: boolean
    onClose: () => void
}

export const Settings = ({ isOpen, onClose }: SettingsProps) => {
    const [logoutUser, { isLoading: isLoggingOut, error: logoutError }] = useLogoutMutation()
    const [updateUser, { isLoading: isSaving, isSuccess: isSaved, error: saveError }] = useUpdateUserMutation()
    const [updateTheme, { isLoading: isSavingTheme, error: themeError }] = useUpdateUserMutation()
    const [deleteUser, { isLoading: isDeleting, error: deleteError }] = useDeleteUserMutation()
    const user = useSelector(selectUser)
    const dispatch = useDispatch()
    const isBusy = isSaving || isSavingTheme || isDeleting || isLoggingOut

    const handleNameSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)

        const { data } = await updateUser({ name: String(form.get('name')) })

        if (data?.user) {
            dispatch(setUser(data.user))
        }
    }

    const handleDelete = async () => {
        if (!window.confirm('Удалить аккаунт? Это действие нельзя отменить.')) return

        const { error } = await deleteUser()

        if (!error) {
            window.location.assign(ROUTES.MAIN)
        }
    }

    const handleThemeChange = async (event: ChangeEvent<HTMLInputElement>) => {
        const theme = event.target.checked ? 'dark' : 'light'
        const { data } = await updateTheme({ settings: { theme } })

        if (data?.user) {
            dispatch(setUser(data.user))
        }
    }

    const handleLogout = async () => {
        const { error } = await logoutUser()

        if (!error) {
            window.location.assign(ROUTES.MAIN)
        }
    }

    return (
        <Modal isOpen={isOpen} onClose={onClose}>
            <div className={form.root}>
                <h2 className={form.title}>Настройки</h2>
                <form className={form.form} onSubmit={handleNameSubmit}>
                    <label className={form.field} htmlFor="settings-name">
                        Имя
                        <span className={styles.nameRow}>
                            <input
                                id="settings-name"
                                name="name"
                                type="text"
                                autoComplete="name"
                                defaultValue={user?.name}
                                pattern=".*\S.*"
                                required
                            />
                            <button type="submit" className={form.save} disabled={isBusy}>
                                Сохранить
                            </button>
                        </span>
                    </label>
                    {saveError && <p className={form.error} role="alert">{getErrorMessage(saveError)}</p>}
                    {isSaved && <p className={form.saved} role="status">Имя сохранено</p>}
                </form>
                <label className={styles.row}>
                    Тёмная тема
                    <input
                        type="checkbox"
                        role="switch"
                        className={styles.switch}
                        checked={user?.settings.theme === 'dark'}
                        onChange={handleThemeChange}
                        disabled={isBusy}
                    />
                </label>
                {themeError && <p className={form.error} role="alert">{getErrorMessage(themeError)}</p>}
                <button type="button" className={styles.logout} onClick={handleLogout} disabled={isBusy}>
                    Выйти из аккаунта
                </button>
                {logoutError && <p className={form.error} role="alert">{getErrorMessage(logoutError)}</p>}
                <button type="button" className={styles.delete} onClick={handleDelete} disabled={isBusy}>
                    Удалить аккаунт
                </button>
                {deleteError && <p className={form.error} role="alert">{getErrorMessage(deleteError)}</p>}
            </div>
        </Modal>
    )
}
