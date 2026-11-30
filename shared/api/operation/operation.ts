import { baseApi } from '../base-api'
import type { CreateOperationData, Operation } from '../types'

export const operationApi = baseApi.injectEndpoints({
    endpoints: (build) => ({
        getOperations: build.query<{ operations: Operation[] }, void>({
            query: () => '/operations',
            providesTags: ['Operation'],
        }),
        createOperation: build.mutation<{ operation: Operation }, CreateOperationData>({
            query: (body) => ({ url: '/operations', method: 'POST', body }),
            invalidatesTags: (_result, error) => error ? [] : ['Operation', 'Account'],
        }),
    }),
})

export const { useGetOperationsQuery, useCreateOperationMutation } = operationApi
