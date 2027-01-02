import { formatPrice } from '../utils.js';

export default {
    props: {
        order: {
            type: Object,
            required: true
        }
    },

    methods: {
        formatPrice,

        formatTime(timeStr) {
            if (!timeStr) return '';
            return String(timeStr).slice(0, 5);
        }
    },

    template: /*html*/ `
        <div class="border border-border rounded-2xl p-5 bg-white space-y-3">
            <div class="flex items-center justify-between gap-2">
                <h2 class="text-base font-bold text-ink">Ultimo ordine (Ospite)</h2>
                <span class="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#f2ecf8] text-primary shrink-0">
                    Ordine #{{ order.id }}
                </span>
            </div>
            <p class="text-xs text-muted">
                Ritiro alle {{ formatTime(order.ora) }} · {{ order.metodoPagamento }}
            </p>
            <ul v-if="order.items && order.items.length" class="space-y-1 pt-2 border-t border-border text-sm">
                <li v-for="(item, idx) in order.items" :key="idx" class="flex justify-between">
                    <span>{{ item.qty }}× {{ item.name }}</span>
                    <span class="font-semibold text-ink">{{ formatPrice(item.subtotale) }}</span>
                </li>
            </ul>
            <div class="flex justify-between pt-2 border-t border-border font-bold text-sm">
                <span>Totale</span>
                <span class="text-primary">{{ formatPrice(order.total) }}</span>
            </div>
        </div>
    `
};