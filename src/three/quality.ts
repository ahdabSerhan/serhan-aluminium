// Phones render fewer pixels so dragging stays smooth.
const isPhone = typeof window !== 'undefined' && window.innerWidth < 700;

export const DPR: [number, number] = [1, isPhone ? 1.5 : 1.75];
