import { useState, useEffect } from 'react';
import { Prescription, MedicationLog } from '../types';

export function useMedications(owner: string | null) {
  const [prescriptions, setPrescriptions] = useState<Record<string, Prescription>>({});
  const [logs, setLogs] = useState<MedicationLog[]>([]);

  useEffect(() => {
    if (owner) {
      const savedPrescriptions = localStorage.getItem(`med-prescriptions-${owner}`);
      const savedLogs = localStorage.getItem(`med-logs-${owner}`);
      
      if (savedPrescriptions) setPrescriptions(JSON.parse(savedPrescriptions));
      if (savedLogs) setLogs(JSON.parse(savedLogs));
    } else {
      setPrescriptions({});
      setLogs([]);
    }
  }, [owner]);

  const savePrescription = (itemId: string, prescription: Prescription) => {
    if (!owner) return;
    const newPrescriptions = { ...prescriptions, [itemId]: prescription };
    setPrescriptions(newPrescriptions);
    localStorage.setItem(`med-prescriptions-${owner}`, JSON.stringify(newPrescriptions));
  };

  const removePrescription = (itemId: string) => {
    if (!owner) return;
    const newPrescriptions = { ...prescriptions };
    delete newPrescriptions[itemId];
    setPrescriptions(newPrescriptions);
    localStorage.setItem(`med-prescriptions-${owner}`, JSON.stringify(newPrescriptions));
  };

  const logDose = (itemId: string, scheduledTime: string) => {
    if (!owner) return;
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    
    // Evita duplicidade no mesmo horário
    if (logs.some(l => l.itemId === itemId && l.date === today && l.scheduledTime === scheduledTime)) {
      return;
    }

    const newLog: MedicationLog = {
      id: Math.random().toString(36).substring(2, 9),
      itemId,
      date: today,
      scheduledTime,
      takenAt: new Date().toISOString()
    };

    const newLogs = [...logs, newLog];
    setLogs(newLogs);
    localStorage.setItem(`med-logs-${owner}`, JSON.stringify(newLogs));
  };

  const undoDose = (logId: string) => {
    if (!owner) return;
    const newLogs = logs.filter(l => l.id !== logId);
    setLogs(newLogs);
    localStorage.setItem(`med-logs-${owner}`, JSON.stringify(newLogs));
  };

  return {
    prescriptions,
    logs,
    savePrescription,
    removePrescription,
    logDose,
    undoDose
  };
}
