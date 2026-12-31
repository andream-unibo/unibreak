import { updateProductQuantity } from '../data.js';

export default {
    props: {
        product: { type: Object, required: true }
    },

    emits: ['error'],

    methods: {
        incrementa() {
            this.product.newQuantity++;
        },
        decrementa() {
            if (this.product.newQuantity > 0) {
                this.product.newQuantity--;
            }
        },
        async applicaQuantita() {
            try {
                await updateProductQuantity(this.product.id, this.product.newQuantity);
                this.product.quantity = this.product.newQuantity;
            } catch (e) {
                this.$emit('error', e.message);
            }
        }
    },

    template: /* html */ `
        <div class="flex flex-col sm:items-end gap-1.5 shrink-0">
            <span class="text-xs text-muted">Quantità: <strong class="text-ink">{{ product.quantity }}</strong></span>
            <div class="flex items-center gap-1.5">
                <button
                    type="button"
                    @click="decrementa"
                    :disabled="product.newQuantity <= 0"
                    class="w-8 h-8 rounded-lg border border-border bg-white hover:bg-surface disabled:opacity-40 disabled:cursor-not-allowed text-ink font-bold transition"
                >
                    −
                </button>
                <span class="w-7 text-center text-sm font-semibold text-ink">{{ product.newQuantity }}</span>
                <button
                    type="button"
                    @click="incrementa"
                    class="w-8 h-8 rounded-lg border border-border bg-white hover:bg-surface text-ink font-bold transition"
                >
                    +
                </button>
                <button
                    type="button"
                    @click="applicaQuantita"
                    :disabled="product.newQuantity === product.quantity"
                    class="ml-1 px-3 py-1.5 rounded-lg bg-primary hover:bg-[#462d61] disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold transition"
                >
                    Applica
                </button>
            </div>
        </div>
    `
};
