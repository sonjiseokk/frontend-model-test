import { describe, expect, it } from "vitest"

import { replaceOrder } from "@/composables/useOrderEvents"
import type { Order, OrdersPage } from "@/domain/order"
import { OrderSchema } from "@/domain/order"

const buildOrder = (id: string, version: number): Order =>
  OrderSchema.parse({
    id,
    customerName: "김민수",
    status: "PAID",
    amount: 17900,
    orderedAt: "2026-07-01T09:00:00.000Z",
    channel: "자사몰",
    version,
  })

const buildPage = (orders: readonly Order[]): OrdersPage => ({
  items: orders,
  total: orders.length,
  page: 1,
  pageSize: orders.length,
})

describe("replaceOrder", () => {
  it("캐시된 주문이 더 최신 버전이면 이벤트를 무시한다", () => {
    // Given
    const cached = buildOrder("ORD-0001", 6)
    const incoming = buildOrder("ORD-0001", 5)
    const page = buildPage([cached])

    // When
    const result = replaceOrder(page, incoming)

    // Then
    expect(result?.items[0]).toBe(cached)
  })

  it("버전이 같으면 이벤트로 교체한다", () => {
    // Given
    const cached = buildOrder("ORD-0001", 6)
    const incoming = buildOrder("ORD-0001", 6)
    const page = buildPage([cached])

    // When
    const result = replaceOrder(page, incoming)

    // Then
    expect(result?.items[0]).toBe(incoming)
  })

  it("이벤트가 더 최신 버전이면 교체한다", () => {
    // Given
    const cached = buildOrder("ORD-0001", 5)
    const incoming = buildOrder("ORD-0001", 6)
    const page = buildPage([cached])

    // When
    const result = replaceOrder(page, incoming)

    // Then
    expect(result?.items[0]).toBe(incoming)
  })

  it("캐시된 페이지가 없으면 undefined를 반환한다", () => {
    // Given
    const incoming = buildOrder("ORD-0001", 6)

    // When
    const result = replaceOrder(undefined, incoming)

    // Then
    expect(result).toBeUndefined()
  })

  it("다른 id의 주문은 변경하지 않는다", () => {
    // Given
    const first = buildOrder("ORD-0001", 6)
    const second = buildOrder("ORD-0002", 3)
    const incoming = buildOrder("ORD-0009", 9)
    const page = buildPage([first, second])

    // When
    const result = replaceOrder(page, incoming)

    // Then
    expect(result?.items[0]).toBe(first)
    expect(result?.items[1]).toBe(second)
    expect(result?.total).toBe(2)
  })
})
