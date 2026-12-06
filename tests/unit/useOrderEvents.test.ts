import { describe, expect, it } from "vitest"

import { replaceOrder } from "@/composables/useOrderEvents"
import { type Order, OrderIdSchema, type OrdersPage } from "@/domain/order"

const makeOrder = (overrides: Partial<Order> = {}): Order => ({
  id: OrderIdSchema.parse("ORD-0001"),
  customerName: "김민수",
  status: "PAID",
  amount: 17_900,
  orderedAt: "2026-06-24T09:00:00.000Z",
  channel: "자사몰",
  version: 1,
  ...overrides,
})

const makePage = (orders: readonly Order[]): OrdersPage => ({
  items: orders,
  total: orders.length,
  page: 1,
  pageSize: 10,
})

describe("replaceOrder", () => {
  it("ignores an incoming order with a lower version (out-of-order event)", () => {
    // Given
    const current = makeOrder({ version: 2, status: "SHIPPING" })
    const stale = makeOrder({ version: 1, status: "PAID" })

    // When
    const result = replaceOrder(makePage([current]), stale)

    // Then — 낮은 version은 현재 상태를 덮지 않는다
    expect(result?.items[0]).toEqual(current)
  })

  it("replaces the order when the incoming version is equal or higher", () => {
    // Given
    const current = makeOrder({ version: 2, status: "SHIPPING" })
    const sameVersion = makeOrder({ version: 2, status: "SHIPPING" })
    const newer = makeOrder({ version: 3, status: "COMPLETED" })

    // When
    const sameResult = replaceOrder(makePage([current]), sameVersion)
    const newerResult = replaceOrder(makePage([current]), newer)

    // Then — 동일 version(재전송)과 더 높은 version은 수용
    expect(sameResult?.items[0]).toEqual(sameVersion)
    expect(newerResult?.items[0]).toEqual(newer)
  })

  it("keeps other orders untouched", () => {
    // Given
    const other = makeOrder({ id: OrderIdSchema.parse("ORD-0002"), version: 5 })
    const incoming = makeOrder({ version: 2 })

    // When
    const result = replaceOrder(makePage([other]), incoming)

    // Then — 다른 id는 그대로 유지
    expect(result?.items).toEqual([other])
  })

  it("returns undefined when the page is undefined", () => {
    // When
    const result = replaceOrder(undefined, makeOrder())

    // Then
    expect(result).toBeUndefined()
  })
})
