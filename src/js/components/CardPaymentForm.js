import { formatPrice } from '../utils.js';

export default {
    props: {
        total: { type: Number, required: true },
        submitting: { type: Boolean, default: false },
        serverError: { type: String, default: null }
    },

    emits: ['back', 'confirm'],

    data() {
        return {
            card: {
                holder: '',
                number: '',
                expiry: '',
                cvv: ''
            },
            localError: null
        };
    },

    computed: {
        errorMessage() {
            return this.localError || this.serverError;
        }
    },

    methods: {
        formatPrice,

        formatCardNumber() {
            const digits = this.card.number.replace(/\D/g, '').slice(0, 16);
            this.card.number = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
        },

        formatCardExpiry() {
            const digits = this.card.expiry.replace(/\D/g, '').slice(0, 4);
            this.card.expiry = digits.length > 2
                ? `${digits.slice(0, 2)}/${digits.slice(2)}`
                : digits;
        },

        handleSubmit() {
            this.localError = null;

            const digits = this.card.number.replace(/\D/g, '');
            const cvvDigits = this.card.cvv.replace(/\D/g, '');

            if (!this.card.holder.trim()) {
                this.localError = 'Inserisci il nome dell\'intestatario della carta.';
                return;
            }
            if (digits.length < 16) {
                this.localError = 'Inserisci un numero di carta valido (16 cifre).';
                return;
            }
            if (!/^\d{2}\/\d{2}$/.test(this.card.expiry)) {
                this.localError = 'Inserisci la scadenza nel formato MM/AA.';
                return;
            }
            if (cvvDigits.length < 3) {
                this.localError = 'Inserisci un codice CVV valido (3 cifre).';
                return;
            }

            this.$emit('confirm', this.card.holder.trim());
        }
    },

    template: /*html*/`
        <form @submit.prevent="handleSubmit" class="space-y-5">
            <header class="space-y-1">
                <button
                    type="button"
                    @click="$emit('back')"
                    class="text-xs font-semibold text-[#5b3e7a] hover:underline"
                >
                    ← Torna al riepilogo
                </button>
                <h1 class="text-2xl font-bold text-[#1c1921]">Pagamento con carta</h1>
                <p class="text-sm text-[#6e6878]">Inserisci i dati della carta per completare l'ordine.</p>
            </header>

            <div class="border border-[#e5e0ec] rounded-2xl p-4 bg-[#f8f7fa] flex justify-between items-center text-sm font-bold text-[#1c1921]">
                <span>Importo da pagare</span>
                <span class="text-base text-[#5b3e7a]">{{ formatPrice(total) }}</span>
            </div>

            <div class="border border-[#e5e0ec] rounded-2xl p-4 bg-white space-y-4">
                <div>
                    <label for="card-holder" class="block text-xs font-semibold text-[#1c1921] mb-1">
                        Intestatario della carta
                    </label>
                    <input
                        id="card-holder"
                        v-model="card.holder"
                        type="text"
                        autocomplete="cc-name"
                        placeholder="Es. Mario Rossi"
                        class="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5e0ec] focus:outline-none focus:ring-2 focus:ring-[#5b3e7a]"
                    />
                </div>

                <div>
                    <label for="card-number" class="block text-xs font-semibold text-[#1c1921] mb-1">
                        Numero carta
                    </label>
                    <input
                        id="card-number"
                        v-model="card.number"
                        @input="formatCardNumber"
                        type="text"
                        inputmode="numeric"
                        autocomplete="cc-number"
                        maxlength="19"
                        placeholder="0000 0000 0000 0000"
                        class="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5e0ec] tracking-wider focus:outline-none focus:ring-2 focus:ring-[#5b3e7a]"
                    />
                </div>

                <div class="grid grid-cols-2 gap-3">
                    <div>
                        <label for="card-expiry" class="block text-xs font-semibold text-[#1c1921] mb-1">
                            Scadenza
                        </label>
                        <input
                            id="card-expiry"
                            v-model="card.expiry"
                            @input="formatCardExpiry"
                            type="text"
                            inputmode="numeric"
                            autocomplete="cc-exp"
                            maxlength="5"
                            placeholder="MM/AA"
                            class="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5e0ec] focus:outline-none focus:ring-2 focus:ring-[#5b3e7a]"
                        />
                    </div>

                    <div>
                        <label for="card-cvv" class="block text-xs font-semibold text-[#1c1921] mb-1">
                            CVV
                        </label>
                        <input
                            id="card-cvv"
                            v-model="card.cvv"
                            type="password"
                            inputmode="numeric"
                            autocomplete="cc-csc"
                            maxlength="3"
                            placeholder="123"
                            class="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5e0ec] focus:outline-none focus:ring-2 focus:ring-[#5b3e7a]"
                        />
                    </div>
                </div>
            </div>

            <p v-if="errorMessage" role="alert" class="text-sm font-semibold text-[#b84a39]">{{ errorMessage }}</p>

            <div class="space-y-2">
                <button
                    type="submit"
                    :disabled="submitting"
                    class="w-full bg-[#5b3e7a] hover:bg-[#462d61] disabled:opacity-50 text-white text-sm font-semibold py-3 rounded-xl transition"
                >
                    {{ submitting ? 'Elaborazione pagamento...' : 'Conferma pagamento · ' + formatPrice(total) }}
                </button>
                <p class="text-xs text-[#6e6878] text-center">
                    Pagamento simulato: non verrà addebitato alcun importo reale.
                </p>
            </div>
        </form>
    `
};