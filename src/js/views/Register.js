import { register, login } from '../auth.js';

export const Register = {
    data() {
        return {
            nome: '',
            cognome: '',
            email_universitaria: '',
            password: '',
            ruolo: 'studente',
            submitting: false,
            error: ''
        };
    },

    methods: {
        async submit() {
            this.error = '';
            this.submitting = true;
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
                this.error = e.message || 'Errore durante la registrazione.';
            } finally {
                this.submitting = false;
            }
        }
    },

    template: /*html*/`
        <section class="space-y-5">
            <header class="space-y-1">
                <router-link
                    to="/login"
                    class="inline-block text-xs font-semibold text-[#5b3e7a] hover:underline"
                >
                    ← Torna al login
                </router-link>
                <h1 class="text-2xl font-bold text-[#1c1921]">Registrati</h1>
                <p class="text-sm text-[#6e6878]">
                    Crea il tuo account universitario per salvare scontrini, tessere e ordini.
                </p>
            </header>

            <form @submit.prevent="submit" class="space-y-5">
                <div class="rounded-2xl border border-[#e5e0ec] bg-white p-4 space-y-4">
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label for="reg-nome" class="block text-xs font-semibold text-[#1c1921] mb-1">
                                Nome
                            </label>
                            <input
                                id="reg-nome"
                                type="text"
                                v-model.trim="nome"
                                required
                                placeholder="Es. Mario"
                                class="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5e0ec] focus:outline-none focus:ring-2 focus:ring-[#5b3e7a]"
                            />
                        </div>

                        <div>
                            <label for="reg-cognome" class="block text-xs font-semibold text-[#1c1921] mb-1">
                                Cognome
                            </label>
                            <input
                                id="reg-cognome"
                                type="text"
                                v-model.trim="cognome"
                                required
                                placeholder="Es. Rossi"
                                class="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5e0ec] focus:outline-none focus:ring-2 focus:ring-[#5b3e7a]"
                            />
                        </div>
                    </div>

                    <div>
                        <label for="reg-email" class="block text-xs font-semibold text-[#1c1921] mb-1">
                            Email universitaria
                        </label>
                        <input
                            id="reg-email"
                            type="email"
                            v-model.trim="email_universitaria"
                            required
                            placeholder="nome.cognome@studio.unibo.it"
                            class="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5e0ec] focus:outline-none focus:ring-2 focus:ring-[#5b3e7a]"
                        />
                    </div>

                    <div>
                        <label for="reg-password" class="block text-xs font-semibold text-[#1c1921] mb-1">
                            Password
                        </label>
                        <input
                            id="reg-password"
                            type="password"
                            v-model="password"
                            required
                            placeholder="••••••••"
                            class="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5e0ec] focus:outline-none focus:ring-2 focus:ring-[#5b3e7a]"
                        />
                    </div>

                    <fieldset class="space-y-1.5">
                        <legend class="text-xs font-semibold text-[#1c1921]">Ruolo</legend>
                        <div class="grid grid-cols-2 gap-2.5">
                            <button
                                type="button"
                                @click="ruolo = 'studente'"
                                :aria-pressed="ruolo === 'studente'"
                                :class="[
                                    'py-2 px-3.5 rounded-xl text-sm border transition',
                                    ruolo === 'studente'
                                        ? 'bg-[#f2ecf8] text-[#5b3e7a] border-[#5b3e7a] font-semibold'
                                        : 'bg-white text-[#6e6878] border-[#e5e0ec] hover:bg-[#f8f7fa]'
                                ]"
                            >
                                Studente
                            </button>
                            <button
                                type="button"
                                @click="ruolo = 'professore'"
                                :aria-pressed="ruolo === 'professore'"
                                :class="[
                                    'py-2 px-3.5 rounded-xl text-sm border transition',
                                    ruolo === 'professore'
                                        ? 'bg-[#f2ecf8] text-[#5b3e7a] border-[#5b3e7a] font-semibold'
                                        : 'bg-white text-[#6e6878] border-[#e5e0ec] hover:bg-[#f8f7fa]'
                                ]"
                            >
                                Professore
                            </button>
                        </div>
                    </fieldset>
                </div>

                <p v-if="error" role="alert" class="text-sm font-semibold text-[#b84a39]">{{ error }}</p>

                <button
                    type="submit"
                    :disabled="submitting"
                    class="w-full py-3 px-4 rounded-xl bg-[#5b3e7a] hover:bg-[#462d61] disabled:opacity-50 text-white text-sm font-semibold transition"
                >
                    {{ submitting ? 'Registrazione in corso...' : 'Registrati' }}
                </button>
            </form>

            <p class="text-sm text-center text-[#6e6878]">
                Hai già un account?
                <router-link to="/login" class="font-semibold text-[#5b3e7a] hover:underline">
                    Accedi
                </router-link>
            </p>
        </section>
    `
};