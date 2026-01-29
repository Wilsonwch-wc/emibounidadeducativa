/**
 * ===== SERVICIO DE LOGGING CONFIGURABLE =====
 * Logger centralizado que respeta las variables de entorno
 */

const LOG_LEVELS = {
    error: 0,
    warn: 1,
    info: 2,
    debug: 3
};

const currentLevel = LOG_LEVELS[process.env.LOG_LEVEL || 'info'];
const isProduction = process.env.NODE_ENV === 'production';

/**
 * Logger centralizado para el sistema
 */
const logger = {
    /**
     * Log de error - siempre se muestra
     */
    error: (message, ...args) => {
        if (currentLevel >= LOG_LEVELS.error) {
            console.error(`❌ [ERROR] ${new Date().toISOString()}:`, message, ...args);
        }
    },

    /**
     * Log de advertencia
     */
    warn: (message, ...args) => {
        if (currentLevel >= LOG_LEVELS.warn) {
            console.warn(`⚠️ [WARN] ${new Date().toISOString()}:`, message, ...args);
        }
    },

    /**
     * Log informativo
     */
    info: (message, ...args) => {
        if (currentLevel >= LOG_LEVELS.info && !isProduction) {
            console.log(`ℹ️ [INFO] ${new Date().toISOString()}:`, message, ...args);
        }
    },

    /**
     * Log de debug - solo en desarrollo
     */
    debug: (message, ...args) => {
        if (currentLevel >= LOG_LEVELS.debug && !isProduction) {
            console.log(`🔍 [DEBUG] ${new Date().toISOString()}:`, message, ...args);
        }
    },

    /**
     * Log de éxito (info con emoji diferente)
     */
    success: (message, ...args) => {
        if (currentLevel >= LOG_LEVELS.info && !isProduction) {
            console.log(`✅ [SUCCESS] ${new Date().toISOString()}:`, message, ...args);
        }
    }
};

/**
 * ===== CACHE CON TTL (Time To Live) =====
 * Cache en memoria con expiración automática y límite de tamaño (LRU)
 */
class CacheWithTTL {
    constructor(options = {}) {
        this.cache = new Map();
        this.ttl = options.ttl || 5 * 60 * 1000; // 5 minutos por defecto
        this.maxSize = options.maxSize || 1000;
        this.enabled = options.enabled !== false;
    }

    /**
     * Obtener valor del cache
     * @param {string} key - Clave del cache
     * @returns {any} - Valor si existe y no expiró, undefined si no
     */
    get(key) {
        if (!this.enabled) return undefined;

        const item = this.cache.get(key);
        if (!item) return undefined;

        // Verificar si expiró
        if (Date.now() > item.expiry) {
            this.cache.delete(key);
            return undefined;
        }

        // Actualizar orden para LRU (mover al final)
        this.cache.delete(key);
        this.cache.set(key, item);

        return item.value;
    }

    /**
     * Guardar valor en cache
     * @param {string} key - Clave
     * @param {any} value - Valor a guardar
     * @param {number} customTtl - TTL personalizado (opcional)
     */
    set(key, value, customTtl = null) {
        if (!this.enabled) return;

        // Verificar límite de tamaño (LRU: eliminar el más antiguo)
        if (this.cache.size >= this.maxSize) {
            const firstKey = this.cache.keys().next().value;
            this.cache.delete(firstKey);
        }

        const ttl = customTtl || this.ttl;
        this.cache.set(key, {
            value,
            expiry: Date.now() + ttl,
            createdAt: Date.now()
        });
    }

    /**
     * Verificar si existe una clave
     */
    has(key) {
        const value = this.get(key); // Usa get para verificar expiración
        return value !== undefined;
    }

    /**
     * Eliminar una clave
     */
    delete(key) {
        return this.cache.delete(key);
    }

    /**
     * Limpiar todo el cache
     */
    clear() {
        this.cache.clear();
    }

    /**
     * Obtener estadísticas del cache
     */
    stats() {
        let expired = 0;
        let valid = 0;
        const now = Date.now();

        for (const [, item] of this.cache) {
            if (now > item.expiry) {
                expired++;
            } else {
                valid++;
            }
        }

        return {
            total: this.cache.size,
            valid,
            expired,
            maxSize: this.maxSize,
            ttl: this.ttl
        };
    }

    /**
     * Limpiar entradas expiradas
     */
    cleanup() {
        const now = Date.now();
        let cleaned = 0;

        for (const [key, item] of this.cache) {
            if (now > item.expiry) {
                this.cache.delete(key);
                cleaned++;
            }
        }

        return cleaned;
    }
}

// Crear instancia de cache global para el agente
const agentCache = new CacheWithTTL({
    ttl: parseInt(process.env.CACHE_TTL_SECONDS || '300') * 1000,
    maxSize: parseInt(process.env.CACHE_MAX_SIZE || '1000'),
    enabled: process.env.CACHE_ENABLED !== 'false'
});

module.exports = {
    logger,
    CacheWithTTL,
    agentCache
};
