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
            <div class="flex flex-col sm:flex-row sm:items-center gap-4">
                <!-- Immagine grande a sinistra -->
                <div class="w-24 h-24 sm:w-28 sm:h-28 shrink-0 rounded-xl overflow-hidden bg-surface border border-border">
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

                <!-- Nome prodotto + categorie e sconto -->
                <div class="flex-1 min-w-0 space-y-2">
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

                        <span
                            v-if="product.percentage !== null"
                            class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700"
                        >
                            -{{ product.percentage }}% ({{ product.startDate }} - {{ product.endDate }})
                        </span>
                        <button
                            v-else
                            type="button"
                            @click="mostraFormSconto = true"
                            class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 transition cursor-pointer"
                        >
                            Sconta
                        </button>
                    </div>
                </div>

                <!-- Blocco prezzo -->
                <div class="flex flex-row sm:flex-col items-baseline sm:items-end justify-start sm:justify-center gap-2 sm:gap-0.5 shrink-0 sm:mr-3">
                    <template v-if="product.percentage !== null">
                        <span class="text-base font-semibold text-muted line-through">
                            {{ formatPrice(product.price) }}
                        </span>
                        <span class="text-sm font-bold text-ink">
                            {{ formatPrice(calcolaPrezzoScontato(product.price, product.percentage)) }}
                        </span>
                    </template>
                    <template v-else>
                        <span class="text-base font-bold text-ink">
                            {{ formatPrice(product.price) }}
                        </span>
                    </template>
                </div>

                <!-- Controlli quantità -->
                <ProductQuantityEditor
                    :product="product"
                    @error="$emit('error', $event)"
                />
            </div>

            <!-- Form inline per aggiungere lo sconto al singolo prodotto -->
            <ProductDiscountForm
                v-if="mostraFormSconto"
                :product="product"
                @saved="mostraFormSconto = false"
                @cancel="mostraFormSconto = false"
            />
        </li>
    `
};
