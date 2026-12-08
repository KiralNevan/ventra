export const landingSections = [
    { id: 'cara-kerja', label: 'Cara kerja' },
    { id: 'fitur', label: 'Fitur' },
    { id: 'untuk-siapa', label: 'Untuk siapa' },
    { id: 'harga', label: 'Harga' },
    { id: 'faq', label: 'FAQ' },
] as const;

export type LandingSectionId = (typeof landingSections)[number]['id'];
