import { LEARNING_GAME_IDS, getMasteredGameCount } from '@/lib/games/wordProgress';
import type { GameId } from '@/lib/games/types';
import type { Category, Word } from '@/lib/vocabulary';

export interface LearningProgress {
  learned: number;
  review: number;
  total: number;
}

export interface CategoryOption {
  value: string;
  label: string;
  progress: LearningProgress;
}

export const FAVORITES_OPTION_ID = '__favorites__';

function getProgress(words: Word[], total: number, gameId?: GameId): LearningProgress {
  const review = words.filter((word) => word.learning_status === 'review').length;
  const learned = words.reduce((sum, word) => {
    if (word.learning_status === 'review') return sum;
    return sum + (gameId ? (word.game_progress?.[gameId]?.mastered ? 1 : 0) : getMasteredGameCount(word));
  }, 0);
  return { learned, review: gameId ? review : review * LEARNING_GAME_IDS.length, total };
}

export function getLearningProgress(words: Word[]): LearningProgress {
  const progress = getProgress(words, words.length * LEARNING_GAME_IDS.length);
  return {
    learned: progress.learned / LEARNING_GAME_IDS.length,
    review: progress.review / LEARNING_GAME_IDS.length,
    total: words.length,
  };
}

export function getGameProgress(words: Word[], gameId: GameId): LearningProgress {
  return getProgress(words, words.length, gameId);
}

function matchesCategoryFilter(word: Pick<Word, 'category_id' | 'is_favorite'>, categoryIds: string[]): boolean {
  if (categoryIds.length === 0) return true;
  return categoryIds.some((id) => id === FAVORITES_OPTION_ID ? word.is_favorite : word.category_id === id);
}

export function getSelectionProgress(words: Word[], categoryIds: string[]): LearningProgress {
  return getLearningProgress(categoryIds.length === 0 ? words : words.filter((word) => matchesCategoryFilter(word, categoryIds)));
}

export function getCategoryOptions(categories: Category[], words: Word[], excludeFavorites = false): CategoryOption[] {
  const wordsByCategory = new Map<string, Word[]>();
  for (const word of words) {
    if (!word.category_id) continue;
    const list = wordsByCategory.get(word.category_id) ?? [];
    list.push(word);
    wordsByCategory.set(word.category_id, list);
  }
  const baseOptions = categories.map((category) => ({
    value: category.id,
    label: category.name,
    progress: getLearningProgress(wordsByCategory.get(category.id) ?? []),
  }));
  if (excludeFavorites) return baseOptions;
  const favoriteWords = words.filter((word) => word.is_favorite);
  return [
    { value: FAVORITES_OPTION_ID, label: 'Favoriler', progress: getLearningProgress(favoriteWords) },
    ...baseOptions,
  ];
}
