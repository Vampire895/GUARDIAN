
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

function createPanel2Modal(action, draft) {
    const modal = new ModalBuilder()
        .setCustomId(`embed:modal:submit:${action}`)
        .setTitle("Edit Appearance");

    if (action === "image") {
        modal.setTitle("Large Embed Image");

        modal.addComponents(
            createInput({
                customId: "image_url",
                label: "Large Image URL",
                value: draft.imageURL,
                maxLength: 1000
            })
        );
    }

    if (action === "thumbnail") {
        modal.setTitle("Embed Thumbnail");

        modal.addComponents(
            createInput({
                customId: "thumbnail_url",
                label: "Thumbnail Image URL",
                value: draft.thumbnailURL,
                maxLength: 1000
            })
        );
    }

    if (action === "footer") {
        modal.setTitle("Edit Embed Footer");

        modal.addComponents(
            createInput({
                customId: "footer_text",
                label: "Footer Text",
                value: draft.footer?.text,
                maxLength: 2048
            }),
            createInput({
                customId: "footer_icon",
                label: "Footer Icon URL",
                value: draft.footer?.iconURL,
                maxLength: 1000
            })
        );
    }

    return modal;
}

module.exports = createPanel2Modal;
