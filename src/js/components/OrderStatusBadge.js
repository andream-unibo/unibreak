export default {
    props: {
        stato: { type: String, required: true }
    },

    computed: {
        badgeClass() {
            if (this.stato === 'pronto') return 'bg-[#e6f4ee] text-[#2e7d5b]';
            if (this.stato === 'completato') return 'bg-gray-100 text-[#6e6878]';
            return 'bg-[#f2ecf8] text-[#5b3e7a]';
        },

        badgeLabel() {
            if (this.stato === 'pronto') return 'Pronto al ritiro';
            if (this.stato === 'in preparazione') return 'In preparazione';
            if (this.stato === 'completato') return 'Completato';
            return this.stato;
        }
    },

    template: /*html*/ `
        <span :class="['text-xs font-semibold px-2.5 py-1 rounded-lg shrink-0', badgeClass]">
            {{ badgeLabel }}
        </span>
    `
};