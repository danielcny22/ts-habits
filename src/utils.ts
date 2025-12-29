import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Gets today's date as a string in YYYY-MM-DD format.
 * This format is useful for storing daily data (like habit tracking).
 * 
 * @returns A string representing today's date (e.g., "2024-01-15")
 */
export function getTodayKey(): string {
  const today = new Date();
  return parseTodayKey(today);
}

/**
 * Converts a Date object to a YYYY-MM-DD string format.
 * This is a helper function used by getTodayKey().
 * 
 * @param date - The Date object to convert
 * @returns A string in YYYY-MM-DD format (e.g., "2024-01-15")
 */
export function parseTodayKey(date: Date): string {
  // Get year, month, and day from the date
  const year = date.getFullYear();
  // getMonth() returns 0-11, so we add 1 to get 1-12
  const month = date.getMonth() + 1;
  const day = date.getDate();
  
  // Convert to strings and pad with leading zeros if needed
  // Example: 5 becomes "05", 15 stays "15"
  const monthStr = month.toString().padStart(2, '0');
  const dayStr = day.toString().padStart(2, '0');
  
  // Combine into YYYY-MM-DD format
  return `${year}-${monthStr}-${dayStr}`;
}

/**
 * Safely reads a JSON file and returns its contents as an object.
 * If the file doesn't exist, returns null instead of throwing an error.
 * 
 * @param path - The path to the JSON file (can be relative or absolute)
 * @returns The parsed JSON object, or null if the file doesn't exist
 */
export function safeReadJson(path: string): object | null {
  try {
    // Check if the file exists before trying to read it
    if (!existsSync(path)) {
      return null;
    }
    
    // Read the file as a string
    const fileContent = readFileSync(path, 'utf-8');
    
    // Parse the JSON string into a JavaScript object
    const jsonData = JSON.parse(fileContent);
    
    return jsonData;
  } catch (error) {
    // If anything goes wrong (file can't be read, invalid JSON, etc.),
    // return null instead of crashing
    return null;
  }
}

/**
 * Safely writes data to a JSON file with pretty formatting.
 * The JSON will be formatted with indentation for easy reading.
 * 
 * @param path - The path where the JSON file should be written
 * @param data - The data object to write as JSON
 */
export function safeWriteJson(path: string, data: any): void {
  try {
    // Convert the data object to a JSON string
    // The third parameter (2) adds indentation for pretty printing
    const jsonString = JSON.stringify(data, null, 2);
    
    // Write the JSON string to the file
    // 'utf-8' specifies the text encoding
    writeFileSync(path, jsonString, 'utf-8');
  } catch (error) {
    // If writing fails, throw the error so the caller knows something went wrong
    throw new Error(`Failed to write JSON file at ${path}: ${error}`);
  }
}

