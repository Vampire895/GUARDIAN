
const {
    getSnipes
} = require("../../systems/utility-system/snipeManager");

const {
    createInfoEmbed
} = require("../../ui/embeds");

module.exports = {
    name: "snipe",
    aliases: [],
    description: "Show the latest deleted messages in the current channel.",

    async execute(message) {

        if (!message.guild) {
            return message.reply(
                "❌ This command can only be used in a server."
            );
        }

        const snipes = getSnipes(message.channel.id);

        if (!snipes.length) {
            return message.reply("Nothing to snipe.");
        }

        const output = [];

        for (let i = 0; i < snipes.length; i++) {

            const entry = snipes[i];

            let content = entry.content || "";

            const attachments = Array.isArray(entry.attachments)
                ? entry.attachments
                : [];

            // Preserve clickable attachment URLs.
            const additionalUrls = attachments.filter(
                url => !content.includes(url)
            );

            if (additionalUrls.length) {
                content = content
                    ? `${content}\n${additionalUrls.join("\n")}`
                    : additionalUrls.join("\n");
            }

            if (!content.trim()) {
                content = "_No text content_";
            }

            output.push(
                `**${i + 1}. ${entry.displayName}**\n${content}`
            );
        }

        // Build embed descriptions within Discord's 4096-character limit.
        const embeds = [];

        let currentDescription = "";

        for (const entry of output) {

            const separator = currentDescription
                ? "\n\n━━━━━━━━━━━━━━━━━━━━\n\n"
                : "";

            if (
                currentDescription.length +
                separator.length +
                entry.length > 3900
            ) {

                if (currentDescription) {
                    embeds.push(
                        createInfoEmbed(currentDescription)
                    );
                }

                currentDescription = entry;

            } else {

                currentDescription += separator + entry;

            }
        }

        if (currentDescription) {
            embeds.push(
                createInfoEmbed(currentDescription)
            );
        }

        // Send embeds in batches of 10.
        for (let i = 0; i < embeds.length; i += 10) {

            await message.channel.send({
                embeds: embeds.slice(i, i + 10),
                allowedMentions: {
                    parse: []
                }
            });
        }
    }
};
