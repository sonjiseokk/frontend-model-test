import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"

import OrderTable from "@/components/OrderTable.vue"
import { OrderIdSchema, type Order, type OrderId, type OrdersPage } from "@/domain/order"

const buildOrder = (id: string, overrides: Partial<Order> = {}): Order => ({
  id: OrderIdSchema.parse(id),
  customerName: "테스트 고객",
  status: "PAID",
  amount: 10_000,
  orderedAt: "2026-01-01T09:00:00.000Z",
  channel: "자사몰",
  version: 1,
  ...overrides,
})

const buildPage = (items: Order[]): OrdersPage => ({
  items,
  total: items.length,
  page: 1,
  pageSize: 20,
})

const mountTable = (page: OrdersPage, selectedIds: readonly OrderId[]) =>
  mount(OrderTable, {
    props: {
      page,
      loading: false,
      errorMessage: undefined,
      selectedIds,
    },
  })

describe("OrderTable", () => {
  it("emits toggle with the order id when a row checkbox changes", async () => {
    // Given
    const wrapper = mountTable(
      buildPage([buildOrder("ORD-1001"), buildOrder("ORD-1002")]),
      [],
    )

    // When
    const checkboxes = wrapper.findAll<HTMLInputElement>('input[type="checkbox"]')
    await checkboxes[1]!.setValue(true)

    // Then
    expect(wrapper.emitted("toggle")).toEqual([["ORD-1002"]])
  })

  it("checks only rows whose order id is included in selectedIds", () => {
    // Given
    const wrapper = mountTable(
      buildPage([
        buildOrder("ORD-1001"),
        buildOrder("ORD-1002"),
        buildOrder("ORD-1003"),
      ]),
      [OrderIdSchema.parse("ORD-1002")],
    )

    // When
    const checkboxes = wrapper.findAll<HTMLInputElement>('input[type="checkbox"]')

    // Then
    expect(checkboxes).toHaveLength(3)
    expect(checkboxes[0]!.element.checked).toBe(false)
    expect(checkboxes[1]!.element.checked).toBe(true)
    expect(checkboxes[2]!.element.checked).toBe(false)
  })
})
