import { useQuery } from "@tanstack/vue-query"
import { computed, type Ref } from "vue"

import { fetchOrders } from "@/api/orderApi"
import type { OrderFilters } from "@/domain/order"

export const ordersQueryKey = ({ search, status, dateRange, sort, page }: OrderFilters) =>
  ["orders", search, status, dateRange, sort, page] as const

export const useOrdersQuery = (filters: Ref<OrderFilters>) => {
  const queryKey = computed(() => ordersQueryKey(filters.value))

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
