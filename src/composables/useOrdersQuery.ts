import { useQuery } from "@tanstack/vue-query"
import { computed, type Ref } from "vue"

import { fetchOrders } from "@/api/orderApi"
import type { OrderFilters } from "@/domain/order"
import { filtersToQuery } from "@/router/filters"

export const useOrdersQuery = (filters: Ref<OrderFilters>) => {
  const queryKey = computed(() => ["orders", filtersToQuery(filters.value)] as const)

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
