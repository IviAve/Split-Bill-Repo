
import AsyncStorage from "@react-native-async-storage/async-storage";

import type { BillItem, Person } from "@/context/BillContext";
import type { Receipt } from "@/storage/receiptStorage";

export type BillHistoryEntry = {
  id: string;
  completedAt: string;
  receipt: Receipt | null;
  items: BillItem[];
  people: Person[];
  total: number;
};

const HISTORY_STORAGE_KEY = "@split_bill/history";

// Взимане на всички приключени сметки
export async function getBillHistory(): Promise<BillHistoryEntry[]> {
  try {
    const stored = await AsyncStorage.getItem(HISTORY_STORAGE_KEY);

    if (!stored) return [];

    const parsed = JSON.parse(stored);

    if (!Array.isArray(parsed)) return [];

    return parsed as BillHistoryEntry[];
  } catch (error) {
    console.error("Error reading bill history:", error);
    return [];
  }
}

// Запазване на приключена сметка
export async function saveBillHistory(
  entry: BillHistoryEntry
): Promise<void> {
  try {
    const history = await getBillHistory();

    const updatedHistory = [
      entry,
      ...history.filter((item) => item.id !== entry.id),
    ];

    await AsyncStorage.setItem(
      HISTORY_STORAGE_KEY,
      JSON.stringify(updatedHistory)
    );
  } catch (error) {
    console.error("Error saving bill history:", error);
    throw error;
  }
}

// Изтриване на конкретна сметка
export async function deleteBillHistory(
  id: string
): Promise<void> {
  try {
    const history = await getBillHistory();

    const updatedHistory = history.filter(
      (item) => item.id !== id
    );

    await AsyncStorage.setItem(
      HISTORY_STORAGE_KEY,
      JSON.stringify(updatedHistory)
    );
  } catch (error) {
    console.error("Error deleting bill history:", error);
    throw error;
  }
}

// Изтриване на цялата история
export async function clearBillHistory(): Promise<void> {
  try {
    await AsyncStorage.removeItem(HISTORY_STORAGE_KEY);
  } catch (error) {
    console.error("Error clearing bill history:", error);
    throw error;
  }
}
