import { richiestaAPI } from '../data.js';

export const Menu = {
    data() {
        return {
            prodotti: [],
            carrello: [],
            caricamento: true,
            errore: ''
        };
    },
    computed: {
        totaleCarrello() {
            return this.carrello.reduce(
                (tot, item) => tot + Number(item.prezzo_base) * item.qta,
                0
            );
        }
    },
    methods: {
        aggiungiAlCarrello(prodotto) {
            const esistente = this.carrello.find(i => i.id_prodotto === prodotto.id_prodotto);
            if (esistente) {
                if (esistente.qta < prodotto.quantita_disponibile) {
                    esistente.qta++;
                }
            } else {
                this.carrello.push({
                    id_prodotto: prodotto.id_prodotto,
                    nome: prodotto.nome,
                    prezzo_base: prodotto.prezzo_base,
                    qta: 1
                });
            }
        },
        rimuoviDalCarrello(idProdotto) {
            this.carrello = this.carrello.filter(i => i.id_prodotto !== idProdotto);
        }
    },
    async mounted() {
        try {
            this.prodotti = await richiestaAPI('prodotti');
        } catch (e) {
            this.errore = e.message;
        } finally {
            this.caricamento = false;
        }
    },
    template: /*html*/ `
        <section>
            <h2>Menù</h2>
            <p v-if="caricamento">Caricamento prodotti...</p>
            <p v-else-if="errore" class="errore">{{ errore }}</p>
            <p v-else-if="prodotti.length === 0">Nessun prodotto disponibile.</p>
            <ul v-else>
                <li v-for="p in prodotti" :key="p.id_prodotto">
                    <img v-if="p.percorso_immagine" :src="p.percorso_immagine" :alt="p.nome" width="80" />
                    <strong>{{ p.nome }}</strong> — € {{ Number(p.prezzo_base).toFixed(2) }}
                    <span v-if="p.quantita_disponibile <= 0"> (Esaurito)</span>
                    <button
                        v-else
                        type="button"
                        @click="aggiungiAlCarrello(p)"
                    >Aggiungi al carrello</button>
                </li>
            </ul>

            <div v-if="carrello.length > 0">
                <h3>Carrello</h3>
                <ul>
                    <li v-for="item in carrello" :key="item.id_prodotto">
                        {{ item.nome }} x{{ item.qta }} — € {{ (Number(item.prezzo_base) * item.qta).toFixed(2) }}
                        <button type="button" @click="rimuoviDalCarrello(item.id_prodotto)">Rimuovi</button>
                    </li>
                </ul>
                <p><strong>Totale: € {{ totaleCarrello.toFixed(2) }}</strong></p>
            </div>
        </section>
    `
};
