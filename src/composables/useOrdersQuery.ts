import { useQuery } from "@tanstack/vue-query"
import { computed, type Ref } from "vue"

import { fetchOrders } from "@/api/orderApi"
import type { OrderFilters } from "@/domain/order"

export const buildOrdersQueryKey = (
  filters: OrderFilters,
): readonly [
  string,
  string,
  OrderFilters["status"],
  OrderFilters["dateRange"],
  OrderFilters["sort"],
  number,
] => [
  "orders",
  filters.search,
  filters.status,
  filters.dateRange,
  filters.sort,
  filters.page,
]

export const useOrdersQuery = (filters: Ref<OrderFilters>) => {
  const queryKey = computed(() => buildOrdersQueryKey(filters.value))

  const query = useQuery({
    queryKey,
    queryFn: ({ signal, queryKey: key }) => {
      const ordersKey = key as ReturnType<typeof buildOrdersQueryKey>
      const [, search, status, dateRange, sort, page] = ordersKey
      return fetchOrders({ search, status, dateRange, sort, page }, signal)
    },
    placeholderData: (previousData) => previousData,
  })

  return {
    ...query,
    queryKey,
  }
}
