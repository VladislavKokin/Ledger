import { useState, type SubmitEvent } from 'react'
import {
    getErrorMessage,
    useDeleteOperationMutation,
    useGetAccountsQuery,
    useGetCategoriesQuery,
    useGetOperationsQuery,
    type Operation,
    type OperationListParams,
} from '../../../../../../../shared/api'
import { formatMoney, formatOperationDate } from '../../../../../../../shared/lib/format'
import { CartIcon, CaseIcon, PencilIcon, TrashIcon } from '../../../../../../../shared/ui/Icons/Icons'
import { OperationModal } from '../../../../../modal/operation-modal/operation-modal'
import styles from './operation-list.module.css'

type OperationListProps = { limit?: number }
type Filters = Omit<OperationListParams, 'page' | 'limit'>

const PAGE_SIZE = 25

export const OperationList = ({ limit }: OperationListProps) => {
    const [page, setPage] = useState(1)
    const [filters, setFilters] = useState<Filters>({})
    const [filterError, setFilterError] = useState('')
    const [modal, setModal] = useState<{ isOpen: boolean; operation: Operation | null; version: number }>({
        isOpen: false, operation: null, version: 0,
    })
    const [deleteOperation, deleteState] = useDeleteOperationMutation()
    const operationsQuery = useGetOperationsQuery({ page, limit: limit ?? PAGE_SIZE, ...filters })
    const operations = operationsQuery.currentData?.operations ?? []
    const hasMore = operationsQuery.currentData?.hasMore ?? false
    const showHistoryControls = limit === undefined
    const needsCategories = showHistoryControls || operations.some((operation) => operation.type === 'expense')
    const accountsQuery = useGetAccountsQuery()
    const categoriesQuery = useGetCategoriesQuery(undefined, { skip: !needsCategories })
    const error = operationsQuery.error ?? accountsQuery.error ?? (needsCategories ? categoriesQuery.error : undefined)
    const loading = (operationsQuery.isFetching && !operationsQuery.currentData) || accountsQuery.isLoading
        || (needsCategories && categoriesQuery.isLoading)
    const accounts = new Map(accountsQuery.data?.accounts.map((account) => [account.id, account]))
    const categories = new Map(categoriesQuery.data?.categories.map((category) => [category.id, category]))

    const applyFilters = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        const fields = new FormData(event.currentTarget)
        const accountId = String(fields.get('accountId') ?? '')
        const categoryId = String(fields.get('categoryId') ?? '')
        const from = String(fields.get('from') ?? '')
        const to = String(fields.get('to') ?? '')
        if (from && to && from > to) {
            setFilterError('Начальная дата должна быть раньше конечной или совпадать с ней')
            return
        }
        setFilterError('')
        setFilters({
            accountId: accountId || undefined,
            categoryId: categoryId || undefined,
            from: from || undefined,
            to: to || undefined,
        })
        setPage(1)
    }

    const resetFilters = () => {
        setFilterError('')
        setFilters({})
        setPage(1)
    }

    const openEdit = (operation: Operation) => {
        deleteState.reset()
        setModal((current) => ({ isOpen: true, operation, version: current.version + 1 }))
    }

    const handleDelete = async (id: string, label: string) => {
        if (!window.confirm(`Удалить операцию «${label}»?`)) return

        const result = await deleteOperation(id)
        if (!result.error && operations.length === 1 && !hasMore && page > 1) {
            setPage(page - 1)
        }
    }

    return (
        <div className={styles.root} aria-busy={operationsQuery.isFetching || deleteState.isLoading}>
            {showHistoryControls && (
                <form className={styles.filters} aria-label="Фильтры операций" onSubmit={applyFilters} onReset={resetFilters}>
                    <label>
                        Счёт
                        <select name="accountId">
                            <option value="">Все счета</option>
                            {[...accounts.values()].map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                        </select>
                    </label>
                    <label>
                        Категория
                        <select name="categoryId">
                            <option value="">Все категории</option>
                            {[...categories.values()].map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                        </select>
                    </label>
                    <label>
                        Начальная дата
                        <input type="date" name="from" max="9999-12-31" />
                    </label>
                    <label>
                        Конечная дата
                        <input type="date" name="to" max="9999-12-31" />
                    </label>
                    <div className={styles.filterActions}>
                        <button className={styles.control} type="submit" disabled={deleteState.isLoading}>Применить</button>
                        <button className={styles.control} type="reset" disabled={deleteState.isLoading}>Сбросить</button>
                    </div>
                    {filterError && <p className={styles.error} role="alert">{filterError}</p>}
                </form>
            )}

            {loading ? (
                <p className={styles.state} role="status">Загружаем операции…</p>
            ) : error ? (
                <p className={styles.error} role="alert">{getErrorMessage(error)}</p>
            ) : operations.length === 0 ? (
                <p className={styles.state}>
                    {page > 1 && 'На этой странице нет операций.'}
                    {page === 1 && (Object.values(filters).some(Boolean)
                        ? 'По заданным фильтрам операции не найдены.'
                        : 'Операций пока нет. Добавь первый доход или расход.')}
                </p>
            ) : (
                <ul className={styles.list}>
                    {operations.map((operation) => {
                        const account = accounts.get(operation.accountId)
                        const isIncome = operation.type === 'income'
                        const category = operation.categoryId ? categories.get(operation.categoryId) : undefined
                        const label = operation.comment || (isIncome ? 'Пополнение счёта' : category?.name ?? 'Расход')
                        const Icon = isIncome ? CaseIcon : CartIcon

                        return (
                            <li key={operation.id}>
                                <span className={styles.tile}>
                                    <Icon className="icon" aria-hidden="true" />
                                </span>
                                <div>
                                    <b title={label}>{label}</b>
                                    <small>
                                        {isIncome ? 'Доход' : category?.name ?? 'Категория недоступна'} · {account?.name ?? 'Счёт недоступен'} ·{' '}
                                        <time dateTime={operation.date}>{formatOperationDate(operation.date)}</time>
                                    </small>
                                </div>
                                <em className={isIncome ? styles.positive : undefined}>
                                    {isIncome ? '+' : '−'}{formatMoney(operation.amount)}
                                </em>
                                <div className={styles.actions}>
                                    <button
                                        type="button"
                                        className={styles.action}
                                        aria-label={`Редактировать операцию «${label}»`}
                                        title="Редактировать операцию"
                                        onClick={() => openEdit(operation)}
                                        disabled={operationsQuery.isFetching || deleteState.isLoading}
                                    >
                                        <PencilIcon className="icon icon-sm" aria-hidden="true" />
                                    </button>
                                    <button
                                        type="button"
                                        className={`${styles.action} ${styles.error}`}
                                        aria-label={`Удалить операцию «${label}»`}
                                        title="Удалить операцию"
                                        onClick={() => void handleDelete(operation.id, label)}
                                        disabled={operationsQuery.isFetching || deleteState.isLoading}
                                    >
                                        <TrashIcon className="icon icon-sm" aria-hidden="true" />
                                    </button>
                                </div>
                            </li>
                        )
                    })}
                </ul>
            )}

            {showHistoryControls && (page > 1 || hasMore) && (
                <nav className={styles.pagination} aria-label="Страницы истории операций">
                    <button className={styles.control} type="button" disabled={page === 1 || deleteState.isLoading} onClick={() => setPage(page - 1)}>
                        Назад
                    </button>
                    <span aria-live="polite">Страница {page}</span>
                    <button className={styles.control} type="button" disabled={!hasMore || deleteState.isLoading} onClick={() => setPage(page + 1)}>
                        Вперёд
                    </button>
                </nav>
            )}
            {deleteState.error && <p className={styles.error} role="alert">{getErrorMessage(deleteState.error)}</p>}
            {modal.operation && (
                <OperationModal
                    key={modal.version}
                    isOpen={modal.isOpen}
                    operation={modal.operation}
                    onClose={() => setModal((current) => ({ ...current, isOpen: false }))}
                />
            )}
        </div>
    )
}
