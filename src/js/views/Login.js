import { login } from '../auth.js';

export const Login = {
    data() {
        return {
            email_universitaria: '',
            password: '',
            errore: ''
        };
    },
    methods: {
        async accedi() {
            this.errore = '';
            try {
                await login(this.email_universitaria, this.password);
                const redirect = sessionStorage.getItem('redirectAfterLogin') || '/';
                sessionStorage.removeItem('redirectAfterLogin');
                await this.$router.push(redirect);
            } catch (e) {
                this.errore = e.message;
            }
        }
    },
    template: /*html*/`
        <section>
            <h2>Login</h2>
            <p v-if="errore" class="errore">{{ errore }}</p>
            <form @submit.prevent="accedi">
                <label>Email universitaria:
                    <input type="email" v-model.trim="email_universitaria" required />
                </label>
                <label>Password:
                    <input type="password" v-model="password" required />
                </label>
                <button type="submit">Accedi</button>
            </form>
            <p>Non hai un account? <router-link to="/register">Registrati</router-link></p>
        </section>
    `
};
