import { auth } from './auth.js';
import { Home } from './views/Home.js';
import { Menu } from './views/Menu.js';
import { Profile } from './views/Profile.js';
import { Login } from './views/Login.js';
import { Register } from './views/Register.js';
import { NonTrovata } from './views/NonTrovata.js';

const { createRouter, createWebHashHistory } = VueRouter;

export const router = createRouter({
    history: createWebHashHistory(),
    routes: [
        { path: '/', component: Home },
        { path: '/menu', component: Menu },
        { path: '/profilo', component: Profile, meta: { requiresAuth: true } },
        { path: '/login', component: Login },
        { path: '/register', component: Register },
        { path: '/:pathMatch(.*)*', component: NonTrovata }
    ]
});

router.beforeEach(to => {
    if (to.meta.requiresAuth && !auth.utente) return '/login';
});
