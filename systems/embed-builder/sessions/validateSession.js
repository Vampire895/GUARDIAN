const getSession = require("./getSession");
const refreshSession = require("./refreshSession");

/**
 * Validate that the interaction belongs to the session owner.
 * Replies ephemerally on invalid or expired sessions.
 */
async function validateSession(interaction) {
    const session = getSession(interaction.message?.id);

    if (!session || Date.now() >= session.expiresAt) {
        if (session) {
            const deleteSession = require("./deleteSession");
            deleteSession(interaction.message.id);
        }

        await interaction.reply({
            content: "❌ This Embed Builder session has expired. Run `.build` to start again.",
            ephemeral: true
        });

        return null;
    }

    if (interaction.user.id !== session.ownerId) {
        await interaction.reply({
            content: "❌ This Embed Builder belongs to another user.",
            ephemeral: true
        });

        return null;
    }

    refreshSession(interaction.message.id);
    return session;
}

module.exports = validateSession;
