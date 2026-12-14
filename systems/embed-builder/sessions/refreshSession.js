const embedBuilderSessions = require("./embedBuilderSessions");

const SESSION_TTL = 10 * 60 * 1000;

function refreshSession(messageId) {
    const session = embedBuilderSessions.get(messageId);

    if (!session) return false;

    session.expiresAt = Date.now() + SESSION_TTL;
    return true;
}

module.exports = refreshSession;
