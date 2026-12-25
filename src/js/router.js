import { auth } from './auth.js';
import MenuView from './views/MenuView.js?v=3';
import OrderView from './views/OrderView.js';

const { createRouter, createWebHashHistory } = VueRouter;

export const router = createRouter({
    history: createWebHashHistory(),
    routes: [
        { path: "/", component: MenuView },
        { path: "/menu", component: MenuView },
        { path: "/orders", component: OrderView },
        { path: "/:pathMatch(.*)*", redirect: "/" }
    ]
});

router.beforeEach(to => {
    if (to.meta.requiresAuth && !auth.utente) return "/login";
});