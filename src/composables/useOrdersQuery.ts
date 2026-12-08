import { useQuery } from "@tanstack/vue-query"
import { computed, type Ref } from "vue"

import { fetchOrders } from "@/api/orderApi"
import type { OrderFilters } from "@/domain/order"

export const buildOrdersQueryKey = (filters: OrderFilters) =>
  [
    "orders",
    filters.search,
    filters.status,
    filters.dateRange,
    filters.sort,
    filters.page,
  ] as const

export const useOrdersQuery = (filters: Ref<OrderFilters>) => {
  const queryKey = computed(() => buildOrdersQueryKey(filters.value))

  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) => fetchOrders(filters.value, signal),
    placeholderData: (previousData) => previousData,
  })

  return {
    ...query,
    queryKey,
  }
}
