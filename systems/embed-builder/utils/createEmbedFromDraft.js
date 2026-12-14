const { EmbedBuilder } = require("discord.js");

function createEmbedFromDraft(draft) {
    const embed = new EmbedBuilder()
        .setColor(draft.color ?? 0x5865F2);

    if (draft.author?.name) {
        embed.setAuthor({
            name: draft.author.name,
            iconURL: draft.author.iconURL || undefined,
            url: draft.author.url || undefined
        });
    }

    if (draft.title) {
        embed.setTitle(draft.title);

        if (draft.titleURL) {
            embed.setURL(draft.titleURL);
        }
    }

    embed.setDescription(
        draft.description?.trim() || "\u200B"
    );

    if (draft.fields?.length) {
        embed.addFields(
            draft.fields.map(field => ({
                name: field.name,
                value: field.value,
                inline: field.inline
            }))
        );
    }

    if (draft.imageURL) {
        embed.setImage(draft.imageURL);
    }

    if (draft.thumbnailURL) {
        embed.setThumbnail(draft.thumbnailURL);
    }

    if (draft.footer?.text) {
        embed.setFooter({
            text: draft.footer.text,
            iconURL: draft.footer.iconURL || undefined
        });
    }

    if (draft.timestamp) {
        embed.setTimestamp();
    }

    return embed;
}

module.exports = createEmbedFromDraft;