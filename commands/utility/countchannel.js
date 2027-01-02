
const { ChannelType, PermissionFlagsBits } = require("discord.js");

const {
    setCountingChannel
} = require("../../systems/utility-system/countingManager");

const {
    createSuccessEmbed,
    createErrorEmbed
} = require("../../ui/embeds");

module.exports = {
    name: "countchannel",
    aliases: [],
    description: "Set or replace the server's counting channel.",

    async execute(message, args) {
        try {
            // Only administrators can use this command.
            if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
                return message.reply({
                    embeds: [
                        createErrorEmbed(
                            "You need Administrator permission to use this command."
                        )
                    ]
                });
            }

            // Require a channel mention.
            const channel = message.mentions.channels.first();

            if (!channel) {
                return message.reply({
                    embeds: [
                        createErrorEmbed(
                            "Please mention a text channel.\nUsage: `.countchannel #channel`"
                        )
                    ]
                });
            }

            // Only allow normal server text channels.
            if (channel.type !== ChannelType.GuildText) {
                return message.reply({
                    embeds: [
                        createErrorEmbed(
                            "Please mention an existing server text channel."
                        )
                    ]
                });
            }

            // Ensure the channel belongs to this server.
            if (channel.guildId !== message.guild.id) {
                return message.reply({
                    embeds: [
                        createErrorEmbed(
                            "You can only select a text channel from this server."
                        )
                    ]
                });
            }

            // Save configuration and reset counting progress.
            await setCountingChannel(
                message.guild.id,
                channel.id
            );

            return message.reply({
                embeds: [
                    createSuccessEmbed(
                        `Counting channel has been set to ${channel}!\n\nCounting will start from **1**.`
                    )
                ]
            });

        } catch (error) {
            console.error("[COUNTCHANNEL COMMAND ERROR]", error);

            return message.reply({
                embeds: [
                    createErrorEmbed(
                        "Something went wrong while configuring the counting channel."
                    )
                ]
            });
        }
    }
};
