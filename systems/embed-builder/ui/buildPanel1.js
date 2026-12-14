
const {
    EmbedBuilder
} = require("discord.js");

const createPrimaryButton = require("../../../ui/buttons/createPrimaryButton");
const createSecondaryButton = require("../../../ui/buttons/createSecondaryButton");
const createSuccessButton = require("../../../ui/buttons/createSuccessButton");
const createActionRow = require("../../../ui/actionRows/createActionRow");

function buildPanel1(session) {
    const draft = session.draft.embeds[0];

    const embed = new EmbedBuilder()
        .setColor(draft.color ?? 0x5865F2);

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

    // Discord requires an embed to contain valid content.
// Use an invisible character until the user adds a description.
embed.setDescription(
    draft.description?.trim() || "\u200B"
);

    if (draft.fields?.length) {
        embed.addFields(
            draft.fields.map(field => ({
                name: field.name,
                value: field.value,
                inline: field.inline
            }))
        );
    }

    const authorButton = createSecondaryButton({
        customId: "embed:button:action:author",
        label: "Author",
        emoji: "✏️"
    });

    const titleButton = createSecondaryButton({
        customId: "embed:button:action:title",
        label: "Title",
        emoji: "🔗"
    });

    const descriptionButton = createSecondaryButton({
        customId: "embed:button:action:description",
        label: "Description",
        emoji: "📝"
    });

    const fieldButton = createSecondaryButton({
        customId: "embed:button:action:field",
        label: "Add Field",
        emoji: "➕",
        disabled: draft.fields.length >= 25
    });

    const colorButton = createSecondaryButton({
        customId: "embed:button:action:color",
        label: draft.color ? "Color: On" : "Color: Off",
        emoji: "🎨"
    });

    const continueButton = createSuccessButton({
        customId: "embed:button:action:continue",
        label: "Continue",
        emoji: "➡️"
    });

    const row1 = createActionRow([
        authorButton,
        titleButton
    ]);

    const row2 = createActionRow([
        descriptionButton,
        fieldButton
    ]);

    const row3 = createActionRow([
        colorButton,
        continueButton
    ]);

    return {
        embeds: [embed],
        components: [
            row1,
            row2,
            row3
        ]
    };
}

module.exports = buildPanel1;
