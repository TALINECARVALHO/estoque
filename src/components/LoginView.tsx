import { useState } from 'react';
import { Package, AlertCircle } from 'lucide-react';

export function LoginView({ onLogin }: { onLogin: (name: string) => void }) {
  const [name, setName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.toLowerCase().trim();
    if (!cleanName) {
      setErrorMsg('Por favor, informe um nome válido.');
      return;
    }
    
    onLogin(cleanName);
  };

  return (
    <div className="min-h-screen bg-[#d5d8f9] w-full flex justify-center items-center px-4">
      <div className="w-full max-w-[400px] bg-surface-bright rounded-3xl p-8 shadow-2xl ring-1 ring-black/5">
        <div className="flex flex-col items-center text-center">
          <div className="w-16 h-16 bg-primary-container text-primary rounded-2xl flex items-center justify-center mb-6 shadow-sm">
            <Package size={32} />
          </div>
          <h1 className="font-headline-lg text-on-surface mb-2">Meu Estoque</h1>
          <p className="font-body-md text-on-surface-variant mb-8">Digite o nome da sua família ou a sua chave para acessar os produtos.</p>
          
          <form className="w-full flex flex-col gap-4" onSubmit={handleLogin}>
            <input 
              type="text" 
              required
              autoCapitalize="off"
              autoComplete="username"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Digite sua chave (ex: joao)"
              className="w-full py-4 px-5 bg-surface-container-low border border-outline-variant/30 rounded-xl font-body-lg focus:ring-2 focus:ring-primary focus:outline-none transition-all placeholder:text-outline/60 text-center"
            />
            
            {errorMsg && (
              <p className="text-error text-sm flex items-center justify-center gap-1 font-body-md animate-pulse">
                <AlertCircle size={16} /> {errorMsg}
              </p>
            )}
            <button 
              type="submit"
              className="w-full py-4 mt-2 bg-primary flex justify-center text-on-primary font-bold rounded-xl shadow-[0_4px_12px_rgba(15,82,56,0.3)] hover:opacity-90 transition-opacity active:scale-[0.98]"
            >
              Entrar no Estoque
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
