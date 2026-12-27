import { Prodotti } from './views/Prodotti.js';
import { auth } from './auth.js';

const { createRouter, createWebHashHistory } = VueRouter;

export const router = createRouter({
    history: createWebHashHistory(),
    routes: [
        { path: '/', redirect: '/prodotti' },
        { path: '/prodotti', component: Prodotti }
    ]
});

router.beforeEach(to => {
    if (to.meta.requiresAuth && !auth.utente) return '/login';
});