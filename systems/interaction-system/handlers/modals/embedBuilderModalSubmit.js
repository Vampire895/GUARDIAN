
const validateSession = require("../../../embed-builder/sessions/validateSession");

const buildPanel1 = require("../../../embed-builder/ui/buildPanel1");
const buildPanel2 = require("../../../embed-builder/ui/buildPanel2");

function isValidHttpUrl(value) {
    if (!value) return true;

    try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:";
    } catch {
        return false;
    }
}

module.exports = {
    customId: "embed:modal:submit",

    async execute(interaction, parsed) {
        const session = await validateSession(interaction);

        if (!session) return;

        const draft = session.draft.embeds[0];
        const action = parsed.data;

        const getValue = id =>
            interaction.fields.getTextInputValue(id).trim();

        // PANEL 1 — AUTHOR
        if (action === "author") {
            draft.author = {
                name: getValue("author_name") || null,
                iconURL: getValue("author_icon") || null,
                url: getValue("author_url") || null
            };
        }

        // PANEL 1 — TITLE
        else if (action === "title") {
            draft.title = getValue("title") || null;
            draft.titleURL = getValue("title_url") || null;
        }

        // PANEL 1 — DESCRIPTION
        else if (action === "description") {
            draft.description = getValue("description") || null;
        }

        // PANEL 1 — FIELD
        else if (action === "field") {
            const name = getValue("field_name");
            const value = getValue("field_value");
            const inlineInput = getValue("field_inline").toLowerCase();

            if (!["yes", "no"].includes(inlineInput)) {
                return interaction.reply({
                    content: "❌ Inline must be either `yes` or `no`.",
                    ephemeral: true
                });
            }

            if (draft.fields.length >= 25) {
                return interaction.reply({
                    content: "❌ Discord allows a maximum of 25 fields per embed.",
                    ephemeral: true
                });
            }

            draft.fields.push({
                name,
                value,
                inline: inlineInput === "yes"
            });
        }

        // PANEL 2 — LARGE IMAGE
        else if (action === "image") {
            const imageURL = getValue("image_url");

            if (!isValidHttpUrl(imageURL)) {
                return interaction.reply({
                    content: "❌ Please enter a valid HTTP or HTTPS image URL.",
                    ephemeral: true
                });
            }

            draft.imageURL = imageURL || null;
        }

        // PANEL 2 — THUMBNAIL
        else if (action === "thumbnail") {
            const thumbnailURL = getValue("thumbnail_url");

            if (!isValidHttpUrl(thumbnailURL)) {
                return interaction.reply({
                    content: "❌ Please enter a valid HTTP or HTTPS image URL.",
                    ephemeral: true
                });
            }

            draft.thumbnailURL = thumbnailURL || null;
        }

        // PANEL 2 — FOOTER
        else if (action === "footer") {
            const footerText = getValue("footer_text");
            const footerIcon = getValue("footer_icon");

            if (!isValidHttpUrl(footerIcon)) {
                return interaction.reply({
                    content: "❌ Please enter a valid HTTP or HTTPS footer icon URL.",
                    ephemeral: true
                });
            }

            draft.footer = {
                text: footerText || null,
                iconURL: footerIcon || null
            };
        }

        // DETERMINE WHICH PANEL TO REFRESH
        const panel = session.currentPanel === 2 ? 2 : 1;

        return interaction.update({
            content: panel === 2
                ? "**GUARDIAN — Embed Builder**\nPanel 2: Appearance"
                : "**GUARDIAN — Embed Builder**\nPanel 1: Main Content",

            ...(panel === 2
                ? buildPanel2(session)
                : buildPanel1(session))
        });
    }
};
