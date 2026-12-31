import { router } from './router.js';
import { auth, restoreSession, logout } from './auth.js';

const savedTheme = localStorage.getItem('theme') || 'light';
document.documentElement.classList.toggle('dark', savedTheme === 'dark');
document.documentElement.dataset.theme = savedTheme;

try { await restoreSession(); } catch (e) { console.error(e); }

const app = Vue.createApp({
    data() {
        return { auth, error: '', menuOpen: false };
    },
    computed: {
        userInitials() {
            const first = this.auth.user?.first_name?.[0] || '';
            const last = this.auth.user?.last_name?.[0] || '';
            return (first + last).toUpperCase() || 'U';
        }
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
                this.error = e.message;
            }
        }
    }
});

app.use(router);
app.mount('#app');