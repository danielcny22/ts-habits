import * as readline from 'node:readline';
import { join } from 'node:path';
import { getTodayKey, safeReadJson, safeWriteJson } from './utils.ts';
import {
  addHabit,
  removeHabit,
  checkHabit,
  uncheckHabit,
  getTodayStatus,
  getStreak
} from './habits.ts';
import type { HabitData } from './habits.ts';

// Path to the data file where we store all habit data
// process.cwd() gives us the current working directory (project root)
const DATA_FILE = join(process.cwd(), 'data', 'habits.json');

// Global variable to hold our habit data
let habitData: HabitData;

/**
 * Loads habit data from the JSON file.
 * If the file doesn't exist, initializes with empty data.
 */
function loadData(): HabitData {
  const loaded = safeReadJson(DATA_FILE);
  
  if (loaded === null) {
    // File doesn't exist - start with empty data
    console.log('No existing data found. Starting fresh!');
    return {
      habits: [],
      completions: {}
    };
  }
  
  // Validate that the loaded data has the right structure
  const data = loaded as HabitData;
  if (!data.habits || !data.completions) {
    console.log('Data file is invalid. Starting fresh!');
    return {
      habits: [],
      completions: {}
    };
  }
  
  console.log(`Loaded ${data.habits.length} habit(s) from data file.`);
  return data;
}

/**
 * Saves the current habit data to the JSON file.
 */
function saveData(): void {
  try {
    safeWriteJson(DATA_FILE, habitData);
  } catch (error) {
    console.error('Error saving data:', error);
  }
}

/**
 * Checks if a habit exists in the data (case-insensitive).
 * 
 * @param name - The habit name to check
 * @returns True if the habit exists, false otherwise
 */
function habitExists(name: string): boolean {
  const normalized = name.trim().toLowerCase();
  return habitData.habits.some(
    habit => habit.name.trim().toLowerCase() === normalized
  );
}

/**
 * Finds a habit by name (case-insensitive) and returns its actual name.
 * 
 * @param name - The habit name to find
 * @returns The actual habit name if found, null otherwise
 */
function findHabitName(name: string): string | null {
  const normalized = name.trim().toLowerCase();
  const habit = habitData.habits.find(
    h => h.name.trim().toLowerCase() === normalized
  );
  return habit ? habit.name : null;
}

/**
 * Handles the "add" command to add a new habit.
 * 
 * @param args - Array of command arguments (should contain habit name)
 */
function handleAdd(args: string[]): void {
  if (args.length === 0) {
    console.log('Usage: add <name>');
    console.log('Example: add gym');
    return;
  }
  
  const name = args.join(' ').trim();
  
  if (name.length === 0) {
    console.log('Error: Habit name cannot be empty.');
    return;
  }
  
  // Check if habit already exists
  if (habitExists(name)) {
    console.log(`Habit "${name}" already exists.`);
    return;
  }
  
  // Add the habit
  habitData = addHabit(habitData, name);
  saveData();
  console.log(`✓ Added habit: "${name}"`);
}

/**
 * Handles the "list" command to show all habits.
 */
function handleList(): void {
  if (habitData.habits.length === 0) {
    console.log('No habits yet. Use "add <name>" to create one.');
    return;
  }
  
  console.log('\nYour habits:');
  habitData.habits.forEach((habit, index) => {
    console.log(`  ${index + 1}. ${habit.name} (created: ${habit.createdAt})`);
  });
  console.log();
}

/**
 * Handles the "check" command to mark a habit as done for today.
 * 
 * @param args - Array of command arguments (should contain habit name)
 */
function handleCheck(args: string[]): void {
  if (args.length === 0) {
    console.log('Usage: check <name>');
    console.log('Example: check gym');
    return;
  }
  
  const name = args.join(' ').trim();
  const actualName = findHabitName(name);
  
  if (!actualName) {
    console.log(`Error: Habit "${name}" not found.`);
    console.log('Use "list" to see all habits.');
    return;
  }
  
  const today = getTodayKey();
  const beforeData = habitData;
  habitData = checkHabit(habitData, actualName, today);
  
  // Check if anything changed
  if (beforeData === habitData || 
      JSON.stringify(beforeData.completions[today]) === 
      JSON.stringify(habitData.completions[today])) {
    console.log(`"${actualName}" is already checked for today.`);
  } else {
    saveData();
    console.log(`✓ Checked "${actualName}" for today (${today})`);
  }
}

/**
 * Handles the "uncheck" command to unmark a habit for today.
 * 
 * @param args - Array of command arguments (should contain habit name)
 */
function handleUncheck(args: string[]): void {
  if (args.length === 0) {
    console.log('Usage: uncheck <name>');
    console.log('Example: uncheck gym');
    return;
  }
  
  const name = args.join(' ').trim();
  const actualName = findHabitName(name);
  
  if (!actualName) {
    console.log(`Error: Habit "${name}" not found.`);
    console.log('Use "list" to see all habits.');
    return;
  }
  
  const today = getTodayKey();
  const beforeData = habitData;
  habitData = uncheckHabit(habitData, actualName, today);
  
  // Check if anything changed
  if (beforeData === habitData || 
      JSON.stringify(beforeData.completions[today]) === 
      JSON.stringify(habitData.completions[today])) {
    console.log(`"${actualName}" is not checked for today.`);
  } else {
    saveData();
    console.log(`✓ Unchecked "${actualName}" for today (${today})`);
  }
}

/**
 * Handles the "today" command to show today's status for all habits.
 */
function handleToday(): void {
  const today = getTodayKey();
  const status = getTodayStatus(habitData, today);
  
  if (status.length === 0) {
    console.log('No habits yet. Use "add <name>" to create one.');
    return;
  }
  
  console.log(`\nToday's status (${today}):`);
  status.forEach(item => {
    const mark = item.done ? '✓' : '○';
    console.log(`  ${mark} ${item.name}`);
  });
  console.log();
}

/**
 * Handles the "streak" command to show the current streak for a habit.
 * 
 * @param args - Array of command arguments (should contain habit name)
 */
function handleStreak(args: string[]): void {
  if (args.length === 0) {
    console.log('Usage: streak <name>');
    console.log('Example: streak gym');
    return;
  }
  
  const name = args.join(' ').trim();
  const actualName = findHabitName(name);
  
  if (!actualName) {
    console.log(`Error: Habit "${name}" not found.`);
    console.log('Use "list" to see all habits.');
    return;
  }
  
  const today = getTodayKey();
  const streak = getStreak(habitData, actualName, today);
  
  if (streak === 0) {
    console.log(`"${actualName}" has no current streak.`);
  } else {
    console.log(`"${actualName}" has a streak of ${streak} day(s)! 🔥`);
  }
}

/**
 * Handles the "help" command to show available commands.
 */
function handleHelp(): void {
  console.log('\nAvailable commands:');
  console.log('  add <name>        - Add a new habit');
  console.log('  list              - List all habits');
  console.log('  check <name>      - Mark a habit as done for today');
  console.log('  uncheck <name>    - Unmark a habit for today');
  console.log('  today             - Show today\'s status for all habits');
  console.log('  streak <name>     - Show the current streak for a habit');
  console.log('  help              - Show this help message');
  console.log('  q / quit          - Exit the program');
  console.log();
}

/**
 * Processes a command entered by the user.
 * 
 * @param input - The full command line input from the user
 */
function processCommand(input: string): void {
  // Trim whitespace and split into command and arguments
  const trimmed = input.trim();
  if (trimmed.length === 0) {
    return; // Empty input, do nothing
  }
  
  const parts = trimmed.split(/\s+/);
  if (parts.length === 0) {
    return; // Should not happen, but TypeScript safety check
  }
  const command = parts[0].toLowerCase();
  const args = parts.slice(1);
  
  // Handle each command
  switch (command) {
    case 'add':
      handleAdd(args);
      break;
    case 'list':
      handleList();
      break;
    case 'check':
      handleCheck(args);
      break;
    case 'uncheck':
      handleUncheck(args);
      break;
    case 'today':
      handleToday();
      break;
    case 'streak':
      handleStreak(args);
      break;
    case 'help':
      handleHelp();
      break;
    case 'q':
    case 'quit':
      console.log('Goodbye! Keep up the good habits! 👋');
      process.exit(0);
      break;
    default:
      console.log(`Unknown command: "${command}"`);
      console.log('Type "help" to see available commands.');
      break;
  }
}

/**
 * Main function that starts the interactive CLI.
 */
function main(): void {
  // Load data from file (or initialize if file doesn't exist)
  habitData = loadData();
  
  // Create readline interface for interactive input
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: '> ' // Prompt shown before each command
  });
  
  // Show welcome message and help
  console.log('\n=== Habit Tracker ===');
  console.log('Type "help" to see available commands.');
  console.log('Type "q" or "quit" to exit.\n');
  
  // Show prompt
  rl.prompt();
  
  // Handle each line of input
  rl.on('line', (input: string) => {
    processCommand(input);
    rl.prompt(); // Show prompt again after processing command
  });
  
  // Handle Ctrl+C gracefully
  rl.on('SIGINT', () => {
    console.log('\n\nGoodbye! Keep up the good habits! 👋');
    rl.close();
    process.exit(0);
  });
}

// Start the program
main();

