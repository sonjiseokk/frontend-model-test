import {
  type Order,
  type OrderFilters,
  OrderSchema,
  type OrderStatus,
  type OrdersPage,
} from "@/domain/order"

const CUSTOMER_NAMES = [
  "김민수",
  "이서연",
  "박진우",
  "최유진",
  "정현우",
  "한소희",
  "오진호",
  "김나현",
  "유재석",
  "강하늘",
  "아이유",
  "성시경",
] as const

const STATUSES = ["PAID", "PREPARING", "SHIPPING", "COMPLETED", "CANCELLED"] as const
const CHANNELS = ["자사몰", "스마트스토어", "쿠팡", "11번가"] as const

const cycleAt = <T>(values: readonly T[], index: number): T => {
  const value = values[index % values.length]
  if (value === undefined) {
    throw new RangeError("시드 데이터 배열이 비어 있습니다.")
  }
  return value
}

export const createSeedOrders = (): readonly Order[] =>
  Array.from({ length: 48 }, (_, index) =>
    OrderSchema.parse({
      id: `ORD-${String(1048 - index).padStart(4, "0")}`,
      customerName: cycleAt(CUSTOMER_NAMES, index),
      status: cycleAt(STATUSES, index),
      amount: 17_900 + ((index * 13_700) % 142_000),
      orderedAt: new Date(Date.UTC(2026, 6, 24 - (index % 28), 9 + (index % 9), 12)).toISOString(),
      channel: cycleAt(CHANNELS, index),
      version: 12,
    }),
  )

const statusMatches = (order: Order, status: OrderFilters["status"]): boolean =>
  status === "ALL" || order.status === status

export const filterOrders = (
  orders: readonly Order[],
  filters: OrderFilters,
  pageSize = 8,
): OrdersPage => {
  const newestTimestamp = Math.max(...orders.map((order) => Date.parse(order.orderedAt)))
  const rangeDays = Number.parseInt(filters.dateRange, 10)
  const cutoffTimestamp = newestTimestamp - rangeDays * 24 * 60 * 60 * 1_000
  const normalizedSearch = filters.search.trim().toLocaleLowerCase("ko-KR")
  const filtered = orders.filter((order) => {
    const searchMatches =
      normalizedSearch.length === 0 ||
      order.customerName.toLocaleLowerCase("ko-KR").includes(normalizedSearch) ||
      order.id.toLocaleLowerCase("ko-KR").includes(normalizedSearch)

    return (
      searchMatches &&
      statusMatches(order, filters.status) &&
      Date.parse(order.orderedAt) >= cutoffTimestamp
    )
  })

  const sorted = filtered.toSorted((left, right) =>
    filters.sort === "amount-desc"
      ? right.amount - left.amount
      : Date.parse(right.orderedAt) - Date.parse(left.orderedAt),
  )
  const start = (filters.page - 1) * pageSize

  return {
    items: sorted.slice(start, start + pageSize),
    total: sorted.length,
    page: filters.page,
    pageSize,
  }
}

export const withOrderStatus = (order: Order, status: OrderStatus, version: number): Order =>
  OrderSchema.parse({ ...order, status, version })

export const replaceOrder = (
  ordersPage: OrdersPage | undefined,
  incoming: Order,
): OrdersPage | undefined => {
  if (ordersPage === undefined) {
    return undefined
  }

  return {
    ...ordersPage,
    items: ordersPage.items.map((order) =>
      order.id !== incoming.id || incoming.version < order.version ? order : incoming,
    ),
  }
}
