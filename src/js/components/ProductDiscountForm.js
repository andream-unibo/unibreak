import { createDiscount } from '../data.js';
import { formatPrice } from '../utils.js';

export default {
    props: {
        product: { type: Object, required: true },
        showForm: { type: Boolean, default: false }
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
        formatShortDate(dateStr) {
            if (!dateStr) return '';
            const parts = String(dateStr).split('-');
            if (parts.length === 3) {
                return `${parts[1]}-${parts[2]}`;
            }
            return dateStr;
        },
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
        <div class="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0">
            <!-- Blocco prezzo -->
            <div v-if="!showForm" class="flex flex-col items-end justify-center gap-0.5 shrink-0">
                <template v-if="product.percentage !== null">
                    <div class="flex items-center gap-1.5">
                        <span class="text-xl font-semibold text-muted line-through">
                            {{ formatPrice(product.price) }}
                        </span>
                        <span class="text-xl text-muted" aria-hidden="true">→</span>
                        <span class="text-xl font-bold text-ink">
                            {{ formatPrice(calcolaPrezzoScontato(product.price, product.percentage)) }}
                        </span>
                    </div>
                    <span class="text-xs font-semibold text-red-700">
                        -{{ product.percentage }}% dal {{ formatShortDate(product.startDate) }} al {{ formatShortDate(product.endDate) }}
                    </span>
                </template>
                <template v-else>
                    <span class="text-xl font-bold text-ink">
                        {{ formatPrice(product.price) }}
                    </span>
                </template>
            </div>

            <form
                v-else
                @submit.prevent="salvaSconto"
                class="flex flex-col gap-1.5 bg-surface border border-border rounded-xl p-2"
            >
                <div class="flex items-center justify-between gap-2">
                    <label class="text-[11px] font-semibold text-ink">Sconto (%)</label>
                    <input
                        type="number"
                        min="1"
                        max="100"
                        step="0.01"
                        v-model.number="nuovoSconto.percentuale"
                        required
                        class="w-20 px-2 py-0.5 text-xs rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                </div>
                <div class="flex items-center justify-between gap-2">
                    <label class="text-[11px] font-semibold text-ink">Inizio</label>
                    <input
                        type="date"
                        v-model="nuovoSconto.data_inizio"
                        required
                        class="px-2 py-0.5 text-xs rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                </div>
                <div class="flex items-center justify-between gap-2">
                    <label class="text-[11px] font-semibold text-ink">Fine</label>
                    <input
                        type="date"
                        v-model="nuovoSconto.data_fine"
                        :min="nuovoSconto.data_inizio"
                        required
                        class="px-2 py-0.5 text-xs rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                </div>
                <div class="flex items-center justify-between gap-2 pt-0.5">
                    <span v-if="nuovoSconto.percentuale > 0" class="text-[11px] text-muted whitespace-nowrap">
                        <strong class="text-ink">{{ formatPrice(calcolaPrezzoScontato(product.price, nuovoSconto.percentuale)) }}</strong>
                    </span>
                    <div class="flex gap-1.5 ml-auto">
                        <button
                            type="submit"
                            class="bg-primary hover:bg-[#462d61] text-white text-[11px] font-semibold px-2.5 py-1 rounded-lg transition"
                        >
                            Salva
                        </button>
                        <button
                            type="button"
                            @click="$emit('cancel')"
                            class="bg-white hover:bg-surface text-muted border border-border text-[11px] font-semibold px-2.5 py-1 rounded-lg transition"
                        >
                            Annulla
                        </button>
                    </div>
                </div>
            </form>
        </div>
    `
};
