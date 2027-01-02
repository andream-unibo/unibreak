export default {
    props: {
        stato: { type: String, required: true }
    },

    computed: {
        normalizedStatus() {
            return String(this.stato || '').toLowerCase();
        },

        badgeClass() {
            if (['ready', 'pronto'].includes(this.normalizedStatus)) {
                return 'bg-[#e6f4ee] text-[#2e7d5b]';
            }
            if (['delivered', 'completato'].includes(this.normalizedStatus)) {
                return 'bg-surface text-muted border border-border';
            }
            return 'bg-[#f2ecf8] text-primary';
        },

        badgeLabel() {
            if (['ready', 'pronto'].includes(this.normalizedStatus)) {
                return 'Pronto al ritiro';
            }
            if (['preparing', 'in preparazione'].includes(this.normalizedStatus)) {
                return 'In preparazione';
            }
            if (['delivered', 'completato'].includes(this.normalizedStatus)) {
                return 'Completato';
            }
            return this.stato;
        }
    },

    template: /*html*/ `
        <span :class="['text-xs font-semibold px-2.5 py-1 rounded-full shrink-0', badgeClass]">
            {{ badgeLabel }}
        </span>
    `
};