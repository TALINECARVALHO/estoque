import { Category } from '../types';

export interface DefaultItem {
  name: string;
  category: Category;
}

export const DEFAULT_ITEMS: DefaultItem[] = [
  // Alimentos
  { name: 'Arroz', category: 'Alimentos' },
  { name: 'Feijão', category: 'Alimentos' },
  { name: 'Açúcar', category: 'Alimentos' },
  { name: 'Café', category: 'Alimentos' },
  { name: 'Macarrão', category: 'Alimentos' },
  { name: 'Óleo de Soja', category: 'Alimentos' },
  { name: 'Sal', category: 'Alimentos' },
  { name: 'Farinha de Trigo', category: 'Alimentos' },
  { name: 'Farinha de Mandioca', category: 'Alimentos' },
  { name: 'Leite', category: 'Alimentos' },
  { name: 'Manteiga', category: 'Alimentos' },
  { name: 'Margarina', category: 'Alimentos' },
  { name: 'Pão de Forma', category: 'Alimentos' },
  { name: 'Pão Francês', category: 'Alimentos' },
  { name: 'Ovos', category: 'Alimentos' },
  { name: 'Carne Bovina', category: 'Alimentos' },
  { name: 'Frango', category: 'Alimentos' },
  { name: 'Linguiça', category: 'Alimentos' },
  { name: 'Queijo', category: 'Alimentos' },
  { name: 'Presunto', category: 'Alimentos' },
  { name: 'Molho de Tomate', category: 'Alimentos' },
  { name: 'Biscoito', category: 'Alimentos' },
  
  // Limpeza
  { name: 'Sabão em Pó', category: 'Limpeza' },
  { name: 'Sabão em Barra', category: 'Limpeza' },
  { name: 'Amaciante', category: 'Limpeza' },
  { name: 'Detergente Líquido', category: 'Limpeza' },
  { name: 'Água Sanitária', category: 'Limpeza' },
  { name: 'Desinfetante', category: 'Limpeza' },
  { name: 'Esponja de Aço', category: 'Limpeza' },
  { name: 'Esponja de Pia', category: 'Limpeza' },
  { name: 'Saco de Lixo', category: 'Limpeza' },
  { name: 'Limpador Multiuso', category: 'Limpeza' },
  { name: 'Álcool', category: 'Limpeza' },
  
  // Higiene
  { name: 'Papel Higiênico', category: 'Higiene' },
  { name: 'Sabonete', category: 'Higiene' },
  { name: 'Creme Dental', category: 'Higiene' },
  { name: 'Escova de Dentes', category: 'Higiene' },
  { name: 'Shampoo', category: 'Higiene' },
  { name: 'Condicionador', category: 'Higiene' },
  { name: 'Desodorante', category: 'Higiene' },
  { name: 'Absorvente', category: 'Higiene' },
  { name: 'Cotonete', category: 'Higiene' },
  
  // Remédios
  { name: 'Paracetamol', category: 'Remédios' },
  { name: 'Ibuprofeno', category: 'Remédios' },
  { name: 'Dipirona', category: 'Remédios' },
  { name: 'Bandaid', category: 'Remédios' },
];
