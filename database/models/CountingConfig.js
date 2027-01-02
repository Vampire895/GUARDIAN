
const mongoose = require("mongoose");

/**
 * Counting configuration and current state.
 * Each guild has one independent counting configuration.
 */
const countingConfigSchema = new mongoose.Schema(
    {
        guildId: {
            type: String,
            required: true,
            unique: true,
            index: true
        },

        channelId: {
            type: String,
            required: true
        },

        currentNumber: {
            type: Number,
            default: 1,
            min: 1
        },

        lastUserId: {
            type: String,
            default: null
        },

        lastMessageId: {
            type: String,
            default: null
        },

        countingMode: {
            type: String,
            enum: ["ruin", "nonRuin"],
            default: "nonRuin"
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model(
    "CountingConfig",
    countingConfigSchema
);
