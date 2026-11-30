import { useState } from 'react'
import { OperationModal } from '../../../../../modal/operation-modal/operation-modal'
import { PlusIcon } from '../../../../../../../shared/ui/Icons/Icons'
import styles from './header.module.css'

type HeaderProps = {
    title?: string
}

export const Header = ({ title = 'Главная' }: HeaderProps) => {
    const [isOperationOpen, setIsOperationOpen] = useState(false);
    const today = new Date()

    return (
        <section className={styles.header}>
            <h4>{title}</h4>
            <span className={styles.asof}>
                Данные на {today.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}
            </span>
            <span className={styles.grow}></span>
            <button type="button" className={styles.btnAcc} onClick={() => setIsOperationOpen(true)}>
                <PlusIcon className="icon icon-sm" aria-hidden="true" />
                Новая операция
            </button>
            <OperationModal isOpen={isOperationOpen} onClose={() => setIsOperationOpen(false)} />
        </section>
    )
};
