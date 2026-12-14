
const { EmbedBuilder } = require("discord.js");

const createPrimaryButton = require("../../../ui/buttons/createPrimaryButton");
const createSecondaryButton = require("../../../ui/buttons/createSecondaryButton");
const createSuccessButton = require("../../../ui/buttons/createSuccessButton");
const createActionRow = require("../../../ui/actionRows/createActionRow");

function buildPanel2(session) {
    const draft = session.draft.embeds[0];

    const embed = new EmbedBuilder()
        .setColor(draft.color ?? 0x5865F2)
        .setDescription(draft.description?.trim() || "\u200B");

    if (draft.author?.name) {
        embed.setAuthor({
            name: draft.author.name,
            iconURL: draft.author.iconURL || undefined,
            url: draft.author.url || undefined
        });
    }

    if (draft.title) {
        embed.setTitle(draft.title);

        if (draft.titleURL) {
            embed.setURL(draft.titleURL);
        }
    }

    if (draft.fields?.length) {
        embed.addFields(
            draft.fields.map(field => ({
                name: field.name,
                value: field.value,
                inline: field.inline
            }))
        );
    }

    if (draft.imageURL) {
        embed.setImage(draft.imageURL);
    }

    if (draft.thumbnailURL) {
        embed.setThumbnail(draft.thumbnailURL);
    }

    if (draft.footer?.text) {
        embed.setFooter({
            text: draft.footer.text,
            iconURL: draft.footer.iconURL || undefined
        });
    }

    if (draft.timestamp) {
        embed.setTimestamp();
    }

    const imageButton = createSecondaryButton({
        customId: "embed:button:action:image",
        label: "Large Image",
        emoji: "🖼️"
    });

    const thumbnailButton = createSecondaryButton({
        customId: "embed:button:action:thumbnail",
        label: "Thumbnail",
        emoji: "🌄"
    });

    const footerButton = createSecondaryButton({
        customId: "embed:button:action:footer",
        label: "Footer",
        emoji: "✏️"
    });

    const timestampButton = createSecondaryButton({
        customId: "embed:button:action:timestamp",
        label: draft.timestamp ? "Timestamp: On" : "Timestamp: Off",
        emoji: "🕒"
    });

    const backButton = createPrimaryButton({
        customId: "embed:button:action:back",
        label: "Back",
        emoji: "⬅️"
    });

    const continueButton = createSuccessButton({
        customId: "embed:button:action:destination",
        label: "Continue",
        emoji: "➡️"
    });

    return {
        embeds: [embed],
        components: [
            createActionRow([imageButton, thumbnailButton]),
            createActionRow([footerButton, timestampButton]),
            createActionRow([backButton, continueButton])
        ]
    };
}

module.exports = buildPanel2;
