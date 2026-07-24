import { z } from "zod"

export const OrderIdSchema = z
  .string()
  .regex(/^ORD-\d{4}$/)
  .brand<"OrderId">()

export const OrderStatusSchema = z.enum(["PAID", "PREPARING", "SHIPPING", "COMPLETED", "CANCELLED"])

export const SortOrderSchema = z.enum(["newest", "amount-desc"])
export const DateRangeSchema = z.enum(["7d", "30d", "90d"])

export const OrderSchema = z.object({
  id: OrderIdSchema,
  customerName: z.string().min(1),
  status: OrderStatusSchema,
  amount: z.number().int().nonnegative(),
  orderedAt: z.string().datetime(),
  channel: z.enum(["자사몰", "스마트스토어", "쿠팡", "11번가"]),
  version: z.number().int().positive(),
})

export const OrderFiltersSchema = z.object({
  search: z.string(),
  status: z.union([OrderStatusSchema, z.literal("ALL")]),
  dateRange: DateRangeSchema,
  sort: SortOrderSchema,
  page: z.number().int().positive(),
})

export type OrderId = z.infer<typeof OrderIdSchema>
export type OrderStatus = z.infer<typeof OrderStatusSchema>
export type SortOrder = z.infer<typeof SortOrderSchema>
export type DateRange = z.infer<typeof DateRangeSchema>
export type Order = Readonly<z.infer<typeof OrderSchema>>
export type OrderFilters = Readonly<z.infer<typeof OrderFiltersSchema>>

export type OrdersPage = Readonly<{
  items: readonly Order[]
  total: number
  page: number
  pageSize: number
}>

export const DEFAULT_FILTERS = {
  search: "",
  status: "ALL",
  dateRange: "30d",
  sort: "newest",
  page: 1,
} as const satisfies OrderFilters

export const ORDER_STATUS_LABELS = {
  PAID: "결제 완료",
  PREPARING: "배송 준비",
  SHIPPING: "배송 중",
  COMPLETED: "배송 완료",
  CANCELLED: "취소",
} as const satisfies Record<OrderStatus, string>

export const assertNever = (value: never): never => {
  throw new TypeError(`처리하지 않은 상태: ${String(value)}`)
}
