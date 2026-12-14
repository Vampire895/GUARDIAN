
const validateSession = require("../../../embed-builder/sessions/validateSession");

const buildPanel1 = require("../../../embed-builder/ui/buildPanel1");
const buildPanel2 = require("../../../embed-builder/ui/buildPanel2");
const buildPanel3 = require("../../../embed-builder/ui/buildPanel3");

const createPanel1Modal = require("../../../embed-builder/ui/createPanel1Modal");
const createPanel2Modal = require("../../../embed-builder/ui/createPanel2Modal");

const saveAndPublishEmbed = require("../../../embed-builder/services/saveAndPublishEmbed");

const deleteSession = require("../../../embed-builder/sessions/deleteSession");

module.exports = {
    customId: "embed:button:action",

    async execute(interaction, parsed) {
        const session = await validateSession(interaction);

        if (!session) return;

        const action = parsed.data;
        const draft = session.draft.embeds[0];

        // PANEL 1 — MAIN CONTENT
        if (
            ["author", "title", "description", "field"].includes(action)
        ) {
            const modal = createPanel1Modal(action, draft);
            return interaction.showModal(modal);
        }

        if (action === "color") {
            draft.color = draft.color === null
                ? 0x5865F2
                : null;

            return interaction.update({
                content: "**GUARDIAN — Embed Builder**\nPanel 1: Main Content",
                ...buildPanel1(session)
            });
        }

        // PANEL 1 → PANEL 2
        if (action === "continue") {
            session.currentPanel = 2;

            return interaction.update({
                content: "**GUARDIAN — Embed Builder**\nPanel 2: Appearance",
                ...buildPanel2(session)
            });
        }

        // PANEL 2 — APPEARANCE
        if (["image", "thumbnail", "footer"].includes(action)) {
            const modal = createPanel2Modal(action, draft);
            return interaction.showModal(modal);
        }

        if (action === "timestamp") {
            draft.timestamp = !draft.timestamp;

            return interaction.update({
                content: "**GUARDIAN — Embed Builder**\nPanel 2: Appearance",
                ...buildPanel2(session)
            });
        }

        // PANEL 2 → PANEL 1
        if (action === "back") {
            session.currentPanel = 1;

            return interaction.update({
                content: "**GUARDIAN — Embed Builder**\nPanel 1: Main Content",
                ...buildPanel1(session)
            });
        }

        // PANEL 2 → PANEL 3
        if (action === "destination") {
            session.currentPanel = 3;

            return interaction.update({
                ...buildPanel3(session)
            });
        }

        // PANEL 3 → PANEL 2
        if (action === "backToAppearance") {
            session.currentPanel = 2;

            return interaction.update({
                content: "**GUARDIAN — Embed Builder**\nPanel 2: Appearance",
                ...buildPanel2(session)
            });
        }

        // PANEL 3 — SAVE & PUBLISH
        if (action === "save") {
            await interaction.deferReply({
                ephemeral: true
            });

            try {
                const result = await saveAndPublishEmbed({
                    interaction,
                    session
                });

                deleteSession(interaction.message.id);

                return interaction.editReply({
    content:
        `✅ **Embed published and saved!**\n\n` +
        `**Server:** ${interaction.guild.name}\n` +
        `**Channel:** <#${result.channel.id}>\n` +
        `**Message ID:** \`${result.publishedMessage.id}\`\n` +
        `**Configuration ID:** \`${result.savedConfiguration._id}\`\n\n` +
        `🔗 [Jump to Published Embed](${result.publishedMessage.url})`
});

            } catch (error) {
                console.error(
                    "[Embed Builder Save Error]",
                    error
                );

                return interaction.editReply({
                    content: `❌ ${error.message}`
                });
            }
        }
    }
};
