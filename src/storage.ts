import AsyncStorage from '@react-native-async-storage/async-storage';
import { MileageState } from './types';

const STORAGE_KEY = 'spark-miles-state-v1';

export const emptyState: MileageState = {
  trips: [],
  expenses: []
};

export async function loadMileageState(): Promise<MileageState> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return emptyState;

  try {
    const parsed = JSON.parse(raw) as MileageState;
    return {
      trips: Array.isArray(parsed.trips) ? parsed.trips : [],
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : []
    };
  } catch {
    return emptyState;
  }
}

export async function saveMileageState(state: MileageState) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
