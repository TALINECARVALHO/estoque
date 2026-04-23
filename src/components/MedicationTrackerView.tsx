import { useState, useMemo, useEffect } from 'react';
import { InventoryItem, Prescription, MedicationLog } from '../types';
import { Plus, Check, Clock, AlertCircle, Settings2, X, Activity, Pill } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { getCategoryIcon } from '../constants/categories';

interface MedicationTrackerViewProps {
  items: InventoryItem[];
  prescriptions: Record<string, Prescription>;
  logs: MedicationLog[];
  onSavePrescription: (itemId: string, prescription: Prescription) => void;
  onLogDose: (itemId: string, scheduledTime: string) => void;
  onUpdateQty: (itemId: string, delta: number) => void;
  onNavigateAdd: () => void;
}

export function MedicationTrackerView({ 
  items, 
  prescriptions, 
  logs, 
  onSavePrescription, 
  onLogDose,
  onUpdateQty,
  onNavigateAdd
}: MedicationTrackerViewProps) {
  const medications = items.filter(i => i.category === 'Remédios');
  
  const [configuringItemId, setConfiguringItemId] = useState<string | null>(null);
  const [configTimes, setConfigTimes] = useState<string[]>([]);
  const [configDosage, setConfigDosage] = useState<number>(1);

  // Pedir permissão de notificação quando abrir a tela
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  const openConfig = (item: InventoryItem) => {
    const p = prescriptions[item.id];
    setConfigTimes(p ? [...p.times] : ['08:00']);
    setConfigDosage(p ? p.dosage : 1);
    setConfiguringItemId(item.id);
  };

  const saveConfig = () => {
    if (!configuringItemId) return;
    const sortedTimes = [...configTimes].sort();
    onSavePrescription(configuringItemId, {
      times: sortedTimes,
      dosage: configDosage
    });
    setConfiguringItemId(null);
  };

  const addTime = () => setConfigTimes([...configTimes, '12:00']);
  const removeTime = (idx: number) => setConfigTimes(configTimes.filter((_, i) => i !== idx));

  // Gerar a Timeline do Dia
  const today = new Date().toISOString().split('T')[0];
  const now = new Date();
  
  const timelineTasks = useMemo(() => {
    const tasks: Array<{
      itemId: string;
      item: InventoryItem;
      scheduledTime: string;
      takenAt: string | null;
      isLate: boolean;
      dosage: number;
    }> = [];

    medications.forEach(med => {
      const p = prescriptions[med.id];
      if (!p) return;

      p.times.forEach(t => {
        const log = logs.find(l => l.itemId === med.id && l.date === today && l.scheduledTime === t);
        
        // Verifica se está atrasado mais de 1h
        const [hours, mins] = t.split(':').map(Number);
        const scheduledDate = new Date();
        scheduledDate.setHours(hours, mins, 0, 0);
        
        const diffMs = now.getTime() - scheduledDate.getTime();
        const isLate = !log && diffMs > 60 * 60 * 1000; // 1 hora de atraso

        tasks.push({
          itemId: med.id,
          item: med,
          scheduledTime: t,
          takenAt: log ? log.takenAt : null,
          isLate,
          dosage: p.dosage
        });
      });
    });

    return tasks.sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime));
  }, [medications, prescriptions, logs, today, now]);

  const handleTake = (taskId: string, itemId: string, scheduledTime: string, dosage: number) => {
    onLogDose(itemId, scheduledTime);
    onUpdateQty(itemId, -dosage);
  };

  const pendingCount = timelineTasks.filter(t => !t.takenAt).length;

  return (
    <main className="pb-[140px] max-w-3xl mx-auto w-full relative pt-lg px-container-padding">
      
      <div className="flex items-center gap-3 mb-6 bg-surface-bright p-4 rounded-2xl shadow-sm border border-outline-variant/20">
        <div className="w-12 h-12 bg-primary-container text-primary rounded-xl flex items-center justify-center">
          <Activity size={28} />
        </div>
        <div>
          <h2 className="font-headline-sm font-bold text-on-surface">Rotina de Saúde</h2>
          <p className="font-body-sm text-on-surface-variant">
            {pendingCount === 0 ? 'Tudo certo para hoje!' : `Faltam ${pendingCount} doses hoje.`}
          </p>
        </div>
      </div>

      <div className="space-y-6">
        {/* Timeline do Dia */}
        <section>
          <h3 className="font-label-caps text-on-surface-variant mb-3 flex items-center gap-2">
            <Clock size={16} /> Agenda de Hoje
          </h3>
          
          <div className="space-y-3">
            {timelineTasks.length === 0 ? (
              <p className="text-sm text-on-surface-variant bg-surface-container-low p-4 rounded-xl border border-dashed border-outline/30 text-center">
                Nenhum remédio agendado para hoje. Configure uma receita abaixo.
              </p>
            ) : (
              timelineTasks.map((task, idx) => (
                <motion.div 
                  key={`${task.itemId}-${task.scheduledTime}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className={`p-4 rounded-2xl flex items-center gap-4 border shadow-sm ${
                    task.takenAt 
                      ? 'bg-surface-container-lowest border-outline-variant/30 opacity-70 grayscale' 
                      : task.isLate
                        ? 'bg-error-container border-error/30'
                        : 'bg-surface-bright border-primary/20'
                  }`}
                >
                  <div className="flex flex-col items-center min-w-[50px]">
                    <span className={`font-stats-num text-lg font-black ${task.takenAt ? 'text-on-surface-variant' : task.isLate ? 'text-error' : 'text-primary'}`}>
                      {task.scheduledTime}
                    </span>
                    {task.isLate && !task.takenAt && (
                      <span className="text-[10px] font-bold text-error uppercase flex items-center gap-1 mt-1">
                        <AlertCircle size={10} /> Atrasado
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <h4 className={`font-body-lg font-bold truncate ${task.takenAt ? 'text-on-surface-variant line-through' : 'text-on-surface'}`}>
                      {task.item.name}
                    </h4>
                    <p className="text-xs text-on-surface-variant">
                      Dose: {task.dosage} {task.item.unit || 'un'} | Estoque: {task.item.currentQty}
                    </p>
                  </div>

                  {!task.takenAt ? (
                    <button
                      onClick={() => handleTake(task.itemId, task.itemId, task.scheduledTime, task.dosage)}
                      disabled={task.item.currentQty < task.dosage}
                      className="w-12 h-12 rounded-xl bg-primary text-on-primary flex items-center justify-center shadow-md active:scale-95 transition-all disabled:opacity-50 disabled:bg-surface-container-highest disabled:text-outline"
                    >
                      <Check size={24} strokeWidth={3} />
                    </button>
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center text-on-surface-variant">
                      <Check size={20} />
                    </div>
                  )}
                </motion.div>
              ))
            )}
          </div>
        </section>

        {/* Lista de Remédios para Configurar */}
        <section className="pt-4 border-t border-outline-variant/20">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-label-caps text-on-surface-variant">Seus Medicamentos</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {medications.map(med => {
              const p = prescriptions[med.id];
              return (
                <div key={med.id} className="bg-surface-container-lowest p-3 rounded-xl border border-outline-variant/30 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-surface-container flex items-center justify-center text-xl">
                    {getCategoryIcon('Remédios')}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-body-md font-bold text-on-surface truncate">{med.name}</h4>
                    <p className="text-[10px] text-on-surface-variant uppercase tracking-wider">
                      {p ? `${p.times.length}x ao dia` : 'Sem receita'}
                    </p>
                  </div>
                  <button 
                    onClick={() => openConfig(med)}
                    className="p-2 text-outline hover:text-primary transition-colors bg-surface-container-low rounded-lg"
                  >
                    <Settings2 size={18} />
                  </button>
                </div>
              );
            })}
            {medications.length === 0 && (
              <p className="text-sm text-outline col-span-full">Nenhum remédio no estoque.</p>
            )}
          </div>
        </section>
      </div>

      <button
        onClick={onNavigateAdd}
        className="fixed bottom-24 right-4 sm:right-[calc(50%-195px)] w-[64px] h-[64px] bg-primary text-on-primary rounded-[20px] shadow-[0_4px_16px_rgba(255,183,178,0.4)] flex items-center justify-center active:scale-95 transition-transform z-40 hover:brightness-110"
      >
        <Pill size={28} />
        <div className="absolute -top-1 -right-1 w-6 h-6 bg-surface-bright rounded-full flex items-center justify-center shadow-sm">
          <Plus size={14} className="text-primary" strokeWidth={3} />
        </div>
      </button>

      {/* Modal de Configuração de Receita */}
      <AnimatePresence>
        {configuringItemId && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
            onClick={() => setConfiguringItemId(null)}
          >
            <motion.div 
              initial={{ y: "100%", opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "100%", opacity: 0 }}
              className="bg-surface-bright w-full max-w-[400px] rounded-3xl p-6 shadow-2xl relative"
              onClick={e => e.stopPropagation()}
            >
              <button 
                onClick={() => setConfiguringItemId(null)}
                className="absolute top-4 right-4 p-2 text-on-surface-variant bg-surface-container rounded-full hover:bg-surface-container-high transition-colors"
              >
                <X size={20} />
              </button>
              
              <h2 className="font-headline-sm font-bold text-on-surface mb-6">Configurar Receita</h2>

              <div className="space-y-6">
                <div>
                  <label className="block font-label-caps text-on-surface-variant mb-2">Horários Diários</label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {configTimes.map((t, idx) => (
                      <div key={idx} className="flex items-center gap-1 bg-surface-container-highest px-3 py-1.5 rounded-lg border border-outline-variant/30">
                        <input 
                          type="time" 
                          value={t}
                          onChange={(e) => {
                            const newTimes = [...configTimes];
                            newTimes[idx] = e.target.value;
                            setConfigTimes(newTimes);
                          }}
                          className="bg-transparent border-none p-0 text-sm font-bold text-on-surface focus:ring-0"
                        />
                        {configTimes.length > 1 && (
                          <button onClick={() => removeTime(idx)} className="text-error ml-1 p-0.5">
                            <X size={14} />
                          </button>
                        )}
                      </div>
                    ))}
                    <button 
                      onClick={addTime}
                      className="flex items-center gap-1 text-sm font-bold text-primary bg-primary/10 px-3 py-1.5 rounded-lg"
                    >
                      <Plus size={16} /> Horário
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block font-label-caps text-on-surface-variant mb-2">Dose (Quantidade por vez)</label>
                  <div className="flex items-center gap-4 bg-surface-container-low p-2 rounded-xl w-fit">
                    <button onClick={() => setConfigDosage(Math.max(1, configDosage - 1))} className="p-2 rounded-lg bg-surface-container text-on-surface"><X size={16} className="hidden"/><span className="font-bold text-lg leading-none">-</span></button>
                    <span className="font-stats-num text-xl font-black w-8 text-center">{configDosage}</span>
                    <button onClick={() => setConfigDosage(configDosage + 1)} className="p-2 rounded-lg bg-surface-container text-on-surface"><Plus size={16} /></button>
                  </div>
                </div>

                <button 
                  onClick={saveConfig}
                  className="w-full py-4 mt-4 bg-primary text-on-primary font-bold rounded-xl shadow-md hover:brightness-110 transition-all active:scale-95"
                >
                  Salvar Receita
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </main>
  );
}
