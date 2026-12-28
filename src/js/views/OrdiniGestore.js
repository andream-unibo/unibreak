import {
    caricaOrdiniInPreparazione,
    caricaOrdiniDaConsegnare,
    segnaOrdinePronto,
    segnaOrdineConsegnato
} from '../data.js'; // adatta il percorso al tuo file api.js

export const OrdiniGestore = {
    data() {
        return {
            ordiniDaConsegnare: [],
            ordiniDaFare: [],
            caricamento: false,
            inCorso: null,
            errore: null
        };
    },
    async mounted() {
        await this.caricaTutto();
    },
    methods: {
        async caricaTutto() {
            this.caricamento = true;
            this.errore = null;
            try {
                const [inPreparazione, daConsegnare] = await Promise.all([
                    caricaOrdiniInPreparazione(),
                    caricaOrdiniDaConsegnare()
                ]);
                this.ordiniDaFare = inPreparazione || [];
                this.ordiniDaConsegnare = daConsegnare || [];
            } catch (err) {
                this.errore = err.message || 'Errore nel caricamento degli ordini';
            } finally {
                this.caricamento = false;
            }
        },

        // Sposta l'ordine dalla lista "Da fare" a "Da consegnare"
        async segnaPronto(ordine) {
            this.inCorso = ordine.id_ordine;
            this.errore = null;
            try {
                await segnaOrdinePronto(ordine.id_ordine);
                this.ordiniDaFare = this.ordiniDaFare.filter(
                    o => o.id_ordine !== ordine.id_ordine
                );
                this.ordiniDaConsegnare.push({ ...ordine, stato: 'pronto' });
            } catch (err) {
                this.errore = err.message || "Impossibile segnare l'ordine come pronto";
            } finally {
                this.inCorso = null;
            }
        },

        // Segna l'ordine come consegnato e lo rimuove dalla vista
        async consegna(ordine) {
            this.inCorso = ordine.id_ordine;
            this.errore = null;
            try {
                await segnaOrdineConsegnato(ordine.id_ordine);
                this.ordiniDaConsegnare = this.ordiniDaConsegnare.filter(
                    o => o.id_ordine !== ordine.id_ordine
                );
            } catch (err) {
                this.errore = err.message || "Impossibile segnare l'ordine come consegnato";
            } finally {
                this.inCorso = null;
            }
        }
    },
    template: `
        <div class="max-w-[720px] mx-auto px-4 py-5 font-sans text-[#1f1b24] bg-[#f8f7fa] min-h-screen">
  <div
    v-if="errore"
    class="bg-[#fdf2f4] text-[#8c2d3e] border border-[#f0c9d1] rounded-xl px-4 py-3 mb-5 text-sm font-medium"
  >
    {{ errore }}
  </div>

  <!-- LISTA 1: Ordini da consegnare (stato: pronto) -->
  <section class="mb-7">
    <h2 class="text-xl font-bold text-[#1f1b24] mb-3 tracking-tight">
      Da consegnare ({{ ordiniDaConsegnare.length }})
    </h2>
    <p
      v-if="!caricamento && ordiniDaConsegnare.length === 0"
      class="bg-white border border-dashed border-[#d3c7e3] rounded-xl p-5 text-center text-[#6c6478] text-sm m-0"
    >
      Nessun ordine in attesa di consegna.
    </p>

    <div class="flex flex-col gap-3">
      <div
        v-for="ordine in ordiniDaConsegnare"
        :key="'consegnare-' + ordine.id_ordine"
        class="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 bg-[#f6f2fc] border border-[#cbbbe0] border-l-4 border-l-[#4c3575] rounded-[14px] px-[18px] py-4 transition-all duration-200 hover:shadow-[0_4px_12px_rgba(76,53,117,0.06)]"
      >
        <div class="flex-1 min-w-0">
          <div class="flex flex-wrap items-center gap-1.5 mb-2 text-base text-[#1f1b24]">
            <strong class="font-bold text-[#3a265c]">#{{ ordine.id_ordine }}</strong>
            <span v-if="ordine.nome_ritiro" class="font-medium text-[#4a4256]">
              – {{ ordine.nome_ritiro }}
            </span>
            <span
              v-if="ordine.ora_ritiro"
              class="sm:ml-auto text-[13px] font-semibold text-[#4c3575] bg-[#ebe4f5] px-2.5 py-[3px] rounded-full whitespace-nowrap"
            >
              🕒 {{ ordine.ora_ritiro }}
            </span>
          </div>
          <ul class="list-none p-0 m-0 flex flex-col gap-1">
            <li
              v-for="p in ordine.prodotti"
              :key="p.id_prodotto"
              class="text-[15px] text-[#4a4256] leading-snug"
            >
              {{ p.quantita }}× {{ p.nome }}
            </li>
          </ul>
        </div>

        <button
          class="w-full sm:w-auto min-w-[132px] bg-[#4c3575] hover:bg-[#3a265c] active:scale-[0.98] disabled:opacity-55 disabled:cursor-not-allowed text-white border-0 rounded-[10px] py-3.5 sm:py-3 px-[18px] text-[13.5px] font-bold tracking-wide cursor-pointer whitespace-nowrap transition-all duration-200 text-center"
          :disabled="inCorso === ordine.id_ordine"
          @click="consegna(ordine)"
        >
          {{ inCorso === ordine.id_ordine ? '...' : 'CONSEGNATO' }}
        </button>
      </div>
    </div>
  </section>

  <!-- LISTA 2: Ordini da fare (stato: in preparazione) -->
  <section class="mb-7">
    <h2 class="text-xl font-bold text-[#1f1b24] mb-3 tracking-tight">
      Da fare ({{ ordiniDaFare.length }})
    </h2>
    <p
      v-if="!caricamento && ordiniDaFare.length === 0"
      class="bg-white border border-dashed border-[#d3c7e3] rounded-xl p-5 text-center text-[#6c6478] text-sm m-0"
    >
      Nessun ordine da preparare.
    </p>

    <div class="flex flex-col gap-3">
      <div
        v-for="ordine in ordiniDaFare"
        :key="'fare-' + ordine.id_ordine"
        class="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 bg-white border border-[#e2dce9] border-l-4 border-l-[#8c70b8] rounded-[14px] px-[18px] py-4 transition-all duration-200 hover:border-[#cbbbe0] hover:shadow-[0_4px_12px_rgba(76,53,117,0.06)]"
      >
        <div class="flex-1 min-w-0">
          <div class="flex flex-wrap items-center gap-1.5 mb-2 text-base text-[#1f1b24]">
            <strong class="font-bold text-[#3a265c]">#{{ ordine.id_ordine }}</strong>
            <span v-if="ordine.nome_ritiro" class="font-medium text-[#4a4256]">
              – {{ ordine.nome_ritiro }}
            </span>
            <span
              v-if="ordine.ora_ritiro"
              class="sm:ml-auto text-[13px] font-semibold text-[#4c3575] bg-[#ebe4f5] px-2.5 py-[3px] rounded-full whitespace-nowrap"
            >
              🕒 {{ ordine.ora_ritiro }}
            </span>
          </div>
          <ul class="list-none p-0 m-0 flex flex-col gap-1">
            <li
              v-for="p in ordine.prodotti"
              :key="p.id_prodotto"
              class="text-[15px] text-[#4a4256] leading-snug"
            >
              {{ p.quantita }}× {{ p.nome }}
            </li>
          </ul>
        </div>

        <button
          class="w-full sm:w-auto min-w-[132px] bg-white hover:bg-[#f3effa] active:scale-[0.98] disabled:opacity-55 disabled:cursor-not-allowed text-[#4c3575] border-[1.5px] border-[#4c3575] rounded-[10px] py-3.5 sm:py-3 px-[18px] text-[13.5px] font-bold tracking-wide cursor-pointer whitespace-nowrap transition-all duration-200 text-center"
          :disabled="inCorso === ordine.id_ordine"
          @click="segnaPronto(ordine)"
        >
          {{ inCorso === ordine.id_ordine ? '...' : 'PRONTO' }}
        </button>
      </div>
    </div>
  </section>
</div>
    `
};