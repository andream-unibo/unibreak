import { formatPrice } from '../utils.js';
import CardFields from './CardFields.js';

export default {
    components: { CardFields },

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
                    class="text-xs font-semibold text-primary hover:underline"
                >
                    ← Torna al riepilogo
                </button>
                <h1 class="text-2xl font-bold text-ink">Pagamento con carta</h1>
                <p class="text-sm text-muted">Inserisci i dati della carta per completare l'ordine.</p>
            </header>

            <div class="border border-border rounded-2xl p-4 bg-surface flex justify-between items-center text-sm font-bold text-ink">
                <span>Importo da pagare</span>
                <span class="text-base text-primary">{{ formatPrice(total) }}</span>
            </div>

            <div class="border border-border rounded-2xl p-4 bg-white">
                <CardFields
                    show-holder
                    v-model:holder="card.holder"
                    v-model:number="card.number"
                    v-model:expiry="card.expiry"
                    v-model:cvv="card.cvv"
                />
            </div>

            <p v-if="errorMessage" role="alert" class="text-sm font-semibold text-danger">{{ errorMessage }}</p>

            <div class="space-y-2">
                <button
                    type="submit"
                    :disabled="submitting"
                    class="w-full bg-primary hover:bg-[#462d61] disabled:opacity-50 text-white text-sm font-semibold py-3 rounded-xl transition"
                >
                    {{ submitting ? 'Elaborazione pagamento...' : 'Conferma pagamento · ' + formatPrice(total) }}
                </button>
                <p class="text-xs text-muted text-center">
                    Pagamento simulato: non verrà addebitato alcun importo reale.
                </p>
            </div>
        </form>
    `
};