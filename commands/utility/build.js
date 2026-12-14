
const createSession = require("../../systems/embed-builder/sessions/createSession");
const buildPanel1 = require("../../systems/embed-builder/ui/buildPanel1");

const name = "build";
const aliases = [];
const description = "Open the interactive embed builder.";

async function execute(message) {
    if (!message.guildId) {
        return message.reply(
            "❌ The Embed Builder can only be used inside a server."
        );
    }

    try {
        // Send the initial message first so we have its ID
        const builderMessage = await message.reply({
            content: "⏳ Preparing your Embed Builder..."
        });

        const session = createSession({
            messageId: builderMessage.id,
            ownerId: message.author.id,
            guildId: message.guildId,
            channelId: message.channel.id
        });

        await builderMessage.edit({
            content: "**GUARDIAN — Embed Builder**\nPanel 1: Main Content",
            ...buildPanel1(session)
        });
    } catch (error) {
        console.error("[Embed Builder] Failed to open:", error);

        await message.reply(
            "❌ I couldn't open the Embed Builder. Please try again."
        ).catch(() => null);
    }
}

module.exports = {
    name,
    aliases,
    description,
    execute
};
