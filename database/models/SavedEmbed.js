const mongoose = require("mongoose");

/**
 * Permanently saved embed configurations.
 *
 * One document represents one saved builder configuration and the
 * Discord message published from it. Builder drafts remain in RAM.
 */
const embedFieldSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        maxlength: 256
    },
    value: {
        type: String,
        required: true,
        maxlength: 1024
    },
    inline: {
        type: Boolean,
        default: false
    }
}, { _id: false });

const embedSchema = new mongoose.Schema({
    author: {
        name: { type: String, default: null, maxlength: 256 },
        iconURL: { type: String, default: null },
        url: { type: String, default: null }
    },
    title: {
        type: String,
        default: null,
        maxlength: 256
    },
    titleURL: {
        type: String,
        default: null
    },
    description: {
        type: String,
        default: null,
        maxlength: 4096
    },
    color: {
        type: Number,
        default: null,
        min: 0,
        max: 0xFFFFFF
    },
    fields: {
        type: [embedFieldSchema],
        default: []
    },
    imageURL: {
        type: String,
        default: null
    },
    thumbnailURL: {
        type: String,
        default: null
    },
    footer: {
        text: { type: String, default: null, maxlength: 2048 },
        iconURL: { type: String, default: null }
    },
    timestamp: {
        type: Boolean,
        default: false
    }
}, { _id: false });

const savedEmbedSchema = new mongoose.Schema({
    guildId: {
        type: String,
        required: true,
        index: true
    },
    createdBy: {
        type: String,
        required: true
    },
    destinationChannelId: {
        type: String,
        required: true
    },
    publishedMessageId: {
        type: String,
        default: null
    },
    embeds: {
        type: [embedSchema],
        required: true,
        validate: {
            validator: value => value.length >= 1 && value.length <= 10,
            message: "A saved configuration must contain between 1 and 10 embeds."
        }
    }
}, {
    timestamps: true
});

savedEmbedSchema.index({ guildId: 1, createdAt: -1 });
savedEmbedSchema.index({ guildId: 1, createdBy: 1 });

module.exports = mongoose.model("SavedEmbed", savedEmbedSchema);
