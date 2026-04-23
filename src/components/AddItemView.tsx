import React, { useState, useRef } from 'react';
import { Category, InventoryItem } from '../types';
import { Tag, Minus, Plus, CheckCircle2, Mic, MicOff, Search, PlusCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { CATEGORIES, getCategoryIcon } from '../constants/categories';
import { normalizeText } from '../utils/textUtils';
import { DEFAULT_ITEMS, DefaultItem } from '../constants/defaultItems';

interface AddItemViewProps {
  isShoppingMode?: boolean;
  defaultCategory?: Category;
  existingItems?: InventoryItem[];
  onAdd: (item: Omit<InventoryItem, 'id'>) => void;
  onUpdate: (id: string, updates: Partial<InventoryItem>) => void;
  onCancel: () => void;
}

type Mode = 'search' | 'manual';

export function AddItemView({ isShoppingMode, defaultCategory, existingItems = [], onAdd, onUpdate, onCancel }: AddItemViewProps) {
  const [mode, setMode] = useState<Mode>('search');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Category | ''>(defaultCategory || '');
  const [currentQty, setCurrentQty] = useState(1);
  const [existingId, setExistingId] = useState<string | null>(null);
  
  const [isListening, setIsListening] = useState(false);
  const [voiceResult, setVoiceResult] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  const [searchQuery, setSearchQuery] = useState('');

  const allOptions = React.useMemo(() => {
    const options: Array<{ isExisting: boolean; item: InventoryItem | DefaultItem }> = [];
    existingItems.forEach(item => {
      if (defaultCategory && item.category !== defaultCategory) return;
      options.push({ isExisting: true, item });
    });
    DEFAULT_ITEMS.forEach(defItem => {
      if (defaultCategory && defItem.category !== defaultCategory) return;
      const normalizedDefName = normalizeText(defItem.name);
      const exists = existingItems.some(ex => normalizeText(ex.name) === normalizedDefName);
      if (!exists) {
        options.push({ isExisting: false, item: defItem });
      }
    });
    return options.sort((a, b) => a.item.name.localeCompare(b.item.name));
  }, [existingItems, defaultCategory]);

  const filteredOptions = React.useMemo(() => {
    return allOptions.filter(opt => opt.item.name.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [allOptions, searchQuery]);

  const handleSelectOption = (opt: { isExisting: boolean; item: InventoryItem | DefaultItem }) => {
    setName(opt.item.name);
    setCategory(opt.item.category as Category);
    setCurrentQty(1);
    
    if (opt.isExisting) {
      setExistingId((opt.item as InventoryItem).id);
    } else {
      setExistingId(null);
    }
    
    setSearchQuery(opt.item.name);
    (document.activeElement as HTMLElement)?.blur();
  };

  const handleManualMode = () => {
    setMode('manual');
    setName('');
    setCategory(defaultCategory || '');
    setExistingId(null);
    setCurrentQty(1);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !category) return;
    
    if (existingId) {
      const originalItem = existingItems.find(i => i.id === existingId);
      if (isShoppingMode) {
        onUpdate(existingId, { shoppingQty: currentQty, inCart: false });
      } else {
        onUpdate(existingId, { currentQty: (originalItem?.currentQty || 0) + currentQty });
      }
    } else {
      onAdd({
        name,
        category: category as Category,
        currentQty: isShoppingMode ? 0 : currentQty,
        minQty: 0,
        unit: '',
        shoppingQty: isShoppingMode ? currentQty : 0
      });
    }
  };

  const parseVoiceInput = (transcript: string) => {
    const match = transcript.match(/^(.+?)\s+(\d+)\s*$/);
    let spokenName = transcript.trim();
    let spokenQty = 1;

    if (match) {
      spokenName = match[1].trim();
      spokenQty = parseInt(match[2]) || 1;
    }

    const normalizedSpokenName = normalizeText(spokenName);
    const foundOpt = allOptions.find(opt => {
      const normalizedItemName = normalizeText(opt.item.name);
      return normalizedItemName.includes(normalizedSpokenName) || normalizedSpokenName.includes(normalizedItemName);
    });

    if (foundOpt) {
      handleSelectOption(foundOpt);
      setCurrentQty(spokenQty);
      setVoiceResult(`✅ Selecionado: ${foundOpt.item.name} (${spokenQty})`);
    } else {
      setVoiceResult(`❌ Não encontrei "${spokenName}". Tente ditar o nome novamente ou crie manualmente.`);
    }

    setTimeout(() => setVoiceResult(null), 4000);
  };

  const startListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Seu navegador não suporta reconhecimento de voz.');
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'pt-BR';
    recognition.onresult = (event: any) => {
      parseVoiceInput(event.results[0][0].transcript);
      setIsListening(false);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  };

  const stopListening = () => {
    if (recognitionRef.current) recognitionRef.current.stop();
    setIsListening(false);
  };

  return (
    <main className="pb-[120px] max-w-3xl mx-auto w-full relative px-container-padding pt-sm">
      <form onSubmit={handleSubmit} className="space-y-lg bg-surface-container-lowest p-6 rounded-2xl shadow-[0_8px_32px_rgba(255,183,178,0.12)] border border-white/40 backdrop-blur-md relative overflow-hidden flex flex-col min-h-[500px]">
        <AnimatePresence>
          {voiceResult && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className={`mb-6 flex items-center gap-3 p-4 rounded-2xl shadow-md z-20 border ${voiceResult.startsWith('✅') ? 'bg-tertiary-container border-tertiary/30 text-on-tertiary-container' : 'bg-error-container border-error/30 text-on-error-container'}`}
            >
              <div className="min-w-0">
                <p className="font-body-md font-bold truncate">{voiceResult}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="absolute -top-24 -right-24 w-48 h-48 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-secondary/10 rounded-full blur-3xl pointer-events-none" />
        
        {mode === 'search' ? (
          <>
            <div className="flex flex-col gap-sm">
              <button
                type="button"
                onClick={isListening ? stopListening : startListening}
                className={`w-full py-3 rounded-xl font-body-lg font-semibold flex items-center justify-center gap-2 transition-all active:scale-[0.97] ${
                  isListening
                    ? 'bg-error text-on-error animate-pulse shadow-[0_0_20px_rgba(186,26,26,0.3)]'
                    : 'bg-primary/10 text-primary border-2 border-primary/30 hover:bg-primary/20'
                }`}
              >
                {isListening ? <MicOff size={20} /> : <Mic size={20} />}
                {isListening ? 'Ouvindo... toque para parar' : '🎙️ Falar nome do item'}
              </button>

              <AnimatePresence>
                {isListening && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex items-center justify-center gap-2 py-2"
                  >
                    <div className="flex gap-1">
                      <span className="w-2 h-2 rounded-full bg-error animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-2 h-2 rounded-full bg-error animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-2 h-2 rounded-full bg-error animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="space-y-xs relative mt-2 z-10 flex-1">
              <label htmlFor="itemSearch" className="block font-label-caps text-on-surface-variant ml-1">Buscar Item</label>
              <div className="relative">
                <Search size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-outline" />
                <input 
                  id="itemSearch"
                  type="text" 
                  value={searchQuery}
                  onChange={e => {
                    setSearchQuery(e.target.value);
                    if (e.target.value !== name) {
                      setName('');
                      setCategory('');
                      setExistingId(null);
                    }
                  }}
                  placeholder="Ex: Arroz Agulhinha" 
                  autoComplete="off"
                  className="w-full pl-12 pr-4 py-3 bg-surface-container-low border-none rounded-xl font-body-lg text-on-surface focus:ring-2 focus:ring-primary focus:bg-surface-container-lowest transition-colors placeholder:text-outline/60 shadow-inner peer"
                />
                
                {searchQuery && !name && (
                  <div className="absolute top-full mt-2 w-full max-h-60 overflow-y-auto bg-surface-bright rounded-xl shadow-lg border border-outline-variant/20 z-50 py-2 hidden peer-focus:block hover:block">
                    {filteredOptions.length > 0 ? (
                      filteredOptions.map((opt, idx) => (
                        <div 
                          key={idx} 
                          className="px-4 py-3 hover:bg-surface-container-low cursor-pointer flex items-center justify-between transition-colors border-b border-outline-variant/10 last:border-0"
                          onClick={() => handleSelectOption(opt)}
                          onMouseDown={(e) => e.preventDefault()}
                        >
                          <div className="flex items-center gap-3">
                            <span className="text-xl">{getCategoryIcon(opt.item.category as Category)}</span>
                            <span className="font-body-md font-bold text-on-surface">{opt.item.name}</span>
                          </div>
                          {!opt.isExisting && (
                            <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-bold">Padrão</span>
                          )}
                        </div>
                      ))
                    ) : (
                      <div className="px-4 py-3 text-center text-on-surface-variant font-body-md">
                        Nenhum item encontrado.
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-4 flex justify-center">
                <button 
                  type="button" 
                  onClick={handleManualMode}
                  className="text-sm font-bold text-primary flex items-center gap-1 hover:underline active:scale-95 transition-all"
                >
                  <PlusCircle size={16} />
                  Não encontrou? Criar novo item
                </button>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="flex justify-between items-center mb-2">
              <h3 className="font-headline-sm text-on-surface">Criar Manualmente</h3>
              <button 
                type="button" 
                onClick={() => setMode('search')}
                className="text-xs font-bold text-primary hover:underline"
              >
                Voltar para Busca
              </button>
            </div>
            
            <div className="space-y-xs relative mt-2 z-10">
              <label htmlFor="itemName" className="block font-label-caps text-on-surface-variant ml-1">Nome do Item</label>
              <div className="relative">
                <Tag size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-outline" />
                <input 
                  id="itemName"
                  type="text" 
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Nome exato..." 
                  required
                  autoComplete="off"
                  className="w-full pl-12 pr-4 py-3 bg-surface-container-low border-none rounded-xl font-body-lg text-on-surface focus:ring-2 focus:ring-primary focus:bg-surface-container-lowest transition-colors shadow-inner"
                />
              </div>
            </div>

            <div className="space-y-sm mt-4 pb-4">
              <label className="block font-label-caps text-on-surface-variant ml-1">Definir Categoria</label>
              <div className="flex overflow-x-auto gap-3 pb-2 no-scrollbar -mx-6 px-6">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat as Category)}
                    className={`flex flex-col items-center justify-center w-[82px] h-[86px] rounded-[20px] flex-shrink-0 transition-all shadow-sm border active:scale-95 ${
                      category === cat 
                        ? 'bg-primary text-on-primary border-primary shadow-[0_4px_16px_rgba(255,183,178,0.4)]' 
                        : 'bg-surface-container-low border-outline-variant/30 text-on-surface-variant hover:bg-surface-container'
                    }`}
                  >
                    <span className="text-3xl mb-1.5 drop-shadow-sm">{getCategoryIcon(cat)}</span>
                    <span className="font-body-md font-bold text-[12px] leading-tight text-center truncate w-full px-1">{cat}</span>
                  </button>
                ))}
                <div className="w-4 flex-shrink-0" />
              </div>
              <hr className="border-outline-variant/30 mt-4" />
            </div>
          </>
        )}

        {name && category && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="space-y-sm mt-auto"
          >
            <div className="bg-primary/5 px-4 py-3 rounded-xl border border-primary/20 mb-4 flex items-center gap-3">
              <span className="text-2xl bg-surface-bright rounded-lg p-1 shadow-sm">{getCategoryIcon(category as Category)}</span>
              <div className="min-w-0">
                <p className="font-body-lg font-bold text-on-surface truncate">{name}</p>
                <p className="text-xs text-primary font-bold">{existingId ? 'Soma ao seu estoque/lista' : 'Será adicionado'}</p>
              </div>
            </div>

            <label className="block font-label-caps text-on-surface-variant ml-1">
              {isShoppingMode ? 'Quantidade a Comprar' : 'Adicionar ao Estoque'}
            </label>
            <div className="bg-surface-container-low p-5 rounded-2xl border border-outline-variant/10 shadow-sm relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-1/3 h-full bg-primary/5 -skew-x-12 transform translate-x-1/2" />
              <div className="relative flex flex-col gap-lg">
                <div className="flex items-center justify-center gap-xl w-full">
                  <button 
                    type="button" 
                    onClick={() => setCurrentQty(Math.max(1, currentQty - 1))}
                    className="w-16 h-16 flex-shrink-0 flex items-center justify-center rounded-full bg-surface-container-highest text-on-surface hover:bg-primary-container hover:text-on-primary-container transition-all active:scale-90 shadow-sm"
                  >
                    <Minus size={28} />
                  </button>
                  <div className="flex flex-col items-center min-w-[100px]">
                    <input 
                      type="number" 
                      min="1"
                      value={currentQty}
                      onChange={e => setCurrentQty(parseInt(e.target.value) || 1)}
                      className="w-full text-center bg-transparent border-none font-stats-num text-[42px] font-bold text-primary focus:ring-0 p-0 m-0 leading-none" 
                    />
                    <span className="text-[12px] font-bold text-outline uppercase tracking-wider mt-1 opacity-60">Quantidade</span>
                  </div>
                  <button 
                    type="button" 
                    onClick={() => setCurrentQty(currentQty + 1)}
                    className="w-16 h-16 flex-shrink-0 flex items-center justify-center rounded-full bg-primary text-on-primary hover:brightness-110 shadow-[0_6px_20px_rgba(255,183,178,0.45)] transition-all active:scale-90"
                  >
                    <Plus size={28} />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        <div className="pt-xl flex items-center justify-center gap-md w-full mt-auto">
          <button 
            type="button" 
            onClick={onCancel}
            className="flex-1 px-4 py-3.5 bg-surface-container border border-outline-variant/50 text-on-surface font-body-lg font-semibold rounded-2xl hover:bg-surface-container-high transition-all active:scale-[0.98] flex justify-center items-center shadow-sm"
          >
            Cancelar
          </button>
          <button 
            type="submit"
            disabled={!name || !category}
            className="flex-1 px-4 py-3.5 bg-primary text-on-primary font-body-lg font-bold rounded-2xl shadow-[0_6px_20px_rgba(255,183,178,0.4)] hover:brightness-110 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center gap-2"
          >
            <CheckCircle2 size={20} className="fill-current text-white/20 stroke-white" />
            Adicionar
          </button>
        </div>
      </form>
    </main>
  );
}
