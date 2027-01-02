
const { PermissionFlagsBits } = require("discord.js");

const {
    getCountingConfig,
    setCountingMode
} = require("../../systems/utility-system/countingManager");

const {
    createSuccessEmbed,
    createErrorEmbed,
    createInfoEmbed
} = require("../../ui/embeds");

module.exports = {
    name: "disable",
    aliases: [],
    description: "Disable RUIN mode and switch to NON RUIN.",

    async execute(message) {
        try {
            if (!message.guild) return;

            // Administrator permission required.
            if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
                return message.reply({
                    embeds: [
                        createErrorEmbed(
                            "You need Administrator permission to use this command."
                        )
                    ]
                });
            }

            // Counting must already be configured.
            const config = await getCountingConfig(message.guild.id);

            if (!config) {
                return message.reply({
                    embeds: [
                        createErrorEmbed(
                            "Counting has not been configured yet. Use `.countchannel #channel` first."
                        )
                    ]
                });
            }

            const previousMode = config.countingMode || "nonRuin";

            // Already using NON RUIN.
            if (previousMode === "nonRuin") {
                return message.reply({
                    embeds: [
                        createInfoEmbed(
                            "RUIN is already disabled. NON RUIN is currently active."
                        )
                    ]
                });
            }

            // Disable RUIN by switching to NON RUIN.
            await setCountingMode(
                message.guild.id,
                "nonRuin"
            );

            return message.reply({
                embeds: [
                    createSuccessEmbed(
                        "RUIN disabled successfully.\nNON RUIN is now enabled."
                    )
                ]
            });

        } catch (error) {
            console.error("[DISABLE COUNTING MODE ERROR]", error);

            return message.reply({
                embeds: [
                    createErrorEmbed(
                        "Something went wrong while disabling RUIN mode."
                    )
                ]
            });
        }
    }
};
