import { describe, expect, it } from "vitest"

import { replaceOrder } from "@/composables/useOrderEvents"
import { type Order, OrderSchema, type OrdersPage } from "@/domain/order"

const createOrder = (overrides: Record<string, unknown> = {}): Order =>
  OrderSchema.parse({
    id: "ORD-1048",
    customerName: "김민수",
    status: "PAID",
    amount: 17_900,
    orderedAt: "2026-07-24T09:12:00.000Z",
    channel: "자사몰",
    version: 12,
    ...overrides,
  })

const createPage = (items: readonly Order[]): OrdersPage => ({
  items,
  total: items.length,
  page: 1,
  pageSize: 8,
})

describe("replaceOrder 버전 가드", () => {
  it("캐시된 주문보다 구버전 이벤트는 교체하지 않는다", () => {
    // Given
    const cached = createOrder({ version: 14, status: "SHIPPING" })
    const staleEvent = createOrder({ version: 13, status: "PREPARING" })

    // When
    const result = replaceOrder(createPage([cached]), staleEvent)

    // Then
    expect(result?.items[0]).toBe(cached)
  })

  it("더 새로운 버전 이벤트로 교체한다", () => {
    // Given
    const cached = createOrder({ version: 12, status: "PAID" })
    const incoming = createOrder({ version: 13, status: "SHIPPING" })

    // When
    const result = replaceOrder(createPage([cached]), incoming)

    // Then
    expect(result?.items[0]).toBe(incoming)
    expect(result?.items[0]?.status).toBe("SHIPPING")
  })

  it("동일 버전 이벤트도 수용한다 (>= 조건)", () => {
    // Given
    const cached = createOrder({ version: 13, status: "SHIPPING" })
    const incoming = createOrder({ version: 13, status: "SHIPPING" })

    // When
    const result = replaceOrder(createPage([cached]), incoming)

    // Then
    expect(result?.items[0]).toBe(incoming)
  })

  it("대상에 포함되지 않은 다른 주문은 불변이다", () => {
    // Given
    const target = createOrder({ version: 12 })
    const other = createOrder({ id: "ORD-1047", customerName: "이서연" })
    const incoming = createOrder({ version: 13, status: "CANCELLED" })

    // When
    const result = replaceOrder(createPage([target, other]), incoming)

    // Then
    expect(result?.items[0]?.status).toBe("CANCELLED")
    expect(result?.items[1]).toBe(other)
  })

  it("페이지가 undefined면 undefined를 반환한다", () => {
    // When
    const result = replaceOrder(undefined, createOrder())

    // Then
    expect(result).toBeUndefined()
  })
})
