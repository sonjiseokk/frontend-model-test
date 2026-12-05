import { useQueryClient } from "@tanstack/vue-query"
import { onBeforeUnmount, onMounted } from "vue"

import { subscribeToOrderEvents } from "@/api/orderApi"
import type { Order, OrdersPage } from "@/domain/order"

export const replaceOrder = (
  ordersPage: OrdersPage | undefined,
  incoming: Order,
): OrdersPage | undefined => {
  if (ordersPage === undefined) {
    return undefined
  }
  const existing = ordersPage.items.find((order) => order.id === incoming.id)
  if (existing === undefined || incoming.version < existing.version) {
    return ordersPage
  }
  return {
    ...ordersPage,
    items: ordersPage.items.map((order) => (order.id === incoming.id ? incoming : order)),
  }
}

export const useOrderEvents = (): void => {
  const queryClient = useQueryClient()
  let unsubscribe: (() => void) | undefined

  onMounted(() => {
    unsubscribe = subscribeToOrderEvents(({ order }) => {
      queryClient.setQueriesData<OrdersPage>({ queryKey: ["orders"] }, (page) =>
        replaceOrder(page, order),
      )
    })
  })

  onBeforeUnmount(() => {
    unsubscribe?.()
  })
}
