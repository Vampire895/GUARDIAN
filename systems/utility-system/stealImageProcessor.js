
const sharp = require("sharp");

const MAX_DOWNLOAD_SIZE = 15 * 1024 * 1024;
const MAX_INPUT_PIXELS = 100_000_000;

const LIMITS = {
    emoji: 256 * 1024,
    sticker: 512 * 1024
};

const DIMENSIONS = {
    emoji: 128,
    sticker: 320
};

const ALLOWED_FORMATS = [
    "jpeg",
    "png",
    "webp",
    "gif",
    "tiff",
    "avif"
];

const REDIRECT_CODES = [301, 302, 303, 307, 308];

function validateUrl(value) {
    let url;

    try {
        url = new URL(value);
    } catch {
        throw new Error("INVALID_URL");
    }

    if (!["http:", "https:"].includes(url.protocol)) {
        throw new Error("UNSUPPORTED_URL_PROTOCOL");
    }

    const hostname = url.hostname.toLowerCase();

    if (
        hostname === "localhost" ||
        hostname.endsWith(".localhost") ||
        hostname.endsWith(".local") ||
        hostname === "0.0.0.0" ||
        hostname === "127.0.0.1" ||
        hostname === "::1" ||
        hostname.startsWith("10.") ||
        hostname.startsWith("192.168.") ||
        hostname.startsWith("169.254.") ||
        hostname.startsWith("172.16.") ||
        hostname.startsWith("172.17.") ||
        hostname.startsWith("172.18.") ||
        hostname.startsWith("172.19.") ||
        hostname.startsWith("172.2") ||
        hostname.startsWith("172.30.") ||
        hostname.startsWith("172.31.")
    ) {
        throw new Error("BLOCKED_URL");
    }

    return url;
}

async function downloadImage(sourceUrl) {
    let url = validateUrl(sourceUrl);

    for (let attempt = 0; attempt <= 5; attempt++) {
        const controller = new AbortController();

        const timeout = setTimeout(() => {
            controller.abort();
        }, 15000);

        let response;

        try {
            response = await fetch(url, {
                method: "GET",
                redirect: "manual",
                signal: controller.signal,
                headers: {
                    "User-Agent": "GUARDIAN-Discord-Bot/1.0",
                    "Accept": "image/*"
                }
            });
        } catch (error) {
            if (error.name === "AbortError") {
                throw new Error("DOWNLOAD_TIMEOUT");
            }

            throw new Error("DOWNLOAD_FAILED");
        } finally {
            clearTimeout(timeout);
        }

        if (REDIRECT_CODES.includes(response.status)) {
            const location = response.headers.get("location");

            if (!location) {
                throw new Error("INVALID_REDIRECT");
            }

            url = validateUrl(new URL(location, url).toString());
            continue;
        }

        if (!response.ok) {
            throw new Error(
                response.status === 404
                    ? "SOURCE_NOT_FOUND"
                    : "SOURCE_UNAVAILABLE"
            );
        }

        const contentType = (
            response.headers.get("content-type") || ""
        ).split(";")[0].trim().toLowerCase();

        if (!contentType.startsWith("image/")) {
            throw new Error("NOT_AN_IMAGE");
        }

        const declaredSize = Number(
            response.headers.get("content-length") || 0
        );

        if (declaredSize > MAX_DOWNLOAD_SIZE) {
            throw new Error("SOURCE_TOO_LARGE");
        }

        if (!response.body) {
            throw new Error("EMPTY_SOURCE");
        }

        const reader = response.body.getReader();
        const chunks = [];
        let totalSize = 0;

        try {
            while (true) {
                const { done, value } = await reader.read();

                if (done) break;

                totalSize += value.length;

                if (totalSize > MAX_DOWNLOAD_SIZE) {
                    await reader.cancel();
                    throw new Error("SOURCE_TOO_LARGE");
                }

                chunks.push(Buffer.from(value));
            }
        } catch (error) {
            if (error.message === "SOURCE_TOO_LARGE") {
                throw error;
            }

            throw new Error("DOWNLOAD_FAILED");
        }

        if (totalSize === 0) {
            throw new Error("EMPTY_SOURCE");
        }

        return Buffer.concat(chunks);
    }

    throw new Error("TOO_MANY_REDIRECTS");
}

async function inspectImage(buffer) {
    let metadata;

    try {
        metadata = await sharp(buffer, {
            animated: true,
            limitInputPixels: MAX_INPUT_PIXELS
        }).metadata();
    } catch {
        throw new Error("INVALID_IMAGE");
    }

    if (!metadata.format || !ALLOWED_FORMATS.includes(metadata.format)) {
        throw new Error("UNSUPPORTED_FORMAT");
    }

    if (!metadata.width || !metadata.height) {
        throw new Error("INVALID_DIMENSIONS");
    }

    const totalPixels = metadata.width * metadata.height;

    if (
        !Number.isFinite(totalPixels) ||
        totalPixels > MAX_INPUT_PIXELS
    ) {
        throw new Error("DIMENSIONS_TOO_LARGE");
    }

    return {
        format: metadata.format,
        width: metadata.width,
        height: metadata.height,
        animated: (metadata.pages || 1) > 1,
        pages: metadata.pages || 1
    };
}

async function createStaticImage(buffer, dimension) {
    return sharp(buffer, {
        limitInputPixels: MAX_INPUT_PIXELS
    })
        .rotate()
        .resize({
            width: dimension,
            height: dimension,
            fit: "inside",
            withoutEnlargement: true
        })
        .png({
            compressionLevel: 9,
            adaptiveFiltering: true,
            palette: true
        })
        .toBuffer();
}

async function createAnimatedImage(buffer, dimension) {
    return sharp(buffer, {
        animated: true,
        limitInputPixels: MAX_INPUT_PIXELS
    })
        .resize({
            width: dimension,
            height: dimension,
            fit: "inside",
            withoutEnlargement: true
        })
        .gif({
            effort: 7,
            colours: 128,
            dither: 0.5
        })
        .toBuffer();
}

async function prepareImage(buffer, target) {
    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
        throw new Error("EMPTY_SOURCE");
    }

    if (!LIMITS[target] || !DIMENSIONS[target]) {
        throw new Error("INVALID_TARGET");
    }

    const source = await inspectImage(buffer);

    const maxSize = LIMITS[target];
    const dimension = DIMENSIONS[target];

    let output;

    try {
        if (source.animated) {
            output = await createAnimatedImage(buffer, dimension);
        } else {
            output = await createStaticImage(buffer, dimension);
        }
    } catch (error) {
        console.error("[STEAL IMAGE PROCESSING ERROR]", error);

        throw new Error("IMAGE_PROCESSING_FAILED");
    }

    if (output.length > maxSize) {
        throw new Error(
            source.animated
                ? "ANIMATED_IMAGE_TOO_LARGE"
                : "IMAGE_TOO_LARGE"
        );
    }

    return {
        buffer: output,
        animated: source.animated,
        extension: source.animated ? "gif" : "png",
        formatType: source.animated ? 4 : 1,
        width: dimension,
        height: dimension,
        size: output.length,
        sourceFormat: source.format
    };
}

module.exports = {
    downloadImage,
    inspectImage,
    prepareImage,
    LIMITS,
    DIMENSIONS,
    MAX_DOWNLOAD_SIZE
};
