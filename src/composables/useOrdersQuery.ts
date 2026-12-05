import { useQuery } from "@tanstack/vue-query"
import { computed, type Ref } from "vue"

import { fetchOrders } from "@/api/orderApi"
import type { OrderFilters } from "@/domain/order"

export const useOrdersQuery = (filters: Ref<OrderFilters>) => {
  const queryKey = computed(() => ["orders", { ...filters.value }] as const)

  const query = useQuery({
    queryKey,
    queryFn: ({ queryKey: [, filtersSnapshot], signal }) => fetchOrders(filtersSnapshot, signal),
    placeholderData: (previousData) => previousData,
  })

  return {
    ...query,
    queryKey,
  }
}
