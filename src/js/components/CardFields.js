export default {
    props: {
        showHolder: { type: Boolean, default: false },
        holder: { type: String, default: '' },
        number: { type: String, default: '' },
        expiry: { type: String, default: '' },
        cvv: { type: String, default: '' }
    },

    emits: ['update:holder', 'update:number', 'update:expiry', 'update:cvv'],

    methods: {
        onNumberInput(e) {
            const digits = e.target.value.replace(/\D/g, '').slice(0, 16);
            const formatted = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
            e.target.value = formatted;
            this.$emit('update:number', formatted);
        },

        onExpiryInput(e) {
            const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
            const formatted = digits.length > 2
                ? `${digits.slice(0, 2)}/${digits.slice(2)}`
                : digits;
            e.target.value = formatted;
            this.$emit('update:expiry', formatted);
        },

        onCvvInput(e) {
            const digits = e.target.value.replace(/\D/g, '').slice(0, 3);
            e.target.value = digits;
            this.$emit('update:cvv', digits);
        }
    },

    template: /*html*/ `
        <div class="space-y-4">
            <div v-if="showHolder">
                <label for="card-holder" class="block text-xs font-semibold text-ink mb-1">
                    Intestatario della carta
                </label>
                <input
                    id="card-holder"
                    :value="holder"
                    @input="$emit('update:holder', $event.target.value)"
                    type="text"
                    autocomplete="cc-name"
                    placeholder="Es. Mario Rossi"
                    class="w-full px-3.5 py-2 text-sm rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary"
                />
            </div>

            <div>
                <label for="card-number" class="block text-xs font-semibold text-ink mb-1">
                    Numero carta
                </label>
                <input
                    id="card-number"
                    :value="number"
                    @input="onNumberInput"
                    type="text"
                    inputmode="numeric"
                    autocomplete="cc-number"
                    maxlength="19"
                    placeholder="0000 0000 0000 0000"
                    class="w-full px-3.5 py-2 text-sm rounded-lg border border-border tracking-wider focus:outline-none focus:ring-2 focus:ring-primary"
                />
            </div>

            <div class="grid grid-cols-2 gap-3">
                <div>
                    <label for="card-expiry" class="block text-xs font-semibold text-ink mb-1">
                        Scadenza (MM/AA)
                    </label>
                    <input
                        id="card-expiry"
                        :value="expiry"
                        @input="onExpiryInput"
                        type="text"
                        inputmode="numeric"
                        autocomplete="cc-exp"
                        maxlength="5"
                        placeholder="MM/AA"
                        class="w-full px-3.5 py-2 text-sm rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                </div>

                <div>
                    <label for="card-cvv" class="block text-xs font-semibold text-ink mb-1">
                        CVV
                    </label>
                    <input
                        id="card-cvv"
                        :value="cvv"
                        @input="onCvvInput"
                        type="password"
                        inputmode="numeric"
                        autocomplete="cc-csc"
                        maxlength="3"
                        placeholder="123"
                        class="w-full px-3.5 py-2 text-sm rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                </div>
            </div>
        </div>
    `
};