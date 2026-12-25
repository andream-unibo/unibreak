import { router } from './router.js';
import { auth, ripristinaSessione, logout } from './auth.js';

try {
    await ripristinaSessione();
} catch (e) {
    console.warn('Sessione non attiva o endpoint non ancora presente');
}

const app = Vue.createApp({
    data() {
        return {
            auth,
            errore: ''
        };
    },
    methods: {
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