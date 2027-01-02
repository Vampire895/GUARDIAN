
const CACHE_LIMIT = 5;
const MESSAGE_TTL = 5 * 60 * 1000;

// channelId -> newest-first array of cached deleted messages
const channelCache = new Map();

// Remove one entry and its timer from RAM.
function removeEntry(channelId, entry) {
    const entries = channelCache.get(channelId);

    if (!entries) return;

    const index = entries.indexOf(entry);

    if (index !== -1) {
        entries.splice(index, 1);
    }

    if (entry.expiryTimer) {
        clearTimeout(entry.expiryTimer);
        entry.expiryTimer = null;
    }

    if (entries.length === 0) {
        channelCache.delete(channelId);
    }
}

// Create a lightweight fingerprint for cross-source deduplication.
function createFingerprint(data) {
    return [
        data.authorId || "",
        data.displayName || "",
        data.content || "",
        ...(data.attachments || [])
    ].join("|");
}

/**
 * Store a deleted message.
 *
 * Required:
 * - channelId
 * - displayName
 *
 * Optional:
 * - authorId
 * - content
 * - attachments: array of accessible attachment URLs
 * - dedupeKey: original Discord message ID, when available
 * - source: "guardian" or "dyno"
 */
function addDeletedMessage(data) {
    if (!data || !data.channelId || !data.displayName) {
        return false;
    }

    const channelId = String(data.channelId);

    const content =
        typeof data.content === "string"
            ? data.content
            : "";

    const attachments = Array.isArray(data.attachments)
        ? [...new Set(
            data.attachments.filter(
                url => typeof url === "string" && url.length > 0
            )
        )]
        : [];

    // Ignore entries containing no recoverable information.
    if (!content.trim() && attachments.length === 0) {
        return false;
    }

    let entries = channelCache.get(channelId);

    if (!entries) {
        entries = [];
        channelCache.set(channelId, entries);
    }

    const dedupeKey = data.dedupeKey
        ? String(data.dedupeKey)
        : null;

    const fingerprint = createFingerprint({
        authorId: data.authorId,
        displayName: data.displayName,
        content,
        attachments
    });

    // Prefer an exact original message ID match.
    let duplicate = dedupeKey
        ? entries.find(entry => entry.dedupeKey === dedupeKey)
        : null;

    // Fallback for near-simultaneous reports without an original ID.
    if (!duplicate) {
        duplicate = entries.find(entry =>
            entry.fingerprint === fingerprint &&
            Date.now() - entry.capturedAt <= 15000
        );
    }

    if (duplicate) {
        // Merge any additional information supplied by the other source.
        if (!duplicate.content && content) {
            duplicate.content = content;
        }

        duplicate.attachments = [
            ...new Set([
                ...duplicate.attachments,
                ...attachments
            ])
        ];

        if (!duplicate.dedupeKey && dedupeKey) {
            duplicate.dedupeKey = dedupeKey;
        }

        return false;
    }

    const entry = {
        displayName: String(data.displayName),
        content,
        attachments,
        authorId: data.authorId
            ? String(data.authorId)
            : null,

        dedupeKey,
        fingerprint,
        source: data.source || "guardian",

        capturedAt: Date.now(),
        expiryTimer: null
    };

    // Every entry gets its own independent expiry timer.
    entry.expiryTimer = setTimeout(() => {
        removeEntry(channelId, entry);
    }, MESSAGE_TTL);

    entry.expiryTimer.unref?.();

    // Newest message first.
    entries.unshift(entry);

    // Immediately evict the oldest if the channel exceeds its limit.
    while (entries.length > CACHE_LIMIT) {
        const oldest = entries[entries.length - 1];
        removeEntry(channelId, oldest);
    }

    return true;
}

/**
 * Retrieve the latest unexpired messages for one channel.
 * Returned entries contain only displayable information.
 */
function getSnipes(channelId) {
    if (!channelId) return [];

    const entries = channelCache.get(String(channelId));

    if (!entries) return [];

    const now = Date.now();

    // Extra safety check; expired entries are physically removed.
    for (const entry of [...entries]) {
        if (now - entry.capturedAt >= MESSAGE_TTL) {
            removeEntry(String(channelId), entry);
        }
    }

    const currentEntries = channelCache.get(String(channelId));

    if (!currentEntries) return [];

    return currentEntries.slice(0, CACHE_LIMIT).map(entry => ({
        displayName: entry.displayName,
        content: entry.content,
        attachments: [...entry.attachments]
    }));
}

module.exports = {
    addDeletedMessage,
    getSnipes
};
