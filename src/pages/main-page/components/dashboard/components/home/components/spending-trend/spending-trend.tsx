import { useId, useMemo, useState } from 'react'
import { getErrorMessage, useGetCategoriesQuery, useGetOperationsQuery, type Category, type Operation } from '../../../../../../../../../shared/api'
import { formatMoney, getToday } from '../../../../../../../../../shared/lib/format'

type MonthTotal = { month: string; income: number; expense: number }

const COLORS = new Set(['blue', 'orange', 'teal', 'amber', 'pink', 'green'])

const monthLabel = (month: string, short = false) => new Intl.DateTimeFormat('ru-RU', {
    month: short ? 'short' : 'long',
    ...(short ? {} : { year: 'numeric' }),
    timeZone: 'UTC',
}).format(new Date(`${month}-01T00:00:00.000Z`)).replace(/\.$/, '')

const compactNumber = (amount: number) => new Intl.NumberFormat('ru-RU', {
    notation: 'compact',
    maximumFractionDigits: 1,
}).format(amount)

const getAnalytics = (operations: Operation[], categories: Category[], month: string) => {
    const year = month.slice(0, 4)
    const months: MonthTotal[] = Array.from({ length: 12 }, (_, index) => ({
        month: `${year}-${String(index + 1).padStart(2, '0')}`, income: 0, expense: 0,
    }))
    const monthTotals = new Map(months.map((item) => [item.month, item]))
    const categoryDetails = new Map(categories.map((category) => [category.id, category]))
    const categoryTotals = new Map<string, number>()

    for (const operation of operations) {
        const operationMonth = operation.date.slice(0, 7)
        const total = monthTotals.get(operationMonth)
        if (total) total[operation.type] += operation.amount
        if (operationMonth === month && operation.type === 'expense') {
            const categoryId = operation.categoryId ?? 'uncategorized'
            categoryTotals.set(categoryId, (categoryTotals.get(categoryId) ?? 0) + operation.amount)
        }
    }

    const current = monthTotals.get(month) ?? { income: 0, expense: 0 }
    let offset = 0
    const breakdown = [...categoryTotals].map(([id, amount]) => {
        const category = categoryDetails.get(id)
        return {
            id,
            name: category?.name ?? 'Категория недоступна',
            color: category && COLORS.has(category.color) ? `var(--color-cat-${category.color})` : '#8b95a5',
            amount,
            percent: current.expense > 0 ? amount / current.expense * 100 : 0,
        }
    }).sort((a, b) => b.amount - a.amount).map((category) => {
        const segment = { ...category, offset }
        offset += category.percent
        return segment
    })

    return { months, breakdown, income: current.income, expense: current.expense }
}

const css = `
.spending-analytics {
    container: spending-analytics / inline-size;
    display: flex;
    flex-direction: column;
    grid-column: 1 / -1;
    gap: 28px;
    min-width: 0;
    padding: 28px;
    border: 1px solid var(--color-border-inverse);
    border-radius: var(--radius-card);
    background: var(--color-surface-inverse);
    color: var(--color-text-inverse);
    box-shadow: var(--shadow-inverse);
}
.spending-analytics .sa-heading { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 20px; }
.spending-analytics .sa-title { display: grid; gap: 8px; }
.spending-analytics h3 { margin: 0; font-size: 22px; font-weight: 600; }
.spending-analytics .sa-subtitle { margin: 0; color: var(--color-text-inverse-muted); font-size: 13px; line-height: 1.5; }
.spending-analytics .sa-summary { display: flex; flex-wrap: wrap; gap: 16px 28px; margin: 0; }
.spending-analytics .sa-summary div { display: grid; gap: 5px; }
.spending-analytics dt { color: var(--color-text-inverse-muted); font-size: 12px; }
.spending-analytics dd { margin: 0; font-size: 21px; font-weight: 650; font-variant-numeric: tabular-nums; white-space: nowrap; }
.spending-analytics .sa-positive { color: var(--color-success-inverse); }
.spending-analytics .sa-body { display: grid; grid-template-columns: 280px minmax(180px, .65fr) minmax(0, 1.5fr); align-items: center; gap: 28px; min-width: 0; flex: 1; }
.spending-analytics .sa-donut { display: block; width: 280px; height: 280px; overflow: visible; }
.spending-analytics .sa-donut-value { fill: var(--color-text-inverse); font-size: 15px; font-weight: 700; }
.spending-analytics .sa-donut-caption { fill: var(--color-text-inverse-muted); font-size: 9px; }
.spending-analytics .sa-donut-month { fill: var(--color-text-inverse-muted); font-size: 6.5px; }
.spending-analytics .sa-categories { display: grid; align-content: center; gap: 14px; max-height: 350px; overflow-y: auto; margin: 0; padding: 2px 5px 2px 0; list-style: none; scrollbar-width: thin; }
.spending-analytics .sa-category { display: grid; grid-template-columns: 9px minmax(0, 1fr) auto; align-items: center; column-gap: 8px; row-gap: 5px; min-width: 0; font-size: 13px; }
.spending-analytics .sa-dot { display: inline-block; width: 9px; height: 9px; border-radius: 3px; flex: none; }
.spending-analytics .sa-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.spending-analytics .sa-percent { color: var(--color-text-inverse-muted); font-size: 11px; font-variant-numeric: tabular-nums; }
.spending-analytics .sa-amount { grid-column: 2 / 4; font-size: 14px; font-weight: 600; font-variant-numeric: tabular-nums; }
.spending-analytics .sa-bars-box { display: grid; gap: 16px; min-width: 0; margin: 0; }
.spending-analytics .sa-chart-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
.spending-analytics .sa-chart-title { flex-basis: 100%; margin: 0 0 6px; font-size: 15px; font-weight: 600; }
.spending-analytics .sa-keys { display: flex; flex-wrap: wrap; gap: 8px 16px; font-size: 12px; color: var(--color-text-inverse-muted); }
.spending-analytics .sa-keys span { display: inline-flex; align-items: center; gap: 5px; }
.spending-analytics .sa-table-button, .spending-analytics .sa-retry { padding: 6px 10px; border: 1px solid var(--color-chart-axis); border-radius: 6px; color: var(--color-text-inverse); background: transparent; font: inherit; font-size: 12px; cursor: pointer; }
.spending-analytics .sa-table-button:hover, .spending-analytics .sa-retry:hover { background: rgb(255 255 255 / 8%); }
.spending-analytics :focus-visible { outline: 2px solid var(--color-chart-income); outline-offset: 3px; }
.spending-analytics .sa-bars { display: block; width: 100%; height: auto; overflow: visible; }
.spending-analytics .sa-chart-scroll { max-width: 100%; overflow-x: auto; scrollbar-width: thin; }
.spending-analytics .sa-scroll-hint { display: none; margin: 0; color: var(--color-text-inverse-muted); font-size: 11px; }
.spending-analytics .sa-grid { stroke: var(--color-chart-grid); stroke-width: 1; }
.spending-analytics .sa-axis { stroke: var(--color-chart-axis); stroke-width: 1; }
.spending-analytics .sa-tick { fill: var(--color-text-inverse-muted); font-size: 14px; }
.spending-analytics .sa-readout { color: var(--color-text-inverse-muted); font-size: 12px; line-height: 1.7; }
.spending-analytics .sa-readout strong { color: var(--color-text-inverse); font-weight: 600; white-space: nowrap; }
.spending-analytics .sa-table { width: 100%; border-collapse: collapse; font-size: 12px; font-variant-numeric: tabular-nums; }
.spending-analytics .sa-table-scroll { max-width: 100%; max-height: 350px; overflow: auto; }
.spending-analytics .sa-table th, .spending-analytics .sa-table td { padding: 7px 3px; border-bottom: 1px solid var(--color-chart-grid); text-align: right; white-space: nowrap; }
.spending-analytics .sa-table th:first-child, .spending-analytics .sa-table td:first-child { text-align: left; }
.spending-analytics .sa-table th { color: var(--color-text-inverse-muted); font-weight: 500; }
.spending-analytics .sa-state { margin: 0; color: var(--color-text-inverse-muted); font-size: 12px; line-height: 1.6; }
.spending-analytics .sa-error { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
@container spending-analytics (max-width: 1100px) {
    .spending-analytics .sa-body { grid-template-columns: 280px minmax(0, 1fr); gap: 28px; }
    .spending-analytics .sa-donut { grid-column: 1; grid-row: 1 / span 2; }
    .spending-analytics .sa-categories { grid-column: 2; grid-row: 1; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 20px; max-height: 180px; }
    .spending-analytics .sa-bars-box { grid-column: 2; grid-row: 2; padding-top: 20px; border-top: 1px solid var(--color-chart-grid); }
}
@container spending-analytics (max-width: 700px) {
    .spending-analytics .sa-body { grid-template-columns: 280px minmax(0, 1fr); gap: 22px; }
    .spending-analytics .sa-donut { width: 280px; height: 280px; grid-row: 1; }
    .spending-analytics .sa-categories { grid-template-columns: minmax(0, 1fr); max-height: 280px; }
    .spending-analytics .sa-bars-box { grid-column: 1 / -1; }
    .spending-analytics .sa-category { grid-template-columns: 9px minmax(0, 1fr) auto; }
    .spending-analytics .sa-amount { grid-column: 2 / 4; text-align: left; }
    .spending-analytics .sa-bars { min-width: 660px; }
    .spending-analytics .sa-scroll-hint { display: block; }
}
@container spending-analytics (max-width: 540px) {
    .spending-analytics .sa-summary { width: 100%; justify-content: space-between; gap: 8px; }
    .spending-analytics dd { font-size: 16px; }
    .spending-analytics .sa-body { grid-template-columns: minmax(0, 1fr); gap: 24px; }
    .spending-analytics .sa-donut { width: min(100%, 280px); height: auto; justify-self: center; grid-column: 1; grid-row: auto; }
    .spending-analytics .sa-categories { grid-column: 1; grid-row: auto; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; max-height: none; }
    .spending-analytics .sa-bars-box { grid-row: auto; }
}
@media (max-width: 600px) {
    .spending-analytics { padding: 20px; }
}
`

export const SpendingTrend = () => {
    const titleId = useId()
    const month = getToday().slice(0, 7)
    const year = month.slice(0, 4)
    const [showTable, setShowTable] = useState(false)
    const operationsQuery = useGetOperationsQuery()
    const categoriesQuery = useGetCategoriesQuery()
    const analytics = useMemo(() => getAnalytics(
        operationsQuery.data?.operations ?? [], categoriesQuery.data?.categories ?? [], month,
    ), [operationsQuery.data, categoriesQuery.data, month])
    const error = operationsQuery.error ?? categoriesQuery.error
    const loading = operationsQuery.isLoading || categoriesQuery.isLoading
    const ready = !loading && !error
    const { income, expense, breakdown, months } = analytics
    const annualIncome = months.reduce((sum, item) => sum + item.income, 0)
    const annualExpense = months.reduce((sum, item) => sum + item.expense, 0)
    const hasMonthlyOperations = months.some((item) => item.income > 0 || item.expense > 0)
    const maximum = Math.max(1, ...months.flatMap((item) => [item.income, item.expense]))
    const magnitude = 10 ** Math.floor(Math.log10(maximum))
    const ceiling = Math.ceil(maximum / magnitude) * magnitude
    const summary = (amount: number, positive = false) => ready
        ? `${positive && amount > 0 ? '+' : ''}${formatMoney(amount)}`
        : loading ? '…' : '—'

    return (
        <section
            className="spending-analytics"
            aria-labelledby={titleId}
            aria-busy={operationsQuery.isFetching || categoriesQuery.isFetching}
        >
            <style>{css}</style>
            <div className="sa-heading">
                <div className="sa-title">
                    <h3 id={titleId}>Аналитика</h3>
                    <p className="sa-subtitle">Расходы по категориям за {monthLabel(month)}</p>
                </div>
                <dl className="sa-summary">
                    <div><dt>Доходы</dt><dd className="sa-positive">{summary(income, true)}</dd></div>
                    <div><dt>Расходы</dt><dd>{summary(expense)}</dd></div>
                    <div title="Доходы минус расходы за текущий месяц"><dt>Остаток за месяц</dt><dd>{summary(income - expense)}</dd></div>
                </dl>
            </div>

            {loading ? <p className="sa-state" role="status">Загружаем аналитику…</p> : error ? (
                <div className="sa-error" role="alert">
                    <p className="sa-state">{getErrorMessage(error)}</p>
                    <button type="button" className="sa-retry" onClick={() => {
                        void operationsQuery.refetch()
                        void categoriesQuery.refetch()
                    }}>Повторить</button>
                </div>
            ) : (
                <div className="sa-body">
                    <svg className="sa-donut" viewBox="0 0 132 132" role="img" aria-label={`Расходы по категориям за ${monthLabel(month)}: ${formatMoney(expense)}`}>
                        <circle cx="66" cy="66" r="47.52" fill="none" stroke="var(--color-chart-grid)" strokeWidth="21.12" />
                        {breakdown.map((category) => {
                            const length = breakdown.length > 1 ? Math.max(0, category.percent - Math.min(0.8, category.percent * 0.1)) : 100
                            return (
                                <circle
                                    key={category.id}
                                    cx="66" cy="66" r="47.52"
                                    pathLength="100"
                                    fill="none"
                                    stroke={category.color}
                                    strokeWidth="21.12"
                                    strokeDasharray={`${length} ${100 - length}`}
                                    strokeDashoffset={-category.offset}
                                    transform="rotate(-90 66 66)"
                                >
                                    <title>{`${category.name}: ${formatMoney(category.amount)} (${category.percent.toFixed(1)}%)`}</title>
                                </circle>
                            )
                        })}
                        <text className="sa-donut-value" x="66" y="60" textAnchor="middle">
                            {expense < 1_000_000 ? formatMoney(expense) : `${compactNumber(expense)} ₽`}
                        </text>
                        <text className="sa-donut-caption" x="66" y="74" textAnchor="middle">расходы</text>
                        <text className="sa-donut-month" x="66" y="86" textAnchor="middle">{monthLabel(month)}</text>
                    </svg>

                    {breakdown.length === 0 ? <p className="sa-state">Расходов за этот месяц пока нет</p> : (
                        <ul className="sa-categories" aria-label="Расходы по категориям">
                            {breakdown.map((category) => (
                                <li key={category.id} className="sa-category">
                                    <i className="sa-dot" style={{ background: category.color }} aria-hidden="true" />
                                    <span className="sa-name" title={category.name}>{category.name}</span>
                                    <span className="sa-percent">{category.percent.toLocaleString('ru-RU', { maximumFractionDigits: 1 })}%</span>
                                    <strong className="sa-amount">{formatMoney(category.amount)}</strong>
                                </li>
                            ))}
                        </ul>
                    )}

                    <figure className="sa-bars-box">
                        <figcaption className="sa-chart-head">
                            <h4 className="sa-chart-title">Доходы и расходы за {year} год</h4>
                            <div className="sa-keys">
                                <span><i className="sa-dot" style={{ background: 'var(--color-chart-income)' }} aria-hidden="true" />Доходы</span>
                                <span><i className="sa-dot" style={{ background: 'var(--color-chart-expense)' }} aria-hidden="true" />Расходы</span>
                            </div>
                            <button type="button" className="sa-table-button" aria-pressed={showTable} onClick={() => setShowTable(!showTable)}>
                                {showTable ? 'График' : 'Таблица'}
                            </button>
                        </figcaption>
                        {showTable ? (
                            <div className="sa-table-scroll">
                                <table className="sa-table" aria-label={`Доходы и расходы за ${year} год, в рублях`}>
                                    <thead><tr><th scope="col">Месяц</th><th scope="col">Доходы, ₽</th><th scope="col">Расходы, ₽</th></tr></thead>
                                    <tbody>
                                        {months.map((item) => (
                                            <tr key={item.month}>
                                                <th scope="row" title={monthLabel(item.month)}>{monthLabel(item.month, true)}</th>
                                                <td>{item.income.toLocaleString('ru-RU')}</td>
                                                <td>{item.expense.toLocaleString('ru-RU')}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : !hasMonthlyOperations ? (
                            <p className="sa-state">Операций за {year} год пока нет</p>
                        ) : (
                            <div className="sa-chart-scroll">
                                <svg className="sa-bars" viewBox="0 0 780 320" role="img" aria-label={`Доходы и расходы с января по декабрь ${year} года. Точные суммы доступны в таблице.`}>
                                    {[0, 0.5, 1].map((part) => (
                                        <g key={part}>
                                            <line className={part === 0 ? 'sa-axis' : 'sa-grid'} x1="50" x2="770" y1={270 - part * 244} y2={270 - part * 244} />
                                            <text className="sa-tick" x="41" y={275 - part * 244} textAnchor="end">{compactNumber(ceiling * part)}</text>
                                        </g>
                                    ))}
                                    {months.map((item, index) => {
                                        const x = 60 + index * 60
                                        const incomeHeight = item.income / ceiling * 244
                                        const expenseHeight = item.expense / ceiling * 244
                                        return (
                                            <g key={item.month}>
                                                <title>{`${monthLabel(item.month)}: доходы ${formatMoney(item.income)}, расходы ${formatMoney(item.expense)}`}</title>
                                                <rect x={x} y={270 - incomeHeight} width="18" height={incomeHeight} rx="4" fill="var(--color-chart-income)" />
                                                <rect x={x + 23} y={270 - expenseHeight} width="18" height={expenseHeight} rx="4" fill="var(--color-chart-expense)" />
                                                <text className="sa-tick" x={x + 20.5} y="300" textAnchor="middle">{monthLabel(item.month, true)}</text>
                                            </g>
                                        )
                                    })}
                                </svg>
                            </div>
                        )}
                        {!showTable && hasMonthlyOperations && <p className="sa-scroll-hint">График можно прокрутить вбок</p>}
                        <div className="sa-readout">
                            Итого за {year} год: доход <strong>{formatMoney(annualIncome)}</strong>, расход <strong>{formatMoney(annualExpense)}</strong>
                        </div>
                    </figure>
                </div>
            )}
        </section>
    )
}
