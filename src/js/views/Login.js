import { login } from '../auth.js';

export const Login = {
    data() {
        return {
            mode: 'choice', // 'choice' | 'normal' | 'event'
            email_universitaria: '',
            password: '',
            codice_evento: '',
            submitting: false,
            errore: ''
        };
    },

    methods: {
        setMode(newMode) {
            this.mode = newMode;
            this.errore = '';
        },

        async accedi() {
            this.errore = '';
            this.submitting = true;
            try {
                await login(this.email_universitaria, this.password);
                const redirect = sessionStorage.getItem('redirectAfterLogin') || '/';
                sessionStorage.removeItem('redirectAfterLogin');
                await this.$router.push(redirect);
            } catch (e) {
                this.errore = e.message || 'Credenziali non valide.';
            } finally {
                this.submitting = false;
            }
        },

        async accediEvento() {
            this.errore = '';
            const codice = this.codice_evento.trim().toUpperCase();
            if (!codice) {
                this.errore = 'Inserisci un codice evento valido.';
                return;
            }

            // Qui potrai collegare la chiamata API di verifica codice evento
            sessionStorage.setItem('codice_evento', codice);
            await this.$router.push('/menu');
        }
    },

    template: /*html*/`
        <section class="space-y-5">
            <!-- STATO 1: SCELTA MODALITÀ (design della foto) -->
            <template v-if="mode === 'choice'">
                <header class="space-y-1">
                    <h1 class="text-2xl font-bold text-[#1c1921]">Accedi</h1>
                    <p class="text-sm text-[#6e6878]">
                        Accedi per ritrovare gli scontrini e usare i servizi del tuo account. Per ordinare non è necessario.
                    </p>
                </header>

                <!-- Banner Notifiche -->
                <div class="rounded-2xl bg-[#f2ecf8] border border-[#e5e0ec] px-4 py-3.5 flex items-start gap-3">
                    <svg class="w-5 h-5 text-[#5b3e7a] shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
                    </svg>
                    <div>
                        <p class="text-sm font-bold text-[#5b3e7a]">Notifiche</p>
                        <p class="text-xs text-[#6e6878] mt-0.5">Qui trovi gli avvisi e le novità del bar.</p>
                    </div>
                </div>

                <!-- Card pulsanti Login -->
                <div class="rounded-2xl border border-[#e5e0ec] bg-white p-4 space-y-2.5">
                    <button
                        type="button"
                        @click="setMode('event')"
                        class="w-full py-3 px-4 rounded-xl bg-[#5b3e7a] hover:bg-[#462d61] text-white text-sm font-semibold transition"
                    >
                        Login evento
                    </button>

                    <button
                        type="button"
                        @click="setMode('normal')"
                        class="w-full py-3 px-4 rounded-xl border border-[#e5e0ec] bg-white hover:bg-[#f2ecf8] hover:border-[#5b3e7a] text-[#1c1921] text-sm font-semibold transition"
                    >
                        Login normale
                    </button>
                </div>

                <hr class="border-[#e5e0ec]" />

                <!-- Bottone Registrati -->
                <router-link
                    to="/register"
                    class="block w-full text-center py-3 px-4 rounded-xl border border-[#e5e0ec] bg-white hover:bg-[#f2ecf8] hover:border-[#5b3e7a] text-[#1c1921] text-sm font-semibold transition"
                >
                    Registrati
                </router-link>
            </template>

            <!-- STATO 2: FORM LOGIN NORMALE -->
            <form v-else-if="mode === 'normal'" @submit.prevent="accedi" class="space-y-5">
                <header class="space-y-1">
                    <button
                        type="button"
                        @click="setMode('choice')"
                        class="text-xs font-semibold text-[#5b3e7a] hover:underline"
                    >
                        ← Torna indietro
                    </button>
                    <h1 class="text-2xl font-bold text-[#1c1921]">Login normale</h1>
                    <p class="text-sm text-[#6e6878]">Inserisci le tue credenziali universitarie.</p>
                </header>

                <div class="rounded-2xl border border-[#e5e0ec] bg-white p-4 space-y-4">
                    <div>
                        <label for="login-email" class="block text-xs font-semibold text-[#1c1921] mb-1">
                            Email universitaria
                        </label>
                        <input
                            id="login-email"
                            type="email"
                            v-model.trim="email_universitaria"
                            required
                            placeholder="nome.cognome@studio.unibo.it"
                            class="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5e0ec] focus:outline-none focus:ring-2 focus:ring-[#5b3e7a]"
                        />
                    </div>

                    <div>
                        <label for="login-password" class="block text-xs font-semibold text-[#1c1921] mb-1">
                            Password
                        </label>
                        <input
                            id="login-password"
                            type="password"
                            v-model="password"
                            required
                            placeholder="••••••••"
                            class="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5e0ec] focus:outline-none focus:ring-2 focus:ring-[#5b3e7a]"
                        />
                    </div>
                </div>

                <p v-if="errore" role="alert" class="text-sm font-semibold text-[#b84a39]">{{ errore }}</p>

                <button
                    type="submit"
                    :disabled="submitting"
                    class="w-full py-3 px-4 rounded-xl bg-[#5b3e7a] hover:bg-[#462d61] disabled:opacity-50 text-white text-sm font-semibold transition"
                >
                    {{ submitting ? 'Accesso in corso...' : 'Accedi' }}
                </button>
            </form>

            <!-- STATO 3: FORM LOGIN EVENTO -->
            <form v-else @submit.prevent="accediEvento" class="space-y-5">
                <header class="space-y-1">
                    <button
                        type="button"
                        @click="setMode('choice')"
                        class="text-xs font-semibold text-[#5b3e7a] hover:underline"
                    >
                        ← Torna indietro
                    </button>
                    <h1 class="text-2xl font-bold text-[#1c1921]">Login evento</h1>
                    <p class="text-sm text-[#6e6878]">Inserisci il codice fornito dall'organizzatore dell'evento.</p>
                </header>

                <div class="rounded-2xl border border-[#e5e0ec] bg-white p-4">
                    <label for="login-event-code" class="block text-xs font-semibold text-[#1c1921] mb-1">
                        Codice evento
                    </label>
                    <input
                        id="login-event-code"
                        type="text"
                        v-model.trim="codice_evento"
                        required
                        placeholder="Es. LAUREA2026"
                        class="w-full px-3.5 py-2 text-sm uppercase tracking-wider rounded-lg border border-[#e5e0ec] focus:outline-none focus:ring-2 focus:ring-[#5b3e7a]"
                    />
                </div>

                <p v-if="errore" role="alert" class="text-sm font-semibold text-[#b84a39]">{{ errore }}</p>

                <button
                    type="submit"
                    class="w-full py-3 px-4 rounded-xl bg-[#5b3e7a] hover:bg-[#462d61] text-white text-sm font-semibold transition"
                >
                    Entra nell'evento
                </button>
            </form>
        </section>
    `
};