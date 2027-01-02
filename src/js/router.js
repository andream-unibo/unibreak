import { ProductsView } from './views/ProductsView.js';
import { auth } from './auth.js';
import MenuView from './views/MenuView.js?v=3';
import OrderView from './views/OrderView.js';
import OrdersHistoryView from './views/OrdersHistoryView.js';
import { CardsView } from './views/CardsView.js';
import { Profile } from './views/Profile.js';
import { Login } from './views/Login.js';
import { ManagerLogin } from './views/ManagerLogin.js';
import { Register } from './views/Register.js';
import { NotFoundView } from './views/NotFoundView.js';
import { ManagerOrdersView } from './views/ManagerOrdersView.js';

const { createRouter, createWebHashHistory } = VueRouter;

export const router = createRouter({
    history: createWebHashHistory(),
    routes: [
        { path: '/', component: MenuView },
        { path: '/menu', redirect: '/' },
        { path: '/orders', component: OrderView },
        { path: '/my-orders', component: OrdersHistoryView },
        { path: '/cards', component: CardsView, meta: { requiresAuth: true } },
        { path: '/products', component: ProductsView, meta: { requiresAuth: true } },
        { path: '/profile', component: Profile, meta: { requiresAuth: true } },
        { path: '/login', component: Login },
        { path: '/manager/login', component: ManagerLogin },
        { path: '/register', component: Register },
        { path: '/manager/orders', component: ManagerOrdersView, meta: { requiresManager: true } },
        { path: '/:pathMatch(.*)*', component: NotFoundView }
    ]
});

router.beforeEach(to => {
    if (auth.user?.role === 'manager' && ['/', '/profile', '/cards', '/my-orders', '/orders'].includes(to.path)) {
        return '/manager/orders';
    }
    if (to.meta.requiresManager && auth.user?.role !== 'manager') {
        return '/404';
    }
    if (to.meta.requiresAuth && !auth.user) {
        sessionStorage.setItem('redirectAfterLogin', to.fullPath);
        return '/login';
    }
});