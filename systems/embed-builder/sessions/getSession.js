const embedBuilderSessions = require("./embedBuilderSessions");

function getSession(messageId) {
    return embedBuilderSessions.get(messageId) || null;
}

module.exports = getSession;
