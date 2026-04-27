/**
 * ORIGIN Encryption Layer
 * Client-side encryption - server never sees raw health data
 * Zero-knowledge architecture
 */

// Generate a new encryption key for a user
export const generateUserKey = () => {
  // In production, use Web Crypto API: crypto.subtle.generateKey()
  // For demo: generate a secure random string
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
};

// Derive key from password + salt (for key recovery)
export const deriveKeyFromPassword = async (password, salt) => {
  const encoder = new TextEncoder();
  const passwordBuffer = encoder.encode(password);
  const saltBuffer = encoder.encode(salt);
  
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    passwordBuffer,
    'PBKDF2',
    false,
    ['deriveKey']
  );
  
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBuffer,
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
};

// Encrypt data before storage
export const encryptData = async (data, key) => {
  try {
    const encoder = new TextEncoder();
    const jsonString = JSON.stringify(data);
    const encoded = encoder.encode(jsonString);
    
    // Generate IV (initialization vector)
    const iv = crypto.getRandomValues(new Uint8Array(12));
    
    // Import key
    const cryptoKey = await importKey(key);
    
    // Encrypt
    const encrypted = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      cryptoKey,
      encoded
    );
    
    // Return encrypted blob + IV as base64
    return {
      ciphertext: arrayBufferToBase64(encrypted),
      iv: arrayBufferToBase64(iv),
      timestamp: Date.now()
    };
  } catch (error) {
    console.error('Encryption failed:', error);
    throw new Error('Failed to encrypt health data');
  }
};

// Decrypt data after retrieval
export const decryptData = async (encryptedPackage, key) => {
  try {
    const { ciphertext, iv } = encryptedPackage;
    
    // Import key
    const cryptoKey = await importKey(key);
    
    // Convert from base64
    const ciphertextBuffer = base64ToArrayBuffer(ciphertext);
    const ivBuffer = base64ToArrayBuffer(iv);
    
    // Decrypt
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: ivBuffer },
      cryptoKey,
      ciphertextBuffer
    );
    
    // Decode
    const decoder = new TextDecoder();
    const jsonString = decoder.decode(decrypted);
    return JSON.parse(jsonString);
  } catch (error) {
    console.error('Decryption failed:', error);
    throw new Error('Failed to decrypt health data - invalid key or corrupted data');
  }
};

// Import raw key for Web Crypto API
const importKey = async (rawKey) => {
  // Convert hex string to ArrayBuffer
  const keyBuffer = hexToArrayBuffer(rawKey);
  
  return crypto.subtle.importKey(
    'raw',
    keyBuffer,
    { name: 'AES-GCM' },
    false,
    ['encrypt', 'decrypt']
  );
};

// Utility: Hex string to ArrayBuffer
const hexToArrayBuffer = (hex) => {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
  }
  return bytes.buffer;
};

// Utility: ArrayBuffer to Base64
const arrayBufferToBase64 = (buffer) => {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
};

// Utility: Base64 to ArrayBuffer
const base64ToArrayBuffer = (base64) => {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
};

// Hash data for integrity verification
export const hashData = async (data) => {
  const encoder = new TextEncoder();
  const encoded = encoder.encode(JSON.stringify(data));
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
  return arrayBufferToBase64(hashBuffer);
};

// Generate recovery key (for family/guardian access)
export const generateRecoveryKey = () => {
  return generateUserKey().slice(0, 16); // Shorter for manual entry
};

// Local storage with encryption
export const secureStorage = {
  set: async (key, data, encryptionKey) => {
    const encrypted = await encryptData(data, encryptionKey);
    localStorage.setItem(`origin_${key}`, JSON.stringify(encrypted));
  },
  
  get: async (key, encryptionKey) => {
    const stored = localStorage.getItem(`origin_${key}`);
    if (!stored) return null;
    
    const encrypted = JSON.parse(stored);
    return await decryptData(encrypted, encryptionKey);
  },
  
  remove: (key) => {
    localStorage.removeItem(`origin_${key}`);
  },
  
  exists: (key) => {
    return !!localStorage.getItem(`origin_${key}`);
  }
};

// Emergency card data (minimal, always available)
export const EMERGENCY_DATA_KEYS = [
  'bloodGroup',
  'allergies',
  'conditions',
  'emergencyContact',
  'medications'
];

// Check if data is emergency-safe (minimal, non-sensitive)
export const isEmergencySafe = (dataKey) => {
  return EMERGENCY_DATA_KEYS.includes(dataKey);
};
