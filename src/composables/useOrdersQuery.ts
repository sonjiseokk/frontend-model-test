import { useQuery } from "@tanstack/vue-query"
import { computed, type Ref } from "vue"

import { fetchOrders } from "@/api/orderApi"
import type { OrderFilters } from "@/domain/order"

export const useOrdersQuery = (filters: Ref<OrderFilters>) => {
  const queryKey = computed(
    () =>
      [
        "orders",
        filters.value.search,
        filters.value.status,
        filters.value.dateRange,
        filters.value.sort,
        filters.value.page,
      ] as const,
  )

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
