const { ChannelType } = require("discord.js");

const validateSession = require(
    "../../../embed-builder/sessions/validateSession"
);

const buildPanel3 = require(
    "../../../embed-builder/ui/buildPanel3"
);

async function execute(interaction) {
    const session = await validateSession(interaction);

    if (!session) return;

    const channelId = interaction.values[0];

    const channel = await interaction.guild.channels.fetch(
        channelId
    ).catch(() => null);

   if (
    !channel ||
    ![
        ChannelType.GuildText,
        ChannelType.GuildAnnouncement
    ].includes(channel.type)
) {
    return interaction.reply({
        content: "❌ Please select a valid text or announcement channel.",
        ephemeral: true
    });
}

    session.draft.destinationChannelId = channel.id;

    await interaction.update({
        ...buildPanel3(session)
    });
}

module.exports = {
    customId: "embed:select:destination",
    execute
};