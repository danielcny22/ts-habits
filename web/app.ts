/**
 * Habit Tracker Web Application
 * Self-contained TypeScript file for managing habits with localStorage persistence
 */

// Type definitions matching the CLI version
type Habit = {
  name: string;
  createdAt: string; // YYYY-MM-DD format
};

type HabitData = {
  habits: Habit[];
  completions: Record<string, string[]>; // dayKey -> array of habit names
};

// LocalStorage key for persisting data
const STORAGE_KEY = 'habitTrackerData';

/**
 * Gets today's date as a string in YYYY-MM-DD format.
 * Uses local timezone.
 * 
 * @returns A string representing today's date (e.g., "2024-01-15")
 */
function getTodayKey(): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = (today.getMonth() + 1).toString().padStart(2, '0');
  const day = today.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Normalizes a habit name by trimming whitespace and converting to lowercase.
 * Used for case-insensitive duplicate checking.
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
  const date = new Date(dayKey);
  date.setDate(date.getDate() - 1);
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Loads habit data from localStorage.
 * Returns empty data structure if nothing is stored.
 * 
 * @returns The loaded HabitData object
 */
function loadData(): HabitData {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return { habits: [], completions: {} };
    }
    const data = JSON.parse(stored) as HabitData;
    // Validate structure
    if (!data.habits || !data.completions) {
      return { habits: [], completions: {} };
    }
    return data;
  } catch (error) {
    console.error('Error loading data from localStorage:', error);
    return { habits: [], completions: {} };
  }
}

/**
 * Saves habit data to localStorage.
 * 
 * @param data - The HabitData object to save
 */
function saveData(data: HabitData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error('Error saving data to localStorage:', error);
    showError('Failed to save data. Please check browser storage settings.');
  }
}

/**
 * Checks if a habit with the given name already exists (case-insensitive).
 * 
 * @param data - The habit data to search
 * @param name - The habit name to check
 * @returns True if the habit exists, false otherwise
 */
function habitExists(data: HabitData, name: string): boolean {
  const normalized = normalizeHabitName(name);
  return data.habits.some(habit => normalizeHabitName(habit.name) === normalized);
}

/**
 * Adds a new habit to the data.
 * 
 * @param data - The current habit data
 * @param name - The name of the habit to add
 * @returns A new HabitData object with the habit added, or null if duplicate
 */
function addHabit(data: HabitData, name: string): HabitData | null {
  const trimmedName = name.trim();
  if (trimmedName.length === 0) {
    return null;
  }
  
  if (habitExists(data, trimmedName)) {
    return null; // Duplicate
  }
  
  const today = getTodayKey();
  const newHabit: Habit = {
    name: trimmedName,
    createdAt: today
  };
  
  return {
    habits: [...data.habits, newHabit],
    completions: { ...data.completions }
  };
}

/**
 * Toggles a habit's completion status for today.
 * 
 * @param data - The current habit data
 * @param name - The name of the habit
 * @param dayKey - The day key (usually today)
 * @returns A new HabitData object with the toggle applied
 */
function toggleHabit(data: HabitData, name: string, dayKey: string): HabitData {
  const normalized = normalizeHabitName(name);
  const dayCompletions = data.completions[dayKey] || [];
  
  // Check if habit is already completed for this day
  const isChecked = dayCompletions.some(
    habitName => normalizeHabitName(habitName) === normalized
  );
  
  let updatedCompletions: Record<string, string[]>;
  
  if (isChecked) {
    // Remove from completions
    const filtered = dayCompletions.filter(
      habitName => normalizeHabitName(habitName) !== normalized
    );
    updatedCompletions = { ...data.completions };
    if (filtered.length === 0) {
      delete updatedCompletions[dayKey];
    } else {
      updatedCompletions[dayKey] = filtered;
    }
  } else {
    // Add to completions
    const habit = data.habits.find(h => normalizeHabitName(h.name) === normalized);
    const habitNameToStore = habit ? habit.name : name.trim();
    updatedCompletions = {
      ...data.completions,
      [dayKey]: [...dayCompletions, habitNameToStore]
    };
  }
  
  return {
    habits: [...data.habits],
    completions: updatedCompletions
  };
}

/**
 * Calculates the current streak for a habit.
 * Counts consecutive days (going backwards from dayKey) where the habit is checked.
 * 
 * @param data - The habit data
 * @param name - The name of the habit
 * @param dayKey - The day key to end the streak calculation at (usually today)
 * @returns The number of consecutive days in the streak
 */
function getStreak(data: HabitData, name: string, dayKey: string): number {
  const normalized = normalizeHabitName(name);
  let currentDay = dayKey;
  let streak = 0;
  
  // Go backwards day by day, counting consecutive days where the habit is checked
  while (true) {
    const dayCompletions = data.completions[currentDay] || [];
    const isChecked = dayCompletions.some(
      habitName => normalizeHabitName(habitName) === normalized
    );
    
    if (!isChecked) {
      break; // Streak broken
    }
    
    streak++;
    currentDay = getPreviousDayKey(currentDay);
    
    // Safety check: prevent infinite loops
    if (streak > 10000) {
      break;
    }
  }
  
  return streak;
}

/**
 * Checks if a habit is completed for a specific day.
 * 
 * @param data - The habit data
 * @param name - The name of the habit
 * @param dayKey - The day key to check
 * @returns True if the habit is completed for that day
 */
function isHabitChecked(data: HabitData, name: string, dayKey: string): boolean {
  const normalized = normalizeHabitName(name);
  const dayCompletions = data.completions[dayKey] || [];
  return dayCompletions.some(
    habitName => normalizeHabitName(habitName) === normalized
  );
}

// Global state
let habitData: HabitData = loadData();

// DOM element references (will be set in DOMContentLoaded)
let habitInput: HTMLInputElement;
let addHabitBtn: HTMLButtonElement;
let habitsList: HTMLDivElement;
let todayKeyText: HTMLElement;
let errorText: HTMLElement;

/**
 * Shows an error message to the user.
 * 
 * @param message - The error message to display
 */
function showError(message: string): void {
  if (errorText) {
    errorText.textContent = message;
    // Clear error after 3 seconds
    setTimeout(() => {
      if (errorText) {
        errorText.textContent = '';
      }
    }, 3000);
  }
}

/**
 * Clears the error message.
 */
function clearError(): void {
  if (errorText) {
    errorText.textContent = '';
  }
}

/**
 * Renders the list of habits to the DOM.
 */
function renderHabits(): void {
  if (!habitsList) {
    throw new Error('habitsList element not found');
  }
  
  const today = getTodayKey();
  
  if (habitData.habits.length === 0) {
    habitsList.innerHTML = '<div class="empty-state">No habits yet. Add one above to get started!</div>';
    return;
  }
  
  let html = '';
  
  for (const habit of habitData.habits) {
    const isChecked = isHabitChecked(habitData, habit.name, today);
    const streak = getStreak(habitData, habit.name, today);
    
    html += `
      <div class="habit-item">
        <input 
          type="checkbox" 
          class="habit-checkbox" 
          data-habit-name="${habit.name}"
          ${isChecked ? 'checked' : ''}
        >
        <span class="habit-name">${habit.name}</span>
        ${streak > 0 ? `<span class="streak-badge">🔥 ${streak} day${streak !== 1 ? 's' : ''}</span>` : ''}
      </div>
    `;
  }
  
  habitsList.innerHTML = html;
  
  // Attach event listeners to checkboxes
  const checkboxes = habitsList.querySelectorAll('.habit-checkbox');
  checkboxes.forEach(checkbox => {
    checkbox.addEventListener('change', (e) => {
      const target = e.target as HTMLInputElement;
      const habitName = target.getAttribute('data-habit-name');
      if (habitName) {
        habitData = toggleHabit(habitData, habitName, today);
        saveData(habitData);
        renderHabits();
        clearError();
      }
    });
  });
}

/**
 * Handles adding a new habit.
 */
function handleAddHabit(): void {
  if (!habitInput) {
    throw new Error('habitInput element not found');
  }
  
  const name = habitInput.value.trim();
  
  if (name.length === 0) {
    showError('Habit name cannot be empty.');
    return;
  }
  
  const updated = addHabit(habitData, name);
  
  if (!updated) {
    if (habitExists(habitData, name)) {
      showError(`Habit "${name}" already exists.`);
    } else {
      showError('Failed to add habit.');
    }
    return;
  }
  
  habitData = updated;
  saveData(habitData);
  habitInput.value = '';
  renderHabits();
  clearError();
}

/**
 * Initializes the application when the DOM is ready.
 */
function init(): void {
  // Get all required DOM elements
  habitInput = document.getElementById('habitInput') as HTMLInputElement;
  addHabitBtn = document.getElementById('addHabitBtn') as HTMLButtonElement;
  habitsList = document.getElementById('habitsList') as HTMLDivElement;
  todayKeyText = document.getElementById('todayKeyText') as HTMLElement;
  errorText = document.getElementById('errorText') as HTMLElement;
  
  // Validate that all required elements exist
  if (!habitInput) {
    throw new Error('Required element "habitInput" not found');
  }
  if (!addHabitBtn) {
    throw new Error('Required element "addHabitBtn" not found');
  }
  if (!habitsList) {
    throw new Error('Required element "habitsList" not found');
  }
  if (!todayKeyText) {
    throw new Error('Required element "todayKeyText" not found');
  }
  if (!errorText) {
    throw new Error('Required element "errorText" not found');
  }
  
  // Set today's date
  todayKeyText.textContent = `Today: ${getTodayKey()}`;
  
  // Attach event listeners
  addHabitBtn.addEventListener('click', handleAddHabit);
  
  // Allow adding habit by pressing Enter in the input field
  habitInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      handleAddHabit();
    }
  });
  
  // Initial render
  renderHabits();
}

// Wait for DOM to be ready before initializing
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  // DOM is already ready
  init();
}

