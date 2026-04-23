import { InventoryItem, Category } from '../types';
import { Search, X, Minus, Plus, Mic, MicOff, CheckCircle2, AlertCircle } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CATEGORIES, getCategoryIcon } from '../constants/categories';
import { normalizeText } from '../utils/textUtils';

interface InventoryViewProps {
  items: InventoryItem[];
  onUpdateItem: (id: string, updates: Partial<InventoryItem>) => void;
  onNavigateAdd: () => void;
}

export function InventoryView({ items, onUpdateItem, onNavigateAdd }: InventoryViewProps) {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<Category>('Todos');
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [voiceResult, setVoiceResult] = useState<{ success: boolean; message: string } | null>(null);
  const recognitionRef = useRef<any>(null);

  const filteredItems = items.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = activeCategory === 'Todos' || item.category === activeCategory;
    return matchesSearch && matchesCategory;
  }).sort((a, b) => a.name.localeCompare(b.name));

  const activeItems = filteredItems.filter(item => item.currentQty > 0);
  const archivedItems = filteredItems.filter(item => item.currentQty === 0);

  const parseVoiceInput = (transcript: string) => {
    const normalized = transcript.toLowerCase();
    
    // Patterns: (adicionar/retirar) [nome] [qtd]
    // Default to 'adicionar' if no verb found
    // Patterns supported:
    // 1. "Adicionar 5 frangos" (Verb Qty Name)
    // 2. "Retirar frango 2" (Verb Name Qty)
    // 3. "5 unidades de frango" (Qty Name)
    
    let action: 'add' | 'remove' = 'add';
    if (normalized.includes('retirar') || normalized.includes('tirar') || normalized.includes('saída') || normalized.includes('menos') || normalized.includes('remover')) {
      action = 'remove';
    }

    // Extract quantity
    const qtyMatch = transcript.match(/\d+/);
    const spokenQty = qtyMatch ? parseInt(qtyMatch[0]) : 1;

    // Clean transcript to find item name
    let itemNameProcessed = transcript
      .toLowerCase()
      .replace(/adicionar|retirar|tirar|saída|entrada|mais|menos|remover|unidades|unidade|itens|item| de | do | da /gi, ' ')
      .replace(/\d+/g, ' ')
      .trim();

    // Helper to handle simple plurals (removing trailing 's' if not found)
    const getPossibleNames = (name: string) => {
      const names = [name];
      if (name.endsWith('s')) names.push(name.slice(0, -1));
      return names;
    };

    const normalizedSpokenNames = getPossibleNames(normalizeText(itemNameProcessed));
    
    const found = items.find(item => {
      const normalizedItemName = normalizeText(item.name);
      return normalizedSpokenNames.some(spoken => 
        normalizedItemName.includes(spoken) || spoken.includes(normalizedItemName)
      );
    });

    if (found) {
      if (action === 'remove' && spokenQty > found.currentQty) {
        setVoiceResult({ 
          success: false, 
          message: `Estoque insuficiente para retirar ${spokenQty} (há apenas ${found.currentQty})` 
        });
      } else {
        const finalQty = action === 'add' 
          ? found.currentQty + spokenQty 
          : Math.max(0, found.currentQty - spokenQty);
        
        onUpdateItem(found.id, { currentQty: finalQty });
        setVoiceResult({ 
          success: true, 
          message: `${action === 'add' ? 'Adicionado' : 'Retirado'}: ${found.name} (${spokenQty})` 
        });
      }
    } else {
      setVoiceResult({ success: false, message: `Não entendi "${itemNameProcessed}"` });
    }

    setTimeout(() => setVoiceResult(null), 3000);
  };

  const startListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.lang = 'pt-BR';
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      parseVoiceInput(transcript);
      setIsListening(false);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  };

  return (
    <main className="pb-[120px] max-w-3xl mx-auto w-full relative">
      {/* Search & Voice Bar */}
      <div className="px-container-padding py-sm space-y-3">
        <div className="relative flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant z-10" size={20} />
            <input 
              type="text" 
              placeholder="Buscar itens..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-surface-container-lowest rounded-2xl pl-12 pr-4 py-3.5 font-body-lg text-on-surface placeholder:text-outline border border-outline-variant/30 focus:outline-none focus:ring-2 focus:ring-primary shadow-sm transition-all"
            />
          </div>
          <button
            onClick={isListening ? () => {} : startListening}
            className={`w-[52px] h-[52px] rounded-2xl flex items-center justify-center transition-all shadow-md active:scale-90 ${
              isListening 
                ? 'bg-error text-on-error animate-pulse' 
                : 'bg-primary text-on-primary hover:shadow-lg'
            }`}
          >
            {isListening ? <MicOff size={24} /> : <Mic size={24} />}
          </button>
        </div>

        {/* Voice Feedback & Recording Overlay */}
        <AnimatePresence>
          {isListening && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[60] bg-primary/20 backdrop-blur-md flex flex-col items-center justify-center p-6"
            >
              <div className="relative flex items-center justify-center mb-12">
                {/* Animated Waves */}
                {[0, 1, 2].map((i) => (
                  <motion.div
                    key={i}
                    initial={{ scale: 0.8, opacity: 0.5 }}
                    animate={{ 
                      scale: [1, 1.5, 1],
                      opacity: [0.5, 0, 0.5]
                    }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      delay: i * 0.4,
                      ease: "easeInOut"
                    }}
                    className="absolute w-32 h-32 bg-primary rounded-full"
                  />
                ))}
                <div className="relative z-10 w-24 h-24 bg-primary text-on-primary rounded-full flex items-center justify-center shadow-2xl border-4 border-white/20">
                  <Mic size={40} className="animate-bounce" />
                </div>
              </div>
              
              <h2 className="font-headline-md text-primary font-black tracking-tight mb-2">Ouvindo...</h2>
              <p className="font-body-lg text-on-surface-variant opacity-80 text-center max-w-[250px]">
                Diga algo como:<br/>
                <span className="font-bold">"Adicionar Frango 2"</span> ou <br/>
                <span className="font-bold">"Retirar Leite 1"</span>
              </p>

              <button
                onClick={() => setIsListening(false)}
                className="mt-12 px-8 py-3 rounded-full bg-surface-bright text-on-surface font-bold shadow-lg active:scale-95 transition-all border border-outline-variant/30"
              >
                Cancelar
              </button>
            </motion.div>
          )}

          {voiceResult && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className={`p-3 rounded-xl flex items-center gap-3 border shadow-sm ${
                voiceResult.success 
                  ? 'bg-tertiary-container text-on-tertiary-container border-tertiary/20' 
                  : 'bg-error-container text-on-error-container border-error/20'
              }`}
            >
              {voiceResult.success ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
              <span className="font-body-md font-bold">{voiceResult.message}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Category Chips */}
      <div className="flex overflow-x-auto gap-3 px-container-padding pb-sm no-scrollbar relative w-full items-center">
        {CATEGORIES.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`flex flex-col items-center justify-center w-[82px] h-[86px] rounded-[20px] flex-shrink-0 transition-all shadow-sm border active:scale-95 ${
              activeCategory === cat 
                ? 'bg-primary text-on-primary border-primary shadow-[0_4px_16px_rgba(255,183,178,0.4)]' 
                : 'bg-surface-container-lowest border-outline-variant/30 text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            <span className="text-3xl tracking-normal leading-none mb-1.5 drop-shadow-sm">{getCategoryIcon(cat)}</span>
            <span className="font-body-md font-bold text-[12px] leading-tight text-center truncate w-full px-1">{cat}</span>
          </button>
        ))}
        {/* Spacer for proper right padding on scroll */}
        <div className="w-1 flex-shrink-0" />
      </div>

      {/* Inventory List (Active) */}
      <div className="flex flex-col gap-card-gap px-container-padding mt-xs">
        <AnimatePresence initial={false}>
          {activeItems.map(item => (
            <motion.div 
              key={item.id}
              initial={{ opacity: 0, scale: 0.95, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="bg-surface-container-lowest rounded-2xl p-3.5 flex items-center gap-3.5 shadow-sm border-l-4 border-primary transition-all"
            >
              <div 
                className="w-12 h-12 rounded-2xl bg-surface-container flex items-center justify-center text-2xl flex-shrink-0 border border-outline-variant/10 shadow-inner cursor-pointer active:scale-95 transition-transform"
                onClick={() => setEditingItem(item)}
              >
                {getCategoryIcon(item.category)}
              </div>

              <div className="flex-grow min-w-0" onClick={() => setEditingItem(item)}>
                <h3 className="font-body-lg font-bold text-on-surface truncate leading-tight tracking-tight">{item.name}</h3>
                <p className="font-label-caps text-[10px] text-on-surface-variant mt-0.5 opacity-60">
                  {item.category}
                </p>
              </div>

              <div className="flex items-center gap-2 bg-surface-container/50 p-1.5 rounded-2xl border border-outline-variant/20 ml-auto">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdateItem(item.id, { currentQty: Math.max(0, item.currentQty - 1) });
                  }}
                  className="w-9 h-9 rounded-xl bg-secondary-container/80 text-secondary flex items-center justify-center active:scale-75 transition-all hover:bg-secondary-container"
                >
                  <Minus size={18} strokeWidth={3} />
                </button>
                
                <div className="min-w-[32px] text-center">
                  <span className="font-stats-num text-[18px] font-black text-on-surface">
                    {item.currentQty}
                  </span>
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdateItem(item.id, { currentQty: item.currentQty + 1 });
                  }}
                  className="w-9 h-9 rounded-xl bg-primary-container/80 text-primary flex items-center justify-center active:scale-75 transition-all hover:bg-primary-container"
                >
                  <Plus size={18} strokeWidth={3} />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {activeItems.length === 0 && archivedItems.length === 0 && (
          <div className="text-center text-outline mt-lg pb-10">Nenhum item encontrado.</div>
        )}
      </div>

      {/* Archived Section (Zero Stock) */}
      {archivedItems.length > 0 && (
        <div className="mt-8 px-container-padding pb-10">
          <div className="flex items-center gap-3 mb-4 opacity-60">
            <div className="h-[1px] flex-grow bg-outline-variant/30"></div>
            <span className="font-label-caps text-[11px] font-bold tracking-[0.1em] text-on-surface-variant uppercase">Arquivados (Esgotados)</span>
            <div className="h-[1px] flex-grow bg-outline-variant/30"></div>
          </div>
          
          <div className="flex flex-col gap-3">
            <AnimatePresence initial={false}>
              {archivedItems.map(item => (
                <motion.div 
                  key={item.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-surface-container-lowest/50 rounded-2xl p-3 flex items-center gap-3 shadow-none border border-outline-variant/20 grayscale"
                >
                  <div 
                    className="w-10 h-10 rounded-xl bg-surface-container flex items-center justify-center text-xl flex-shrink-0 border border-outline-variant/10 opacity-50"
                  >
                    {getCategoryIcon(item.category)}
                  </div>

                  <div className="flex-grow min-w-0 opacity-50">
                    <h3 className="font-body-md font-bold text-on-surface truncate leading-tight">{item.name}</h3>
                  </div>

                  <button
                    onClick={() => onUpdateItem(item.id, { currentQty: 1 })}
                    className="px-4 py-2 rounded-xl bg-primary/10 text-primary font-bold text-xs active:scale-95 transition-all border border-primary/20"
                  >
                    REPOR ESTOQUE
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}



      {/* Edit Overlay */}
      <AnimatePresence>
        {editingItem && (() => {
          // Derive the most up-to-date item from the items prop
          const currentItem = items.find(i => i.id === editingItem.id) || editingItem;
          
          return (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
              onClick={() => setEditingItem(null)}
            >
              <motion.div 
                initial={{ y: "100%", opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: "100%", opacity: 0 }}
                transition={{ type: "spring", bounce: 0, duration: 0.4 }}
                className="bg-surface-bright w-full max-w-[400px] rounded-3xl p-6 shadow-2xl relative border border-white/10"
                onClick={e => e.stopPropagation()}
              >
                <button 
                  onClick={() => setEditingItem(null)}
                  className="absolute top-4 right-4 p-2 text-on-surface-variant bg-surface-container rounded-full hover:bg-surface-container-high transition-colors"
                >
                  <X size={20} />
                </button>
                
                <div className="flex items-center gap-4 mb-8">
                  <div className="w-14 h-14 rounded-2xl bg-surface-container flex items-center justify-center text-3xl shadow-sm border border-outline-variant/20">
                    {getCategoryIcon(currentItem.category)}
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-headline-md text-on-surface truncate leading-tight tracking-tight">{currentItem.name}</h2>
                    <p className="font-body-md text-on-surface-variant opacity-70">{currentItem.category}</p>
                  </div>
                </div>
                
                <div className="flex justify-between items-center bg-surface-container-lowest p-5 rounded-[24px] shadow-inner border border-outline-variant/30">
                  <span className="font-label-caps text-on-surface-variant uppercase tracking-widest text-[10px] font-black opacity-60">Estoque Atual</span>
                  <div className="flex items-center gap-5">
                    <button 
                      onClick={() => onUpdateItem(currentItem.id, { currentQty: Math.max(0, currentItem.currentQty - 1) })}
                      className="w-12 h-12 rounded-2xl bg-secondary-container text-secondary flex items-center justify-center active:scale-90 transition-all shadow-sm border border-secondary/20"
                    >
                      <Minus size={24} strokeWidth={3} />
                    </button>
                    
                    <div className="flex flex-col items-center min-w-[40px]">
                      <span className="font-stats-num text-[28px] font-black text-on-surface leading-none">
                        {currentItem.currentQty}
                      </span>
                    </div>

                    <button 
                      onClick={() => onUpdateItem(currentItem.id, { currentQty: currentItem.currentQty + 1 })}
                      className="w-12 h-12 rounded-2xl bg-primary-container text-primary flex items-center justify-center active:scale-90 transition-all shadow-sm border border-primary/20"
                    >
                      <Plus size={24} strokeWidth={2.5} />
                    </button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>
      {/* Floating Action Button (FAB) */}
      <div className="fixed bottom-[130px] left-1/2 -translate-x-1/2 w-full max-w-[430px] pointer-events-none z-40 flex justify-end px-6">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.9 }}
          onClick={onNavigateAdd}
          className="w-16 h-16 bg-primary text-on-primary rounded-full flex items-center justify-center shadow-2xl border-4 border-white/20 pointer-events-auto"
        >
          <Plus size={32} strokeWidth={3} />
        </motion.button>
      </div>
    </main>
  );
}
