import { Link, useParams } from 'react-router'
import { getErrorMessage, useGetAccountQuery } from '../../../../../../../shared/api'
import { formatMoney } from '../../../../../../../shared/lib/format'
import { ROUTES } from '../../../../../../../shared/routes/routes'
import { LeftIcon } from '../../../../../../../shared/ui/Icons/Icons'
import { Header } from '../header/header'
import styles from './account-details.module.css'

export const AccountDetails = () => {
    const { id } = useParams()
    const { currentData, error, isFetching } = useGetAccountQuery(id ?? '', { skip: !id })
    const account = currentData?.account

    return (
        <>
            <Header title="Счёт" />
            <section className="card" aria-busy={isFetching}>
                <div className="card-head">
                    <b>Информация о счёте</b>
                    <Link className="more" to={ROUTES.ACCOUNTS}>
                        <LeftIcon className="icon icon-sm" aria-hidden="true" />
                        К счетам
                    </Link>
                </div>
                {isFetching && <p className={styles.state} role="status">Загружаем счёт…</p>}
                {error ? (
                    <p className={styles.error} role="alert">{getErrorMessage(error)}</p>
                ) : account ? (
                    <dl className={styles.details}>
                        <div><dt>Название</dt><dd>{account.name}</dd></div>
                        <div><dt>Тип счёта</dt><dd>{account.type}</dd></div>
                        <div><dt>Начальный остаток</dt><dd>{formatMoney(account.initialBalance)}</dd></div>
                        <div><dt>Текущий баланс</dt><dd>{formatMoney(account.balance)}</dd></div>
                    </dl>
                ) : !isFetching && <p className={styles.state}>Счёт не найден</p>}
            </section>
        </>
    )
}
