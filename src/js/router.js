import { ProductsView } from './views/ProductsView.js';
import { auth } from './auth.js';
import MenuView from './views/MenuView.js?v=3';
import OrderView from './views/OrderView.js';
import OrdersHistoryView from './views/OrdersHistoryView.js';
import { Profile } from './views/Profile.js';
import { Login } from './views/Login.js';
import { Register } from './views/Register.js';
import { NotFoundView } from './views/NotFoundView.js';
import { ManagerOrdersView } from './views/ManagerOrdersView.js';

const { createRouter, createWebHashHistory } = VueRouter;

export const router = createRouter({
    history: createWebHashHistory(),
    routes: [
        { path: '/', component: MenuView },
        { path: '/orders', component: OrderView },
        { path: '/my-orders', component: OrdersHistoryView },
        { path: '/products', component: ProductsView, meta: { requiresAuth: true } },
        { path: '/profile', component: Profile, meta: { requiresAuth: true } },
        { path: '/login', component: Login },
        { path: '/register', component: Register },
        { path: '/manager-orders', component: ManagerOrdersView },
        { path: '/:pathMatch(.*)*', component: NotFoundView }
    ]
});

router.beforeEach(to => {
    if (to.meta.requiresAuth && !auth.user) {
        sessionStorage.setItem('redirectAfterLogin', to.fullPath);
        return '/login';
    }
});
