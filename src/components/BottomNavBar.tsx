import { Archive, ShoppingCart, HeartPulse } from 'lucide-react';

export type TabType = 'inventory' | 'add-inventory' | 'add-shopping' | 'shopping' | 'output' | 'admin' | 'medication' | 'add-medication';

interface BottomNavBarProps {
  currentTab: TabType;
  onChangeTab: (tab: TabType) => void;
}

export function BottomNavBar({ currentTab, onChangeTab }: BottomNavBarProps) {
  return (
    <nav className="bg-white/80 backdrop-blur-2xl fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] flex justify-around items-center px-2 pb-6 pt-3 z-50 rounded-t-3xl border-t border-surface-dim shadow-[0_-8px_30px_rgba(45,106,79,0.08)]">
      <button 
        onClick={() => onChangeTab('inventory')}
        className={`flex flex-col items-center justify-center px-4 py-2 transition-all active:scale-90 duration-300 ease-out ${
          currentTab === 'inventory' 
            ? 'bg-primary text-on-primary rounded-2xl shadow-[0_4px_12px_rgba(15,82,56,0.2)]' 
            : 'text-outline hover:text-primary'
        }`}
      >
        <Archive size={24} className="mb-0.5" />
        <span className="font-label-caps text-[10px]">Estoque</span>
      </button>

      <button 
        onClick={() => onChangeTab('shopping')}
        className={`flex flex-col items-center justify-center px-4 py-2 transition-all active:scale-90 duration-300 ease-out ${
          currentTab === 'shopping' 
            ? 'bg-primary text-on-primary rounded-2xl shadow-[0_4px_12px_rgba(15,82,56,0.2)]' 
            : 'text-outline hover:text-primary'
        }`}
      >
        <ShoppingCart size={24} className="mb-0.5" />
        <span className="font-label-caps text-[10px]">Compras</span>
      </button>

      <button 
        onClick={() => onChangeTab('medication')}
        className={`flex flex-col items-center justify-center px-4 py-2 transition-all active:scale-90 duration-300 ease-out ${
          currentTab === 'medication' 
            ? 'bg-primary text-on-primary rounded-2xl shadow-[0_4px_12px_rgba(15,82,56,0.2)]' 
            : 'text-outline hover:text-primary'
        }`}
      >
        <HeartPulse size={24} className="mb-0.5" />
        <span className="font-label-caps text-[10px]">Saúde</span>
      </button>
    </nav>
  );
}
