import { useState, useRef, useEffect } from 'react';
import { InventoryItem, Category } from '../types';
import { Mic, MicOff, Minus, Plus, CheckCircle2, Search, PackageMinus } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { CATEGORIES, getCategoryIcon } from '../constants/categories';
import { normalizeText } from '../utils/textUtils';

export function OutputView({ items, onUpdateItem }: OutputViewProps) {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<Category>('Todos');
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [qty, setQty] = useState(1);
  const [isListening, setIsListening] = useState(false);
  const [confirmed, setConfirmed] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  // Filter real inventory items (not avulsos)
  const realItems = items.filter(item => !(item.minQty === 0 && item.currentQty < 0));

  const filteredItems = realItems.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = activeCategory === 'Todos' || item.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  // Web Speech API — parse "nome quantidade" intelligently
  const parseVoiceInput = (transcript: string) => {
    const match = transcript.match(/^(.+?)\s+(\d+)\s*$/);
    let spokenName = transcript.trim();
    let spokenQty = 1;

    if (match) {
      spokenName = match[1].trim();
      spokenQty = parseInt(match[2]) || 1;
    }

    const normalizedSpokenName = normalizeText(spokenName);
    const found = realItems.find(item => {
      const normalizedItemName = normalizeText(item.name);
      return normalizedItemName.includes(normalizedSpokenName) || normalizedSpokenName.includes(normalizedItemName);
    });

    if (found) {
      setSelectedItem(found);
      setQty(Math.min(spokenQty, found.currentQty));
      setSearch('');
      setConfirmed(null);
    } else {
      // Fallback: just filter the list
      setSearch(spokenName);
      setSelectedItem(null);
    }
  };

  const startListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Seu navegador não suporta reconhecimento de voz.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'pt-BR';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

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

  const stopListening = () => {
    if (recognitionRef.current) recognitionRef.current.stop();
    setIsListening(false);
  };

  const handleConfirm = () => {
    if (!selectedItem) return;
    const newQty = Math.max(0, selectedItem.currentQty - qty);
    onUpdateItem(selectedItem.id, { currentQty: newQty });
    setConfirmed(selectedItem.name);
    setSelectedItem(null);
    setQty(1);
    setSearch('');

    // Clear confirmation after 2.5s
    setTimeout(() => setConfirmed(null), 2500);
  };

  // Keep selectedItem in sync if inventory changes underneath
  useEffect(() => {
    if (selectedItem) {
      const fresh = items.find(i => i.id === selectedItem.id);
      if (fresh) setSelectedItem(fresh);
    }
  }, [items]);

  return (
    <main className="pt-sm px-container-padding pb-[120px] flex flex-col gap-md max-w-3xl mx-auto w-full">
      
      {/* Header removido */}

      {/* Voice Button */}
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
        {isListening ? 'Ouvindo... toque para parar' : '🎙️ Falar nome e quantidade'}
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
            <span className="font-body-md text-error font-semibold">Diga: "Arroz 2" ou "Detergente 1"</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-outline z-10" size={20} />
        <input
          type="text"
          placeholder="Buscar item..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setSelectedItem(null);
          }}
          className="w-full bg-surface-container-lowest rounded-xl pl-10 pr-4 py-3 font-body-lg text-on-surface placeholder:text-outline border border-outline-variant focus:outline-none focus:ring-2 focus:ring-primary shadow-sm transition-shadow"
        />
      </div>

      {/* Success Toast */}
      <AnimatePresence>
        {confirmed && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className="flex items-center gap-3 p-4 bg-tertiary-container border border-tertiary/30 rounded-2xl shadow-md"
          >
            <CheckCircle2 size={24} className="text-on-tertiary-container flex-shrink-0" />
            <div className="min-w-0">
              <p className="font-body-lg font-bold text-on-tertiary-container truncate">Saída registrada!</p>
              <p className="font-body-md text-on-tertiary-container/80 truncate">{confirmed}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Category Chips - Aligned with Inventory style */}
      <div className="flex overflow-x-auto gap-3 pb-sm no-scrollbar relative w-full items-center">
        {CATEGORIES.map(cat => (
          <button
            key={cat}
            onClick={() => {
              setActiveCategory(cat);
              setSelectedItem(null);
            }}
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

      {/* Item Selection or Item List */}
      {selectedItem ? (
        /* Selected Item — Confirm Quantity */
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-surface-container-lowest rounded-2xl p-5 shadow-[0_4px_20px_rgba(0,0,0,0.06)] border border-outline-variant/30 flex flex-col gap-lg"
        >
          {/* Item Info */}
          <div className="flex items-center gap-md">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center text-3xl flex-shrink-0">
              {getCategoryIcon(selectedItem.category)}
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-headline-md text-on-surface truncate">{selectedItem.name}</h3>
              <p className="font-body-md text-on-surface-variant">
                Estoque atual: <span className={`font-bold ${selectedItem.currentQty <= selectedItem.minQty ? 'text-error' : 'text-primary'}`}>{selectedItem.currentQty}</span>
              </p>
            </div>
          </div>

          {/* Quantity */}
          <div className="bg-surface-container-low p-4 rounded-xl">
            <label className="block font-label-caps text-on-surface-variant mb-3">Quantidade de Saída</label>
            <div className="flex items-center justify-center gap-md">
              <button
                type="button"
                onClick={() => setQty(Math.max(1, qty - 1))}
                className="w-14 h-14 flex-shrink-0 flex items-center justify-center rounded-full bg-surface-container-highest text-on-surface hover:bg-error-container hover:text-on-error-container transition-colors active:scale-90"
              >
                <Minus size={22} />
              </button>
              <input
                type="number"
                min="1"
                max={selectedItem.currentQty}
                value={qty}
                onChange={e => setQty(Math.max(1, Math.min(selectedItem.currentQty, parseInt(e.target.value) || 1)))}
                className="w-20 text-center bg-transparent border-none text-3xl font-bold text-on-surface focus:ring-0 p-0"
              />
              <button
                type="button"
                onClick={() => setQty(Math.min(selectedItem.currentQty, qty + 1))}
                className="w-14 h-14 flex-shrink-0 flex items-center justify-center rounded-full bg-error/10 text-error hover:bg-error hover:text-on-error transition-colors active:scale-90"
              >
                <Plus size={22} />
              </button>
            </div>
            <p className="text-center font-body-md text-on-surface-variant mt-2">
              Restará: <span className={`font-bold ${(selectedItem.currentQty - qty) <= selectedItem.minQty ? 'text-error' : 'text-on-surface'}`}>{selectedItem.currentQty - qty}</span>
            </p>
          </div>

          {/* Actions */}
          <div className="flex gap-sm">
            <button
              onClick={() => {
                setSelectedItem(null);
                setQty(1);
              }}
              className="flex-1 py-3 bg-transparent border-2 border-outline-variant text-on-surface font-body-lg font-semibold rounded-xl hover:bg-surface-container-low transition-colors active:scale-[0.98]"
            >
              Cancelar
            </button>
            <button
              onClick={handleConfirm}
              disabled={qty < 1 || qty > selectedItem.currentQty}
              className="flex-1 py-3 bg-error text-on-error font-body-lg font-bold rounded-xl shadow-[0_4px_12px_rgba(186,26,26,0.25)] hover:opacity-90 transition-all active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <PackageMinus size={20} />
              Confirmar Saída
            </button>
          </div>
        </motion.div>
      ) : (
        /* Item List */
        <div className="flex flex-col gap-card-gap">
          <AnimatePresence initial={false}>
            {filteredItems.map(item => {
              const isLow = item.currentQty <= item.minQty;
              return (
                <motion.button
                  key={item.id}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  onClick={() => {
                    setSelectedItem(item);
                    setQty(1);
                  }}
                  className={`w-full text-left bg-surface-container-lowest rounded-xl p-3.5 flex items-center gap-sm shadow-[0_2px_8px_rgba(0,0,0,0.03)] border-l-4 transition-all hover:shadow-md active:scale-[0.98] ${
                    isLow ? 'border-error' : 'border-primary'
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-surface-container flex items-center justify-center text-xl flex-shrink-0">
                    {getCategoryIcon(item.category)}
                  </div>
                  <div className="flex-grow min-w-0">
                    <h4 className="font-body-lg font-bold text-on-surface truncate leading-tight tracking-tight">{item.name}</h4>
                    <p className="font-label-caps text-[10px] text-on-surface-variant truncate normal-case tracking-normal shrink mt-0.5 opacity-70">
                      {item.category}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 flex-shrink-0 pl-1 border-l border-outline-variant/30">
                    {/* QUICK OUTPUT BUTTON */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (item.currentQty > 0) {
                          onUpdateItem(item.id, { currentQty: item.currentQty - 1 });
                          setConfirmed(`${item.name} (-1)`);
                          setTimeout(() => setConfirmed(null), 2000);
                        }
                      }}
                      className="w-10 h-10 flex items-center justify-center rounded-xl bg-error/10 text-error hover:bg-error hover:text-on-error transition-all active:scale-90 mr-1 shadow-sm"
                      title="Saída rápida de 1 unidade"
                    >
                      <Minus size={18} />
                    </button>

                    <div className="flex flex-col items-center min-w-[32px]">
                      <span className="font-label-caps text-[9px] text-on-surface-variant opacity-70">SÓ TEM</span>
                      <span className={`font-stats-num text-lg font-black ${isLow ? 'text-error' : 'text-primary'}`}>
                        {item.currentQty}
                      </span>
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </AnimatePresence>

          {filteredItems.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 gap-3 text-outline">
              <PackageMinus size={48} className="opacity-30" />
              <p className="font-body-lg">Nenhum item encontrado</p>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
