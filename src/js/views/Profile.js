import { auth } from '../auth.js';
import { formatPrice } from '../utils.js';
import { UserCards } from '../components/UserCards.js';

export const Profile = {
    components: { UserCards },

    data() {
        return {
            auth,
            theme: localStorage.getItem('theme') || 'light',
            showRecharge: false,
            rechargeAmount: 10,
            quickAmounts: [5, 10, 20, 50],
            submitting: false,
            rechargeMessage: '',
            rechargeError: ''
        };
    },

    computed: {
        initials() {
            const first = this.auth.user?.first_name?.[0] || '';
            const last = this.auth.user?.last_name?.[0] || '';
            return (first + last).toUpperCase() || 'U';
        },

        roleLabel() {
            const map = {
                student: 'Studente',
                professor: 'Professore',
                manager: 'Gestore'
            };
            return map[this.auth.user?.role] || this.auth.user?.role || '';
        },

        savedCardLabel() {
            const last4 =
                this.auth.user?.card_last4 ||
                localStorage.getItem(`saved_card_${this.auth.user?.user_id}`);
            return last4 ? `Carta salvata •••• ${last4}` : 'Carta registrata sul profilo';
        }
    },

    methods: {
        formatPrice,

        setTheme(mode) {
            this.theme = mode;
            localStorage.setItem('theme', mode);
            document.documentElement.classList.toggle('dark', mode === 'dark');
            document.documentElement.dataset.theme = mode;
        },

        toggleRecharge() {
            this.showRecharge = !this.showRecharge;
            this.rechargeError = '';
            this.rechargeMessage = '';
        },

        async confirmRecharge() {
            this.rechargeError = '';
            this.rechargeMessage = '';

            const amount = Number(this.rechargeAmount);
            if (!amount || amount <= 0) {
                this.rechargeError = 'Inserisci un importo valido maggiore di 0.';
                return;
            }

            this.submitting = true;
            try {
                // Quando aggiungerai l'endpoint PHP (es. POST /api/utenti/ricarica),
                // sostituisci questo blocco con la fetch vera.
                const current = Number(this.auth.user.account_balance || 0);
                this.auth.user.account_balance = Number((current + amount).toFixed(2));

                this.rechargeMessage = `Ricarica di ${this.formatPrice(amount)} completata.`;
                this.showRecharge = false;
            } catch (e) {
                this.rechargeError = e.message || 'Errore durante la ricarica.';
            } finally {
                this.submitting = false;
            }
        }
    },

    template: /*html*/ `
        <section v-if="auth.user" class="space-y-6">
            <header>
                <h1 class="text-2xl font-bold text-ink">Profilo</h1>
                <p class="text-sm text-muted">Gestisci i tuoi dati, il saldo del conto e le tue tessere.</p>
            </header>

            <!-- Card Dati Utente -->
            <div class="rounded-2xl border border-border bg-white p-5 flex items-center gap-4">
                <div
                    class="w-12 h-12 rounded-full bg-[#f2ecf8] text-primary font-bold text-base flex items-center justify-center shrink-0"
                    aria-hidden="true"
                >
                    {{ initials }}
                </div>
                <div class="min-w-0 flex-1">
                    <div class="flex flex-wrap items-center gap-2">
                        <h2 class="text-base font-bold text-ink truncate">
                            {{ auth.user.first_name }} {{ auth.user.last_name }}
                        </h2>
                        <span class="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#f2ecf8] text-primary">
                            {{ roleLabel }}
                        </span>
                    </div>
                    <p class="text-sm text-muted truncate mt-0.5">
                        {{ auth.user.university_email }}
                    </p>
                </div>
            </div>

            <!-- Riquadro CONTO attuale e Ricarica -->
            <div class="rounded-2xl border border-border bg-white p-5 space-y-4">
                <div class="flex items-start justify-between gap-3">
                    <div>
                        <p class="text-xs font-semibold uppercase tracking-wider text-muted">
                            Conto attuale
                        </p>
                        <p class="text-3xl font-extrabold text-primary mt-1 leading-none">
                            {{ formatPrice(Number(auth.user.account_balance || 0)) }}
                        </p>
                        <p class="text-xs text-muted mt-2">
                            {{ savedCardLabel }}
                        </p>
                    </div>

                    <button
                        type="button"
                        @click="toggleRecharge"
                        class="px-4 py-2 rounded-xl bg-primary hover:bg-[#462d61] text-white text-sm font-semibold transition shrink-0"
                    >
                        {{ showRecharge ? 'Chiudi' : 'Ricarica' }}
                    </button>
                </div>

                <p
                    v-if="rechargeMessage"
                    class="text-xs font-semibold text-[#2e7d5b] bg-[#e6f4ee] px-3 py-2 rounded-lg"
                >
                    {{ rechargeMessage }}
                </p>

                <!-- Pannello Ricarica -->
                <form
                    v-if="showRecharge"
                    @submit.prevent="confirmRecharge"
                    class="pt-4 border-t border-border space-y-3"
                >
                    <p class="text-xs font-semibold text-ink">Scegli l'importo da ricaricare</p>

                    <div class="grid grid-cols-4 gap-2">
                        <button
                            v-for="val in quickAmounts"
                            :key="val"
                            type="button"
                            @click="rechargeAmount = val"
                            :class="[
                                'py-2 rounded-xl text-sm border transition',
                                Number(rechargeAmount) === val
                                    ? 'bg-[#f2ecf8] text-primary border-primary font-semibold'
                                    : 'bg-white text-muted border-border hover:bg-surface'
                            ]"
                        >
                            +{{ val }}€
                        </button>
                    </div>

                    <p v-if="rechargeError" role="alert" class="text-xs font-semibold text-danger">
                        {{ rechargeError }}
                    </p>

                    <button
                        type="submit"
                        :disabled="submitting"
                        class="w-full py-2.5 px-4 rounded-xl bg-primary hover:bg-[#462d61] disabled:opacity-50 text-white text-sm font-semibold transition"
                    >
                        {{ submitting ? 'Ricarica in corso...' : 'Conferma ricarica di ' + formatPrice(Number(rechargeAmount || 0)) }}
                    </button>
                </form>
            </div>

            <!-- Riquadro Aspetto (Tema Chiaro / Scuro) -->
            <div class="rounded-2xl border border-border bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <p class="text-sm font-bold text-ink">Tema dell'app</p>
                    <p class="text-xs text-muted mt-0.5">
                        Scegli tra modalità chiara e scura.
                    </p>
                </div>

                <div class="inline-flex rounded-xl border border-border bg-surface p-1 gap-1 self-start sm:self-auto">
                    <button
                        type="button"
                        @click="setTheme('light')"
                        :aria-pressed="theme === 'light'"
                        :class="[
                            'px-3.5 py-1.5 rounded-lg text-xs font-semibold transition',
                            theme === 'light'
                                ? 'bg-primary text-white'
                                : 'text-muted hover:text-ink'
                        ]"
                    >
                        Chiaro
                    </button>
                    <button
                        type="button"
                        @click="setTheme('dark')"
                        :aria-pressed="theme === 'dark'"
                        :class="[
                            'px-3.5 py-1.5 rounded-lg text-xs font-semibold transition',
                            theme === 'dark'
                                ? 'bg-primary text-white'
                                : 'text-muted hover:text-ink'
                        ]"
                    >
                        Scuro
                    </button>
                </div>
            </div>

            <!-- Sezione Tessere -->
            <div class="pt-2">
                <user-cards></user-cards>
            </div>
        </section>
    `
};