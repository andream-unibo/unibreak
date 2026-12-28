export default {
    props: {
        qty: { type: Number, required: true },
        itemName: { type: String, required: true }
    },

    emits: ['add', 'remove'],

    template: /*html*/`
        <div class="flex items-center justify-between mt-3 bg-[#5b3e7a] text-white rounded-xl p-1">
            <button
                type="button"
                :disabled="qty === 0"
                @click="$emit('remove')"
                :aria-label="'Rimuovi ' + itemName"
                class="w-8 h-8 rounded-lg flex items-center justify-center text-lg font-semibold disabled:opacity-35 hover:bg-[#462d61] transition"
            >−</button>
            <span class="text-sm font-bold">{{ qty }}</span>
            <button
                type="button"
                @click="$emit('add')"
                :aria-label="'Aggiungi ' + itemName"
                class="w-8 h-8 rounded-lg flex items-center justify-center text-lg font-semibold hover:bg-[#462d61] transition"
            >+</button>
        </div>
    `
};