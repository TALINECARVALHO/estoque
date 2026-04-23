import { useState, useEffect } from 'react';
import { useInventory } from './hooks/useInventory';
import { useMedications } from './hooks/useMedications';
import { TopAppBar } from './components/TopAppBar';
import { BottomNavBar, TabType } from './components/BottomNavBar';
import { InventoryView } from './components/InventoryView';
import { ShoppingListView } from './components/ShoppingListView';
import { AddItemView } from './components/AddItemView';
import { LoginView } from './components/LoginView';
import { AdminView } from './components/AdminView';
import { MedicationTrackerView } from './components/MedicationTrackerView';

export default function App() {
  const [currentTab, setCurrentTab] = useState<TabType>('inventory');
  const [owner, setOwner] = useState<string | null>(localStorage.getItem('inventory-owner'));
  
  const { items, addItem, updateItem, updateQuantity, toggleInCart, clearBought } = useInventory(owner);
  const { prescriptions, logs, savePrescription, logDose } = useMedications(owner);

  // Verificador de notificações de atraso (roda a cada minuto se o app estiver aberto)
  useEffect(() => {
    if (!owner || items.length === 0 || Object.keys(prescriptions).length === 0) return;

    const checkNotifications = () => {
      if (!('Notification' in window) || Notification.permission !== 'granted') return;

      const today = new Date().toISOString().split('T')[0];
      const now = new Date();
      
      const medications = items.filter(i => i.category === 'Remédios');
      
      medications.forEach(med => {
        const p = prescriptions[med.id];
        if (!p) return;

        p.times.forEach(t => {
          const log = logs.find(l => l.itemId === med.id && l.date === today && l.scheduledTime === t);
          if (log) return; // Já tomou

          const [hours, mins] = t.split(':').map(Number);
          const scheduledDate = new Date();
          scheduledDate.setHours(hours, mins, 0, 0);
          
          const diffMs = now.getTime() - scheduledDate.getTime();
          // Atrasado mais de 60 minutos (e menos de 65 minutos para notificar apenas uma vez)
          if (diffMs > 60 * 60 * 1000 && diffMs < 65 * 60 * 1000) {
            new Notification('Lembrete de Remédio!', {
              body: `Você esqueceu de tomar ${med.name} às ${t}?`,
              icon: '/icon-192x192.png'
            });
          }
        });
      });
    };

    const intervalId = setInterval(checkNotifications, 60 * 1000); // Check every minute
    return () => clearInterval(intervalId);
  }, [items, prescriptions, logs, owner]);

  if (!owner) {
    return <LoginView onLogin={(name) => {
      const formatted = name.toLowerCase().trim();
      localStorage.setItem('inventory-owner', formatted);
      setOwner(formatted);
    }} />;
  }

  return (
    <div className="min-h-screen bg-[#d5d8f9] w-full flex justify-center items-start">
      <div className="w-full max-w-[430px] min-h-screen bg-surface-bright flex flex-col relative shadow-[0_0_40px_rgba(0,0,0,0.1)] overflow-x-hidden ring-1 ring-black/5">
        <TopAppBar 
          title={
            currentTab === 'inventory' ? 'Meu Estoque' :
            currentTab === 'shopping' ? 'Lista de Compras' :
            currentTab === 'medication' ? 'Saúde' :
            currentTab === 'admin' ? 'Administração' :
            currentTab === 'add-shopping' ? 'Item Avulso (Lista)' :
            'Adicionar Item'
          }
          icon={(currentTab.startsWith('add') || currentTab === 'admin') ? 'close' : 'package'}
          onIconClick={(currentTab.startsWith('add') || currentTab === 'admin') ? () => setCurrentTab('inventory') : undefined}
          ownerName={owner}
          onAdminClick={owner === 'taline' ? () => setCurrentTab('admin') : undefined}
          onLogout={() => {
            localStorage.removeItem('inventory-owner');
            setOwner(null);
            setCurrentTab('inventory');
          }}
        />

        <div className="flex-1 flex flex-col w-full">
          {currentTab === 'inventory' && (
            <InventoryView 
              items={items} 
              onUpdateItem={updateItem}
              onNavigateAdd={() => setCurrentTab('add-inventory')}
            />
          )}

          {currentTab === 'shopping' && (
            <ShoppingListView 
              items={items}
              onUpdateQty={(id, delta) => {
                const item = items.find(i => i.id === id);
                if (item) updateItem(id, { shoppingQty: Math.max(0, (item.shoppingQty || 1) + delta) });
              }}
              onToggleInCart={toggleInCart}
              onClearBought={clearBought}
              onNavigateAdd={() => setCurrentTab('add-shopping')}
              onUpdatePrice={(id, price) => updateItem(id, { price })}
              onUpdateItem={updateItem}
            />
          )}

          {currentTab === 'medication' && (
            <MedicationTrackerView 
              items={items}
              prescriptions={prescriptions}
              logs={logs}
              onSavePrescription={savePrescription}
              onLogDose={logDose}
              onUpdateQty={(id, delta) => updateQuantity(id, delta)}
              onNavigateAdd={() => setCurrentTab('add-medication')}
            />
          )}
          
          {(currentTab === 'add-inventory' || currentTab === 'add-shopping' || currentTab === 'add-medication') && (
            <AddItemView 
              isShoppingMode={currentTab === 'add-shopping'}
              defaultCategory={currentTab === 'add-medication' ? 'Remédios' : undefined}
              existingItems={items}
              onAdd={(item) => {
                addItem(item);
                setCurrentTab(currentTab === 'add-shopping' ? 'shopping' : currentTab === 'add-medication' ? 'medication' : 'inventory');
              }}
              onUpdate={(id, updates) => {
                updateItem(id, updates);
                setCurrentTab(currentTab === 'add-shopping' ? 'shopping' : currentTab === 'add-medication' ? 'medication' : 'inventory');
              }}
              onCancel={() => setCurrentTab(currentTab === 'add-shopping' ? 'shopping' : currentTab === 'add-medication' ? 'medication' : 'inventory')}
            />
          )}

          {currentTab === 'admin' && (
            owner === 'taline' ? <AdminView /> : <InventoryView items={items} onUpdateItem={updateItem} onNavigateAdd={() => setCurrentTab('add-inventory')} />
          )}
        </div>

        {!currentTab.startsWith('add') && (currentTab !== 'admin' || owner === 'taline') && (
          <BottomNavBar 
            currentTab={currentTab} 
            onChangeTab={setCurrentTab} 
          />
        )}
      </div>
    </div>
  );
}

