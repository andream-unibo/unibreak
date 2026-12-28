import { auth } from '../auth.js';
import { formatPrice } from '../utils.js';
import OrderStatusBadge from '../components/OrderStatusBadge.js';

export default {
    components: { OrderStatusBadge },

    data() {
        return {
            auth,
            orders: [],
            lastGuestOrder: null,
            loading: true,
            error: null
        };
    },

    created() {
        if (!this.auth.utente) {
            const saved = sessionStorage.getItem('lastGuestOrder');
            if (saved) {
                try {
                    this.lastGuestOrder = JSON.parse(saved);
                } catch {
                    this.lastGuestOrder = null;
                }
            }
        }
    },

    computed: {
        activeOrders() {
            return this.orders.filter(o =>
                o.stato === 'in preparazione' || o.stato === 'pronto'
            );
        },

        completedOrders() {
            return this.orders.filter(o => o.stato === 'completato');
        },

        totalSpentLast4Weeks() {
            const fourWeeksAgo = Date.now() - 28 * 24 * 60 * 60 * 1000;
            return this.orders
                .filter(o => new Date(o.data_ora_ordine).getTime() >= fourWeeksAgo)
                .reduce((sum, o) => sum + Number(o.prezzo_totale), 0);
        }
    },

    methods: {
        saveRedirect() {
            sessionStorage.setItem('redirectAfterLogin', '/my-orders');
        },
        formatPrice,

        formatDate(dateStr) {
            if (!dateStr) return '';
            const d = new Date(dateStr.replace(' ', 'T'));
            return d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
        },

        formatItemsSummary(order) {
            const parts = [
                ...(order.products || []).map(p => p.nome),
                ...(order.menus || []).map(m => m.nome)
            ];
            return parts.join(', ');
        }
    },

    async mounted() {
        const userId = this.auth.utente?.id_utente;
        if (!userId) {
            this.loading = false;
            return;
        }

        try {
            const res = await fetch(`/api/orders?user_id=${userId}`);
            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Errore nel caricamento degli ordini');
            }

            this.orders = Array.isArray(data) ? data : [];
        } catch (err) {
            this.error = err.message || 'Impossibile caricare gli ordini';
        } finally {
            this.loading = false;
        }
    },

    template:  /*html*/ `
        <section class="space-y-6">
            <header>
                <h1 class="text-2xl font-bold text-ink">Ordini</h1>
                <p class="text-sm text-muted">Segui gli ordini attivi e consulta lo storico.</p>
            </header>

            <!-- Utente non loggato -->
            <div v-if="!auth.utente" class="space-y-4">
                <div v-if="lastGuestOrder" class="border border-border rounded-2xl p-5 bg-white space-y-3">
                    <div class="flex items-center justify-between">
                        <h2 class="text-base font-bold text-ink">Ultimo ordine (Ospite)</h2>
                        <span class="text-xs font-semibold px-2.5 py-1 rounded-lg bg-[#f2ecf8] text-primary">
                            Ordine #{{ lastGuestOrder.id }}
                        </span>
                    </div>
                    <p class="text-xs text-muted">
                        Ritiro alle {{ lastGuestOrder.ora }} · {{ lastGuestOrder.metodoPagamento }}
                    </p>
                    <ul v-if="lastGuestOrder.items && lastGuestOrder.items.length" class="space-y-1 pt-2 border-t border-border text-sm">
                        <li v-for="(item, idx) in lastGuestOrder.items" :key="idx" class="flex justify-between">
                            <span>{{ item.nome }} x{{ item.qta }}</span>
                            <span>{{ formatPrice(item.subtotale) }}</span>
                        </li>
                    </ul>
                    <div class="flex justify-between pt-2 border-t border-border font-bold text-sm">
                        <span>Totale</span>
                        <span class="text-primary">{{ formatPrice(lastGuestOrder.total) }}</span>
                    </div>
                </div>

                <div class="border border-border rounded-2xl p-6 text-center space-y-3 bg-white">
                    <p class="text-sm text-muted">
                        Accedi al tuo account per vedere gli ordini in corso e il tuo storico.
                    </p>
                    <router-link
                        to="/login"
                        @click="saveRedirect"
                        class="inline-block bg-primary hover:bg-[#462d61] text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition"
                    >
                        Accedi
                    </router-link>
                </div>
            </div>

            <p v-else-if="loading" class="text-sm text-muted">Caricamento ordini...</p>
            <p v-else-if="error" role="alert" class="text-sm font-semibold text-danger">{{ error }}</p>

            <template v-else>
                <!-- Ordini in esecuzione -->
                <div class="space-y-2.5">
                    <h2 class="text-base font-bold text-ink">Ordini in esecuzione</h2>

                    <p v-if="activeOrders.length === 0" class="text-sm text-muted border border-border rounded-xl p-4 bg-white">
                        Nessun ordine attivo al momento.
                    </p>

                    <article
                        v-for="order in activeOrders"
                        :key="order.id_ordine"
                        class="border border-border rounded-xl p-4 bg-white flex items-center justify-between gap-3"
                    >
                        <div class="min-w-0">
                            <p class="font-bold text-sm text-ink">
                                Ordine #{{ String(order.id_ordine).padStart(3, '0') }}
                            </p>
                            <p class="text-xs text-muted truncate mt-0.5">
                                {{ formatItemsSummary(order) }}
                            </p>
                            <p class="text-xs text-muted mt-1">
                                Ritiro: <strong>{{ order.ora_ritiro }}</strong>
                                · {{ formatPrice(order.prezzo_totale) }}
                            </p>
                        </div>

                        <OrderStatusBadge :stato="order.stato" />
                    </article>
                </div>

                <!-- Storico ordini -->
                <div class="space-y-3">
                    <h2 class="text-base font-bold text-ink">Storico ordini</h2>

                    <div class="border border-border rounded-2xl p-4 bg-white">
                        <div class="flex items-center justify-between mb-1">
                            <span class="text-sm font-bold text-ink">Totale speso</span>
                            <span class="text-xs font-medium px-2.5 py-1 rounded-lg bg-[#f2ecf8] text-primary">
                                Ultime 4 settimane
                            </span>
                        </div>
                        <p class="text-2xl font-extrabold text-ink">
                            {{ formatPrice(totalSpentLast4Weeks) }}
                        </p>
                    </div>

                    <div class="border border-border rounded-2xl bg-white overflow-hidden">
                        <h3 class="text-sm font-bold text-ink px-4 pt-4 pb-2">
                            Ultimi ordini completati
                        </h3>

                        <p v-if="completedOrders.length === 0" class="px-4 pb-4 text-sm text-muted">
                            Nessun ordine completato finora.
                        </p>

                        <ul v-else class="divide-y divide-border">
                            <li
                                v-for="order in completedOrders"
                                :key="order.id_ordine"
                                class="px-4 py-3 flex items-center justify-between gap-3"
                            >
                                <div class="min-w-0">
                                    <p class="font-bold text-sm text-ink">
                                        Ordine #{{ String(order.id_ordine).padStart(3, '0') }}
                                    </p>
                                    <p class="text-xs text-muted truncate">
                                        {{ formatDate(order.data_ora_ordine) }} · {{ formatItemsSummary(order) }}
                                    </p>
                                </div>
                                <span class="text-sm font-bold text-ink shrink-0">
                                    {{ formatPrice(order.prezzo_totale) }}
                                </span>
                            </li>
                        </ul>
                    </div>
                </div>
            </template>
        </section>
    `
};