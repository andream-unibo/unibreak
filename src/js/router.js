import { Prodotti } from './views/Prodotti.js';
import { auth } from './auth.js';
import MenuView from './views/MenuView.js?v=3';
import OrderView from './views/OrderView.js';
import OrdersHistoryView from './views/OrdersHistoryView.js';
import { Home } from './views/Home.js';
import { Login } from './views/Login.js';
import { NonTrovata } from './views/NonTrovata.js';

const { createRouter, createWebHashHistory } = VueRouter;

export const router = createRouter({
    history: createWebHashHistory(),
    routes: [
        { path: "/menu", component: MenuView },
        { path: "/orders", component: OrderView },
        { path: "/my-orders", component: OrdersHistoryView },
        { path: "/:pathMatch(.*)*", redirect: "/" },
        { path: '/prodotti', component: Prodotti },
        { path: '/', component: Home },
        { path: '/login', component: Login },
        { path: '/:pathMatch(.*)*', component: NonTrovata }
    ]
});

router.beforeEach(to => {
    if (to.meta.requiresAuth && !auth.utente) return '/login';
});
