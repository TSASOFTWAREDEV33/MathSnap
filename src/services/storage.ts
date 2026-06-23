import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SavedSolution } from '../types';

const INDEX_KEY = 'mv_solutions_index';
const KEY_PREFIX = 'mv_solution_';

export async function saveSolution(solution: SavedSolution): Promise<void> {
  await AsyncStorage.setItem(KEY_PREFIX + solution.id, JSON.stringify(solution));
  const index = await getIndex();
  if (!index.includes(solution.id)) {
    index.unshift(solution.id);
    await AsyncStorage.setItem(INDEX_KEY, JSON.stringify(index));
  }
}

export async function getAllSolutions(): Promise<SavedSolution[]> {
  const index = await getIndex();
  const results = await Promise.all(
    index.map(async (id) => {
      const data = await AsyncStorage.getItem(KEY_PREFIX + id);
      return data ? (JSON.parse(data) as SavedSolution) : null;
    })
  );
  return results.filter((s): s is SavedSolution => s !== null);
}

export async function getSolution(id: string): Promise<SavedSolution | null> {
  const data = await AsyncStorage.getItem(KEY_PREFIX + id);
  return data ? (JSON.parse(data) as SavedSolution) : null;
}

export async function deleteSolution(id: string): Promise<void> {
  await AsyncStorage.removeItem(KEY_PREFIX + id);
  const index = await getIndex();
  await AsyncStorage.setItem(INDEX_KEY, JSON.stringify(index.filter((i) => i !== id)));
}

async function getIndex(): Promise<string[]> {
  const data = await AsyncStorage.getItem(INDEX_KEY);
  return data ? (JSON.parse(data) as string[]) : [];
}
