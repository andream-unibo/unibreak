import {
    caricaProdottiCompleti,
    caricaCategorie,
    aggiornaQuantitaProdotto,
    creaProdotto,
    modifiche
} from '../data.js';

export const Prodotti = {
    data() {
        return {
            prodotti: [],
            categorieDisponibili: [],
            caricamento: true,
            errore: '',
            mostraFormProdotto: false,
            nuovoProdotto: {
                nome: '',
                descrizione: '',
                prezzo_base: 0,
                quantita: 0,
                categorie: [] // conterrà gli id_categoria selezionati, es. [1, 3]
            }
        };
    },
    computed: {
        versioneModifiche() {
            return modifiche.value;
        }
    },
    watch: {
        versioneModifiche() {
            this.carica();
        }
    },
    async mounted() {
        await this.carica();
    },
    methods: {
        async apriFormProdotto() {
            this.errore = '';
            this.mostraFormProdotto = true;
            // Carica le categorie solo se non le hai già scaricate
            if (!this.categorieDisponibili.length) {
                try {
                    this.categorieDisponibili = await caricaCategorie();
                } catch (e) {
                    this.errore = e.message;
                }
            }
        },
        chiudiFormProdotto() {
            this.mostraFormProdotto = false;
            this.nuovoProdotto = {
                nome: '',
                descrizione: '',
                prezzo_base: 0,
                quantita: 0,
                categorie: []
            };
        },
        async salvaProdotto() {
            this.errore = '';
            try {
                await creaProdotto(this.nuovoProdotto);
                this.chiudiFormProdotto();
            } catch (e) {
                this.errore = e.message;
            }
        },
        async carica() {
            this.caricamento = true;
            this.errore = null;
            try {
                this.prodotti = await caricaProdottiCompleti();
            } catch (e) {
                console.error(e);
                this.errore = e.message || 'Impossibile caricare i prodotti.';
            } finally {
                this.caricamento = false;
            }
        },
        formattaPrezzo(prezzo) {
            return prezzo.toFixed(2).replace('.', ',') + ' €';
        },
        incrementa(p) {
            p.nuovaQuantita++;
        },
        decrementa(p) {
            if (p.nuovaQuantita > 0) {
                p.nuovaQuantita--;
            }
        },
        async applicaQuantita(p) {
            try {
                await aggiornaQuantitaProdotto(p.id, p.nuovaQuantita);
                p.quantita = p.nuovaQuantita; // allinea il valore salvato
            } catch (e) {
                this.errore = e.message;
            }
        },
        selezionaImmagine(event) {
            this.nuovoProdotto.immagine = event.target.files[0] || null;
        },
        chiudiFormProdotto() {
            this.mostraFormProdotto = false;
            this.nuovoProdotto = {
                nome: '',
                prezzo_base: 0,
                quantita_disponibile: 0,
                novita: '',
                immagine: null,
                categorie: []
            };
        }
    },
    template: `
        <section>
            <h2>Lista Prodotti</h2>

            <p v-if="caricamento" class="stato">Caricamento prodotti...</p>
            <p v-else-if="errore" class="errore" role="alert">{{ errore }}</p>
            <p v-else-if="!prodotti.length" class="stato">Nessun prodotto disponibile.</p>

            <li v-for="p in prodotti" :key="p.id">
                <strong>#{{ p.id }} {{ p.nome }}</strong>
                — {{ formattaPrezzo(p.prezzo) }}
                | Categorie: {{ p.categorie.length ? p.categorie.join(', ') : 'Nessuna' }}
                <template v-if="p.percentuale !== null">
                    | Sconto: -{{ p.percentuale }}% ({{ p.dataInizio }} - {{ p.dataFine }})
                </template>
                <template v-else>
                    | Sconto: Nessuno
                </template>

                <div>
                    Quantità attuale: {{ p.quantita }} |
                    <button type="button" @click="decrementa(p)" :disabled="p.nuovaQuantita <= 0">-</button>
                    <span> {{ p.nuovaQuantita }} </span>
                    <button type="button" @click="incrementa(p)">+</button>
                    <button
                        type="button"
                        @click="applicaQuantita(p)"
                        :disabled="p.nuovaQuantita === p.quantita"
                    >
                        Applica
                    </button>
                </div>
            </li>

            <div class="azioni-fondo">
                <button type="button" @click="apriFormProdotto">Aggiungi prodotto</button>
                <button type="button" disabled title="Da implementare">Aggiungi sconto</button>
            </div>

            <form v-if="mostraFormProdotto" @submit.prevent="salvaProdotto" class="form-nuovo-prodotto">
    <h3>Nuovo prodotto</h3>

    <div>
        <label for="nome">Nome:</label>
        <input id="nome" type="text" v-model.trim="nuovoProdotto.nome" required />
    </div>

    <div>
        <label for="prezzo">Prezzo (€):</label>
        <input id="prezzo" type="number" step="0.01" min="0" v-model.number="nuovoProdotto.prezzo_base" required />
    </div>

    <div>
        <label for="quantita">Quantità disponibile:</label>
        <input id="quantita" type="number" min="0" v-model.number="nuovoProdotto.quantita_disponibile" required />
    </div>

    <div>
        <label for="novita">Novità (opzionale):</label>
        <input id="novita" type="text" v-model.trim="nuovoProdotto.novita" />
    </div>

    <div>
        <label for="immagine">Immagine (JPG, PNG, WebP - opzionale):</label>
        <input id="immagine" type="file" accept="image/jpeg,image/png,image/webp" @change="selezionaImmagine" />
    </div>

    <fieldset>
        <legend>Categorie</legend>
        <p v-if="!categorieDisponibili.length">Nessuna categoria disponibile.</p>
        <label v-for="c in categorieDisponibili" :key="c.id" style="margin-right: 1rem;">
            <input type="checkbox" :value="c.id" v-model="nuovoProdotto.categorie" />
            {{ c.nome }}
        </label>
    </fieldset>

    <div style="margin-top: 0.75rem;">
        <button type="submit">Salva prodotto</button>
        <button type="button" @click="chiudiFormProdotto">Annulla</button>
    </div>
</form>
        </section>
    `
};