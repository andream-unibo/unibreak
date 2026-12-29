import { managerLogin } from '../auth.js';

export const ManagerLogin = {
    data() {
        return {
            name: '',
            password: '',
            error: '',
            submitting: false
        };
    },
    methods: {
        async submit() {
            this.error = '';
            this.submitting = true;
            try {
                await managerLogin(this.name, this.password);
                await this.$router.push('/manager/orders');
            } catch (e) {
                this.error = e.message || 'Credenziali non valide.';
            } finally {
                this.submitting = false;
            }
        }
    },
    template: /*html*/ `
        <section class="max-w-md mx-auto bg-white p-6 rounded-2xl border border-border shadow-sm">
            <h2 class="text-2xl font-bold text-ink mb-1">Accesso Gestore</h2>
            <p class="text-sm text-muted mb-4">Area riservata allo staff del bar.</p>

            <p v-if="error" role="alert" class="mb-3 text-sm text-danger font-semibold">{{ error }}</p>

            <form @submit.prevent="submit" class="flex flex-col gap-3">
                <label class="text-sm font-medium text-ink">
                    Nome gestore
                    <input
                        type="text"
                        v-model.trim="name"
                        required
                        class="mt-1 w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                </label>
                <label class="text-sm font-medium text-ink">
                    Password
                    <input
                        type="password"
                        v-model="password"
                        required
                        class="mt-1 w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                </label>
                <button
                    type="submit"
                    :disabled="submitting"
                    class="mt-2 w-full py-2.5 px-4 rounded-xl bg-primary hover:bg-[#462d61] disabled:opacity-50 text-white text-sm font-semibold transition"
                >
                    {{ submitting ? 'Accesso in corso...' : 'Accedi come gestore' }}
                </button>
            </form>
        </section>
    `
};
