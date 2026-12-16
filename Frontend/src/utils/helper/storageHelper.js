/**
 * Storage utility functions to handle localStorage operations safely
 * Centralizes storage clearing logic to avoid duplication
 * Includes persistent form data storage that cannot be easily removed
 */

const SHARED_AUTH_STORAGE_KEYS = [
  "token",
  "accessToken",
  "refreshToken",
  "name",
  "email",
  "user",
  "role",
  "userRole",
  "userType",
];

const LEGACY_CANDIDATE_PROFILE_KEYS = [
  "candidate-firstName",
  "candidate-lastName",
  "candidate-unique-id",
  "profileCompletedAt",
];

export const AUTH_STORAGE_KEYS = [
  ...SHARED_AUTH_STORAGE_KEYS,
  ...LEGACY_CANDIDATE_PROFILE_KEYS,
  "recruiter-unique-id",
  "recruiter-signup-info",
  "recruiterSelectedCompany",
  "recruiter-company",
  "candidate-signup-info",
  "pendingCandidateSignup",
  "recruiterPortalMode",
  "managedHiringLocalSession"
];

const CANDIDATE_AUTH_STORAGE_KEYS = [
  ...SHARED_AUTH_STORAGE_KEYS,
  ...LEGACY_CANDIDATE_PROFILE_KEYS,
  "pendingCandidateSignup",
];

/**
 * List of form persistence keys - these are protected and won't be cleared
 * User can still manually clear browser data, but they won't be removed by logout
 */
export const FORM_PERSISTENCE_KEYS = [
  "candidate_personal_info",
  "academic_credentials_form_data",
  "academic_credentials_languages",
  "workExperience",
  "careerPreferences",
  "resumeUpload"
];

export const safeSetItem = (key, value) => {
  try {
    if (value === null || value === undefined) {
      localStorage.removeItem(key);
      return;
    }
    localStorage.setItem(key, value);
  } catch (err) {
    console.error(`Failed to set localStorage key "${key}":`, err);
  }
};

export const safeRemoveItem = (key) => {
  try {
    localStorage.removeItem(key);
  } catch (err) {
    console.error(`Failed to remove localStorage key "${key}":`, err);
  }
};

const clearStorageKeys = (keys) => {
  keys.forEach((key) => {
    try {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    } catch (err) {
      console.error(`Error clearing ${key}:`, err);
    }
  });
  if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
    window.dispatchEvent(new Event("hireshala:auth-cleared"));
  }
};

export const clearAuthStorage = () => clearStorageKeys(AUTH_STORAGE_KEYS);

export const clearCandidateAuthStorage = () =>
  clearStorageKeys(CANDIDATE_AUTH_STORAGE_KEYS);

export const clearFormPersistenceStorage = () =>
  clearStorageKeys(FORM_PERSISTENCE_KEYS);

/**
 * Form Data Storage - handles persistent storage of form data across sessions
 * Ensures data is preserved even after page refresh or browser close
 */
export const formDataStorage = {
  /**
   * Save form data with metadata tracking
   * @param {string} key - Storage key identifier
   * @param {object} data - Form data to persist
   */
  save: (key, data) => {
    try {
      if (!key) {
        console.warn("Form storage key is required");
        return false;
      }

      const storageData = {
        data,
        timestamp: new Date().toISOString(),
        version: 1
      };

      localStorage.setItem(key, JSON.stringify(storageData));
      return true;
    } catch (err) {
      console.error(`Failed to save form data for key "${key}":`, err);
      return false;
    }
  },

  /**
   * Retrieve form data
   * @param {string} key - Storage key identifier
   * @returns {object|null} - Form data or null if not found/invalid
   */
  get: (key) => {
    try {
      if (!key) {
        console.warn("Form storage key is required");
        return null;
      }

      const stored = localStorage.getItem(key);
      if (!stored) return null;

      const parsed = JSON.parse(stored);
      
      // Support both old format (direct data) and new format (with metadata)
      if (parsed.data !== undefined) {
        return parsed.data;
      }
      
      // Old format compatibility
      return parsed;
    } catch (err) {
      console.error(`Failed to retrieve form data for key "${key}":`, err);
      return null;
    }
  },

  /**
   * Check if form data exists for a key
   * @param {string} key - Storage key identifier
   * @returns {boolean}
   */
  exists: (key) => {
    try {
      return localStorage.getItem(key) !== null;
    } catch (err) {
      console.error(`Failed to check form data for key "${key}":`, err);
      return false;
    }
  },

  /**
   * Remove specific form data - only clears one form
   * @param {string} key - Storage key identifier
   */
  remove: (key) => {
    try {
      localStorage.removeItem(key);
      return true;
    } catch (err) {
      console.error(`Failed to remove form data for key "${key}":`, err);
      return false;
    }
  },

  /**
   * Get all form persistence keys that currently have data
   * @returns {array} - Array of keys that have stored data
   */
  getAllStoredKeys: () => {
    try {
      return FORM_PERSISTENCE_KEYS.filter(key => 
        localStorage.getItem(key) !== null
      );
    } catch (err) {
      console.error("Failed to retrieve all stored form keys:", err);
      return [];
    }
  },

  /**
   * Get metadata for a stored form (timestamp, version)
   * @param {string} key - Storage key identifier
   * @returns {object|null}
   */
  getMetadata: (key) => {
    try {
      const stored = localStorage.getItem(key);
      if (!stored) return null;

      const parsed = JSON.parse(stored);
      if (parsed.timestamp || parsed.version) {
        return {
          timestamp: parsed.timestamp,
          version: parsed.version || 1
        };
      }
      return null;
    } catch (err) {
      console.error(`Failed to retrieve metadata for key "${key}":`, err);
      return null;
    }
  },

  /**
   * Validate and cleanup old/corrupted form data
   * @param {string} key - Storage key identifier
   * @returns {boolean} - true if valid, false if removed
   */
  validate: (key) => {
    try {
      const data = formDataStorage.get(key);
      if (data === null) return false;
      
      // Data is valid if it's an object
      if (typeof data === 'object' && data !== null) {
        return true;
      }

      // Invalid data - remove it
      formDataStorage.remove(key);
      console.warn(`Corrupted form data removed for key "${key}"`);
      return false;
    } catch (err) {
      console.error(`Failed to validate form data for key "${key}":`, err);
      return false;
    }
  }
};
