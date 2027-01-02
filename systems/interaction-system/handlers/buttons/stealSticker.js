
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
        IMAGE_TOO_LARGE: "The image is still larger than Discord's 512 KB sticker limit after compression.",
        ANIMATED_IMAGE_TOO_LARGE: "The animated image is still larger than Discord's 512 KB sticker limit after compression.",
        IMAGE_PROCESSING_FAILED: "The image couldn't be processed. It may be damaged or unsupported.",
        INVALID_TARGET: "The requested upload type is invalid."
    };

    return messages[error.message] ||
        "Something went wrong while creating the sticker. Check the bot console for details.";
}

module.exports = {
    customId: "utility:steal:sticker",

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
                content: "❌ Guardian needs the **Manage Expressions** permission to add stickers.",
                ephemeral: true
            });
        }

        await interaction.deferUpdate();

        try {
            const originalBuffer = await downloadImage(source.url);
            const prepared = await prepareImage(originalBuffer, "sticker");

            const stickerName = `stolen_${token.slice(0, 12)}`;

            const sticker = await interaction.guild.stickers.create({
                file: prepared.buffer,
                name: stickerName,
                tags: "😀",
                description: "Added using Guardian .steal",
                formatType: prepared.formatType,
                reason: `Sticker added by ${interaction.user.tag} using Guardian .steal`
            });

            deleteStealSource(token);

            const embed = new EmbedBuilder()
                .setTitle("✅ Sticker Stolen Successfully")
                .setDescription(
                    [
                        `**${sticker.name}** has been added to this server.`,
                        "",
                        `**Name:** \`${sticker.name}\``,
                        `**ID:** \`${sticker.id}\``,
                        `**Type:** ${prepared.animated ? "✨ Animated GIF" : "Static PNG"}`,
                        `**Output size:** ${(prepared.size / 1024).toFixed(1)} KB`,
                        `**Source format:** ${prepared.sourceFormat.toUpperCase()}`
                    ].join("\n")
                )
                .setColor(0x57F287);

            return interaction.editReply({
                embeds: [embed],
                components: []
            });

        } catch (error) {
            console.error("[STEAL STICKER ERROR]", error);

            const embed = new EmbedBuilder()
                .setTitle("❌ Failed to Steal Sticker")
                .setDescription(getErrorMessage(error))
                .setColor(0xED4245);

            if (error.code === 50013) {
                embed.setDescription(
                    "Guardian is missing permission to manage stickers. Give it **Manage Expressions** and try again."
                );
            } else if (error.code === 30039) {
                embed.setDescription(
                    "This server has reached its sticker capacity. Remove an existing sticker or increase the server's available capacity."
                );
            } else if (error.code === 50035) {
                embed.setDescription(
                    "Discord rejected the processed image. Its format, dimensions, animation or image data may not be accepted for a sticker."
                );
            }

            return interaction.editReply({
                embeds: [embed],
                components: []
            });
        }
    }
};
