import { useQueryClient } from "@tanstack/vue-query"
import { onBeforeUnmount, onMounted } from "vue"

import { subscribeToOrderEvents } from "@/api/orderApi"
import type { OrdersPage } from "@/domain/order"
import { replaceOrder } from "@/domain/orderData"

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
