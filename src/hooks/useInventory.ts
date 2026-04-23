import { useState, useEffect } from 'react';
import { InventoryItem } from '../types';
import { supabase } from '../lib/supabase';

const LS_KEY = 'domestic-inventory-fallback';

export function useInventory(owner: string | null) {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (owner) {
      fetchItems();
    } else {
      setItems([]);
      setLoading(false);
    }
  }, [owner]);

  const fetchItems = async () => {
    if (!owner) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('inventory')
        .select('*')
        .eq('owner', owner)
        .order('name');
      if (error) throw error;
      setItems(data as InventoryItem[]);
    } catch (err) {
      console.error('Supabase Error (falling back to LocalStorage):', err);
      const saved = localStorage.getItem(`${LS_KEY}-${owner}`);
      if (saved) setItems(JSON.parse(saved));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!loading && items.length > 0 && owner) {
      localStorage.setItem(`${LS_KEY}-${owner}`, JSON.stringify(items));
    }
  }, [items, loading, owner]);

  const addItem = async (item: Omit<InventoryItem, 'id' | 'owner'>) => {
    if (!owner) return;
    
    // Create a temporary ID for the optimistic UI
    const tempId = 'temp-' + Math.random().toString(36).substring(2, 9);
    const newItem = { ...item, id: tempId, owner } as InventoryItem;
    
    setItems(prev => [...prev, newItem]);
    
    try {
      // Don't send the temp ID, let Supabase generate a UUID
      const { data, error } = await supabase
        .from('inventory')
        .insert([{
          name: item.name,
          category: item.category,
          minQty: item.minQty,
          currentQty: item.currentQty,
          unit: item.unit,
          inCart: item.inCart || false,
          shoppingQty: item.shoppingQty || 0,
          price: item.price || 0,
          owner: owner
        }])
        .select();

      if (error) throw error;
      if (data && data.length > 0) {
        setItems(prev => prev.map(i => i.id === tempId ? data[0] : i));
      }
    } catch (e) {
      console.error("Erro ao inserir no Supabase:", e);
      // Optional: show a message to the user that save failed
    }
  };

  const updateItem = async (id: string, updates: Partial<InventoryItem>) => {
    setItems(prev => prev.map(item => item.id === id ? { ...item, ...updates } : item));
    try {
      await supabase
        .from('inventory')
        .update(updates)
        .eq('id', id)
        .eq('owner', owner);
    } catch (e) {
      console.error("Failed to update Supabase", e);
    }
  };

  const updateQuantity = async (id: string, delta: number) => {
    const item = items.find(i => i.id === id);
    if (!item) return;
    const newQty = Math.max(0, item.currentQty + delta);
    await updateItem(id, { currentQty: newQty });
  };

  const toggleInCart = async (id: string) => {
    const item = items.find(i => i.id === id);
    if (!item) return;

    if (!item.inCart) {
      // User marking as Bought → add shoppingQty to stock
      const buyAmount = item.shoppingQty || 1;
      const newQty = item.currentQty + buyAmount;
      await updateItem(id, { inCart: true, currentQty: newQty, lastPurchasedQty: buyAmount });
    } else {
      // Unmarking: revert the qty so item goes back to pending
      const revertQty = item.lastPurchasedQty || 1;
      const newQty = Math.max(0, item.currentQty - revertQty);
      await updateItem(id, { inCart: false, currentQty: newQty, lastPurchasedQty: undefined });
    }
  };

  const clearBought = async () => {
    const boughtItems = items.filter(i => i.inCart);
    
    // Clear inCart and shoppingQty for all bought items
    setItems(prev => prev.map(item => 
      item.inCart ? { ...item, inCart: false, shoppingQty: 0 } : item
    ));
    
    try {
      if (boughtItems.length > 0) {
        await Promise.all(boughtItems.map(item => 
          supabase
            .from('inventory')
            .update({ inCart: false, shoppingQty: 0 })
            .eq('id', item.id)
            .eq('owner', owner)
        ));
      }
    } catch (e) {
      console.error("Failed to clear bought flags in Supabase", e);
    }
  };

  return {
    items,
    loading,
    addItem,
    updateItem,
    updateQuantity,
    toggleInCart,
    clearBought
  };
}
