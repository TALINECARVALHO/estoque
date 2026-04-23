import { Package, X, ShieldAlert, Shield } from 'lucide-react';

interface TopAppBarProps {
  title: string;
  icon?: 'package' | 'close';
  onIconClick?: () => void;
  onLogout?: () => void;
  ownerName?: string;
  onAdminClick?: () => void;
}

export function TopAppBar({ title, icon = 'package', onIconClick, onLogout, ownerName, onAdminClick }: TopAppBarProps) {
  return (
    <header className="bg-white/70 backdrop-blur-2xl text-primary sticky top-0 z-50 border-b border-surface-dim shadow-[0_4px_20px_rgba(45,106,79,0.05)] flex justify-between items-center w-full px-6 py-4 transition-colors duration-200">
      <div className="flex items-center gap-3">
        {icon === 'close' ? (
          <button 
            onClick={onIconClick}
            className="text-on-surface-variant hover:opacity-80 transition-opacity active:scale-95 p-2 -ml-2 rounded-full flex items-center justify-center"
          >
            <X size={24} />
          </button>
        ) : (
          <Package size={24} className="text-primary" />
        )}
        <h1 className="font-headline-md tracking-tight text-on-surface">{title}</h1>
      </div>
      
      <div className="flex items-center gap-3">
        {onAdminClick && ownerName === 'taline' && (
          <button onClick={onAdminClick} title="Gerenciar Permissões" className="w-8 h-8 flex items-center justify-center text-primary bg-primary-container/50 hover:bg-primary-container rounded-full active:scale-95 transition-all outline outline-1 outline-primary/30">
            <Shield size={16} />
          </button>
        )}
        
        {onLogout ? (
          <button onClick={onLogout} title="Sair do Perfil" className="flex items-center gap-2 p-1.5 pr-3 rounded-full hover:bg-surface-container active:scale-95 transition-all border border-outline-variant/30 shadow-sm cursor-pointer">
             <div className="w-8 h-8 bg-secondary-container text-on-secondary-container rounded-full flex items-center justify-center font-bold text-[12px] uppercase">
               {ownerName?.substring(0, 2) || '?'}
             </div>
             <span className="font-label-caps text-on-surface-variant text-[11px] hidden sm:inline">Sair</span>
          </button>
        ) : (
          <div className="w-10 h-10" />
        )}
      </div>
    </header>
  );
}
