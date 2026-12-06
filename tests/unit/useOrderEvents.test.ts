import { beforeEach, describe, expect, it } from "vitest"

import { resetOrderApi } from "@/api/orderApi"
import { replaceOrder } from "@/composables/useOrderEvents"
import { type Order, OrderIdSchema, type OrdersPage } from "@/domain/order"

const orderId = (value: string) => OrderIdSchema.parse(value)

const makeOrder = (id: string, version: number, status: Order["status"] = "PAID"): Order => ({
  id: orderId(id),
  customerName: "김고객",
  status,
  amount: 10000,
  orderedAt: "2026-12-01T10:00:00.000Z",
  channel: "자사몰",
  version,
})

const makePage = (items: readonly Order[]): OrdersPage => ({
  items,
  total: items.length,
  page: 1,
  pageSize: 10,
})

describe("replaceOrder", () => {
  beforeEach(() => {
    resetOrderApi()
  })

  it("ignores a stale event whose version is lower than the cached order", () => {
    // Given
    const page = makePage([makeOrder("ORD-1001", 2, "SHIPPING"), makeOrder("ORD-1002", 1)])

    // When
    const result = replaceOrder(page, makeOrder("ORD-1001", 1))

    // Then
    expect(result?.items[0]?.status).toBe("SHIPPING")
    expect(result?.items[0]?.version).toBe(2)
  })

  it("replaces the cached order when the event version is equal or higher", () => {
    // Given
    const page = makePage([makeOrder("ORD-1001", 1, "PAID")])

    // When
    const sameVersion = replaceOrder(page, makeOrder("ORD-1001", 1, "PREPARING"))
    const higherVersion = replaceOrder(page, makeOrder("ORD-1001", 2, "SHIPPING"))

    // Then
    expect(sameVersion?.items[0]?.status).toBe("PREPARING")
    expect(higherVersion?.items[0]?.status).toBe("SHIPPING")
    expect(higherVersion?.items[0]?.version).toBe(2)
  })

  it("leaves other orders untouched and ignores ids not present on the page", () => {
    // Given
    const page = makePage([makeOrder("ORD-1001", 1), makeOrder("ORD-1002", 3, "COMPLETED")])

    // When
    const result = replaceOrder(page, makeOrder("ORD-9999", 5))

    // Then
    expect(result?.items).toHaveLength(2)
    expect(result?.items[0]?.id).toBe(orderId("ORD-1001"))
    expect(result?.items[1]?.status).toBe("COMPLETED")
  })

  it("returns undefined when there is no cached page", () => {
    expect(replaceOrder(undefined, makeOrder("ORD-1001", 1))).toBeUndefined()
  })
})
