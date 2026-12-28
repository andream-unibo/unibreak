import { Prodotti } from './views/Prodotti.js';
import { auth } from './auth.js';
import { Home } from './views/Home.js';
import { Login } from './views/Login.js';
import { NonTrovata } from './views/NonTrovata.js';
import { OrdiniGestore } from './views/OrdiniGestore.js';

const { createRouter, createWebHashHistory } = VueRouter;

export const router = createRouter({
    history: createWebHashHistory(),
    routes: [
        { path: '/prodotti', component: Prodotti },
        { path: '/', component: Home },
        { path: '/login', component: Login },
        { path: '/ordini', component: OrdiniGestore },
        { path: '/:pathMatch(.*)*', component: NonTrovata },
    ]
});

router.beforeEach(to => {
    if (to.meta.requiresAuth && !auth.utente) return '/login';
});
