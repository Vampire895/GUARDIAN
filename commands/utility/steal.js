
const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle
} = require("discord.js");

const {
    createStealSource
} = require("../../systems/utility-system/stealSourceStore");

const name = "steal";
const aliases = [];
const description = "Steal images, GIFs, emojis and stickers into this server.";

function extractEmoji(text) {
    if (!text) return null;

    const match = text.match(/<(a?):([a-zA-Z0-9_]+):(\d+)>/);

    if (!match) return null;

    const animated = match[1] === "a";

    return {
        url: `https://cdn.discordapp.com/emojis/${match[3]}.${animated ? "gif" : "png"}`,
        name: match[2],
        animated,
        sourceType: "emoji"
    };
}

function extractStickerUrl(text) {
    if (!text) return null;

    const match = text.match(
        /https?:\/\/(?:cdn\.discordapp\.com|media\.discordapp\.net)\/stickers\/(\d+)\.(png|gif|webp)(?:\?[^\s]*)?/i
    );

    if (!match) return null;

    return {
        url: match[0],
        name: `stolen_${match[1]}`,
        animated: match[2].toLowerCase() === "gif",
        sourceType: "sticker"
    };
}

function extractImageUrl(text) {
    if (!text) return null;

    const match = text.match(/https?:\/\/[^\s<>]+/i);

    if (!match) return null;

    const url = match[0].replace(/[),.!?]+$/, "");

    return {
        url,
        name: "image",
        animated: /\.gif(?:$|\?)/i.test(url),
        sourceType: "image"
    };
}

/**
 * Detect image attachments.
 */
function getAttachmentSource(message) {
    const attachment = message.attachments.find(file => {
        const type = file.contentType || "";
        const filename = file.name || "";

        return (
            type.startsWith("image/") ||
            /\.(png|jpe?g|webp|gif|avif)$/i.test(filename)
        );
    });

    if (!attachment) return null;

    return {
        url: attachment.url,
        name: "attachment",
        animated: /\.gif$/i.test(attachment.name || ""),
        sourceType: "attachment"
    };
}

/**
 * Detect image media inside Discord embeds.
 *
 * GIF picker messages can expose media through
 * image, thumbnail or video embed properties.
 */
function getEmbedSource(message) {
    for (const embed of message.embeds.values()) {
        const candidates = [
            embed.image?.url,
            embed.image?.proxyURL,
            embed.thumbnail?.url,
            embed.thumbnail?.proxyURL
        ];

        for (const candidate of candidates) {
            if (!candidate) continue;

            return {
                url: candidate,
                name: "embedded_image",
                animated: /\.gif(?:$|\?)/i.test(candidate),
                sourceType: "embed"
            };
        }

        // Only accept video URLs that are actually GIF files.
        // MP4/WebM needs a separate video-to-image conversion pipeline.
        const videoUrl = embed.video?.url;

        if (videoUrl && /\.gif(?:$|\?)/i.test(videoUrl)) {
            return {
                url: videoUrl,
                name: "embedded_gif",
                animated: true,
                sourceType: "embed"
            };
        }
    }

    return null;
}

/**
 * Detect Discord stickers.
 */
function getStickerSource(message) {
    const sticker = message.stickers.first();

    if (!sticker) return null;

    return {
        url: sticker.url,
        name: sticker.name || "sticker",
        animated: sticker.format === 2 || sticker.format === 4,
        sourceType: "sticker"
    };
}

/**
 * Detect media from any message.
 */
function getMessageSource(message) {
    return (
        extractEmoji(message.content) ||
        getStickerSource(message) ||
        getAttachmentSource(message) ||
        getEmbedSource(message) ||
        extractStickerUrl(message.content) ||
        extractImageUrl(message.content)
    );
}

/**
 * Detect media from a replied message.
 */
async function getReplySource(message) {
    const messageId = message.reference?.messageId;

    if (!messageId) return null;

    try {
        const repliedMessage = await message.channel.messages.fetch(messageId);

        return getMessageSource(repliedMessage);
    } catch (error) {
        console.error("[STEAL REPLY FETCH ERROR]", error);
        return null;
    }
}

async function execute(message, args) {
    if (
        !message.guild ||
        !message.member.permissions.has("ManageGuildExpressions")
    ) {
        return message.reply({
            embeds: [
                new EmbedBuilder()
                    .setTitle("🔒 Permission Denied")
                    .setDescription(
                        "You need **Manage Expressions** permission to use `.steal`."
                    )
            ]
        });
    }

    const input = args.join(" ").trim();

    let source =
        extractEmoji(input) ||
        extractStickerUrl(input) ||
        extractImageUrl(input);

    // Media attached to the command message.
    if (!source) {
        source = getMessageSource(message);
    }

    // Media from the replied message.
    if (!source) {
        source = await getReplySource(message);
    }

    if (!source) {
        return message.reply({
            embeds: [
                new EmbedBuilder()
                    .setTitle("❌ Nothing to Steal")
                    .setDescription(
                        [
                            "I couldn't detect an image or GIF.",
                            "",
                            "**Try this:**",
                            "1. Send a GIF or image.",
                            "2. Reply directly to that message with `.steal`.",
                            "",
                            "You can also attach an image to `.steal` or provide a direct image URL."
                        ].join("\n")
                    )
            ]
        });
    }

    let token;

    try {
        token = createStealSource({
            url: source.url,
            name: source.name,
            animated: source.animated,
            sourceType: source.sourceType
        });
    } catch (error) {
        console.error("[STEAL SOURCE ERROR]", error);

        return message.reply(
            "❌ I couldn't prepare this source. Please try again."
        );
    }

    const embed = new EmbedBuilder()
        .setTitle("🛠️ Media Detected")
        .setDescription(
            [
                `**Source:** ${source.sourceType}`,
                `**Animation hint:** ${source.animated ? "✨ Animated" : "Static / Unknown"}`,
                "",
                "Choose how you want to add it:"
            ].join("\n")
        )
        .setColor(0x5865F2);

    embed.setImage(source.url);

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`utility:steal:emoji:${token}`)
            .setLabel("😀 Steal as Emoji")
            .setStyle(ButtonStyle.Primary),

        new ButtonBuilder()
            .setCustomId(`utility:steal:sticker:${token}`)
            .setLabel("🖼️ Steal as Sticker")
            .setStyle(ButtonStyle.Secondary)
    );

    return message.reply({
        embeds: [embed],
        components: [row]
    });
}

module.exports = {
    name,
    aliases,
    description,
    execute
};
