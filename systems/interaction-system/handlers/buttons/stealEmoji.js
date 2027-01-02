
const { EmbedBuilder } = require("discord.js");

const {
    getStealSource,
    deleteStealSource
} = require("../../../utility-system/stealSourceStore");

const {
    downloadImage,
    prepareImage
} = require("../../../utility-system/stealImageProcessor");

function getErrorMessage(error) {
    const messages = {
        INVALID_URL: "The source URL is invalid.",
        UNSUPPORTED_URL_PROTOCOL: "Only HTTP and HTTPS image URLs are supported.",
        BLOCKED_URL: "This URL points to a restricted network address.",
        INVALID_REDIRECT: "The image host returned an invalid redirect.",
        TOO_MANY_REDIRECTS: "The image URL redirected too many times.",
        DOWNLOAD_TIMEOUT: "The image host took too long to respond.",
        DOWNLOAD_FAILED: "I couldn't download the source image. The host may be blocking the request.",
        SOURCE_NOT_FOUND: "The source image no longer exists (404).",
        SOURCE_UNAVAILABLE: "The source image is currently unavailable.",
        SOURCE_TOO_LARGE: "The original image is larger than the 15 MB download limit.",
        EMPTY_SOURCE: "The downloaded source was empty.",
        NOT_AN_IMAGE: "That URL did not return an image.",
        INVALID_IMAGE: "The downloaded file is not a valid image.",
        UNSUPPORTED_FORMAT: "This image format is not supported.",
        INVALID_DIMENSIONS: "The image has invalid dimensions.",
        DIMENSIONS_TOO_LARGE: "The image dimensions exceed the processing limit.",
        IMAGE_TOO_LARGE: "The image is still larger than Discord's 256 KB emoji limit after compression.",
        ANIMATED_IMAGE_TOO_LARGE: "The animated image is still larger than Discord's 256 KB emoji limit after compression.",
        IMAGE_PROCESSING_FAILED: "The image couldn't be processed. It may be damaged or unsupported.",
        INVALID_TARGET: "The requested upload type is invalid."
    };

    return messages[error.message] ||
        "Something went wrong while creating the emoji. Check the bot console for details.";
}

module.exports = {
    customId: "utility:steal:emoji",

    async execute(interaction, parsed) {
        const token = parsed.data;

        if (!interaction.guild) {
            return interaction.reply({
                content: "❌ This button can only be used inside a server.",
                ephemeral: true
            });
        }

        if (!token) {
            return interaction.reply({
                content: "❌ The image source information is missing.",
                ephemeral: true
            });
        }

        const source = getStealSource(token);

        if (!source) {
            return interaction.reply({
                content: "⌛ This steal request has expired. Run `.steal` again.",
                ephemeral: true
            });
        }

        if (!interaction.guild.members.me?.permissions.has("ManageGuildExpressions")) {
            return interaction.reply({
                content: "❌ Guardian needs the **Manage Expressions** permission to add emojis.",
                ephemeral: true
            });
        }

        await interaction.deferUpdate();

        try {
            const originalBuffer = await downloadImage(source.url);
            const prepared = await prepareImage(originalBuffer, "emoji");

            const emojiName = `stolen_${token.slice(0, 12)}`;

            const emoji = await interaction.guild.emojis.create({
                attachment: prepared.buffer,
                name: emojiName,
                reason: `Emoji added by ${interaction.user.tag} using Guardian .steal`
            });

            deleteStealSource(token);

            const embed = new EmbedBuilder()
                .setTitle("✅ Emoji Stolen Successfully")
                .setDescription(
                    [
                        `**${emoji}** has been added to this server.`,
                        "",
                        `**Name:** \`${emoji.name}\``,
                        `**ID:** \`${emoji.id}\``,
                        `**Type:** ${prepared.animated ? "✨ Animated" : "Static"}`,
                        `**Output size:** ${(prepared.size / 1024).toFixed(1)} KB`,
                        `**Source format:** ${prepared.sourceFormat.toUpperCase()}`
                    ].join("\n")
                )
                .setThumbnail(emoji.imageURL({ size: 256 }))
                .setColor(0x57F287);

            return interaction.editReply({
                embeds: [embed],
                components: []
            });

        } catch (error) {
            console.error("[STEAL EMOJI ERROR]", error);

            const embed = new EmbedBuilder()
                .setTitle("❌ Failed to Steal Emoji")
                .setDescription(getErrorMessage(error))
                .setColor(0xED4245);

            if (error.code === 50013) {
                embed.setDescription(
                    "Guardian is missing permission to manage emojis. Give it **Manage Expressions** and try again."
                );
            } else if (error.code === 30008) {
                embed.setDescription(
                    "This server has reached its emoji capacity. Remove an existing emoji or increase the server's available capacity."
                );
            } else if (error.code === 50035) {
                embed.setDescription(
                    "Discord rejected the processed image. Its format, dimensions or image data may not be accepted for an emoji."
                );
            }

            return interaction.editReply({
                embeds: [embed],
                components: []
            });
        }
    }
};
