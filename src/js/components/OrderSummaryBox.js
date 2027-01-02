import { formatPrice } from '../utils.js';

export default {
    props: {
        products: {
            type: Array,
            default: () => []
        },
        menus: {
            type: Array,
            default: () => []
        },
        total: {
            type: Number,
            required: true
        },
        isEventMode: {
            type: Boolean,
            default: false
        }
    },

    methods: {
        formatPrice
    },

    template: /*html*/ `
        <div class="border border-border rounded-2xl p-4 bg-white">
            <h2 class="text-sm font-bold text-ink mb-3">Il tuo ordine</h2>

            <ul class="space-y-2 text-sm text-muted">
                <li v-for="p in products" :key="'p-' + p.product_id" class="flex justify-between">
                    <span>{{ p.qty }} × {{ p.name }}</span>
                    <span class="font-semibold text-ink">{{ formatPrice(p.price * p.qty) }}</span>
                </li>
                <li v-for="m in menus" :key="'m-' + m.menu_id" class="flex justify-between">
                    <span>{{ m.qty }} × {{ m.name }}</span>
                    <span class="font-semibold text-ink">{{ formatPrice(m.price * m.qty) }}</span>
                </li>
            </ul>

            <div class="flex justify-between items-center mt-3 pt-3 border-t border-border text-sm font-bold text-ink">
                <span v-if="isEventMode">Totale (addebitato al creatore evento)</span>
                <span v-else>Totale da pagare</span>
                <span>{{ formatPrice(total) }}</span>
            </div>
        </div>
    `
};