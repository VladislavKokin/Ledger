export const formatMoney = (amount: number) => `${amount.toLocaleString('ru-RU')} ₽`

export const getToday = () => {
    const date = new Date()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${date.getFullYear()}-${month}-${day}`
}

export const formatOperationDate = (date: string) => new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
}).format(new Date(`${date}T00:00:00.000Z`))
