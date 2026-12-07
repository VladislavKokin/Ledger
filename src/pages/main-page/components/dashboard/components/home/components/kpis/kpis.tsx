import { getErrorMessage, useGetAccountsQuery, useGetOperationSummaryQuery } from '../../../../../../../../../shared/api'
import { formatMoney, getToday } from '../../../../../../../../../shared/lib/format'
import styles from './kpis.module.css'

export const Kpis = () => {
    const accountsQuery = useGetAccountsQuery()
    const month = getToday().slice(0, 7)
    const operationsQuery = useGetOperationSummaryQuery(month)
    const accounts = accountsQuery.data?.accounts ?? []
    const totals = operationsQuery.currentData?.monthlyTotals.find((item) => item.month === month)
    const balance = accounts.reduce((sum, account) => sum + account.balance, 0)
    const income = totals?.income ?? 0
    const expense = totals?.expense ?? 0
    const error = accountsQuery.error ?? operationsQuery.error
    const loading = accountsQuery.isLoading || (operationsQuery.isFetching && !operationsQuery.currentData)
    const value = (amount: number) => loading ? '…' : error ? '—' : formatMoney(amount)

    return (
        <>
            {error && <p role="alert">{getErrorMessage(error)}</p>}
            <section className={styles.kpis} aria-label="Сводные показатели">
                <article className={`${styles.kpi} ${styles.balance}`}>
                    <span className={styles.label}>Баланс на всех счетах</span>
                    <span className={styles.value}>{value(balance)}</span>
                </article>
                <article className={styles.kpi}>
                    <span className={styles.label}>Доходы за текущий месяц</span>
                    <span className={styles.value}>{value(income)}</span>
                </article>
                <article className={styles.kpi}>
                    <span className={styles.label}>Расходы за текущий месяц</span>
                    <span className={styles.value}>{value(expense)}</span>
                </article>
                <article className={`${styles.kpi} ${styles.forecast}`}>
                    <span className={styles.label}>Разница за месяц</span>
                    <span className={styles.value}>{value(income - expense)}</span>
                </article>
            </section>
        </>
    )
}
