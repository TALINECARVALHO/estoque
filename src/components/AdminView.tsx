import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Trash2, UserPlus, Loader2, ShieldCheck, Key, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export function AdminView() {
  const [users, setUsers] = useState<string[]>([]);
  const [newName, setNewName] = useState('');
  const [newPassword, setNewPassword] = useState('123456');
  const [loading, setLoading] = useState(true);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMsg, setSuccessMsg] = useState('Acesso concedido!');

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const { data } = await supabase.from('allowed_users').select('key_name').order('key_name');
      if (data) {
        setUsers(data.map(d => d.key_name));
      }
    } catch (err) {
      console.error('Erro ao buscar usuários:', err);
    }
    setLoading(false);
  };

  const addUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newName.toLowerCase().trim();
    if (!cleanName || users.includes(cleanName) || cleanName === 'taline') return;

    try {
      const { error } = await supabase.from('allowed_users').insert([{ 
        key_name: cleanName, 
        password: newPassword.trim() || '123456' 
      }]);
      if (!error) {
        setUsers([...users, cleanName].sort());
        setNewName('');
        setNewPassword('123456');
        setSuccessMsg('Acesso concedido com sucesso!');
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 3000);
      }
    } catch (err) {
      alert('Erro ao conceder acesso. Verifique sua conexão.');
    }
  };

  const resetPassword = async (name: string) => {
    try {
      const { error } = await supabase
        .from('allowed_users')
        .update({ password: '123456' })
        .eq('key_name', name);
        
      if (!error) {
        setSuccessMsg(`Senha de ${name} resetada para 123456`);
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 3000);
      }
    } catch (err) {
      console.error('Erro ao resetar senha:', err);
    }
  };

  const removeUser = async (name: string) => {
    try {
      const { error } = await supabase.from('allowed_users').delete().eq('key_name', name);
      if (!error) {
        setUsers(users.filter(u => u !== name));
      }
    } catch (err) {
      console.error('Erro ao remover usuário:', err);
    }
  };

  return (
    <main className="pb-[120px] max-w-3xl mx-auto w-full relative px-container-padding pt-sm font-sans">
      {/* Header Card */}
      <div className="mb-8 flex items-center gap-4 bg-surface-container-low p-6 rounded-3xl border border-outline-variant/20 shadow-sm overflow-hidden relative">
        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 -skew-x-12 translate-x-12" />
        <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center flex-shrink-0">
          <ShieldCheck size={32} className="text-primary" />
        </div>
        <div>
          <h2 className="font-headline-lg text-on-surface leading-tight">Painel Admin</h2>
          <p className="font-body-md text-on-surface-variant opacity-80">Gerencie as chaves autorizadas no sistema.</p>
        </div>
      </div>

      {/* Add User Form */}
      <form onSubmit={addUser} className="relative z-10 bg-surface-container-lowest p-6 rounded-3xl shadow-xl shadow-primary/5 border border-white/50 mb-12">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Key className="absolute left-4 top-1/2 -translate-y-1/2 text-outline opacity-40" size={20} />
              <input 
                type="text" 
                value={newName}
                autoCapitalize="off"
                onChange={e => setNewName(e.target.value)}
                placeholder="Nova autorização (ex: mae)"
                className="w-full bg-surface-container-low border border-outline-variant/30 rounded-2xl pl-12 pr-4 py-4 font-body-lg text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:bg-white transition-all shadow-inner"
              />
            </div>
            <div className="relative sm:w-48">
              <input 
                type="text" 
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                placeholder="Senha inicial"
                className="w-full bg-surface-container-low border border-outline-variant/30 rounded-2xl px-4 py-4 font-body-lg text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:bg-white transition-all shadow-inner"
              />
              <span className="absolute -top-2.5 left-4 bg-surface-container-lowest px-2 text-[9px] font-bold text-primary uppercase tracking-wider">Senha Início</span>
            </div>
          </div>
          <button 
            type="submit" 
            disabled={!newName.trim()} 
            className="w-full bg-primary text-on-primary h-[60px] px-8 rounded-2xl flex items-center justify-center gap-2 hover:brightness-105 shadow-[0_6px_20px_rgba(255,183,178,0.4)] disabled:opacity-50 disabled:shadow-none transition-all font-bold active:scale-95 whitespace-nowrap"
          >
            <UserPlus size={20} />
            <span>Conceder Acesso</span>
          </button>
        </div>
        
        <AnimatePresence>
          {showSuccess && (
            <motion.p 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="absolute -bottom-8 left-6 text-primary font-bold text-xs flex items-center gap-1.5"
            >
              <CheckCircle2 size={14} /> Acesso concedido com sucesso!
            </motion.p>
          )}
        </AnimatePresence>
      </form>

      {/* Users List */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4 opacity-40">
          <Loader2 className="animate-spin text-primary" size={40} />
          <span className="font-label-caps text-[10px] tracking-widest text-on-surface-variant">Sincronizando banco de dados...</span>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between px-2 mb-2">
            <h3 className="font-label-caps text-on-surface-variant flex items-center gap-2 text-[10px] opacity-70">
              Autorizações Ativas <span className="bg-primary/20 text-primary px-2 py-0.5 rounded-full">{users.length}</span>
            </h3>
          </div>

          <AnimatePresence mode="popLayout text-pink">
            {users.map(u => (
              <motion.div 
                key={u} 
                layout
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: -10 }}
                className="bg-surface-container-lowest px-5 py-4 rounded-2xl flex justify-between items-center shadow-sm border border-outline-variant/10 hover:border-primary/30 transition-all hover:bg-white group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-surface-container flex items-center justify-center text-sm text-primary font-black uppercase shadow-inner group-hover:bg-primary/10 transition-colors">
                    {u.charAt(0)}
                  </div>
                  <span className="font-body-lg font-bold text-on-surface tracking-tight">{u}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    title="Resetar senha para 123456" 
                    onClick={() => resetPassword(u)} 
                    className="text-primary opacity-40 hover:opacity-100 p-2 hover:bg-primary/10 rounded-xl transition-all active:scale-90"
                  >
                    <Key size={20} />
                  </button>
                  <button 
                    title="Excluir autorização" 
                    onClick={() => removeUser(u)} 
                    className="text-on-surface-variant/30 hover:text-error p-2 hover:bg-error/10 rounded-xl transition-all active:scale-90"
                  >
                    <Trash2 size={20} />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {users.length === 0 && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-on-surface-variant/60 text-center py-16 px-6 bg-surface-container-low/50 rounded-[32px] border-2 border-dashed border-outline-variant/20 shadow-inner"
            >
              <div className="w-20 h-20 bg-surface-container rounded-full flex items-center justify-center mx-auto mb-5 opacity-30">
                <ShieldCheck size={40} />
              </div>
              <p className="font-body-lg font-bold text-on-surface">Acesso Restrito</p>
              <p className="font-body-md mt-1 opacity-70 max-w-[240px] mx-auto">Atualmente apenas 'Taline' pode acessar o sistema.</p>
              <button 
                onClick={() => fetchUsers()} 
                className="mt-6 text-[10px] font-bold text-primary uppercase tracking-[2px] hover:underline"
              >
                Atualizar Lista
              </button>
            </motion.div>
          )}
        </div>
      )}
    </main>
  );
}
