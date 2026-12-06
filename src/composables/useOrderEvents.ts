import { useQueryClient } from "@tanstack/vue-query"
import { onBeforeUnmount, onMounted } from "vue"

import { subscribeToOrderEvents } from "@/api/orderApi"
import type { Order, OrdersPage } from "@/domain/order"

export const applyOrderEvent = (
  page: OrdersPage | undefined,
  incoming: Order,
): OrdersPage | undefined => {
  if (page === undefined) {
    return undefined
  }

  const existingIndex = page.items.findIndex((order) => order.id === incoming.id)
  if (existingIndex === -1) {
    return { ...page, items: [...page.items, incoming] }
  }

  const existing = page.items[existingIndex]
  if (existing === undefined || incoming.version <= existing.version) {
    return page
  }

  return {
    ...page,
    items: page.items.map((order) => (order.id === incoming.id ? incoming : order)),
  }
}

export const useOrderEvents = (): void => {
  const queryClient = useQueryClient()
  let unsubscribe: (() => void) | undefined

  onMounted(() => {
    unsubscribe = subscribeToOrderEvents(({ order }) => {
      queryClient.setQueriesData<OrdersPage>({ queryKey: ["orders"] }, (page) =>
        applyOrderEvent(page, order),
      )
    })
  })

  onBeforeUnmount(() => {
    unsubscribe?.()
  })
}
