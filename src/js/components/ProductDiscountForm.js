import { createDiscount } from '../data.js';
import { formatPrice } from '../utils.js';

export default {
    props: {
        product: { type: Object, required: true }
    },

    emits: ['saved', 'cancel'],

    data() {
        const oggi = new Date().toISOString().split('T')[0];
        return {
            nuovoSconto: {
                percentuale: 10,
                data_inizio: oggi,
                data_fine: oggi
            }
        };
    },

    methods: {
        formatPrice,
        calcolaPrezzoScontato(prezzo, percentuale) {
            const p = Number(prezzo);
            const perc = Number(percentuale);
            return p - (p * perc / 100);
        },
        async salvaSconto() {
            try {
                await createDiscount({
                    product_id: this.product.id,
                    percentage: this.nuovoSconto.percentuale,
                    start_date: this.nuovoSconto.data_inizio,
                    end_date: this.nuovoSconto.data_fine
                });
                this.$emit('saved');
            } catch (e) {
                alert('Errore durante il salvataggio dello sconto: ' + e.message);
            }
        }
    },

    template: /* html */ `
        <form
            @submit.prevent="salvaSconto"
            class="mt-4 pt-3 border-t border-border flex flex-wrap items-end gap-3"
        >
            <div>
                <label class="block text-xs font-semibold text-ink mb-1">Percentuale (%)</label>
                <input
                    type="number"
                    min="1"
                    max="100"
                    step="0.01"
                    v-model.number="nuovoSconto.percentuale"
                    required
                    class="w-24 px-3 py-1.5 text-sm rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-primary"
                />
            </div>
            <div>
                <label class="block text-xs font-semibold text-ink mb-1">Inizio</label>
                <input
                    type="date"
                    v-model="nuovoSconto.data_inizio"
                    required
                    class="px-3 py-1.5 text-sm rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-primary"
                />
            </div>
            <div>
                <label class="block text-xs font-semibold text-ink mb-1">Fine</label>
                <input
                    type="date"
                    v-model="nuovoSconto.data_fine"
                    :min="nuovoSconto.data_inizio"
                    required
                    class="px-3 py-1.5 text-sm rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-primary"
                />
            </div>
            <span v-if="nuovoSconto.percentuale > 0" class="text-xs text-muted pb-2">
                Anteprima: <strong class="text-ink">{{ formatPrice(calcolaPrezzoScontato(product.price, nuovoSconto.percentuale)) }}</strong>
            </span>
            <div class="flex gap-2 ml-auto">
                <button
                    type="submit"
                    class="bg-primary hover:bg-[#462d61] text-white text-xs font-semibold px-3.5 py-2 rounded-lg transition"
                >
                    Salva sconto
                </button>
                <button
                    type="button"
                    @click="$emit('cancel')"
                    class="bg-white hover:bg-surface text-muted border border-border text-xs font-semibold px-3.5 py-2 rounded-lg transition"
                >
                    Annulla
                </button>
            </div>
        </form>
    `
};
