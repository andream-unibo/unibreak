import { formatPrice } from '../utils.js';

export default {
    props: {
        order: { type: Object, required: true },
        isLoggedIn: { type: Boolean, default: false }
    },

    data() {
        return {
            showReceipt: false
        };
    },

    methods: {
        formatPrice,
    },

    template: `
        <div class="border border-[#e5e0ec] rounded-2xl p-5 bg-white space-y-4">
            <div class="space-y-1.5">
                <h1 class="text-lg font-bold text-[#1c1921] flex items-center gap-2">
                    <span class="text-[#5b3e7a]" aria-hidden="true">✓</span>
                    Ordine confermato
                </h1>
                <p class="text-sm font-bold text-[#1c1921]">
                    {{ order.metodoPagamento === 'carta' ? 'Pagamento riuscito' : 'Da pagare al bancone' }}
                    · {{ formatPrice(order.total) }}
                </p>
                <p class="text-sm text-[#6e6878]">
                    <span v-if="order.ritiro === 'bancone'">
                        Ti avvisiamo quando puoi ritirare al bancone ({{ order.daAsporto ? 'da portare via' : 'da mangiare qui' }}).
                    </span>
                    <span v-else>
                        Porteremo l'ordine al tavolo {{ order.numTavolo }}.
                    </span>
                </p>
            </div>

            <button
                type="button"
                @click="showReceipt = !showReceipt"
                class="w-full py-2.5 px-4 rounded-xl border border-[#e5e0ec] bg-white hover:bg-[#f2ecf8] text-sm font-semibold text-[#1c1921] transition"
            >
                {{ showReceipt ? 'Nascondi scontrino' : 'Visualizza scontrino' }}
            </button>

            <div v-if="showReceipt" class="rounded-xl bg-[#f8f7fa] border border-[#e5e0ec] p-3.5 text-sm space-y-2">
                <div class="flex justify-between text-xs text-[#6e6878]">
                    <span>Ordine #{{ order.id }}</span>
                    <span>Ritiro previsto: {{ order.ora }}</span>
                </div>
                <ul class="space-y-1 pt-1 border-t border-[#e5e0ec]">
                    <li v-for="(item, idx) in order.items" :key="idx" class="flex justify-between">
                        <span>{{ item.qta }} × {{ item.nome }}</span>
                        <span class="font-semibold">{{ formatPrice(item.subtotale) }}</span>
                    </li>
                </ul>
                <div class="flex justify-between pt-2 border-t border-[#e5e0ec] font-bold">
                    <span>Totale</span>
                    <span class="text-[#5b3e7a]">{{ formatPrice(order.total) }}</span>
                </div>
            </div>

            <div v-if="!isLoggedIn" class="pt-3 border-t border-[#e5e0ec] space-y-2.5">
                <p class="text-xs text-[#6e6878]">
                    Vuoi ritrovare i tuoi scontrini? Puoi salvarli creando un account.
                </p>
                <router-link
                    to="/login"
                    class="block w-full text-center py-2.5 px-4 rounded-xl border border-[#e5e0ec] bg-white hover:bg-[#f2ecf8] text-sm font-semibold text-[#1c1921] transition"
                >
                    Crea account
                </router-link>
            </div>

            <router-link
                to="/menu"
                class="block w-full text-center text-xs font-semibold text-[#5b3e7a] hover:underline pt-1"
            >
                ← Torna al menù
            </router-link>
        </div>
    `
};