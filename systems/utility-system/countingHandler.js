
const {
    getCountingConfig,
    advanceCount,
    resetCountingState
} = require("./countingManager");

const {
    createErrorEmbed
} = require("../../ui/embeds");

async function handleCountingMessage(message) {
    if (!message.guild || message.author.bot) return false;

    try {
        const config = await getCountingConfig(message.guild.id);

        if (!config || message.channel.id !== config.channelId) {
            return false;
        }

        const content = message.content.trim();

        // Delete non-number messages silently.
        if (!/^[1-9]\d*$/.test(content)) {
            await message.delete().catch(() => {});
            return true;
        }

        const number = Number(content);

        // Reject unsafe numbers.
        if (!Number.isSafeInteger(number)) {
            await message.delete().catch(() => {});
            return true;
        }

        // SAME MEMBER CONSECUTIVE ATTEMPT.
        // Delete and warn, but NEVER reset the count.
        if (message.author.id === config.lastUserId) {
            await message.delete().catch(() => {});

            await message.channel.send({
                embeds: [
                    createErrorEmbed(
                        `You can't send consecutive numbers, <@${message.author.id}>! Wait for another member to count.`
                    )
                ],
                allowedMentions: {
                    users: [message.author.id]
                }
            }).catch(() => {});

            return true;
        }

        // WRONG NUMBER.
        if (number !== config.currentNumber) {
            await message.delete().catch(() => {});

            const mode = config.countingMode || "nonRuin";

            // RUIN MODE: Reset counting to 1.
            if (mode === "ruin") {
                const reset = await resetCountingState(
                    message.guild.id,
                    config.currentNumber,
                    config.lastUserId
                );

                if (reset) {
                    await message.channel.send({
                        embeds: [
                            createErrorEmbed(
                                `<@${message.author.id}> ruined the counting at **${number}**.\nYour next number is **1**.`
                            )
                        ],
                        allowedMentions: {
                            users: [message.author.id]
                        }
                    }).catch(() => {});
                }

                return true;
            }

            // NON RUIN MODE: Keep the current number unchanged.
            const errorMessage = await message.channel.send({
                embeds: [
                    createErrorEmbed(
                        `<@${message.author.id}> ruined the counting at **${number}**.\nThe next number remains **${config.currentNumber}**.`
                    )
                ],
                allowedMentions: {
                    users: [message.author.id]
                }
            }).catch(() => null);

            // Automatically delete the error embed after 10 seconds.
            if (errorMessage) {
                setTimeout(() => {
                    errorMessage.delete().catch(() => {});
                }, 10000);
            }

            return true;
        }

        // CORRECT NUMBER: Atomically advance count.
        const updatedConfig = await advanceCount(
            message.guild.id,
            message.author.id,
            message.id,
            config.currentNumber
        );

        if (!updatedConfig) {
            await message.delete().catch(() => {});
            return true;
        }

        await message.react("✅").catch(() => {});

        return true;

    } catch (error) {
        console.error("[COUNTING HANDLER ERROR]", error);
        return false;
    }
}

module.exports = {
    handleCountingMessage
};
