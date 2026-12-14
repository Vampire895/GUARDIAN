const embedBuilderSessions = require("./embedBuilderSessions");

function deleteSession(messageId) {
    return embedBuilderSessions.delete(messageId);
}

module.exports = deleteSession;
