import { formatPrice } from '../utils.js';

export const ProfileEvents = {
    data() {
        return {
            events: [],
            eventsLoading: false,
            showCreateEvent: false,
            eventType: 'LAUREA',
            customEventType: '',
            eventDate: '',
            creatingEvent: false,
            eventMessage: '',
            eventError: '',
            copiedCode: '',
            selectedEventCode: null,
            eventOrders: [],
            eventTotalSpent: 0,
            eventOrdersLoading: false,
            eventOrdersError: ''
        };
    },

    async mounted() {
        await this.loadMyEvents();
    },

    methods: {
        formatPrice,

        async loadMyEvents() {
            this.eventsLoading = true;
            this.eventError = '';
            try {
                const res = await fetch('/api/events');
                const data = await res.json();
                if (!res.ok) {
                    throw new Error(data.error || 'Errore nel caricamento degli eventi.');
                }
                this.events = Array.isArray(data) ? data : [];
            } catch (e) {
                this.eventError = e.message || 'Errore nel caricamento degli eventi.';
            } finally {
                this.eventsLoading = false;
            }
        },

        toggleCreateEvent() {
            this.showCreateEvent = !this.showCreateEvent;
            this.eventError = '';
            this.eventMessage = '';
        },

        async createEvent() {
            this.eventError = '';
            this.eventMessage = '';

            if (this.eventType === 'ALTRO' && !this.customEventType.trim()) {
                this.eventError = 'Inserisci il tipo di evento.';
                return;
            }

            this.creatingEvent = true;
            try {
                const res = await fetch('/api/events', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        type: this.eventType,
                        custom_type: this.customEventType.trim(),
                        date: this.eventDate.trim()
                    })
                });
                const data = await res.json();
                if (!res.ok) {
                    throw new Error(data.error || 'Errore durante la creazione dell\'evento.');
                }
                this.eventMessage = `Evento creato! Codice: ${data.code}`;
                this.showCreateEvent = false;
                this.customEventType = '';
                this.eventDate = '';
                await this.loadMyEvents();
            } catch (e) {
                this.eventError = e.message || 'Errore durante la creazione dell\'evento.';
            } finally {
                this.creatingEvent = false;
            }
        },

        async toggleEventDetails(code) {
            if (this.selectedEventCode === code) {
                this.selectedEventCode = null;
                return;
            }

            this.selectedEventCode = code;
            this.eventOrders = [];
            this.eventTotalSpent = 0;
            this.eventOrdersError = '';
            this.eventOrdersLoading = true;

            try {
                const res = await fetch(`/api/events/${encodeURIComponent(code)}/orders`);
                const data = await res.json();
                if (!res.ok) {
                    throw new Error(data.error || 'Errore nel caricamento degli ordini.');
                }
                this.eventOrders = Array.isArray(data.orders) ? data.orders : [];
                this.eventTotalSpent = Number(data.total_spent || 0);
            } catch (e) {
                this.eventOrdersError = e.message || 'Errore nel caricamento degli ordini.';
            } finally {
                this.eventOrdersLoading = false;
            }
        },

        async copyEventCode(code) {
            try {
                await navigator.clipboard.writeText(code);
                this.copiedCode = code;
                setTimeout(() => {
                    if (this.copiedCode === code) this.copiedCode = '';
                }, 2000);
            } catch {
                // fallback silenzioso
            }
        }
    },

    template: /*html*/ `
        <div class="rounded-2xl border border-border bg-white p-5 space-y-4">
            <div class="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <p class="text-sm font-bold text-ink">I tuoi eventi</p>
                    <p class="text-xs text-muted mt-0.5">
                        Crea un codice evento da condividere: gli ordini degli ospiti verranno addebitati sul tuo conto.
                    </p>
                </div>

                <button
                    type="button"
                    @click="toggleCreateEvent"
                    class="px-4 py-2 rounded-xl bg-primary hover:bg-[#462d61] text-white text-sm font-semibold transition shrink-0"
                >
                    {{ showCreateEvent ? 'Chiudi' : '+ Crea evento' }}
                </button>
            </div>

            <form
                v-if="showCreateEvent"
                @submit.prevent="createEvent"
                class="pt-4 border-t border-border space-y-3"
            >
                <div class="space-y-1.5">
                    <span class="block text-xs font-semibold text-ink">Tipo di evento</span>
                    <div class="grid grid-cols-3 gap-2">
                        <button
                            v-for="opt in [{ value: 'LAUREA', label: 'Laurea' }, { value: 'SEMINARIO', label: 'Seminario' }, { value: 'ALTRO', label: 'Altro' }]"
                            :key="opt.value"
                            type="button"
                            @click="eventType = opt.value"
                            :class="[
                                'py-2 rounded-xl text-sm border transition',
                                eventType === opt.value
                                    ? 'bg-[#f2ecf8] text-primary border-primary font-semibold'
                                    : 'bg-white text-muted border-border hover:bg-surface'
                            ]"
                        >
                            {{ opt.label }}
                        </button>
                    </div>
                </div>

                <div v-if="eventType === 'ALTRO'">
                    <label for="custom-event-type" class="block text-xs font-semibold text-ink mb-1">
                        Nome evento
                    </label>
                    <input
                        id="custom-event-type"
                        v-model="customEventType"
                        type="text"
                        maxlength="12"
                        placeholder="Es. Convegno, Festa..."
                        class="w-full px-3.5 py-2 text-sm rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                </div>

                <div>
                    <label for="event-date" class="block text-xs font-semibold text-ink mb-1">
                        Data dell'evento
                    </label>
                    <input
                        id="event-date"
                        v-model="eventDate"
                        type="text"
                        required
                        placeholder="Es. 15/03/2027"
                        class="w-full px-3.5 py-2 text-sm rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                </div>

                <button
                    type="submit"
                    :disabled="creatingEvent"
                    class="w-full py-2.5 px-4 rounded-xl bg-primary hover:bg-[#462d61] disabled:opacity-50 text-white text-sm font-semibold transition"
                >
                    {{ creatingEvent ? 'Creazione in corso...' : 'Genera codice evento' }}
                </button>
            </form>

            <p
                v-if="eventMessage"
                class="text-xs font-semibold text-[#2e7d5b] bg-[#e6f4ee] px-3 py-2 rounded-lg"
            >
                {{ eventMessage }}
            </p>
            <p v-if="eventError" role="alert" class="text-xs font-semibold text-danger">
                {{ eventError }}
            </p>

            <p v-if="eventsLoading" class="text-xs text-muted">Caricamento eventi...</p>
            <p v-else-if="events.length === 0" class="text-xs text-muted">
                Non hai ancora creato nessun evento.
            </p>
            <ul v-else class="space-y-2">
                <li
                    v-for="ev in events"
                    :key="ev.code"
                    class="rounded-xl border border-border bg-surface overflow-hidden"
                >
                    <div class="flex items-center justify-between gap-3 px-3.5 py-2.5">
                        <button
                            type="button"
                            @click="toggleEventDetails(ev.code)"
                            class="min-w-0 flex-1 text-left"
                        >
                            <p class="text-sm font-bold text-ink tracking-wide">
                                {{ ev.code }}
                                <span class="text-xs font-normal text-primary ml-1">
                                    {{ selectedEventCode === ev.code ? '▲' : '▼' }}
                                </span>
                            </p>
                            <p class="text-[11px] text-muted">
                                {{ Number(ev.active) ? 'Attivo' : 'Chiuso' }} · Clicca per vedere gli ordini
                            </p>
                        </button>
                        <button
                            type="button"
                            @click="copyEventCode(ev.code)"
                            class="px-3 py-1.5 rounded-lg border border-border bg-white text-xs font-semibold text-primary hover:border-primary transition shrink-0"
                        >
                            {{ copiedCode === ev.code ? 'Copiato!' : 'Copia codice' }}
                        </button>
                    </div>

                    <div
                        v-if="selectedEventCode === ev.code"
                        class="px-3.5 py-3 border-t border-border bg-white space-y-2.5"
                    >
                        <p v-if="eventOrdersLoading" class="text-xs text-muted">Caricamento ordini...</p>
                        <p v-else-if="eventOrdersError" role="alert" class="text-xs font-semibold text-danger">
                            {{ eventOrdersError }}
                        </p>
                        <p v-else-if="eventOrders.length === 0" class="text-xs text-muted">
                            Nessun ordine ancora effettuato per questo evento.
                        </p>
                        <template v-else>
                            <div class="flex items-center justify-between text-xs font-bold text-ink pb-2 border-b border-border">
                                <span>Totale speso ({{ eventOrders.length }} {{ eventOrders.length === 1 ? 'ordine' : 'ordini' }})</span>
                                <span class="text-primary text-sm">{{ formatPrice(eventTotalSpent) }}</span>
                            </div>

                            <ul class="space-y-2">
                                <li
                                    v-for="ord in eventOrders"
                                    :key="ord.order_id"
                                    class="text-xs flex items-start justify-between gap-3 py-1.5 border-b border-border/60 last:border-b-0"
                                >
                                    <div class="min-w-0 space-y-0.5">
                                        <p class="font-semibold text-ink">
                                            {{ ord.pickup_name }}
                                            <span class="font-normal text-muted">
                                                · {{ ord.table_number ? 'Tavolo ' + ord.table_number : 'Al bancone' }} · {{ ord.pickup_time?.slice(0, 5) }}
                                            </span>
                                        </p>
                                        <p class="text-muted">
                                            <span v-for="(p, i) in ord.products" :key="'p-' + i">
                                                {{ p.qty }}× {{ p.name }}<span v-if="i < ord.products.length - 1 || ord.menus.length">, </span>
                                            </span>
                                            <span v-for="(m, i) in ord.menus" :key="'m-' + i">
                                                {{ m.qty }}× {{ m.name }}<span v-if="i < ord.menus.length - 1">, </span>
                                            </span>
                                        </p>
                                    </div>
                                    <span class="font-bold text-ink shrink-0">
                                        {{ formatPrice(Number(ord.total_price || 0)) }}
                                    </span>
                                </li>
                            </ul>
                        </template>
                    </div>
                </li>
            </ul>
        </div>
    `
};