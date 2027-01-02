
const { PermissionFlagsBits } = require("discord.js");

const {
    getCountingConfig,
    setCountingMode
} = require("../../systems/utility-system/countingManager");

const {
    createSuccessEmbed,
    createErrorEmbed
} = require("../../ui/embeds");

module.exports = {
    name: "enable",
    aliases: [],
    description: "Enable RUIN or NON RUIN counting mode.",

    async execute(message, args) {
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

            // Parse requested mode.
            const modeInput = args.join(" ").toLowerCase().trim();

            let newMode;

            if (modeInput === "ruin") {
                newMode = "ruin";
            } else if (
                modeInput === "non ruin" ||
                modeInput === "nonruin"
            ) {
                newMode = "nonRuin";
            } else {
                return message.reply({
                    embeds: [
                        createErrorEmbed(
                            "Invalid mode.\n\nUse:\n`.enable ruin`\n`.enable non ruin`"
                        )
                    ]
                });
            }

            const previousMode = config.countingMode || "nonRuin";

            // Already enabled.
            if (previousMode === newMode) {
                return message.reply({
                    embeds: [
                        createErrorEmbed(
                            `${newMode === "ruin" ? "RUIN" : "NON RUIN"} is already enabled.`
                        )
                    ]
                });
            }

            await setCountingMode(message.guild.id, newMode);

            const previousLabel =
                previousMode === "ruin" ? "RUIN" : "NON RUIN";

            const newLabel =
                newMode === "ruin" ? "RUIN" : "NON RUIN";

            return message.reply({
                embeds: [
                    createSuccessEmbed(
                        `Previously enabled: **${previousLabel}**\nNow enabled: **${newLabel}**`
                    )
                ]
            });

        } catch (error) {
            console.error("[ENABLE COUNTING MODE ERROR]", error);

            return message.reply({
                embeds: [
                    createErrorEmbed(
                        "Something went wrong while changing the counting mode."
                    )
                ]
            });
        }
    }
};
