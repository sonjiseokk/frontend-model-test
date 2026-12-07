import type { Order, OrderFilters, OrderId, OrderStatus, OrdersPage } from "@/domain/order"
import { createSeedOrders, filterOrders, withOrderStatus } from "@/domain/orderData"

export type OrderEvent = Readonly<{
  order: Order
  occurredAt: string
}>

export type BulkUpdateCommand = Readonly<{
  orderIds: readonly OrderId[]
  status: OrderStatus
}>

type OrderEventListener = (event: OrderEvent) => void

let storedOrders = [...createSeedOrders()]
const listeners = new Set<OrderEventListener>()

class OrderNotFoundError extends Error {
  readonly orderId: OrderId

  constructor(orderId: OrderId) {
    super(`주문을 찾을 수 없습니다: ${orderId}`)
    this.name = "OrderNotFoundError"
    this.orderId = orderId
  }
}

const wait = (milliseconds: number, signal?: AbortSignal): Promise<void> =>
  new Promise((resolve, reject) => {
    const timeoutId = window.setTimeout(resolve, milliseconds)
    signal?.addEventListener(
      "abort",
      () => {
        window.clearTimeout(timeoutId)
        reject(new DOMException("요청이 취소되었습니다.", "AbortError"))
      },
      { once: true },
    )
  })

const emit = (order: Order): void => {
  const event: OrderEvent = {
    order,
    occurredAt: new Date().toISOString(),
  }
  for (const listener of listeners) {
    listener(event)
  }
}

export const fetchOrders = async (
  filters: OrderFilters,
  signal?: AbortSignal,
): Promise<OrdersPage> => {
  const delay = filters.status === "PAID" ? 520 : 180
  await wait(delay, signal)
  return filterOrders(storedOrders, filters)
}

export const fetchOrder = async (orderId: OrderId, signal?: AbortSignal): Promise<Order> => {
  await wait(140, signal)
  const order = storedOrders.find((candidate) => candidate.id === orderId)
  if (order === undefined) {
    throw new OrderNotFoundError(orderId)
  }
  return order
}

export const bulkUpdateOrders = async (command: BulkUpdateCommand): Promise<readonly Order[]> => {
  const selected = storedOrders.filter((order) => command.orderIds.includes(order.id))
  await wait(460)

  const updated = selected.map((order) => withOrderStatus(order, command.status, order.version + 1))
  const updatedById = new Map(updated.map((order) => [order.id, order]))
  storedOrders = storedOrders.map((order) => updatedById.get(order.id) ?? order)

  for (const order of selected) {
    const updatedOrder = updatedById.get(order.id) ?? order
    window.setTimeout(() => emit(updatedOrder), 900)
  }

  return updated
}

export const subscribeToOrderEvents = (listener: OrderEventListener): (() => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const resetOrderApi = (): void => {
  storedOrders = [...createSeedOrders()]
  listeners.clear()
}
