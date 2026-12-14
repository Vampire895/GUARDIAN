const embedBuilderSessions = require("./embedBuilderSessions");

const SESSION_TTL = 10 * 60 * 1000;

/**
 * Create a temporary Embed Builder session.
 * The Discord message ID is the session key, matching Guardian's
 * existing Control Center session convention.
 */
function createSession({
    messageId,
    ownerId,
    guildId,
    channelId
}) {
    if (!messageId || !ownerId || !guildId || !channelId) {
        throw new Error("Missing required Embed Builder session details.");
    }

    const now = Date.now();

    embedBuilderSessions.set(messageId, {
        messageId,
        ownerId,
        guildId,
        channelId,
        currentPanel: 1,
        draft: {
            embeds: [{
                author: {
                    name: null,
                    iconURL: null,
                    url: null
                },
                title: null,
                titleURL: null,
                description: null,
                color: null,
                fields: [],
                imageURL: null,
                thumbnailURL: null,
                footer: {
                    text: null,
                    iconURL: null
                },
                timestamp: false
            }],
            destinationChannelId: null
        },
        createdAt: now,
        expiresAt: now + SESSION_TTL
    });

    return embedBuilderSessions.get(messageId);
}

module.exports = createSession;
