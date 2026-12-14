
const {
    PermissionFlagsBits,
    ChannelType
} = require("discord.js");

const SavedEmbed = require(
    "../../../database/models/SavedEmbed"
);

const createEmbedFromDraft = require(
    "../utils/createEmbedFromDraft"
);

async function saveAndPublishEmbed({ interaction, session }) {
    const guild = interaction.guild;

    if (!guild) {
        throw new Error("This builder must be used inside a server.");
    }

    const destinationChannelId =
        session.draft.destinationChannelId;

    if (!destinationChannelId) {
        throw new Error("Please select a destination channel first.");
    }

    const channel = await guild.channels.fetch(destinationChannelId);

    if (
        !channel ||
        ![
            ChannelType.GuildText,
            ChannelType.GuildAnnouncement
        ].includes(channel.type)
    ) {
        throw new Error("The selected channel is not a supported publishing channel.");
    }

    const botMember =
        guild.members.me || await guild.members.fetchMe();

    const permissions = channel.permissionsFor(botMember);

    const requiredPermissions = [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.EmbedLinks
    ];

    if (!permissions || !permissions.has(requiredPermissions)) {
        throw new Error(
            "Guardian needs View Channel, Send Messages and Embed Links permissions."
        );
    }

    const drafts = session.draft.embeds;

    if (!Array.isArray(drafts) || drafts.length < 1 || drafts.length > 10) {
        throw new Error("Invalid embed configuration.");
    }

    const embeds = drafts.map(createEmbedFromDraft);

    console.log("[Embed Builder] Publishing:", {
        guildId: guild.id,
        channelId: channel.id,
        channelName: channel.name,
        embedCount: embeds.length
    });

    // Actually publish the embed.
    const publishedMessage = await channel.send({
        embeds
    });

    console.log("[Embed Builder] Discord returned message:", {
        messageId: publishedMessage.id,
        channelId: publishedMessage.channelId,
        url: publishedMessage.url
    });

    try {
        // Verify the published message exists.
        const verifiedMessage = await channel.messages.fetch(
            publishedMessage.id
        );

        if (!verifiedMessage) {
            throw new Error("Published message could not be verified.");
        }

        // Save configuration in MongoDB.
        const savedConfiguration = await SavedEmbed.create({
            guildId: guild.id,
            createdBy: interaction.user.id,
            destinationChannelId: channel.id,
            publishedMessageId: verifiedMessage.id,
            embeds: drafts
        });

        return {
            savedConfiguration,
            publishedMessage: verifiedMessage,
            channel
        };

    } catch (error) {
        // Remove the published message if saving or verification fails.
        try {
            await publishedMessage.delete();
        } catch (cleanupError) {
            console.error(
                "[Embed Builder] Message cleanup failed:",
                cleanupError
            );
        }

        throw new Error(
            `Publishing verification or MongoDB saving failed: ${error.message}`
        );
    }
}

module.exports = saveAndPublishEmbed;
