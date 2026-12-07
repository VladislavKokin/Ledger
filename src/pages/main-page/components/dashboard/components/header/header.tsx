import { useState, useSyncExternalStore } from 'react'
import { OperationModal } from '../../../../../modal/operation-modal/operation-modal'
import { PlusIcon } from '../../../../../../../shared/ui/Icons/Icons'
import styles from './header.module.css'

type HeaderProps = {
    title?: string
}

const subscribeToDate = () => () => {}
const getClientDate = () => new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })
const getServerDate = () => ''

export const Header = ({ title = 'Главная' }: HeaderProps) => {
    const [isOperationOpen, setIsOperationOpen] = useState(false)
    const today = useSyncExternalStore(subscribeToDate, getClientDate, getServerDate)

    return (
        <section className={styles.header}>
            <h4>{title}</h4>
            {today && <span className={styles.asof}>Данные на {today}</span>}
            <span className={styles.grow}></span>
            <button type="button" className={styles.btnAcc} onClick={() => setIsOperationOpen(true)}>
                <PlusIcon className="icon icon-sm" aria-hidden="true" />
                Новая операция
            </button>
            <OperationModal isOpen={isOperationOpen} onClose={() => setIsOperationOpen(false)} />
        </section>
    )
};
