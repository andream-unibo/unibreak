import { register, login } from '../auth.js';

export const Register = {
    data() {
        return {
            nome: '',
            cognome: '',
            email_universitaria: '',
            password: '',
            ruolo: 'studente',
            error: ''
        };
    },
    methods: {
        async submit() {
            this.error = '';
            try {
                await register({
                    nome: this.nome,
                    cognome: this.cognome,
                    email_universitaria: this.email_universitaria,
                    password: this.password,
                    ruolo: this.ruolo
                });
                await login(this.email_universitaria, this.password);
                const redirect = sessionStorage.getItem('redirectAfterLogin') || '/';
                sessionStorage.removeItem('redirectAfterLogin');
                await this.$router.push(redirect);
            } catch (e) {
                this.error = e.message;
            }
        }
    },
    template: /*html*/ `
        <section class="max-w-md mx-auto bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
            <h2 class="text-2xl font-bold mb-4">Registrazione</h2>
            <p v-if="error" class="mb-3 text-sm text-red-600 font-medium">{{ error }}</p>
            <form @submit.prevent="submit" class="flex flex-col gap-3">
                <label class="text-sm font-medium text-gray-700">
                    Nome
                    <input type="text" v-model.trim="nome" required class="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </label>
                <label class="text-sm font-medium text-gray-700">
                    Cognome
                    <input type="text" v-model.trim="cognome" required class="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </label>
                <label class="text-sm font-medium text-gray-700">
                    Email universitaria
                    <input type="email" v-model.trim="email_universitaria" required class="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </label>
                <label class="text-sm font-medium text-gray-700">
                    Password
                    <input type="password" v-model="password" required class="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </label>
                <label class="text-sm font-medium text-gray-700">
                    Ruolo
                    <select v-model="ruolo" class="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white">
                        <option value="studente">Studente</option>
                        <option value="professore">Professore</option>
                    </select>
                </label>
                <button type="submit" class="mt-2 w-full py-2 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium">
                    Registrati
                </button>
            </form>
            <p class="mt-4 text-sm text-center text-gray-600">
                Hai già un account? <router-link to="/login" class="text-blue-600 underline">Accedi</router-link>
            </p>
        </section>
    `
};
