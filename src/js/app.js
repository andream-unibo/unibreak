import { router } from './router.js';
import { auth, restoreSession, logout, clearEventCode } from './auth.js';

function applyTheme(path = window.location.hash.replace(/^#/, '')) {
    const isManagerArea =
        path.startsWith('/manager') ||
        path.startsWith('/products') ||
        auth.user?.role === 'manager';

    const mode = isManagerArea ? 'light' : (localStorage.getItem('theme') || 'light');
    document.documentElement.classList.toggle('dark', mode === 'dark');
    document.documentElement.dataset.theme = mode;
}

applyTheme();

try { await restoreSession(); } catch (e) { console.error(e); }

applyTheme();

router.afterEach((to) => {
    applyTheme(to.path);
});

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
        esciEvento() {
            clearEventCode();
        },
        async esci() {
            try {
                await logout();
                await this.$router.push('/');
                applyTheme('/');
            } catch (e) {
                this.error = e.message;
            }
        }
    }
});

app.use(router);
app.mount('#app');