import { useState, useRef } from 'react';
import { InventoryItem } from '../types';
import { Plus, Minus, Check, DollarSign, Mic, MicOff } from 'lucide-react';
import { CATEGORIES, getCategoryIcon } from '../constants/categories';
import { motion, AnimatePresence } from 'motion/react';
import { normalizeText } from '../utils/textUtils';

interface ShoppingListViewProps {
  items: InventoryItem[];
  onUpdateQty: (id: string, delta: number) => void;
  onToggleInCart: (id: string) => void;
  onClearBought: () => void;
  onNavigateAdd: () => void;
  onUpdatePrice: (id: string, price: number) => void;
  onUpdateItem: (id: string, updates: Partial<InventoryItem>) => void;
}

export function ShoppingListView({ items, onUpdateQty, onToggleInCart, onClearBought, onNavigateAdd, onUpdatePrice, onUpdateItem }: ShoppingListViewProps) {
  const [expandedPriceId, setExpandedPriceId] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [voiceResult, setVoiceResult] = useState<string | null>(null);
  const [sessionPrices, setSessionPrices] = useState<Record<string, number>>({});
  const recognitionRef = useRef<any>(null);

  const getPrice = (id: string) => sessionPrices[id] || 0;
  const setPrice = (id: string, price: number) => setSessionPrices(prev => ({ ...prev, [id]: price }));
  // Pendentes = items with shoppingQty > 0 and not bought yet
  // Comprados = inCart
  
  const pendingItems = items.filter(item => (item.shoppingQty || 0) > 0 && !item.inCart);
  const cartItems = items.filter(item => item.inCart);

  const groupedPending = pendingItems.reduce((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {} as Record<string, typeof pendingItems>);
  const pendingCategories = Object.keys(groupedPending).sort();

  const groupedCart = cartItems.reduce((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {} as Record<string, typeof cartItems>);
  const cartCategories = Object.keys(groupedCart).sort();

  const total = [...pendingItems, ...cartItems].reduce((acc, item) => {
    const buyAmount = item.inCart
      ? (item.lastPurchasedQty || 1)
      : (item.shoppingQty || 1);
    return acc + getPrice(item.id) * buyAmount;
  }, 0);

  // --- Voice: add items to shopping list by speaking ---
  const parseVoiceInput = (transcript: string) => {
    const match = transcript.match(/^(.+?)\s+(\d+)\s*$/);
    let spokenName = transcript.trim();
    let spokenQty = 1;

    if (match) {
      spokenName = match[1].trim();
      spokenQty = parseInt(match[2]) || 1;
    }

    const normalizedSpokenName = normalizeText(spokenName);
    // Only search real inventory items (not avulsos)
    const realItems = items.filter(i => !(i.minQty === 0 && i.currentQty < 0));
    const found = realItems.find(item => {
      const normalizedItemName = normalizeText(item.name);
      return normalizedItemName.includes(normalizedSpokenName) || normalizedSpokenName.includes(normalizedItemName);
    });

    if (found) {
      // Set shoppingQty so item appears as pending
      onUpdateItem(found.id, { shoppingQty: spokenQty, inCart: false });
      setVoiceResult(`✅ ${found.name} — ${spokenQty}`);
    } else {
      setVoiceResult(`❌ Não encontrei "${spokenName}"`);
    }
    setTimeout(() => setVoiceResult(null), 3000);
  };

  const startListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Seu navegador n\u00e3o suporta reconhecimento de voz.');
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'pt-BR';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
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
    <main className="pt-lg px-container-padding pb-[120px] flex flex-col gap-md max-w-3xl mx-auto w-full">
      {/* Top bar: Total + Add */}
      <div className="flex items-center gap-2">
        {(pendingItems.length > 0 || cartItems.length > 0) && (
          <div className="flex-1 flex items-center gap-2 bg-on-surface rounded-xl px-3 py-2 shadow-sm">
            <span className="font-body-md text-surface opacity-80 flex-shrink-0">Total</span>
            <span className="font-headline-md font-bold text-surface">
              {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(total)}
            </span>
            <span className="ml-auto text-xs text-surface/60">{pendingItems.length + cartItems.length} itens</span>
          </div>
        )}
        <button 
          onClick={onNavigateAdd}
          className="flex items-center justify-center gap-1 px-3 py-2.5 bg-primary text-on-primary rounded-xl font-body-md font-semibold hover:opacity-90 transition-opacity shadow-sm flex-shrink-0"
        >
          <Plus size={16} />
          Novo
        </button>
      </div>

      {/* Voice button */}
      <button
        type="button"
        onClick={isListening ? stopListening : startListening}
        className={`w-full py-2.5 rounded-xl font-body-md font-semibold flex items-center justify-center gap-2 transition-all active:scale-[0.97] ${
          isListening
            ? 'bg-error text-on-error animate-pulse shadow-[0_0_20px_rgba(186,26,26,0.3)]'
            : 'bg-primary/10 text-primary border-2 border-primary/30 hover:bg-primary/20'
        }`}
      >
        {isListening ? <MicOff size={18} /> : <Mic size={18} />}
        {isListening ? 'Ouvindo...' : '\uD83C\uDF99\uFE0F Adicionar por voz'}
      </button>
      <AnimatePresence>
        {isListening && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="flex items-center justify-center gap-2 py-1 -mt-2">
            <div className="flex gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-error animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-1.5 h-1.5 rounded-full bg-error animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-1.5 h-1.5 rounded-full bg-error animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
            <span className="font-body-md text-error text-xs">Diga: "Arroz 3" ou "Sab\u00e3o"</span>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {voiceResult && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className={`py-1.5 px-3 rounded-lg text-center font-body-md font-semibold text-sm -mt-2 ${
              voiceResult.startsWith('\u2705')
                ? 'bg-tertiary-container text-on-tertiary-container'
                : 'bg-error-container text-on-error-container'
            }`}
          >
            {voiceResult}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pending Items */}
      <section className="flex flex-col gap-sm">
        <div className="flex items-center gap-xs border-b border-outline-variant pb-xs mb-1">
          <h3 className="font-body-lg font-bold text-on-surface">Pendentes</h3>
          <span className="bg-primary/20 text-primary font-bold px-1.5 py-0.5 rounded-full text-xs">{pendingItems.length}</span>
        </div>
        
        {pendingCategories.map(cat => (
          <div key={cat} className="mb-4">
            {/* COMPACT CATEGORY HEADER */}
            <div className="flex items-center gap-2 mb-2 bg-surface-container-low/40 p-1.5 pr-3 rounded-xl border border-outline-variant/10 w-fit">
              <div className="w-7 h-7 rounded-lg bg-white shadow-sm flex items-center justify-center text-sm">
                {getCategoryIcon(cat)}
              </div>
              <span className="font-body-md font-black text-on-surface-variant uppercase tracking-widest text-[9px] opacity-70">
                {cat}
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              <AnimatePresence>
                {groupedPending[cat].map(item => {
                  const buyQty = item.shoppingQty || 1;
                  const itemPrice = getPrice(item.id);
                  const subtotal = itemPrice * buyQty;
                  const isExpanded = expandedPriceId === item.id;

                  return (
                    <motion.div 
                      key={item.id} 
                      initial={{ opacity: 0, scale: 0.97 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.97 }}
                      transition={{ duration: 0.15 }}
                      className="bg-surface-container-lowest rounded-lg border-l-4 border-secondary-container shadow-[0_2px_8px_rgba(0,0,0,0.02)]"
                    >
                      {/* Main row: spacious and premium */}
                      <div className="flex items-center gap-3 px-4 py-3">
                        <button 
                          onClick={() => onToggleInCart(item.id)}
                          className="w-6 h-6 rounded-lg flex-shrink-0 flex items-center justify-center border-2 border-outline-variant/50 text-transparent hover:border-primary hover:bg-primary/5 transition-all active:scale-90"
                        />
                        <span className="font-body-md font-bold text-on-surface truncate flex-1 leading-tight tracking-tight">{item.name}</span>
                        
                        <div className="flex items-center gap-3">
                          {/* UNIT PRICE - More spacious and distinct */}
                          <div className="flex items-center bg-surface-container-low px-3 py-1.5 rounded-xl border border-outline-variant/10 shadow-inner group-focus-within:border-primary/30 transition-all">
                            <span className="text-[10px] font-black text-primary/40 mr-1 mt-0.5">R$</span>
                            <input 
                              type="number" 
                              step="0.01" 
                              className="w-12 bg-transparent border-none p-0 text-right font-stats-num text-sm font-bold text-on-surface focus:ring-0 placeholder:opacity-30" 
                              placeholder="0,00" 
                              value={getPrice(item.id) || ''} 
                              onChange={e => setPrice(item.id, parseFloat(e.target.value) || 0)} 
                            />
                          </div>

                          {/* QUANTITY - Distinct from price */}
                          <div className="flex items-center gap-1 bg-surface-container-highest/50 px-2 py-1 rounded-xl flex-shrink-0 border border-white/20">
                            <button onClick={() => onUpdateQty(item.id, -1)} className="text-on-surface-variant hover:text-primary p-1 active:scale-75 transition-transform"><Minus size={14} /></button>
                            <span className="font-stats-num text-sm font-black text-on-surface w-4 text-center">{buyQty}</span>
                            <button onClick={() => onUpdateQty(item.id, 1)} className="text-on-surface-variant hover:text-primary p-1 active:scale-75 transition-transform"><Plus size={14} /></button>
                          </div>

                          <button
                            onClick={() => setExpandedPriceId(isExpanded ? null : item.id)}
                            className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 transition-all active:scale-90 shadow-sm ${
                              isExpanded
                                ? 'bg-primary text-on-primary shadow-[0_4px_12px_rgba(255,183,178,0.4)]'
                                : getPrice(item.id) > 0
                                  ? 'bg-primary/10 text-primary border border-primary/20'
                                  : 'bg-surface-container text-on-surface-variant border border-outline-variant/10'
                            }`}
                          >
                            <DollarSign size={16} />
                          </button>
                        </div>
                      </div>

                      {/* Expandable row: Subtotal ONLY */}
                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden"
                          >
                            <div className="px-3 pb-2.5 pl-10">
                              <div className="flex items-center justify-between bg-primary/5 p-2 rounded-xl border border-primary/10 text-primary">
                                <span className="text-[10px] font-bold uppercase tracking-wider opacity-60">Subtotal da Compra</span>
                                <span className="font-stats-num text-sm font-black">
                                  {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(subtotal)}
                                </span>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </div>
        ))}
        {pendingItems.length === 0 && (
          <p className="text-outline text-sm italic py-4">Nenhum item pendente no momento.</p>
        )}
      </section>

      {/* Completed Items */}
      {cartItems.length > 0 && (
        <section className="flex flex-col gap-sm mt-md">
          <div className="flex justify-between items-center border-b border-outline-variant pb-xs mb-1">
            <div className="flex items-center gap-xs">
              <h3 className="font-body-lg font-bold text-on-surface">Comprados</h3>
              <span className="bg-primary text-on-primary font-bold px-1.5 py-0.5 rounded-full text-xs">{cartItems.length}</span>
            </div>
            <button 
              onClick={onClearBought}
              className="font-body-md text-error text-xs hover:underline bg-transparent border-none cursor-pointer"
            >
              Limpar
            </button>
          </div>
          
          {cartCategories.map(cat => (
            <div key={cat} className="mb-2">
              {/* COMPACT BOUGHT CATEGORY HEADER */}
              <div className="flex items-center gap-2 mb-2 bg-surface-container-low/40 p-1.5 pr-3 rounded-xl border border-outline-variant/10 w-fit opacity-60">
                <div className="w-6 h-6 rounded-lg bg-white/50 flex items-center justify-center text-xs">
                  {getCategoryIcon(cat)}
                </div>
                <span className="font-body-md font-bold text-on-surface-variant uppercase tracking-wider text-[8px]">
                  {cat}
                </span>
              </div>
              <div className="flex flex-col gap-1.5">
                <AnimatePresence>
                  {groupedCart[cat].map(item => {
                    const isExpanded = expandedPriceId === item.id;
                    return (
                      <motion.div 
                        key={item.id} 
                        initial={{ opacity: 0, scale: 0.97 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.97 }}
                        transition={{ duration: 0.15 }}
                        className="bg-surface-container-lowest rounded-lg border-l-4 border-primary shadow-[0_2px_6px_rgba(0,0,0,0.03)] opacity-70"
                      >
                        {/* Main row */}
                        <div className="flex items-center gap-2 px-3 py-2.5">
                          <button 
                            onClick={() => onToggleInCart(item.id)}
                            className="w-5 h-5 rounded flex-shrink-0 flex items-center justify-center bg-primary text-on-primary transition-colors"
                          >
                            <Check size={12} strokeWidth={3} />
                          </button>
                          <span className="font-body-md font-semibold text-on-surface truncate flex-1 leading-tight line-through decoration-outline/50">{item.name}</span>
                          
                          <span className="text-xs text-on-surface-variant flex-shrink-0">{item.lastPurchasedQty || 1}</span>

                          <button
                            onClick={() => setExpandedPriceId(isExpanded ? null : item.id)}
                            className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 transition-all active:scale-90 ${
                              getPrice(item.id) > 0
                                ? 'bg-primary/15 text-primary'
                                : 'bg-surface-container text-on-surface-variant'
                            }`}
                          >
                            <DollarSign size={14} />
                          </button>
                        </div>

                        {/* Expandable price */}
                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2 }}
                              className="overflow-hidden"
                            >
                              <div className="flex items-center gap-sm px-3 pb-2.5 pl-10">
                                <div className="flex items-center text-xs bg-surface-container-low px-2 py-1 rounded-md text-on-surface-variant">
                                  R$ <input type="number" step="0.01" className="w-14 bg-transparent border-none p-0 text-right ml-1 font-stats-num text-sm focus:ring-0" placeholder="0.00" value={getPrice(item.id) || ''} onChange={e => setPrice(item.id, parseFloat(e.target.value) || 0)} />
                                </div>
                                {getPrice(item.id) > 0 && (
                                  <span className="text-xs font-bold text-primary">
                                    × {item.lastPurchasedQty || 1} = {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(getPrice(item.id) * (item.lastPurchasedQty || 1))}
                                  </span>
                                )}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </div>
          ))}
        </section>
      )}
    </main>
  );
}
