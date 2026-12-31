import { createProduct } from '../data.js';

export default {
    props: {
        categorieDisponibili: { type: Array, required: true }
    },

    emits: ['saved', 'cancel', 'error'],

    data() {
        return {
            nuovoProdotto: this.prodottoVuoto()
        };
    },

    methods: {
        prodottoVuoto() {
            return {
                nome: '',
                prezzo_base: 0,
                quantita_disponibile: 0,
                immagine: null,
                categorie: []
            };
        },
        selezionaImmagine(event) {
            this.nuovoProdotto.immagine = event.target.files[0] || null;
        },
        annulla() {
            this.nuovoProdotto = this.prodottoVuoto();
            this.$emit('cancel');
        },
        async salvaProdotto() {
            try {
                await createProduct({
                    name: this.nuovoProdotto.nome,
                    base_price: this.nuovoProdotto.prezzo_base,
                    available_quantity: this.nuovoProdotto.quantita_disponibile,
                    image: this.nuovoProdotto.immagine,
                    categories: this.nuovoProdotto.categorie
                });
                this.nuovoProdotto = this.prodottoVuoto();
                this.$emit('saved');
            } catch (e) {
                this.$emit('error', e.message);
            }
        }
    },

    template: /* html */ `
        <form
            @submit.prevent="salvaProdotto"
            class="bg-surface border border-border rounded-2xl p-5 space-y-4"
        >
            <h3 class="text-lg font-bold text-ink">Nuovo prodotto</h3>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div class="sm:col-span-2">
                    <label for="nome" class="block text-xs font-semibold text-ink mb-1">Nome</label>
                    <input
                        id="nome"
                        type="text"
                        v-model.trim="nuovoProdotto.nome"
                        required
                        class="w-full px-3.5 py-2 text-sm rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                </div>

                <div>
                    <label for="prezzo" class="block text-xs font-semibold text-ink mb-1">Prezzo (€)</label>
                    <input
                        id="prezzo"
                        type="number"
                        step="0.01"
                        min="0"
                        v-model.number="nuovoProdotto.prezzo_base"
                        required
                        class="w-full px-3.5 py-2 text-sm rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                </div>

                <div>
                    <label for="quantita" class="block text-xs font-semibold text-ink mb-1">Quantità disponibile</label>
                    <input
                        id="quantita"
                        type="number"
                        min="0"
                        v-model.number="nuovoProdotto.quantita_disponibile"
                        required
                        class="w-full px-3.5 py-2 text-sm rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                </div>

                <div class="sm:col-span-2">
                    <label for="immagine" class="block text-xs font-semibold text-ink mb-1">Immagine (JPG, PNG, WebP - opzionale)</label>
                    <input
                        id="immagine"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        @change="selezionaImmagine"
                        class="w-full text-sm text-muted file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#ebe4f5] file:text-primary hover:file:bg-[#dfd4ef]"
                    />
                </div>
            </div>

            <fieldset class="space-y-2">
                <legend class="text-xs font-semibold text-ink">Categorie</legend>
                <p v-if="!categorieDisponibili.length" class="text-sm text-muted">Nessuna categoria disponibile.</p>
                <div class="flex flex-wrap gap-2">
                    <label
                        v-for="c in categorieDisponibili"
                        :key="c.id"
                        class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border bg-white text-xs font-medium text-ink cursor-pointer hover:bg-green-50"
                    >
                        <input type="checkbox" :value="c.id" v-model="nuovoProdotto.categorie" class="accent-primary" />
                        {{ c.name }}
                    </label>
                </div>
            </fieldset>

            <div class="flex gap-2 pt-1">
                <button
                    type="submit"
                    class="bg-primary hover:bg-[#462d61] text-white text-sm font-semibold px-4 py-2 rounded-xl transition"
                >
                    Salva prodotto
                </button>
                <button
                    type="button"
                    @click="annulla"
                    class="bg-white hover:bg-surface text-muted border border-border text-sm font-semibold px-4 py-2 rounded-xl transition"
                >
                    Annulla
                </button>
            </div>
        </form>
    `
};
