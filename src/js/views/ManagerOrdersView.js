import {
    loadPreparingOrders,
    loadReadyOrders,
    markOrderReady,
    markOrderDelivered
} from '../data.js';

export const ManagerOrdersView = {
    data() {
        return {
            readyOrders: [],
            preparingOrders: [],
            loading: false,
            inProgress: null,
            error: null
        };
    },
    async mounted() {
        await this.loadAll();
    },
    methods: {
        formatTime(timeStr) {
            if (!timeStr) return '';
            const parts = String(timeStr).split(':');
            if (parts.length >= 2) {
                return `${parts[0]}:${parts[1]}`;
            }
            return timeStr;
        },
        async loadAll() {
            this.loading = true;
            this.error = null;
            try {
                const [preparing, ready] = await Promise.all([
                    loadPreparingOrders(),
                    loadReadyOrders()
                ]);
                this.preparingOrders = preparing || [];
                this.readyOrders = ready || [];
            } catch (err) {
                this.error = err.message || 'Errore nel caricamento degli ordini';
            } finally {
                this.loading = false;
            }
        },

        async markReady(order) {
            this.inProgress = order.order_id;
            this.error = null;
            try {
                await markOrderReady(order.order_id);
                this.preparingOrders = this.preparingOrders.filter(
                    o => o.order_id !== order.order_id
                );
                this.readyOrders.push({ ...order, status: 'ready' });
            } catch (err) {
                this.error = err.message || "Impossibile segnare l'ordine come pronto";
            } finally {
                this.inProgress = null;
            }
        },

        async deliver(order) {
            this.inProgress = order.order_id;
            this.error = null;
            try {
                await markOrderDelivered(order.order_id);
                this.readyOrders = this.readyOrders.filter(
                    o => o.order_id !== order.order_id
                );
            } catch (err) {
                this.error = err.message || "Impossibile segnare l'ordine come consegnato";
            } finally {
                this.inProgress = null;
            }
        }
    },
    template: /*html*/ `
        <div class="w-full font-sans text-ink">
  <div
    v-if="error"
    class="bg-surface text-danger border border-danger rounded-xl px-4 py-2.5 mb-4 text-sm font-medium"
  >
    {{ error }}
  </div>

  <div class="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
  <!-- LIST 1: Orders ready for pickup -->
  <section>
    <h2 class="text-xl font-bold text-ink mb-3 tracking-tight">
      Da consegnare ({{ readyOrders.length }})
    </h2>
    <p
      v-if="!loading && readyOrders.length === 0"
      class="bg-white border border-dashed border-border rounded-xl p-5 text-center text-muted text-sm m-0"
    >
      Nessun ordine in attesa di consegna.
    </p>

    <div class="flex flex-col gap-3">
      <div
        v-for="order in readyOrders"
        :key="'ready-' + order.order_id"
        class="flex flex-col gap-3 bg-surface border border-border border-l-4 border-l-primary rounded-[14px] px-[18px] py-4 transition-all duration-200 hover:shadow-[0_4px_12px_rgba(76,53,117,0.06)]"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2 text-sm text-ink">
              <strong class="font-bold text-primary">#{{ order.order_id }}</strong>
              <span
                v-if="order.pickup_time"
                class="text-sm font-semibold text-primary whitespace-nowrap"
              >
                {{ formatTime(order.pickup_time) }}
              </span>
            </div>
            <p v-if="order.pickup_name" class="text-xl font-bold text-ink leading-tight mt-0.5 truncate">
              {{ order.pickup_name }}
            </p>
          </div>

          <button
            class="shrink-0 min-w-[132px] bg-primary hover:bg-primary active:scale-[0.98] disabled:opacity-55 disabled:cursor-not-allowed text-white border-0 rounded-[10px] py-2.5 px-[18px] text-[13.5px] font-bold tracking-wide cursor-pointer whitespace-nowrap transition-all duration-200 text-center"
            :disabled="inProgress === order.order_id"
            @click="deliver(order)"
          >
            {{ inProgress === order.order_id ? '...' : 'CONSEGNATO' }}
          </button>
        </div>

        <ul class="w-full list-none p-0 m-0 pt-2 border-t border-border flex flex-col gap-1">
          <li
            v-for="p in order.products"
            :key="p.product_id"
            class="text-[15px] text-ink leading-snug"
          >
            {{ p.quantity }}× {{ p.name }}
          </li>
        </ul>
      </div>
    </div>
  </section>

  <!-- LIST 2: Orders in preparation -->
  <section class="mb-7">
    <h2 class="text-xl font-bold text-ink mb-3 tracking-tight">
      Da fare ({{ preparingOrders.length }})
    </h2>
    <p
      v-if="!loading && preparingOrders.length === 0"
      class="bg-white border border-dashed border-border rounded-xl p-5 text-center text-muted text-sm m-0"
    >
      Nessun ordine da preparare.
    </p>

    <div class="flex flex-col gap-3">
      <div
        v-for="order in preparingOrders"
        :key="'preparing-' + order.order_id"
        class="flex flex-col gap-3 bg-white border border-border border-l-4 border-l-primary rounded-[14px] px-[18px] py-4 transition-all duration-200 hover:border-border hover:shadow-md"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2 text-sm text-ink">
              <strong class="font-bold text-primary">#{{ order.order_id }}</strong>
              <span
                v-if="order.pickup_time"
                class="text-sm font-semibold text-primary whitespace-nowrap"
              >
                {{ formatTime(order.pickup_time) }}
              </span>
            </div>
            <p v-if="order.pickup_name" class="text-xl font-bold text-ink leading-tight mt-0.5 truncate">
              {{ order.pickup_name }}
            </p>
          </div>

          <button
            class="shrink-0 min-w-[132px] bg-white hover:bg-surface active:scale-[0.98] disabled:opacity-55 disabled:cursor-not-allowed text-primary border-[1.5px] border-primary rounded-[10px] py-2.5 px-[18px] text-[13.5px] font-bold tracking-wide cursor-pointer whitespace-nowrap transition-all duration-200 text-center"
            :disabled="inProgress === order.order_id"
            @click="markReady(order)"
          >
            {{ inProgress === order.order_id ? '...' : 'PRONTO' }}
          </button>
        </div>

        <ul class="w-full list-none p-0 m-0 pt-2 border-t border-border flex flex-col gap-1">
          <li
            v-for="p in order.products"
            :key="p.product_id"
            class="text-[15px] text-ink leading-snug"
          >
            {{ p.quantity }}× {{ p.name }}
          </li>
        </ul>
      </div>
    </div>
  </section>
  </div>
</div>
    `
};