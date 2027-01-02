import { auth } from '../auth.js';
import { formatPrice } from '../utils.js';

export const ProfileBalance = {
    data() {
        return {
            auth,
            showRecharge: false,
            rechargeAmount: 10,
            quickAmounts: [5, 10, 20, 50],
            submitting: false,
            rechargeMessage: '',
            rechargeError: ''
        };
    },

    computed: {
        savedCardLabel() {
            const last4 =
                this.auth.user?.card_last4 ||
                localStorage.getItem(`saved_card_${this.auth.user?.user_id}`);
            return last4 ? `Carta salvata •••• ${last4}` : 'Carta registrata sul profilo';
        }
    },

    methods: {
        formatPrice,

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
                const res = await fetch('/api/me/recharge', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ amount })
                });
                const data = await res.json();

                if (!res.ok) {
                    throw new Error(data.error || 'Errore durante la ricarica.');
                }

                this.auth.user.account_balance = Number(data.account_balance);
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
        <div class="rounded-2xl border border-border bg-white p-5 space-y-4">
            <div class="flex items-start justify-between gap-3">
                <div>
                    <p class="text-xs font-semibold uppercase tracking-wider text-muted">
                        Conto attuale
                    </p>
                    <p class="text-3xl font-extrabold text-primary mt-1 leading-none">
                        {{ formatPrice(Number(auth.user?.account_balance || 0)) }}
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
    `
};