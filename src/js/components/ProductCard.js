import { formatPrice } from '../utils.js';
import QuantitySelector from './QuantitySelector.js';

export default {
    components: { QuantitySelector },

    props: {
        product: { type: Object, required: true },
        qty: { type: Number, required: true }
    },

    emits: ['add', 'remove'],

    data() {
        return {
            imageBroken: false
        };
    },

    methods: {
        formatPrice
    },

    template: /*html*/`
        <article class="bg-white border border-[#e5e0ec] rounded-2xl p-3.5 shadow-sm flex flex-col justify-between">
            <div>
                <div class="relative aspect-[4/3] w-full rounded-xl bg-gray-200 overflow-hidden flex items-center justify-center mb-3">
                    <div class="absolute top-2 left-2 flex gap-1 z-10">
                        <span v-if="Number(product.is_novita) === 1" class="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-[#2e7d5b] text-white">
                            Novità
                        </span>
                        <span v-if="product.discount_percentage > 0" class="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-[#b84a39] text-white">
                            Sconto -{{ product.discount_percentage }}%
                        </span>
                    </div>

                    <img
                        v-if="product.percorso_immagine && !imageBroken"
                        :src="product.percorso_immagine"
                        :alt="product.nome"
                        @error="imageBroken = true"
                        class="w-full h-full object-cover"
                    />
                    <span v-else class="text-xs font-medium text-gray-400">Immagine</span>
                </div>

                <h2 class="font-bold text-sm text-[#1c1921] leading-snug">
                    {{ product.nome }}
                </h2>

                <div class="flex items-baseline gap-1.5 mt-1">
                    <span class="text-sm font-bold text-[#5b3e7a]">
                        {{ formatPrice(product.final_price) }}
                    </span>
                    <span v-if="product.discount_percentage > 0" class="text-xs text-[#9b95a6] line-through">
                        {{ formatPrice(product.prezzo_base) }}
                    </span>
                </div>
            </div>

            <QuantitySelector
                :qty="qty"
                :item-name="product.nome"
                @add="$emit('add')"
                @remove="$emit('remove')"
            />
        </article>
    `
};