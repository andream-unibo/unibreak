import { formatPrice } from '../utils.js';
import ProductQuantityEditor from './ProductQuantityEditor.js';
import ProductDiscountForm from './ProductDiscountForm.js';

export default {
    components: {
        ProductQuantityEditor,
        ProductDiscountForm
    },

    props: {
        product: { type: Object, required: true }
    },

    emits: ['error'],

    data() {
        return {
            mostraFormSconto: false
        };
    },

    methods: {
        formatPrice,
        calcolaPrezzoScontato(prezzo, percentuale) {
            const p = Number(prezzo);
            const perc = Number(percentuale);
            return p - (p * perc / 100);
        }
    },

    template: /* html */ `
        <li
            class="bg-white border border-border rounded-2xl p-4 transition hover:border-[#cbbbe0] hover:shadow-[0_4px_12px_rgba(76,53,117,0.06)]"
        >
            <div class="flex flex-col sm:flex-row sm:items-stretch gap-4">
                <!-- Immagine grande a sinistra -->
                <div class="w-32 h-32 sm:w-40 sm:h-40 shrink-0 rounded-xl overflow-hidden bg-surface border border-border">
                    <img
                        v-if="product.image"
                        :src="product.image.startsWith('/') ? product.image : '/' + product.image"
                        :alt="product.name"
                        class="w-full h-full object-cover"
                    />
                    <div v-else class="w-full h-full flex items-center justify-center text-xs text-muted">
                        No img
                    </div>
                </div>

                <!-- Nome prodotto + categorie + quantità -->
                <div class="flex-1 min-w-0 flex flex-col justify-between gap-3">
                    <div class="space-y-2">
                        <h3 class="text-lg sm:text-xl font-bold text-ink leading-tight truncate">
                            {{ product.name }}
                        </h3>

                        <div class="flex flex-wrap items-center gap-1.5">
                            <span
                                v-for="cat in product.categories"
                                :key="cat"
                                class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-800"
                            >
                                {{ cat }}
                            </span>
                            <span
                                v-if="!product.categories.length"
                                class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-surface text-muted"
                            >
                                Nessuna categoria
                            </span>
                        </div>
                    </div>

                    <!-- Controlli quantità -->
                    <ProductQuantityEditor
                        :product="product"
                        @error="$emit('error', $event)"
                    />
                </div>

                <!-- Prezzo + gestione sconto (tutto a destra) -->
                <div class="flex flex-col items-end justify-center gap-2 shrink-0 sm:ml-auto">
                    <ProductDiscountForm
                        :product="product"
                        :show-form="mostraFormSconto"
                        @saved="mostraFormSconto = false"
                        @cancel="mostraFormSconto = false"
                    />

                    <button
                        v-if="product.percentage === null && !mostraFormSconto"
                        type="button"
                        @click="mostraFormSconto = true"
                        class="px-3 py-1.5 rounded-lg bg-primary hover:bg-[#462d61] text-white text-xs font-semibold transition cursor-pointer shrink-0"
                    >
                        Sconta
                    </button>
                </div>
            </div>
        </li>
    `
};
