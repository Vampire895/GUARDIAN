
const CountingConfig = require("../../database/models/CountingConfig");

const CUSTOM_START_SERVER_ID = "1231234217590132746";
const CUSTOM_START_NUMBER = 556;

/**
 * Configure or replace a guild's counting channel.
 * The custom server starts at 556 only on its first configuration.
 * All other new configurations start at 1.
 * Existing configurations preserve their current progress.
 */
async function setCountingChannel(guildId, channelId) {
    const existingConfig = await CountingConfig.findOne({ guildId });

    if (existingConfig) {
        existingConfig.channelId = channelId;
        existingConfig.currentNumber = 1;
        existingConfig.lastUserId = null;
        existingConfig.lastMessageId = null;

        await existingConfig.save();
        return existingConfig;
    }

    const startingNumber =
        guildId === CUSTOM_START_SERVER_ID
            ? CUSTOM_START_NUMBER
            : 1;

    return await CountingConfig.create({
        guildId,
        channelId,
        currentNumber: startingNumber,
        lastUserId: null,
        lastMessageId: null,
        countingMode: "nonRuin"
    });
}

/**
 * Get counting configuration for a guild.
 */
async function getCountingConfig(guildId) {
    return await CountingConfig.findOne({ guildId }).lean();
}

/**
 * Reset counting progress conditionally.
 * RUIN mode always resets to 1.
 */
async function resetCountingState(
    guildId,
    expectedNumber,
    expectedLastUserId
) {
    return await CountingConfig.findOneAndUpdate(
        {
            guildId,
            currentNumber: expectedNumber,
            lastUserId: expectedLastUserId
        },
        {
            $set: {
                currentNumber: 1,
                lastUserId: null,
                lastMessageId: null
            }
        },
        { new: true }
    );
}

/**
 * Advance count atomically.
 */
async function advanceCount(
    guildId,
    userId,
    messageId,
    expectedNumber
) {
    return await CountingConfig.findOneAndUpdate(
        {
            guildId,
            currentNumber: expectedNumber,
            lastUserId: { $ne: userId }
        },
        {
            $inc: {
                currentNumber: 1
            },
            $set: {
                lastUserId: userId,
                lastMessageId: messageId
            }
        },
        { new: true }
    );
}

/**
 * Change counting mode without resetting progress.
 */
async function setCountingMode(guildId, mode) {
    if (!["ruin", "nonRuin"].includes(mode)) {
        throw new Error("Invalid counting mode.");
    }

    return await CountingConfig.findOneAndUpdate(
        { guildId },
        {
            $set: {
                countingMode: mode
            }
        },
        {
            new: true,
            runValidators: true
        }
    );
}

module.exports = {
    setCountingChannel,
    getCountingConfig,
    resetCountingState,
    advanceCount,
    setCountingMode
};
