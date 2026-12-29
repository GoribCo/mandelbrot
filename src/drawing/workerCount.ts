/** How many workers to start: one less than the processor has cores, as the page needs one, but at most `most`. */
export const workerCount = (most: number) => Math.min(most, Math.max(1, (navigator.hardwareConcurrency || 4) - 1));
