export type AuthUser = {
    id: string
    name: string
    email: string
    settings: { theme: 'dark' | 'light' }
}

export type AuthResponse = {
    error: string | null
    user?: AuthUser
}

export type LoginData = {
    email: string
    password: string
}

export type RegisterData = {
    name: string
    email: string
    password: string
}

export type UpdateUserData = Partial<{
    name: string
    settings: { theme: 'dark' | 'light' }
}>

export type Category = {
    id: string
    name: string
    icon: string
    type: 'expense'
    color: string
}

export type CreateCategoryData = Omit<Category, 'id' | 'type'>
export type UpdateCategoryData = Pick<Category, 'name' | 'icon' | 'color'>

export type Account = {
    id: string
    name: string
    type: string
    initialBalance: number
    balance: number
}

export type CreateAccountData = Omit<Account, 'id' | 'balance'>
export type UpdateAccountData = Omit<Account, 'id' | 'balance'>

export type OperationType = 'expense' | 'income'

export type Operation = {
    id: string
    accountId: string
    categoryId: string | null
    type: OperationType
    amount: number
    date: string
    comment: string
}

export type CreateOperationData = Omit<Operation, 'id' | 'type' | 'categoryId'> & (
    { type: 'expense'; categoryId: string } | { type: 'income'; categoryId?: null }
)

export type OperationListParams = {
    page: number
    limit: number
    accountId?: string
    categoryId?: string
    from?: string
    to?: string
}

export type OperationSummary = {
    monthlyTotals: { month: string; income: number; expense: number }[]
    categoryTotals: { categoryId: string | null; amount: number }[]
}

