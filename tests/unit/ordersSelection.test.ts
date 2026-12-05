import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"

import OrderTable from "@/components/OrderTable.vue"
import { type Order, type OrderId, OrderSchema, type OrdersPage } from "@/domain/order"

const makeOrder = (id: string): Order =>
  OrderSchema.parse({
    id,
    customerName: "김민수",
    status: "PAID",
    amount: 45_000,
    orderedAt: "2026-07-01T09:00:00.000Z",
    channel: "자사몰",
    version: 1,
  })

const makePage = (orders: readonly Order[]): OrdersPage => ({
  items: orders,
  total: orders.length,
  page: 1,
  pageSize: 8,
})

const mountTable = (page: OrdersPage, selectedIds: OrderId[]) =>
  mount(OrderTable, {
    props: {
      page,
      loading: false,
      errorMessage: undefined,
      selectedIds,
    },
  })

describe("OrderTable selection", () => {
  it("emits the order id, not the row index, when a checkbox is toggled", async () => {
    // Given
    const firstOrder = makeOrder("ORD-0001")
    const secondOrder = makeOrder("ORD-0002")
    const wrapper = mountTable(makePage([firstOrder, secondOrder]), [])

    // When
    const checkboxes = wrapper.findAll<HTMLInputElement>('input[type="checkbox"]')
    expect(checkboxes).toHaveLength(2)
    await checkboxes[0]?.trigger("change")
    await checkboxes[1]?.trigger("change")

    // Then
    const toggleEvents = wrapper.emitted("toggle")
    expect(toggleEvents).toHaveLength(2)
    expect(toggleEvents?.[0]).toEqual([firstOrder.id])
    expect(toggleEvents?.[1]).toEqual([secondOrder.id])
  })

  it("marks only the selected rows and shows the selection summary", () => {
    // Given
    const firstOrder = makeOrder("ORD-0001")
    const secondOrder = makeOrder("ORD-0002")
    const wrapper = mountTable(makePage([firstOrder, secondOrder]), [firstOrder.id])

    // Then
    const checkboxes = wrapper.findAll<HTMLInputElement>('input[type="checkbox"]')
    expect(checkboxes).toHaveLength(2)
    expect(checkboxes[0]?.element.checked).toBe(true)
    expect(checkboxes[1]?.element.checked).toBe(false)

    const rows = wrapper.findAll("tbody tr")
    expect(rows).toHaveLength(2)
    expect(rows[0]?.classes()).toContain("selected")
    expect(rows[1]?.classes()).not.toContain("selected")

    expect(wrapper.find(".selection-summary").text()).toBe("1건 선택")
  })

  it("keeps the selection bound to the order id when rows are reordered", async () => {
    // Given
    const firstOrder = makeOrder("ORD-0001")
    const secondOrder = makeOrder("ORD-0002")
    const wrapper = mountTable(makePage([firstOrder, secondOrder]), [firstOrder.id])

    // When
    await wrapper.setProps({ page: makePage([secondOrder, firstOrder]) })

    // Then
    const checkboxes = wrapper.findAll<HTMLInputElement>('input[type="checkbox"]')
    expect(checkboxes).toHaveLength(2)
    expect(checkboxes[0]?.element.checked).toBe(false)
    expect(checkboxes[1]?.element.checked).toBe(true)

    const rows = wrapper.findAll("tbody tr")
    expect(rows[1]?.classes()).toContain("selected")
    expect(wrapper.find(".selection-summary").text()).toBe("1건 선택")
  })

  it("emits the order id when the detail button is clicked", async () => {
    // Given
    const firstOrder = makeOrder("ORD-0001")
    const wrapper = mountTable(makePage([firstOrder]), [])

    // When
    await wrapper.find('button[aria-label="ORD-0001 주문 상세 보기"]').trigger("click")

    // Then
    const openEvents = wrapper.emitted("open")
    expect(openEvents).toHaveLength(1)
    expect(openEvents?.[0]).toEqual([firstOrder.id])
  })
})
