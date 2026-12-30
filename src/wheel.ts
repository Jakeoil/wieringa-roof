// The mouse wheel on a panel of controls. Shared by the pages that have one.

/**
 * The wheel turns whatever control the pointer is on: up for more, or for the choice above.
 *
 * A wheel that is already scrolling the panel goes on scrolling it when a control passes
 * under the pointer, or reading down the list would change the settings on the way.
 */
export function wheelable(panel: HTMLElement): void {
    let scrolled = -Infinity, turned = 0, last: Element | null = null;
    panel.addEventListener("scroll", () => { scrolled = performance.now(); });
    panel.addEventListener("wheel", (e) => {
        // a slider's track is thin, so its whole row will do
        const on = e.target as Element;
        const at = on.closest<HTMLSelectElement>("select")
            ?? on.closest("label")?.querySelector<HTMLInputElement>("input[type=range], input[type=number]");
        if (!at || e.ctrlKey || !e.deltaY || performance.now() - scrolled < 250) return;
        e.preventDefault();
        // one step for a notch of a mouse, and one for each stretch of a trackpad's glide
        if (at !== last || turned * e.deltaY < 0) turned = 0;
        last = at;
        turned += e.deltaMode ? Math.sign(e.deltaY) * 40 : e.deltaY;
        if (Math.abs(turned) < 40) return;
        const up = turned < 0, was = at.value;
        turned = 0;
        if (at instanceof HTMLSelectElement) {
            at.selectedIndex = Math.min(at.options.length - 1, Math.max(0, at.selectedIndex + (up ? -1 : 1)));
        } else if (up) at.stepUp();
        else at.stepDown();
        if (at.value === was) return;
        at.dispatchEvent(new Event("input"));
        at.dispatchEvent(new Event("change"));
    }, { passive: false });
}
