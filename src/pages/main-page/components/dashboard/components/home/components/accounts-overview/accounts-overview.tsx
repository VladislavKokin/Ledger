import { Link } from 'react-router'
import { getErrorMessage, useGetAccountsQuery } from '../../../../../../../../../shared/api'
import { formatMoney } from '../../../../../../../../../shared/lib/format'
import { RightIcon, WalletIcon } from '../../../../../../../../../shared/ui/Icons/Icons'
import { ROUTES } from '../../../../../../../../../shared/routes/routes'
import w from '../widget.module.css'

export const AccountsOverview = () => {
    const { data, error, isLoading } = useGetAccountsQuery()
    const accounts = data?.accounts ?? []

    return (
        <section className={`${w.card} ${w.narrow}`} aria-labelledby="ac-h">
            <div className={w.head}>
                <h3 id="ac-h">Где лежат деньги</h3>
                <Link className="more" to={ROUTES.ACCOUNTS}>
                    Счета<RightIcon className="icon icon-sm" aria-hidden="true" />
                </Link>
            </div>
            {isLoading ? <p>Загружаем счета…</p> : error ? (
                <p className={w.bad} role="alert">{getErrorMessage(error)}</p>
            ) : accounts.length === 0 ? <p>Счетов пока нет</p> : (
                <ul className={w.rank}>
                    {accounts.map((account) => (
                        <li key={account.id} className={w.row}>
                            <span className={`${w.tile} ${w.accent}`}>
                                <WalletIcon className="icon" aria-hidden="true" />
                            </span>
                            <div>
                                <div className={w.top}><b>{account.name}</b><span>{formatMoney(account.balance)}</span></div>
                                <div className={w.sub}><span>{account.type}</span></div>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    )
}
