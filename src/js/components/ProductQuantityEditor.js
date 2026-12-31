import { updateProductQuantity } from '../data.js';

export default {
    props: {
        product: { type: Object, required: true }
    },

    emits: ['error'],

    data() {
        return {
            newQuantity: Number(this.product.quantity)
        };
    },

    watch: {
        'product.quantity'(val) {
            this.newQuantity = Number(val);
        }
    },

    methods: {
        async applicaQuantita() {
            const delta = this.newQuantity - this.product.quantity;
            if (delta <= 0) return;
            try {
                await updateProductQuantity(this.product.id, delta);
                this.product.quantity = this.newQuantity;
            } catch (e) {
                this.$emit('error', e.message);
            }
        }
    },

    template: /* html */ `
        <div class="flex items-center gap-2 shrink-0 pt-1">
            <label :for="'qty-' + product.id" class="text-xs font-semibold text-ink">
                Quantità
            </label>
            <input
                :id="'qty-' + product.id"
                type="number"
                :min="product.quantity"
                step="1"
                v-model.number="newQuantity"
                class="w-24 px-2.5 py-1 text-sm rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <button
                type="button"
                @click="applicaQuantita"
                :disabled="newQuantity <= product.quantity || !Number.isFinite(newQuantity)"
                class="px-3 py-1.5 rounded-lg bg-primary hover:bg-[#462d61] disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold transition"
            >
                Applica
            </button>
        </div>
    `
};
