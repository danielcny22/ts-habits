import { parseTodayKey } from './utils.ts';

/**
 * Represents a single habit with its name and creation date.
 */
export type Habit = {
  name: string;
  createdAt: string; // Date string in YYYY-MM-DD format
};

/**
 * Represents all habit data including the list of habits
 * and their completion records by day.
 * 
 * Example:
 * {
 *   habits: [{ name: "gym", createdAt: "2024-01-15" }],
 *   completions: {
 *     "2024-01-15": ["gym", "water"],
 *     "2024-01-16": ["gym"]
 *   }
 * }
 */
export type HabitData = {
  habits: Habit[];
  completions: Record<string, string[]>; // dayKey -> array of habit names
};

/**
 * Normalizes a habit name by trimming whitespace and converting to lowercase.
 * This ensures we can match habits consistently (e.g., "Gym" and "gym" are the same).
 * 
 * @param name - The habit name to normalize
 * @returns The normalized habit name
 */
function normalizeHabitName(name: string): string {
  return name.trim().toLowerCase();
}

/**
 * Gets the previous day's key (YYYY-MM-DD format) from a given day key.
 * Used for calculating streaks by going backwards day by day.
 * 
 * @param dayKey - The current day key in YYYY-MM-DD format
 * @returns The previous day's key in YYYY-MM-DD format
 */
function getPreviousDayKey(dayKey: string): string {
  // Parse the day key into a Date object
  const date = new Date(dayKey);
  
  // Subtract one day (in milliseconds)
  date.setDate(date.getDate() - 1);
  
  // Convert back to YYYY-MM-DD format
  return parseTodayKey(date);
}

/**
 * Checks if a habit with the given name already exists in the data.
 * Uses normalized names for comparison (case-insensitive, trimmed).
 * 
 * @param data - The habit data to search
 * @param name - The habit name to check
 * @returns True if the habit already exists, false otherwise
 */
function habitExists(data: HabitData, name: string): boolean {
  const normalizedName = normalizeHabitName(name);
  return data.habits.some(habit => normalizeHabitName(habit.name) === normalizedName);
}

/**
 * Adds a new habit to the data.
 * Prevents duplicates by checking if a habit with the same name (case-insensitive) already exists.
 * 
 * @param data - The current habit data
 * @param name - The name of the habit to add
 * @returns A new HabitData object with the habit added
 */
export function addHabit(data: HabitData, name: string): HabitData {
  const normalizedName = normalizeHabitName(name);
  
  // Check if habit already exists (case-insensitive)
  if (habitExists(data, name)) {
    // Return data unchanged if habit already exists
    return data;
  }
  
  // Create new habit with current date as creation date
  const today = parseTodayKey(new Date());
  const newHabit: Habit = {
    name: name.trim(), // Store with original casing but trimmed
    createdAt: today
  };
  
  // Return new data with the habit added
  return {
    habits: [...data.habits, newHabit],
    completions: { ...data.completions }
  };
}

/**
 * Removes a habit from the data.
 * Also removes all completion records for this habit across all days.
 * 
 * @param data - The current habit data
 * @param name - The name of the habit to remove
 * @returns A new HabitData object with the habit removed
 */
export function removeHabit(data: HabitData, name: string): HabitData {
  const normalizedName = normalizeHabitName(name);
  
  // Filter out the habit from the habits array
  const updatedHabits = data.habits.filter(
    habit => normalizeHabitName(habit.name) !== normalizedName
  );
  
  // Remove the habit from all completion records
  const updatedCompletions: Record<string, string[]> = {};
  for (const [dayKey, habitNames] of Object.entries(data.completions)) {
    // Filter out the removed habit from this day's completions
    const filteredNames = habitNames.filter(
      habitName => normalizeHabitName(habitName) !== normalizedName
    );
    // Only keep days that still have completions
    if (filteredNames.length > 0) {
      updatedCompletions[dayKey] = filteredNames;
    }
  }
  
  return {
    habits: updatedHabits,
    completions: updatedCompletions
  };
}

/**
 * Marks a habit as completed for a specific day.
 * If the habit is already checked for that day, does nothing.
 * 
 * @param data - The current habit data
 * @param name - The name of the habit to check
 * @param dayKey - The day key in YYYY-MM-DD format
 * @returns A new HabitData object with the habit checked for that day
 */
export function checkHabit(data: HabitData, name: string, dayKey: string): HabitData {
  const normalizedName = normalizeHabitName(name);
  const dayCompletions = data.completions[dayKey] || [];
  
  // Check if habit is already completed for this day
  const alreadyChecked = dayCompletions.some(
    habitName => normalizeHabitName(habitName) === normalizedName
  );
  
  if (alreadyChecked) {
    // Already checked, return data unchanged
    return data;
  }
  
  // Add the habit to this day's completions
  // Use the original name from the habits list if found, otherwise use the provided name
  const habit = data.habits.find(h => normalizeHabitName(h.name) === normalizedName);
  const habitNameToStore = habit ? habit.name : name.trim();
  
  return {
    habits: [...data.habits],
    completions: {
      ...data.completions,
      [dayKey]: [...dayCompletions, habitNameToStore]
    }
  };
}

/**
 * Unmarks a habit as completed for a specific day.
 * If the habit is not checked for that day, does nothing.
 * 
 * @param data - The current habit data
 * @param name - The name of the habit to uncheck
 * @param dayKey - The day key in YYYY-MM-DD format
 * @returns A new HabitData object with the habit unchecked for that day
 */
export function uncheckHabit(data: HabitData, name: string, dayKey: string): HabitData {
  const normalizedName = normalizeHabitName(name);
  const dayCompletions = data.completions[dayKey] || [];
  
  // Filter out the habit from this day's completions
  const updatedCompletions = dayCompletions.filter(
    habitName => normalizeHabitName(habitName) !== normalizedName
  );
  
  // Create updated completions object
  const newCompletions = { ...data.completions };
  
  if (updatedCompletions.length === 0) {
    // If no completions left for this day, remove the day key entirely
    delete newCompletions[dayKey];
  } else {
    // Otherwise, update the day's completions
    newCompletions[dayKey] = updatedCompletions;
  }
  
  return {
    habits: [...data.habits],
    completions: newCompletions
  };
}

/**
 * Gets the status of all habits for a specific day.
 * Returns an array showing which habits are done and which are not.
 * 
 * @param data - The current habit data
 * @param dayKey - The day key in YYYY-MM-DD format
 * @returns An array of objects with habit name and done status
 */
export function getTodayStatus(data: HabitData, dayKey: string): { name: string; done: boolean }[] {
  const dayCompletions = data.completions[dayKey] || [];
  const completedNames = new Set(
    dayCompletions.map(name => normalizeHabitName(name))
  );
  
  // Return status for all habits
  return data.habits.map(habit => ({
    name: habit.name,
    done: completedNames.has(normalizeHabitName(habit.name))
  }));
}

/**
 * Calculates the current streak for a habit.
 * A streak counts consecutive days (going backwards from dayKey) where the habit is checked.
 * The streak ends when we hit a day where the habit is not checked.
 * 
 * Example: If today is 2024-01-20 and the habit was checked on:
 * - 2024-01-20 ✓
 * - 2024-01-19 ✓
 * - 2024-01-18 ✓
 * - 2024-01-17 ✗ (not checked)
 * Then the streak is 3 (days 18, 19, 20).
 * 
 * @param data - The current habit data
 * @param name - The name of the habit
 * @param dayKey - The day key to end the streak calculation at (usually today)
 * @returns The number of consecutive days in the streak
 */
export function getStreak(data: HabitData, name: string, dayKey: string): number {
  const normalizedName = normalizeHabitName(name);
  let currentDay = dayKey;
  let streak = 0;
  
  // Go backwards day by day, counting consecutive days where the habit is checked
  while (true) {
    const dayCompletions = data.completions[currentDay] || [];
    const isChecked = dayCompletions.some(
      habitName => normalizeHabitName(habitName) === normalizedName
    );
    
    if (!isChecked) {
      // Streak broken - stop counting
      break;
    }
    
    // Habit was checked on this day - increment streak
    streak++;
    
    // Move to the previous day
    currentDay = getPreviousDayKey(currentDay);
    
    // Safety check: prevent infinite loops (though unlikely with dates)
    // If we go back too far (more than 10,000 days = ~27 years), stop
    if (streak > 10000) {
      break;
    }
  }
  
  return streak;
}

