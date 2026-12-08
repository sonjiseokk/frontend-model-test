import { useQueryClient } from "@tanstack/vue-query"
import { onBeforeUnmount, onMounted } from "vue"

import { subscribeToOrderEvents } from "@/api/orderApi"
import type { Order, OrdersPage } from "@/domain/order"

export const shouldReplaceOrder = (existing: Order, incoming: Order): boolean =>
  incoming.version >= existing.version

const replaceOrder = (
  ordersPage: OrdersPage | undefined,
  incoming: Order,
): OrdersPage | undefined =>
  ordersPage === undefined
    ? undefined
    : {
        ...ordersPage,
        items: ordersPage.items.map((order) =>
          order.id === incoming.id && shouldReplaceOrder(order, incoming) ? incoming : order,
        ),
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
