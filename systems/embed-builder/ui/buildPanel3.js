const {
    ChannelSelectMenuBuilder,
    ChannelType
} = require("discord.js");

const createEmbedFromDraft = require(
    "../utils/createEmbedFromDraft"
);

const createPrimaryButton = require(
    "../../../ui/buttons/createPrimaryButton"
);

const createSuccessButton = require(
    "../../../ui/buttons/createSuccessButton"
);

const createActionRow = require(
    "../../../ui/actionRows/createActionRow"
);

function buildPanel3(session) {
    const selectedChannelId =
        session.draft.destinationChannelId;

    const channelSelect =
        new ChannelSelectMenuBuilder()
            .setCustomId("embed:select:destination")
            .setPlaceholder("Select a destination channel")
            .setMinValues(1)
            .setMaxValues(1)
            .addChannelTypes(
                ChannelType.GuildText,
                ChannelType.GuildAnnouncement
            );

    const backButton = createPrimaryButton({
        customId: "embed:button:action:backToAppearance",
        label: "Back"
    });

    const saveButton = createSuccessButton({
        customId: "embed:button:action:save",
        label: "Save & Publish",
        emoji: "💾",
        disabled: !selectedChannelId
    });

    return {
        content:
            `**GUARDIAN — Embed Builder**\n` +
            `Panel 3: Destination\n\n` +
            `**Selected channel:** ${
                selectedChannelId
                    ? `<#${selectedChannelId}>`
                    : "Not selected"
            }\n\n` +
            "Choose where Guardian should publish your embed.",

        embeds: [
            createEmbedFromDraft(session.draft.embeds[0])
        ],

        components: [
            createActionRow([channelSelect]),
            createActionRow([backButton, saveButton])
        ]
    };
}

module.exports = buildPanel3;