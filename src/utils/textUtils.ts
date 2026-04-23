/**
 * Normaliza um texto para comparação fonética básica, removendo acentos,
 * transformando em minúsculas e padronizando sons similares (s/z/x).
 */
export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/z|x|s/g, 's')     // Consolida sons de sibilantes
    .replace(/ph/g, 'f')        // Ex: "Arrox" -> "arros", "Arroz" -> "arros"
    .replace(/[^a-z0-9]/g, ''); // Remove qualquer outro caractere especial
}
