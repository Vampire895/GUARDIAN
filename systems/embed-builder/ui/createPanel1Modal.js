
const {
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    ActionRowBuilder
} = require("discord.js");

function createInput({
    customId,
    label,
    style = TextInputStyle.Short,
    required = false,
    value = null,
    maxLength
}) {
    const input = new TextInputBuilder()
        .setCustomId(customId)
        .setLabel(label)
        .setStyle(style)
        .setRequired(required);

    if (value) {
        input.setValue(value);
    }

    if (maxLength) {
        input.setMaxLength(maxLength);
    }

    return new ActionRowBuilder().addComponents(input);
}

function createPanel1Modal(action, draft) {
    const modal = new ModalBuilder()
        .setCustomId(`embed:modal:submit:${action}`)
        .setTitle("Edit Embed");

    if (action === "author") {
        modal.setTitle("Edit Author");

        modal.addComponents(
            createInput({
                customId: "author_name",
                label: "Author Name",
                value: draft.author.name,
                maxLength: 256
            }),
            createInput({
                customId: "author_icon",
                label: "Author Icon URL",
                value: draft.author.iconURL
            }),
            createInput({
                customId: "author_url",
                label: "Author Name URL",
                value: draft.author.url
            })
        );
    }

    if (action === "title") {
        modal.setTitle("Edit Title");

        modal.addComponents(
            createInput({
                customId: "title",
                label: "Embed Title",
                value: draft.title,
                maxLength: 256
            }),
            createInput({
                customId: "title_url",
                label: "Title URL",
                value: draft.titleURL
            })
        );
    }

    if (action === "description") {
        modal.setTitle("Edit Description");

        modal.addComponents(
            createInput({
                customId: "description",
                label: "Embed Description",
                style: TextInputStyle.Paragraph,
                value: draft.description,
                maxLength: 4000
            })
        );
    }

    if (action === "field") {
        modal.setTitle("Add Embed Field");

        modal.addComponents(
            createInput({
                customId: "field_name",
                label: "Field Name",
                required: true,
                maxLength: 256
            }),
            createInput({
                customId: "field_value",
                label: "Field Value",
                style: TextInputStyle.Paragraph,
                required: true,
                maxLength: 1024
            }),
            createInput({
                customId: "field_inline",
                label: "Inline? Enter yes or no",
                required: true,
                maxLength: 3
            })
        );
    }

    return modal;
}

module.exports = createPanel1Modal;
