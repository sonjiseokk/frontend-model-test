<script setup lang="ts">
import { computed, ref, watch } from "vue"
import { IconRefresh, IconSparkles } from "@tabler/icons-vue"
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/vue-query"
import { useRoute, useRouter } from "vue-router"

import {
  bulkUpdateOrders,
  fetchOrder,
  type BulkUpdateCommand,
} from "@/api/orderApi"
import AppShell from "@/components/AppShell.vue"
import BulkActionBar from "@/components/BulkActionBar.vue"
import OrderDrawer from "@/components/OrderDrawer.vue"
import OrderFilters from "@/components/OrderFilters.vue"
import OrderTable from "@/components/OrderTable.vue"
import { useOrderEvents } from "@/composables/useOrderEvents"
import { useOrdersQuery } from "@/composables/useOrdersQuery"
import {
  DEFAULT_FILTERS,
  type OrderFilters as OrderFilterState,
  type OrderId,
  OrderIdSchema,
  type OrdersPage,
  type OrderStatus,
} from "@/domain/order"
import { filtersToQuery, parseRouteFilters } from "@/router/filters"

class MissingOrderIdError extends Error {
  constructor() {
    super("주문 ID가 없습니다.")
    this.name = "MissingOrderIdError"
  }
}

const route = useRoute()
const router = useRouter()
const queryClient = useQueryClient()
const filters = ref<OrderFilterState>(parseRouteFilters(route.query))
const selectedIds = ref<readonly OrderId[]>([])
const toastMessage = ref<string>()

// 브라우저 뒤로 가기/앞으로 가기 등 URL 변경을 화면 필터 상태에 반영한다.
// openOrder가 동일 query로 push해도 query 객체 참조가 바뀌어 watcher가 발화하므로,
// 파싱 결과가 현재 값과 다를 때만 대입해 상세 왕복 시 불필요한 갱신을 막는다.
watch(
  () => route.query,
  (query) => {
    const next = parseRouteFilters(query)
    const current = filters.value
    const isSame =
      current.search === next.search &&
      current.status === next.status &&
      current.dateRange === next.dateRange &&
      current.sort === next.sort &&
      current.page === next.page
    if (!isSame) {
      filters.value = next
    }
  },
)

const ordersQuery = useOrdersQuery(filters)
useOrderEvents()

// 필터/페이지 등 목록 구성이 바뀌면 기존 선택이 다른 주문을 가리키지 않도록 해제한다.
// data가 아닌 queryKey를 watch하는 이유: 이벤트마다 page 객체가 재생성되어 선택이 풀리는 오동작을 막기 위함이다.
watch(ordersQuery.queryKey, () => {
  selectedIds.value = []
})

const orderId = computed(() => {
  const parsed = OrderIdSchema.safeParse(route.params["orderId"])
  return parsed.success ? parsed.data : undefined
})

const detailQuery = useQuery({
  queryKey: computed(() => ["order", orderId.value] as const),
  enabled: computed(() => orderId.value !== undefined),
  queryFn: ({ signal }) => {
    const currentOrderId = orderId.value
    if (currentOrderId === undefined) {
      throw new MissingOrderIdError()
    }
    return fetchOrder(currentOrderId, signal)
  },
})

const mutation = useMutation({
  mutationFn: (command: BulkUpdateCommand) => bulkUpdateOrders(command),
  onMutate: async (command) => {
    await queryClient.cancelQueries({ queryKey: ["orders"] })
    const previousPage = queryClient.getQueryData<OrdersPage>(ordersQuery.queryKey.value)
    queryClient.setQueryData<OrdersPage>(ordersQuery.queryKey.value, (page) =>
      page === undefined
        ? undefined
        : {
            ...page,
            items: page.items.map((order) =>
              command.orderIds.includes(order.id)
                ? { ...order, status: command.status, version: order.version + 1 }
                : order,
            ),
          },
    )
    return { previousPage }
  },
  onError: (_error, _command, context) => {
    queryClient.setQueryData(ordersQuery.queryKey.value, context?.previousPage)
    toastMessage.value = "상태 변경에 실패했습니다. 다시 시도해 주세요."
  },
  onSuccess: async () => {
    toastMessage.value = `${selectedIds.value.length}건의 상태를 변경했습니다.`
    selectedIds.value = []
    await queryClient.invalidateQueries({ queryKey: ["orders"] })
  },
})

const applyFilters = async (): Promise<void> => {
  filters.value = { ...filters.value, page: 1 }
  await router.push({ name: "orders", query: filtersToQuery(filters.value) })
}

const resetFilters = async (): Promise<void> => {
  filters.value = DEFAULT_FILTERS
  await router.push({ name: "orders", query: filtersToQuery(filters.value) })
}

const changePage = async (page: number): Promise<void> => {
  filters.value = { ...filters.value, page }
  await router.push({ name: "orders", query: filtersToQuery(filters.value) })
}

const toggleSelection = (orderId: OrderId): void => {
  selectedIds.value = selectedIds.value.includes(orderId)
    ? selectedIds.value.filter((selectedId) => selectedId !== orderId)
    : [...selectedIds.value, orderId]
}

const openOrder = async (selectedOrderId: string): Promise<void> => {
  const parsed = OrderIdSchema.parse(selectedOrderId)
  await router.push({
    name: "orders",
    params: { orderId: parsed },
    query: filtersToQuery(filters.value),
  })
}

const submitBulkUpdate = (status: OrderStatus): void => {
  mutation.mutate({
    orderIds: selectedIds.value,
    status,
  })
}

const errorMessage = computed(() => {
  const error = ordersQuery.error.value
  return error instanceof Error ? error.message : undefined
})

const totalPages = computed(() => {
  const page = ordersQuery.data.value
  return page === undefined ? 1 : Math.max(1, Math.ceil(page.total / page.pageSize))
})
</script>

<template>
  <AppShell :modal-open="orderId !== undefined">
    <div class="orders-page" :class="{ 'drawer-open': orderId !== undefined }">
      <div
        class="orders-content"
        :aria-hidden="orderId !== undefined ? 'true' : undefined"
        :inert="orderId !== undefined"
      >
        <header class="page-header">
          <div>
            <p class="page-kicker">실시간 주문 운영</p>
            <h1>주문 관리</h1>
            <p>필터, 선택, 일괄 상태 변경을 한 화면에서 처리합니다.</p>
          </div>
          <div class="sync-status" aria-live="polite">
            <IconRefresh :size="17" :stroke-width="1.8" aria-hidden="true" />
            {{ ordersQuery.isFetching.value ? "동기화 중" : "최신 상태" }}
          </div>
        </header>

        <section class="summary-strip" aria-label="주문 요약">
          <div class="summary-metric">
            <span>조회 결과</span><strong>{{ ordersQuery.data.value?.total ?? 0 }}</strong>
          </div>
          <div class="summary-metric">
            <span>현재 페이지</span><strong>{{ filters.page }}</strong>
          </div>
          <div class="summary-metric">
            <span>선택 주문</span><strong>{{ selectedIds.length }}</strong>
          </div>
          <div class="summary-highlight">
            <IconSparkles :size="18" :stroke-width="1.8" aria-hidden="true" />
            <span>실시간 이벤트 연결됨</span>
          </div>
        </section>

        <OrderFilters v-model="filters" @apply="applyFilters" @reset="resetFilters" />

        <OrderTable
          :page="ordersQuery.data.value"
          :loading="ordersQuery.isFetching.value"
          :error-message="errorMessage"
          :selected-ids="selectedIds"
          @toggle="toggleSelection"
          @open="openOrder"
          @retry="ordersQuery.refetch"
        />

        <nav class="pagination" aria-label="주문 페이지">
          <button
            class="button secondary"
            type="button"
            :disabled="filters.page <= 1"
            @click="changePage(filters.page - 1)"
          >
            이전
          </button>
          <span>{{ filters.page }} / {{ totalPages }}</span>
          <button
            class="button secondary"
            type="button"
            :disabled="filters.page >= totalPages"
            @click="changePage(filters.page + 1)"
          >
            다음
          </button>
        </nav>

        <BulkActionBar
          :count="selectedIds.length"
          :pending="mutation.isPending.value"
          @clear="selectedIds = []"
          @submit="submitBulkUpdate"
        />
      </div>

      <OrderDrawer
        :open="orderId !== undefined"
        :order="detailQuery.data.value"
        :loading="detailQuery.isFetching.value"
        @close="router.back()"
      />

      <div v-if="toastMessage" class="toast" role="status">
        {{ toastMessage }}
        <button type="button" aria-label="알림 닫기" @click="toastMessage = undefined">닫기</button>
      </div>
    </div>
  </AppShell>
</template>
