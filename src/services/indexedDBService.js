/**
 * IndexedDB Service
 * Replaces LocalStorage for large data storage
 * Handles FHIR bundles, clinical records, and other large objects
 * 
 * Benefits over LocalStorage:
 * - Much larger storage capacity (typically 50MB+ vs 5-10MB)
 * - Structured storage with indexing
 * - Async operations don't block UI
 * - Supports binary data
 * 
 * Fallback to LocalStorage if IndexedDB not available
 */

const DB_NAME = 'origin-health';
const DB_VERSION = 1;

const STORES = {
  fhirBundles: 'fhir-bundles',
  clinicalCases: 'clinical-cases',
  medicalRecords: 'medical-records',
  accessLogs: 'access-logs',
  offlineQueue: 'offline-queue',
  userProfile: 'user-profile'
};

let db = null;

/**
 * Initialize IndexedDB
 * @returns {Promise<IDBDatabase>}
 */
async function initDB() {
  if (db) return db;

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      console.warn('IndexedDB not available, falling back to localStorage');
      reject(new Error('IndexedDB not available'));
    };

    request.onsuccess = (event) => {
      db = event.target.result;
      resolve(db);
    };

    request.onupgradeneeded = (event) => {
      const database = event.target.result;

      // FHIR Bundles store
      if (!database.objectStoreNames.contains(STORES.fhirBundles)) {
        const bundleStore = database.createObjectStore(STORES.fhirBundles, { keyPath: 'id' });
        bundleStore.createIndex('patientId', 'patientId', { unique: false });
        bundleStore.createIndex('timestamp', 'timestamp', { unique: false });
      }

      // Clinical Cases store
      if (!database.objectStoreNames.contains(STORES.clinicalCases)) {
        const caseStore = database.createObjectStore(STORES.clinicalCases, { keyPath: 'id' });
        caseStore.createIndex('patientId', 'patientId', { unique: false });
        caseStore.createIndex('status', 'status', { unique: false });
        caseStore.createIndex('timestamp', 'timestamp', { unique: false });
      }

      // Medical Records store
      if (!database.objectStoreNames.contains(STORES.medicalRecords)) {
        const recordStore = database.createObjectStore(STORES.medicalRecords, { keyPath: 'id' });
        recordStore.createIndex('userId', 'userId', { unique: false });
        recordStore.createIndex('type', 'type', { unique: false });
      }

      // Access Logs store
      if (!database.objectStoreNames.contains(STORES.accessLogs)) {
        const logStore = database.createObjectStore(STORES.accessLogs, { keyPath: 'id', autoIncrement: true });
        logStore.createIndex('userId', 'userId', { unique: false });
        logStore.createIndex('timestamp', 'timestamp', { unique: false });
      }

      // Offline Queue store
      if (!database.objectStoreNames.contains(STORES.offlineQueue)) {
        const queueStore = database.createObjectStore(STORES.offlineQueue, { keyPath: 'id', autoIncrement: true });
        queueStore.createIndex('type', 'type', { unique: false });
        queueStore.createIndex('timestamp', 'timestamp', { unique: false });
      }

      // User Profile store
      if (!database.objectStoreNames.contains(STORES.userProfile)) {
        database.createObjectStore(STORES.userProfile, { keyPath: 'key' });
      }
    };
  });
}

/**
 * Save data to IndexedDB
 * @param {string} storeName 
 * @param {any} data 
 * @returns {Promise<void>}
 */
async function save(storeName, data) {
  try {
    const database = await initDB();
    
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      
      // Add timestamp for tracking
      const dataWithTimestamp = {
        ...data,
        timestamp: Date.now()
      };
      
      const request = store.put(dataWithTimestamp);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    // Fallback to localStorage
    fallbackToLocalStorage('save', storeName, data, error);
  }
}

/**
 * Get data from IndexedDB
 * @param {string} storeName 
 * @param {string|number} id 
 * @returns {Promise<any>}
 */
async function get(storeName, id) {
  try {
    const database = await initDB();
    
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([storeName], 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.get(id);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    return fallbackToLocalStorage('get', storeName, id, error);
  }
}

/**
 * Get all data from store
 * @param {string} storeName 
 * @returns {Promise<any[]>}
 */
async function getAll(storeName) {
  try {
    const database = await initDB();
    
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([storeName], 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.getAll();

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    return fallbackToLocalStorage('getAll', storeName, null, error);
  }
}

/**
 * Query by index
 * @param {string} storeName 
 * @param {string} indexName 
 * @param {any} value 
 * @returns {Promise<any[]>}
 */
async function queryByIndex(storeName, indexName, value) {
  try {
    const database = await initDB();
    
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([storeName], 'readonly');
      const store = transaction.objectStore(storeName);
      const index = store.index(indexName);
      const request = index.getAll(value);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    return [];
  }
}

/**
 * Delete data from IndexedDB
 * @param {string} storeName 
 * @param {string|number} id 
 * @returns {Promise<void>}
 */
async function remove(storeName, id) {
  try {
    const database = await initDB();
    
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.delete(id);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    fallbackToLocalStorage('remove', storeName, id, error);
  }
}

/**
 * Clear all data from store
 * @param {string} storeName 
 * @returns {Promise<void>}
 */
async function clear(storeName) {
  try {
    const database = await initDB();
    
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.clear();

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    localStorage.removeItem(`origin_${storeName}`);
  }
}

/**
 * Get storage statistics
 * @returns {Promise<Object>}
 */
async function getStorageStats() {
  const stats = {};
  
  for (const storeName of Object.values(STORES)) {
    try {
      const data = await getAll(storeName);
      const size = JSON.stringify(data).length;
      stats[storeName] = {
        count: data.length,
        size: size,
        sizeFormatted: formatBytes(size)
      };
    } catch (error) {
      stats[storeName] = { error: error.message };
    }
  }
  
  return stats;
}

/**
 * Fallback to localStorage when IndexedDB fails
 * @param {string} operation 
 * @param {string} storeName 
 * @param {any} data 
 * @param {Error} error 
 */
function fallbackToLocalStorage(operation, storeName, data, error) {
  console.warn(`IndexedDB failed for ${operation}, using localStorage fallback`, error);
  
  const key = `origin_${storeName}`;
  
  switch (operation) {
    case 'save':
      try {
        const existing = JSON.parse(localStorage.getItem(key) || '[]');
        const index = existing.findIndex(item => item.id === data.id);
        
        if (index >= 0) {
          existing[index] = data;
        } else {
          existing.push(data);
        }
        
        localStorage.setItem(key, JSON.stringify(existing));
      } catch (e) {
        console.error('Failed to save to localStorage:', e);
      }
      break;
      
    case 'get':
      try {
        const items = JSON.parse(localStorage.getItem(key) || '[]');
        return items.find(item => item.id === data);
      } catch (e) {
        return null;
      }
      
    case 'getAll':
      try {
        return JSON.parse(localStorage.getItem(key) || '[]');
      } catch (e) {
        return [];
      }
      
    case 'remove':
      try {
        const items = JSON.parse(localStorage.getItem(key) || '[]');
        const filtered = items.filter(item => item.id !== data);
        localStorage.setItem(key, JSON.stringify(filtered));
      } catch (e) {
        console.error('Failed to remove from localStorage:', e);
      }
      break;
    default:
      console.warn(`Unknown operation: ${operation}`);
      break;
  }
}

/**
 * Format bytes to human-readable string
 * @param {number} bytes 
 * @returns {string}
 */
function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Export the service
const indexedDBService = {
  STORES,
  save,
  get,
  getAll,
  queryByIndex,
  remove,
  clear,
  getStorageStats,
  initDB
};

export default indexedDBService;
