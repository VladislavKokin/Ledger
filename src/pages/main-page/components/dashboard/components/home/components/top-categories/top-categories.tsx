import { useMemo } from 'react'
import { Link } from 'react-router'
import { getErrorMessage, useGetCategoriesQuery, useGetOperationsQuery } from '../../../../../../../../../shared/api'
import { formatMoney, getToday } from '../../../../../../../../../shared/lib/format'
import {
    BankIcon,
    BusIcon,
    CalendarIcon,
    CardIcon,
    CartIcon,
    CaseIcon,
    CashIcon,
    CupIcon,
    DotsIcon,
    FilmIcon,
    HistoryIcon,
    HomeIcon,
    HouseIcon,
    MobileIcon,
    MonitorIcon,
    RightIcon,
    ShieldIcon,
    TabletIcon,
    TagIcon,
    WalletIcon,
} from '../../../../../../../../../shared/ui/Icons/Icons'
import { ROUTES } from '../../../../../../../../../shared/routes/routes'
import w from '../widget.module.css'

const CATEGORY_ICONS = {
    cart: CartIcon,
    bus: BusIcon,
    house: HouseIcon,
    home: HomeIcon,
    cup: CupIcon,
    film: FilmIcon,
    bank: BankIcon,
    card: CardIcon,
    cash: CashIcon,
    wallet: WalletIcon,
    case: CaseIcon,
    tag: TagIcon,
    mobile: MobileIcon,
    tablet: TabletIcon,
    monitor: MonitorIcon,
    calendar: CalendarIcon,
    shield: ShieldIcon,
    history: HistoryIcon,
    dots: DotsIcon,
}
const COLORS = new Set(['blue', 'orange', 'teal', 'amber', 'pink', 'green'])

export const TopCategories = () => {
    const categoriesQuery = useGetCategoriesQuery()
    const operationsQuery = useGetOperationsQuery()
    const month = getToday().slice(0, 7)
    const categories = useMemo(() => {
        const totals = new Map<string, number>()
        for (const operation of operationsQuery.data?.operations ?? []) {
            if (operation.type === 'expense' && operation.categoryId && operation.date.startsWith(month)) {
                totals.set(operation.categoryId, (totals.get(operation.categoryId) ?? 0) + operation.amount)
            }
        }
        return (categoriesQuery.data?.categories ?? [])
            .filter((category) => category.type === 'expense')
            .map((category) => ({ ...category, amount: totals.get(category.id) ?? 0 }))
            .sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name, 'ru'))
    }, [categoriesQuery.data, operationsQuery.data, month])
    const error = categoriesQuery.error ?? operationsQuery.error
    const isLoading = categoriesQuery.isLoading || operationsQuery.isLoading

    return (
        <section
            className={`${w.card} ${w.narrow}`}
            aria-labelledby="ca-h"
            aria-busy={categoriesQuery.isFetching || operationsQuery.isFetching}
        >
            <div className={w.head}>
                <div>
                    <h3 id="ca-h">Куда уходят деньги</h3>
                    <p>Расходы за текущий месяц</p>
                </div>
                <Link className="more" to={ROUTES.CATEGORIES}>
                    Категории<RightIcon className="icon icon-sm" aria-hidden="true" />
                </Link>
            </div>
            {isLoading ? <p role="status">Загружаем категории…</p> : error ? (
                <p className={w.bad} role="alert">{getErrorMessage(error)}</p>
            ) : categories.length === 0 ? <p>Категорий расходов пока нет</p> : (
                <ul className={w.rank}>
                    {categories.map((category) => {
                        const Icon = Object.hasOwn(CATEGORY_ICONS, category.icon)
                            ? CATEGORY_ICONS[category.icon as keyof typeof CATEGORY_ICONS]
                            : DotsIcon
                        const color = COLORS.has(category.color) ? category.color : 'blue'

                        return (
                            <li key={category.id} className={w.row}>
                                <span
                                    className={w.tile}
                                    style={{ background: `var(--color-cat-${color}-soft)`, color: `var(--color-cat-${color})` }}
                                >
                                    <Icon className="icon" aria-hidden="true" />
                                </span>
                                <div className={w.top}>
                                    <b title={category.name}>{category.name}</b>
                                    <span>{formatMoney(category.amount)}</span>
                                </div>
                            </li>
                        )
                    })}
                </ul>
            )}
        </section>
    )
}
