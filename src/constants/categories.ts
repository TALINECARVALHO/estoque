export type Category = 'Todos' | 'Alimentos' | 'Limpeza' | 'Higiene' | 'Remédios' | 'Outros';

export const CATEGORIES: Category[] = ['Alimentos', 'Limpeza', 'Higiene', 'Remédios', 'Outros'];

export function getCategoryIcon(cat: string) {
  switch(cat) {
    case 'Todos': return '📦';
    case 'Alimentos': return '🍎';
    case 'Limpeza': return '🧹';
    case 'Higiene': return '🧼';
    case 'Remédios': return '💊';
    default: return '🏷️';
  }
}
