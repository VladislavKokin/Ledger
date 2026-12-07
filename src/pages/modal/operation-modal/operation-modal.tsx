import { useState, type SubmitEvent } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import {
    getErrorMessage,
    useCreateOperationMutation,
    useGetAccountsQuery,
    useGetCategoriesQuery,
    useUpdateOperationMutation,
    type CreateOperationData,
    type Operation,
    type OperationType,
} from '../../../../shared/api'
import { getToday } from '../../../../shared/lib/format'
import { ROUTES } from '../../../../shared/routes/routes'
import { Modal } from '../../../../shared/ui/Modal/Modal'
import form from '../modal.module.css'
import styles from './operation-modal.module.css'

type OperationModalProps = {
    isOpen: boolean
    onClose: () => void
    operation?: Operation | null
}

export const OperationModal = ({ isOpen, onClose, operation = null }: OperationModalProps) => {
    const [operationType, setOperationType] = useState<OperationType>(operation?.type ?? 'expense')
    const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(operation?.categoryId ?? null)
    const [selectedAccountId, setSelectedAccountId] = useState<string | null>(operation?.accountId ?? null)
    const [amount, setAmount] = useState(operation ? String(operation.amount) : '')
    const [date, setDate] = useState(() => operation?.date ?? getToday())
    const [comment, setComment] = useState(operation?.comment ?? '')
    const [validationError, setValidationError] = useState('')
    const isExpense = operationType === 'expense'
    const categoriesQuery = useGetCategoriesQuery(undefined, { skip: !isOpen || !isExpense })
    const accountsQuery = useGetAccountsQuery(undefined, { skip: !isOpen })
    const [createOperation, createState] = useCreateOperationMutation()
    const [updateOperation, updateState] = useUpdateOperationMutation()
    const saveState = operation ? updateState : createState

    const categories = categoriesQuery.data?.categories.filter((category) => category.type === 'expense') ?? []
    const accounts = accountsQuery.data?.accounts ?? []
    const selectedCategory = selectedCategoryId === null
        ? categories[0]
        : categories.find((category) => category.id === selectedCategoryId)
    const selectedAccount = selectedAccountId === null
        ? accounts[0]
        : accounts.find((account) => account.id === selectedAccountId)
    const offset = operationType === 'income' ? 16 : -16
    const isSaving = saveState.isLoading
    const canSubmit = !isSaving && !accountsQuery.isLoading && !accountsQuery.error && selectedAccount
        && (!isExpense || (!categoriesQuery.isLoading && !categoriesQuery.error && selectedCategory))

    const selectOperationType = (type: OperationType) => {
        setOperationType(type)
        setValidationError('')
        saveState.reset()
    }

    const resetAndClose = () => {
        if (operation) {
            onClose()
            return
        }
        setOperationType('expense')
        setSelectedCategoryId(null)
        setSelectedAccountId(null)
        setAmount('')
        setDate(getToday())
        setComment('')
        setValidationError('')
        saveState.reset()
        onClose()
    }

    const handleClose = () => {
        if (!isSaving) resetAndClose()
    }

    const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (isSaving) return
        setValidationError('')

        const value = Number(amount)
        if (!Number.isSafeInteger(value) || value < 1) {
            setValidationError('Введите положительную целую сумму в рублях')
            return
        }
        if (!selectedAccount) {
            setValidationError('Выберите счёт')
            return
        }
        const fields = {
            accountId: selectedAccount.id,
            amount: value,
            date,
            comment: comment.trim(),
        }
        let data: CreateOperationData = { ...fields, type: 'income' }
        if (isExpense) {
            if (!selectedCategory) {
                setValidationError('Выберите категорию расхода')
                return
            }
            data = { ...fields, type: 'expense', categoryId: selectedCategory.id }
        }

        try {
            if (operation) {
                await updateOperation({ id: operation.id, data }).unwrap()
            } else {
                await createOperation(data).unwrap()
            }
            resetAndClose()
        } catch {
            return
        }
    }

    return (
        <Modal isOpen={isOpen} onClose={handleClose} sheetOnMobile>
            <div className={`${form.root} ${styles.content}`}>
                <AnimatePresence mode="wait" initial={false}>
                    <motion.h2
                        key={operationType}
                        className={form.title}
                        initial={{ opacity: 0, x: offset }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: offset }}
                        transition={{ duration: 0.15 }}
                    >
                        {operation ? 'Редактировать операцию' : isExpense ? 'Новый расход' : 'Новый доход'}
                    </motion.h2>
                </AnimatePresence>

                <div
                    className={`${styles.typeSwitch} ${operationType === 'income' ? styles.typeSwitchIncome : ''}`}
                    role="group"
                    aria-label="Тип операции"
                >
                    {(['expense', 'income'] as const).map((type) => (
                        <button
                            key={type}
                            type="button"
                            className={`${styles.typeButton} ${operationType === type ? styles.typeButtonActive : ''}`}
                            aria-pressed={operationType === type}
                            disabled={isSaving}
                            onClick={() => selectOperationType(type)}
                        >
                            {type === 'expense' ? 'Расход' : 'Доход'}
                        </button>
                    ))}
                </div>

                <AnimatePresence mode="wait" initial={false}>
                    <motion.form
                        key={operationType}
                        className={form.form}
                        onSubmit={handleSubmit}
                        initial={{ opacity: 0, x: offset }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: offset }}
                        transition={{ duration: 0.15 }}
                    >
                        <label className={form.field} htmlFor="operation-amount">
                            Сумма, ₽
                            <input
                                id="operation-amount"
                                name="amount"
                                type="number"
                                min={1}
                                step={1}
                                required
                                placeholder="0"
                                value={amount}
                                disabled={isSaving}
                                onChange={(event) => setAmount(event.target.value)}
                            />
                        </label>

                        <fieldset className={styles.categories} disabled={isSaving}>
                            <legend>Счёт</legend>
                            <div className={styles.list}>
                                {accountsQuery.isLoading ? (
                                    <p className={styles.message}>Загружаем счета…</p>
                                ) : accountsQuery.error ? (
                                    <p className={`${styles.message} ${styles.error}`} role="alert">
                                        {getErrorMessage(accountsQuery.error)}
                                    </p>
                                ) : accounts.length === 0 ? (
                                    <>
                                        <p className={styles.message}>Для операции нужен счёт</p>
                                        <Link className={styles.add} to={ROUTES.ACCOUNTS} onClick={handleClose}>Создать счёт</Link>
                                    </>
                                ) : accounts.map((account) => (
                                    <button
                                        key={account.id}
                                        type="button"
                                        className={selectedAccount?.id === account.id ? styles.chipOn : styles.chip}
                                        aria-pressed={selectedAccount?.id === account.id}
                                        onClick={() => setSelectedAccountId(account.id)}
                                    >
                                        {account.name}
                                    </button>
                                ))}
                            </div>
                        </fieldset>

                        {isExpense && (
                            <fieldset className={styles.categories} disabled={isSaving}>
                                <legend>Категория расхода</legend>
                                <div className={styles.list}>
                                    {categoriesQuery.isLoading ? (
                                        <p className={styles.message}>Загружаем категории…</p>
                                    ) : categoriesQuery.error ? (
                                        <p className={`${styles.message} ${styles.error}`} role="alert">
                                            {getErrorMessage(categoriesQuery.error)}
                                        </p>
                                    ) : categories.length === 0 ? (
                                        <>
                                            <p className={styles.message}>Категорий расходов пока нет</p>
                                            <Link className={styles.add} to={ROUTES.CATEGORIES} onClick={handleClose}>Создать категорию</Link>
                                        </>
                                    ) : categories.map((category) => (
                                        <button
                                            key={category.id}
                                            type="button"
                                            className={selectedCategory?.id === category.id ? styles.chipOn : styles.chip}
                                            aria-pressed={selectedCategory?.id === category.id}
                                            onClick={() => setSelectedCategoryId(category.id)}
                                        >
                                            {category.name}
                                        </button>
                                    ))}
                                </div>
                            </fieldset>
                        )}

                        <label className={form.field} htmlFor="operation-date">
                            Дата
                            <input
                                id="operation-date"
                                name="date"
                                type="date"
                                required
                                value={date}
                                disabled={isSaving}
                                onChange={(event) => setDate(event.target.value)}
                            />
                        </label>

                        <label className={form.field} htmlFor="operation-comment">
                            Комментарий
                            <textarea
                                id="operation-comment"
                                name="comment"
                                maxLength={200}
                                placeholder="Необязательно"
                                value={comment}
                                disabled={isSaving}
                                onChange={(event) => setComment(event.target.value)}
                            />
                        </label>

                        {(validationError || saveState.error) && (
                            <p className={form.error} role="alert">
                                {validationError || (saveState.error && getErrorMessage(saveState.error))}
                            </p>
                        )}
                        <button type="submit" className={form.save} disabled={!canSubmit}>
                            {isSaving ? 'Сохраняем…' : operation ? 'Сохранить изменения' : isExpense ? 'Добавить расход' : 'Добавить доход'}
                        </button>
                    </motion.form>
                </AnimatePresence>
            </div>
        </Modal>
    )
}
