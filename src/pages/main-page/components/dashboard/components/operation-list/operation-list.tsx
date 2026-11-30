import { getErrorMessage, useGetAccountsQuery, useGetCategoriesQuery, useGetOperationsQuery } from '../../../../../../../shared/api'
import { formatMoney, formatOperationDate } from '../../../../../../../shared/lib/format'
import { CartIcon, CaseIcon } from '../../../../../../../shared/ui/Icons/Icons'
import styles from './operation-list.module.css'

type OperationListProps = { limit?: number }

export const OperationList = ({ limit }: OperationListProps) => {
    const operationsQuery = useGetOperationsQuery()
    const operations = operationsQuery.data?.operations ?? []
    const hasExpenses = operations.some((operation) => operation.type === 'expense')
    const accountsQuery = useGetAccountsQuery()
    const categoriesQuery = useGetCategoriesQuery(undefined, { skip: !hasExpenses })
    const error = operationsQuery.error ?? accountsQuery.error ?? (hasExpenses ? categoriesQuery.error : undefined)

    if (operationsQuery.isLoading || accountsQuery.isLoading || (hasExpenses && categoriesQuery.isLoading)) {
        return <p className={styles.state}>Загружаем операции…</p>
    }
    if (error) return <p className={`${styles.state} ${styles.error}`} role="alert">{getErrorMessage(error)}</p>

    if (operations.length === 0) return <p className={styles.state}>Операций пока нет. Добавь первый доход или расход.</p>

    const accounts = new Map(accountsQuery.data?.accounts.map((account) => [account.id, account]))
    const categories = new Map(categoriesQuery.data?.categories.map((category) => [category.id, category]))

    return (
        <ul className={styles.list}>
            {operations.slice(0, limit).map((operation) => {
                const account = accounts.get(operation.accountId)
                const isIncome = operation.type === 'income'
                const category = !isIncome && operation.categoryId ? categories.get(operation.categoryId) : undefined
                const Icon = isIncome ? CaseIcon : CartIcon

                return (
                    <li key={operation.id}>
                        <span className={styles.tile}>
                            <Icon className="icon" aria-hidden="true" />
                        </span>
                        <div>
                            <b>{operation.comment || (isIncome ? 'Пополнение счёта' : category?.name ?? 'Расход')}</b>
                            <small>
                                {isIncome ? 'Доход' : category?.name ?? 'Категория недоступна'} · {account?.name ?? 'Счёт недоступен'} ·{' '}
                                <time dateTime={operation.date}>{formatOperationDate(operation.date)}</time>
                            </small>
                        </div>
                        <em className={isIncome ? styles.positive : undefined}>
                            {isIncome ? '+' : '−'}{formatMoney(operation.amount)}
                        </em>
                    </li>
                )
            })}
        </ul>
    )
}
