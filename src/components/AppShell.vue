<script setup lang="ts">
import {
  IconBox,
  IconChartBar,
  IconLayoutDashboard,
  IconSettings,
  IconShoppingCart,
  IconTruckDelivery,
  IconUsers,
} from "@tabler/icons-vue"

withDefaults(
  defineProps<{
    modalOpen?: boolean
  }>(),
  {
    modalOpen: false,
  },
)
</script>

<template>
  <div class="app-shell">
    <a class="skip-link" href="#main-content">본문으로 이동</a>
    <aside
      class="side-nav"
      aria-label="주요 메뉴"
      :aria-hidden="modalOpen ? 'true' : undefined"
      :inert="modalOpen"
    >
      <div class="brand">
        <span class="brand-mark" aria-hidden="true">F</span>
        <span>FulfillOps</span>
      </div>
      <nav class="mobile-nav" aria-label="모바일 메뉴">
        <RouterLink to="/orders">주문</RouterLink>
        <RouterLink to="/showcase">쇼케이스</RouterLink>
      </nav>
      <nav>
        <p class="nav-group">운영</p>
        <a class="nav-item" href="#overview">
          <IconLayoutDashboard :size="19" :stroke-width="1.8" aria-hidden="true" />
          대시보드
        </a>
        <RouterLink class="nav-item active" to="/orders" aria-current="page">
          <IconShoppingCart :size="19" :stroke-width="1.8" aria-hidden="true" />
          주문 관리
        </RouterLink>
        <a class="nav-item" href="#delivery">
          <IconTruckDelivery :size="19" :stroke-width="1.8" aria-hidden="true" />
          배송 관리
        </a>
        <a class="nav-item" href="#products">
          <IconBox :size="19" :stroke-width="1.8" aria-hidden="true" />
          상품 관리
        </a>
        <a class="nav-item" href="#customers">
          <IconUsers :size="19" :stroke-width="1.8" aria-hidden="true" />
          고객 관리
        </a>
        <p class="nav-group">분석</p>
        <a class="nav-item" href="#analytics">
          <IconChartBar :size="19" :stroke-width="1.8" aria-hidden="true" />
          운영 지표
        </a>
      </nav>
      <a class="nav-item settings" href="#settings">
        <IconSettings :size="19" :stroke-width="1.8" aria-hidden="true" />
        설정
      </a>
    </aside>
    <main id="main-content" class="main-pane" tabindex="-1">
      <slot />
    </main>
  </div>
</template>
