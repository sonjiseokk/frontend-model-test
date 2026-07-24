<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue"
import {
  IconArrowLeft,
  IconClock,
  IconCreditCard,
  IconPackage,
  IconX,
} from "@tabler/icons-vue"

import type { Order } from "@/domain/order"
import StatusBadge from "@/components/StatusBadge.vue"

const props = defineProps<{
  open: boolean
  order: Order | undefined
  loading: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const closeButton = ref<HTMLButtonElement>()
const drawer = ref<HTMLElement>()
const previouslyFocused = ref<HTMLElement>()

const handleKeydown = (event: KeyboardEvent): void => {
  if (event.key === "Escape" && props.open) {
    emit("close")
    return
  }

  if (event.key !== "Tab" || !props.open || drawer.value === undefined) {
    return
  }

  const focusable = Array.from(
    drawer.value.querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((element) => !element.hasAttribute("inert"))
  const first = focusable[0]
  const last = focusable.at(-1)

  if (first === undefined || last === undefined) {
    event.preventDefault()
    return
  }

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

watch(
  () => props.open,
  (open) => {
    if (open) {
      const activeElement = document.activeElement
      if (activeElement instanceof HTMLElement) {
        previouslyFocused.value = activeElement
      }
      window.requestAnimationFrame(() => closeButton.value?.focus())
      return
    }

    window.requestAnimationFrame(() => previouslyFocused.value?.focus())
  },
)

onMounted(() => document.addEventListener("keydown", handleKeydown))
onBeforeUnmount(() => document.removeEventListener("keydown", handleKeydown))

const formatMoney = (amount: number): string => `${amount.toLocaleString("ko-KR")}원`
const formatDate = (isoDate: string): string =>
  new Intl.DateTimeFormat("ko-KR", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date(isoDate))
</script>

<template>
  <Transition name="drawer">
    <aside
      v-if="open"
      ref="drawer"
      class="detail-drawer"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-title"
    >
      <header class="drawer-header">
        <div>
          <span>주문 상세</span>
          <h2 id="drawer-title">{{ order?.id ?? "불러오는 중" }}</h2>
        </div>
        <button ref="closeButton" class="icon-button" type="button" aria-label="닫기" @click="emit('close')">
          <IconX :size="20" :stroke-width="1.8" aria-hidden="true" />
        </button>
      </header>

      <div v-if="loading || order === undefined" class="drawer-loading" aria-label="주문 상세 불러오는 중">
        <span v-for="index in 5" :key="index" class="skeleton-row" />
      </div>

      <div v-else class="drawer-content">
        <div class="drawer-status">
          <StatusBadge :status="order.status" />
          <span>버전 {{ order.version }}</span>
        </div>

        <section class="detail-section">
          <h3>주문 정보</h3>
          <dl>
            <div><dt>고객명</dt><dd>{{ order.customerName }}</dd></div>
            <div><dt>판매 채널</dt><dd>{{ order.channel }}</dd></div>
            <div><dt>주문 금액</dt><dd>{{ formatMoney(order.amount) }}</dd></div>
            <div><dt>주문 일시</dt><dd>{{ formatDate(order.orderedAt) }}</dd></div>
          </dl>
        </section>

        <section class="detail-section">
          <h3>처리 흐름</h3>
          <ol class="timeline">
            <li>
              <IconCreditCard :size="18" :stroke-width="1.8" aria-hidden="true" />
              <div><strong>결제 승인</strong><span>주문 생성과 함께 승인됨</span></div>
            </li>
            <li>
              <IconPackage :size="18" :stroke-width="1.8" aria-hidden="true" />
              <div><strong>상품 준비</strong><span>물류 센터 처리 상태와 동기화</span></div>
            </li>
            <li>
              <IconClock :size="18" :stroke-width="1.8" aria-hidden="true" />
              <div><strong>최근 변경</strong><span>실시간 이벤트 버전 {{ order.version }}</span></div>
            </li>
          </ol>
        </section>
      </div>

      <footer class="drawer-footer">
        <button class="button secondary" type="button" @click="emit('close')">
          <IconArrowLeft :size="18" :stroke-width="1.8" aria-hidden="true" />
          목록으로
        </button>
      </footer>
    </aside>
  </Transition>
</template>
