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
  return {
    ...ordersPage,
    items: ordersPage.items.map((order) => {
      if (order.id !== incoming.id) {
        return order
      }
      return incoming.version < order.version ? order : incoming
    }),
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
