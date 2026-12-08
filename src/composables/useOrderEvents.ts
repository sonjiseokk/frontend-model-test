import { useQueryClient } from "@tanstack/vue-query"
import { onBeforeUnmount, onMounted } from "vue"

import { subscribeToOrderEvents } from "@/api/orderApi"
import type { Order, OrdersPage } from "@/domain/order"

const replaceOrder = (
  ordersPage: OrdersPage | undefined,
  incoming: Order,
): OrdersPage | undefined =>
  ordersPage === undefined
    ? undefined
    : {
        ...ordersPage,
        items: ordersPage.items.map((order) =>
          // 버전 가드: 구버전 이벤트가 낙관적 업데이트(version+1) 결과를 역전시키지 않도록 한다
          order.id === incoming.id && incoming.version >= order.version ? incoming : order,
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
