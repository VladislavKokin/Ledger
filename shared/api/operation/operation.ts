import { baseApi } from '../base-api'
import type { CreateOperationData, Operation, OperationListParams, OperationSummary } from '../types'

export const operationApi = baseApi.injectEndpoints({
    endpoints: (build) => ({
        getOperations: build.query<{ operations: Operation[]; hasMore: boolean }, OperationListParams>({
            query: (params) => ({ url: '/operations', params }),
            providesTags: ['Operation'],
        }),
        getOperationSummary: build.query<OperationSummary, string>({
            query: (month) => ({ url: '/operations/summary', params: { month } }),
            providesTags: ['Operation'],
        }),
        createOperation: build.mutation<{ operation: Operation }, CreateOperationData>({
            query: (body) => ({ url: '/operations', method: 'POST', body }),
            invalidatesTags: (_result, error) => error ? [] : ['Operation', 'Account'],
        }),
        updateOperation: build.mutation<{ operation: Operation }, { id: string; data: CreateOperationData }>({
            query: ({ id, data }) => ({ url: `/operations/${id}`, method: 'PUT', body: data }),
            invalidatesTags: (_result, error) => error ? [] : ['Operation', 'Account'],
        }),
        deleteOperation: build.mutation<{ error: null }, string>({
            query: (id) => ({ url: `/operations/${id}`, method: 'DELETE' }),
            invalidatesTags: (_result, error) => error ? [] : ['Operation', 'Account'],
        }),
    }),
})

export const {
    useGetOperationsQuery,
    useGetOperationSummaryQuery,
    useCreateOperationMutation,
    useUpdateOperationMutation,
    useDeleteOperationMutation,
} = operationApi
