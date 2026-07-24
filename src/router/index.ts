import { createRouter, createWebHistory } from "vue-router"

import OrdersView from "@/views/OrdersView.vue"
import ShowcaseView from "@/views/ShowcaseView.vue"

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: "/",
      redirect: "/orders",
    },
    {
      path: "/orders/:orderId?",
      name: "orders",
      component: OrdersView,
    },
    {
      path: "/showcase",
      name: "showcase",
      component: ShowcaseView,
    },
  ],
})
