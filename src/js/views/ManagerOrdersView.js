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
    template: `
        <div class="max-w-[720px] mx-auto px-4 py-5 font-sans text-[#1f1b24] bg-[#f8f7fa] min-h-screen">
  <div
    v-if="error"
    class="bg-[#fdf2f4] text-[#8c2d3e] border border-[#f0c9d1] rounded-xl px-4 py-3 mb-5 text-sm font-medium"
  >
    {{ error }}
  </div>

  <!-- LIST 1: Orders ready for pickup -->
  <section class="mb-7">
    <h2 class="text-xl font-bold text-[#1f1b24] mb-3 tracking-tight">
      Da consegnare ({{ readyOrders.length }})
    </h2>
    <p
      v-if="!loading && readyOrders.length === 0"
      class="bg-white border border-dashed border-[#d3c7e3] rounded-xl p-5 text-center text-[#6c6478] text-sm m-0"
    >
      Nessun ordine in attesa di consegna.
    </p>

    <div class="flex flex-col gap-3">
      <div
        v-for="order in readyOrders"
        :key="'ready-' + order.order_id"
        class="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 bg-[#f6f2fc] border border-[#cbbbe0] border-l-4 border-l-[#4c3575] rounded-[14px] px-[18px] py-4 transition-all duration-200 hover:shadow-[0_4px_12px_rgba(76,53,117,0.06)]"
      >
        <div class="flex-1 min-w-0">
          <div class="flex flex-wrap items-center gap-1.5 mb-2 text-base text-[#1f1b24]">
            <strong class="font-bold text-[#3a265c]">#{{ order.order_id }}</strong>
            <span v-if="order.pickup_name" class="font-medium text-[#4a4256]">
              – {{ order.pickup_name }}
            </span>
            <span
              v-if="order.pickup_time"
              class="sm:ml-auto text-[13px] font-semibold text-[#4c3575] bg-[#ebe4f5] px-2.5 py-[3px] rounded-full whitespace-nowrap"
            >
              🕒 {{ order.pickup_time }}
            </span>
          </div>
          <ul class="list-none p-0 m-0 flex flex-col gap-1">
            <li
              v-for="p in order.products"
              :key="p.product_id"
              class="text-[15px] text-[#4a4256] leading-snug"
            >
              {{ p.quantity }}× {{ p.name }}
            </li>
          </ul>
        </div>

        <button
          class="w-full sm:w-auto min-w-[132px] bg-[#4c3575] hover:bg-[#3a265c] active:scale-[0.98] disabled:opacity-55 disabled:cursor-not-allowed text-white border-0 rounded-[10px] py-3.5 sm:py-3 px-[18px] text-[13.5px] font-bold tracking-wide cursor-pointer whitespace-nowrap transition-all duration-200 text-center"
          :disabled="inProgress === order.order_id"
          @click="deliver(order)"
        >
          {{ inProgress === order.order_id ? '...' : 'CONSEGNATO' }}
        </button>
      </div>
    </div>
  </section>

  <!-- LIST 2: Orders in preparation -->
  <section class="mb-7">
    <h2 class="text-xl font-bold text-[#1f1b24] mb-3 tracking-tight">
      Da fare ({{ preparingOrders.length }})
    </h2>
    <p
      v-if="!loading && preparingOrders.length === 0"
      class="bg-white border border-dashed border-[#d3c7e3] rounded-xl p-5 text-center text-[#6c6478] text-sm m-0"
    >
      Nessun ordine da preparare.
    </p>

    <div class="flex flex-col gap-3">
      <div
        v-for="order in preparingOrders"
        :key="'preparing-' + order.order_id"
        class="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 bg-white border border-[#e2dce9] border-l-4 border-l-[#8c70b8] rounded-[14px] px-[18px] py-4 transition-all duration-200 hover:border-[#cbbbe0] hover:shadow-[0_4px_12px_rgba(76,53,117,0.06)]"
      >
        <div class="flex-1 min-w-0">
          <div class="flex flex-wrap items-center gap-1.5 mb-2 text-base text-[#1f1b24]">
            <strong class="font-bold text-[#3a265c]">#{{ order.order_id }}</strong>
            <span v-if="order.pickup_name" class="font-medium text-[#4a4256]">
              – {{ order.pickup_name }}
            </span>
            <span
              v-if="order.pickup_time"
              class="sm:ml-auto text-[13px] font-semibold text-[#4c3575] bg-[#ebe4f5] px-2.5 py-[3px] rounded-full whitespace-nowrap"
            >
              🕒 {{ order.pickup_time }}
            </span>
          </div>
          <ul class="list-none p-0 m-0 flex flex-col gap-1">
            <li
              v-for="p in order.products"
              :key="p.product_id"
              class="text-[15px] text-[#4a4256] leading-snug"
            >
              {{ p.quantity }}× {{ p.name }}
            </li>
          </ul>
        </div>

        <button
          class="w-full sm:w-auto min-w-[132px] bg-white hover:bg-[#f3effa] active:scale-[0.98] disabled:opacity-55 disabled:cursor-not-allowed text-[#4c3575] border-[1.5px] border-[#4c3575] rounded-[10px] py-3.5 sm:py-3 px-[18px] text-[13.5px] font-bold tracking-wide cursor-pointer whitespace-nowrap transition-all duration-200 text-center"
          :disabled="inProgress === order.order_id"
          @click="markReady(order)"
        >
          {{ inProgress === order.order_id ? '...' : 'PRONTO' }}
        </button>
      </div>
    </div>
  </section>
</div>
    `
};