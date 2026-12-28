import { router } from './router.js';
import { auth, ripristinaSessione, logout } from './auth.js';

try { await ripristinaSessione(); } catch (e) { console.error(e); }

const app = Vue.createApp({
    data() {
        return { auth, errore: '', menuOpen: false };
    },
    methods: {
        clearRedirect() {
            sessionStorage.removeItem('redirectAfterLogin');
        },
        async esci() {
            try {
                await logout();
                await this.$router.push('/');
            } catch (e) {
                this.errore = e.message;
            }
        }
    }
});

app.use(router);
app.mount('#app');