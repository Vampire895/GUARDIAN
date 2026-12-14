/**
 * Active Embed Builder sessions.
 *
 * Drafts are intentionally RAM-only. MongoDB is written only after
 * the user explicitly presses Save on the destination panel.
 */
const embedBuilderSessions = new Map();

module.exports = embedBuilderSessions;
