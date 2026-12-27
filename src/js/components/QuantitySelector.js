export default {
    props: {
        qty: { type: Number, required: true },
        itemName: { type: String, required: true }
    },

    emits: ['add', 'remove'],

    template: `
        <div class="flex items-center justify-between mt-3">
            <button
                type="button"
                :disabled="qty === 0"
                @click="$emit('remove')"
                :aria-label="'Rimuovi ' + itemName"
                class="w-9 h-9 rounded-lg border border-[#e5e0ec] flex items-center justify-center text-lg font-semibold disabled:opacity-35 hover:bg-[#f2ecf8] hover:border-[#5b3e7a] hover:text-[#5b3e7a]"
            >−</button>
            <span class="text-sm font-bold">{{ qty }}</span>
            <button
                type="button"
                @click="$emit('add')"
                :aria-label="'Aggiungi ' + itemName"
                class="w-9 h-9 rounded-lg border border-[#e5e0ec] flex items-center justify-center text-lg font-semibold hover:bg-[#f2ecf8] hover:border-[#5b3e7a] hover:text-[#5b3e7a]"
            >+</button>
        </div>
    `
};