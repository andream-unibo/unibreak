import { auth } from '../auth.js';
import { formatPrice } from '../utils.js';
import OrderStatusBadge from '../components/OrderStatusBadge.js';
import GuestOrderCard from '../components/GuestOrderCard.js';

export default {
    components: {
        OrderStatusBadge,
        GuestOrderCard
    },

    data() {
        return {
            auth,
            orders: [],
            lastGuestOrder: null,
            activeTab: 'active', // 'active' | 'history'
            loading: true,
            error: null
        };
    },

    created() {
        if (!this.auth.user) {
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
                o.status === 'preparing' || o.status === 'ready'
            );
        },

        completedOrders() {
            return this.orders.filter(o => o.status === 'delivered');
        },

        totalSpentLast4Weeks() {
            const fourWeeksAgo = Date.now() - 28 * 24 * 60 * 60 * 1000;
            return this.orders
                .filter(o => new Date(o.ordered_at).getTime() >= fourWeeksAgo)
                .reduce((sum, o) => sum + Number(o.total_price), 0);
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

        formatTime(timeStr) {
            if (!timeStr) return '';
            return String(timeStr).slice(0, 5);
        },

        formatItemsSummary(order) {
            const parts = [
                ...(order.products || []).map(p => `${p.qty || 1}× ${p.name}`),
                ...(order.menus || []).map(m => `${m.qty || 1}× ${m.name}`)
            ];
            return parts.join(', ');
        }
    },

    async mounted() {
        const userId = this.auth.user?.user_id;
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
            if (this.activeOrders.length === 0 && this.completedOrders.length > 0) {
                this.activeTab = 'history';
            }
        } catch (err) {
            this.error = err.message || 'Impossibile caricare gli ordini';
        } finally {
            this.loading = false;
        }
    },

    template: /*html*/ `
        <section class="space-y-6">
            <header class="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 class="text-2xl font-bold text-ink">Ordini</h1>
                    <p class="text-sm text-muted">Segui gli ordini attivi e consulta lo storico.</p>
                </div>

                <!-- Tab In corso / Storico -->
                <div
                    v-if="auth.user && !loading && !error"
                    class="inline-flex rounded-xl border border-border bg-surface p-1 gap-1"
                >
                    <button
                        type="button"
                        @click="activeTab = 'active'"
                        :aria-pressed="activeTab === 'active'"
                        :class="[
                            'px-3.5 py-1.5 rounded-lg text-xs font-semibold transition',
                            activeTab === 'active'
                                ? 'bg-primary text-white'
                                : 'text-muted hover:text-ink'
                        ]"
                    >
                        In corso ({{ activeOrders.length }})
                    </button>
                    <button
                        type="button"
                        @click="activeTab = 'history'"
                        :aria-pressed="activeTab === 'history'"
                        :class="[
                            'px-3.5 py-1.5 rounded-lg text-xs font-semibold transition',
                            activeTab === 'history'
                                ? 'bg-primary text-white'
                                : 'text-muted hover:text-ink'
                        ]"
                    >
                        Storico ({{ completedOrders.length }})
                    </button>
                </div>
            </header>

            <!-- Utente non loggato -->
            <div v-if="!auth.user" class="space-y-4">
                <GuestOrderCard v-if="lastGuestOrder" :order="lastGuestOrder" />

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
                <!-- TAB 1: ORDINI IN CORSO -->
                <div v-if="activeTab === 'active'" class="space-y-3">
                    <div
                        v-if="activeOrders.length === 0"
                        class="border border-dashed border-border rounded-2xl p-6 text-center bg-white space-y-2"
                    >
                        <p class="text-sm text-muted">Nessun ordine attivo al momento.</p>
                        <router-link
                            to="/"
                            class="inline-block text-xs font-semibold text-primary hover:underline"
                        >
                            Vai al menù →
                        </router-link>
                    </div>

                    <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <article
                            v-for="order in activeOrders"
                            :key="order.order_id"
                            class="border border-border rounded-2xl p-4 bg-white flex flex-col justify-between gap-3"
                        >
                            <div class="flex items-start justify-between gap-2">
                                <div>
                                    <p class="font-bold text-sm text-ink">
                                        Ordine #{{ String(order.order_id).padStart(3, '0') }}
                                    </p>
                                    <p class="text-[11px] text-muted mt-0.5">
                                        {{ formatDate(order.ordered_at) }} · {{ order.table_number ? 'Tavolo ' + order.table_number : 'Al bancone' }}
                                    </p>
                                </div>
                                <OrderStatusBadge :stato="order.status" />
                            </div>

                            <p class="text-xs text-muted line-clamp-2">
                                {{ formatItemsSummary(order) }}
                            </p>

                            <div class="flex items-center justify-between pt-2.5 border-t border-border text-xs">
                                <span class="text-muted">
                                    Ritiro <strong class="text-ink">{{ formatTime(order.pickup_time) }}</strong>
                                </span>
                                <span class="text-sm font-extrabold text-primary">
                                    {{ formatPrice(order.total_price) }}
                                </span>
                            </div>
                        </article>
                    </div>
                </div>

                <!-- TAB 2: STORICO ORDINI -->
                <div v-else class="space-y-4">
                    <div class="border border-border rounded-2xl p-5 bg-white flex items-center justify-between gap-3">
                        <div>
                            <p class="text-xs font-semibold uppercase tracking-wider text-muted">
                                Totale speso
                            </p>
                            <p class="text-3xl font-extrabold text-primary mt-1 leading-none">
                                {{ formatPrice(totalSpentLast4Weeks) }}
                            </p>
                        </div>
                        <span class="text-xs font-semibold px-3 py-1 rounded-full bg-[#f2ecf8] text-primary shrink-0">
                            Ultime 4 settimane
                        </span>
                    </div>

                    <div class="border border-border rounded-2xl bg-white overflow-hidden">
                        <div class="px-5 py-3.5 border-b border-border flex items-center justify-between">
                            <h2 class="text-sm font-bold text-ink">Ordini completati</h2>
                            <span class="text-xs text-muted">{{ completedOrders.length }}</span>
                        </div>

                        <p v-if="completedOrders.length === 0" class="px-5 py-6 text-center text-sm text-muted">
                            Nessun ordine completato finora.
                        </p>

                        <ul v-else class="divide-y divide-border">
                            <li
                                v-for="order in completedOrders"
                                :key="order.order_id"
                                class="px-5 py-3.5 flex items-center justify-between gap-3"
                            >
                                <div class="min-w-0 space-y-0.5">
                                    <p class="font-bold text-sm text-ink">
                                        Ordine #{{ String(order.order_id).padStart(3, '0') }}
                                        <span class="text-xs font-normal text-muted ml-1">
                                            · {{ formatDate(order.ordered_at) }}
                                        </span>
                                    </p>
                                    <p class="text-xs text-muted truncate">
                                        {{ formatItemsSummary(order) }}
                                    </p>
                                </div>
                                <span class="text-sm font-bold text-ink shrink-0">
                                    {{ formatPrice(order.total_price) }}
                                </span>
                            </li>
                        </ul>
                    </div>
                </div>
            </template>
        </section>
    `
};