
const crypto = require("crypto");

/**
 * Temporary source storage for the .steal command.
 *
 * Sources are kept in RAM and automatically expire.
 * No image data or URLs are saved to MongoDB.
 */

const sources = new Map();

const SOURCE_TTL = 10 * 60 * 1000; // 10 minutes

function createStealSource(source) {
    if (!source || !source.url) {
        throw new Error("A valid source URL is required.");
    }

    const token = crypto.randomBytes(12).toString("hex");

    sources.set(token, {
        ...source,
        createdAt: Date.now()
    });

    return token;
}

function getStealSource(token) {
    if (!token) return null;

    const source = sources.get(token);

    if (!source) return null;

    if (Date.now() - source.createdAt > SOURCE_TTL) {
        sources.delete(token);
        return null;
    }

    return source;
}

function deleteStealSource(token) {
    if (!token) return false;

    return sources.delete(token);
}

// Periodically remove expired sources.
const cleanupInterval = setInterval(() => {
    const now = Date.now();

    for (const [token, source] of sources.entries()) {
        if (now - source.createdAt > SOURCE_TTL) {
            sources.delete(token);
        }
    }
}, 60 * 1000);

// Don't keep Node running just for this cleanup timer.
cleanupInterval.unref?.();

module.exports = {
    createStealSource,
    getStealSource,
    deleteStealSource
};
