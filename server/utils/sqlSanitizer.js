/**
 * SQL Injection Prevention Utilities
 * Additional safety layers for database queries
 */

const VALID_COLUMN_NAME = /^[a-zA-Z_][a-zA-Z0-9_]*$/;
const VALID_TABLE_NAME = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

/**
 * Validates that a column name is safe
 * @param {string} columnName 
 * @returns {boolean}
 */
function isValidColumnName(columnName) {
  return VALID_COLUMN_NAME.test(columnName);
}

/**
 * Validates that a table name is safe
 * @param {string} tableName 
 * @returns {boolean}
 */
function isValidTableName(tableName) {
  return VALID_TABLE_NAME.test(tableName);
}

/**
 * Sanitizes and validates a list of column names
 * @param {string[]} columns 
 * @returns {string[]}
 * @throws {Error} If any column name is invalid
 */
function sanitizeColumns(columns) {
  if (!Array.isArray(columns)) {
    throw new Error('Columns must be an array');
  }
  
  const sanitized = [];
  for (const col of columns) {
    if (!isValidColumnName(col)) {
      throw new Error(`Invalid column name: ${col}`);
    }
    sanitized.push(col);
  }
  return sanitized;
}

/**
 * Creates a parameterized SET clause for UPDATE queries
 * @param {Object} updates - Object with field names and values
 * @param {string[]} allowedFields - Whitelist of allowed field names
 * @returns {Object} { setClause, values, paramCount }
 */
function createSetClause(updates, allowedFields) {
  const fields = [];
  const values = [];
  let paramCount = 1;

  for (const [key, value] of Object.entries(updates)) {
    // Whitelist check
    if (!allowedFields.includes(key)) {
      continue; // Skip non-allowed fields
    }
    
    // Additional validation
    if (!isValidColumnName(key)) {
      throw new Error(`Invalid column name detected: ${key}`);
    }
    
    if (value !== undefined) {
      fields.push(`${key} = $${paramCount}`);
      values.push(value);
      paramCount++;
    }
  }

  return {
    setClause: fields.join(', '),
    values,
    paramCount
  };
}

/**
 * Sanitizes a string for use in SQL (basic escaping, prefer parameterized queries)
 * @param {string} value 
 * @returns {string}
 */
function escapeString(value) {
  if (typeof value !== 'string') return value;
  
  // Remove null bytes
  value = value.replace(/\\x00/g, '');
  
  // Escape single quotes
  value = value.replace(/'/g, "''");
  
  // Remove dangerous characters
  value = value.replace(/[;\\]/g, '');
  
  return value;
}

/**
 * Validates UUID format
 * @param {string} uuid 
 * @returns {boolean}
 */
function isValidUUID(uuid) {
  const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return UUID_REGEX.test(uuid);
}

/**
 * Validates that a value is safe for use in ORDER BY
 * @param {string} sortField 
 * @param {string[]} allowedFields 
 * @returns {string|null}
 */
function sanitizeSortField(sortField, allowedFields) {
  // Remove any SQL injection attempts
  const clean = sortField.replace(/[^a-zA-Z0-9_.]/g, '');
  
  // Check against whitelist
  if (!allowedFields.includes(clean)) {
    return null;
  }
  
  return clean;
}

module.exports = {
  isValidColumnName,
  isValidTableName,
  sanitizeColumns,
  createSetClause,
  escapeString,
  isValidUUID,
  sanitizeSortField
};
