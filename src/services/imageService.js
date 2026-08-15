const sharp = require('sharp');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

const IMAGES_DIR = path.join(__dirname, '../../images');
const GENERATED_DIR = path.join(IMAGES_DIR, 'generated');

// Ensure directories exist
if (!fs.existsSync(GENERATED_DIR)) {
    fs.mkdirSync(GENERATED_DIR, { recursive: true });
}

// Platform image specifications
const PLATFORM_SPECS = {
    instagram: {
        width: 1080,
        height: 1080,
        aspectRatio: '1:1',
        fit: 'cover',
        position: 'center'
    },
    x: {
        width: 1600,
        height: 900,
        aspectRatio: '16:9',
        fit: 'cover',
        position: 'center'
    }
};

/**
 * Generate image variants for all platforms
 * @param {string} sourceImagePath - Path to the source image
 * @param {string} campaignId - Campaign ID for naming
 * @param {string} baseUrl - Base URL for the generated images
 * @returns {Promise<Object>} - Object with platform -> image URL mappings
 */
async function generateVariants(sourceImagePath, campaignId, baseUrl = '') {
    const variants = {};
    const sourceExt = path.extname(sourceImagePath);
    const sourceName = path.basename(sourceImagePath, sourceExt);

    // Check if source image exists
    if (!fs.existsSync(sourceImagePath)) {
        throw new Error(`Source image not found: ${sourceImagePath}`);
    }

    for (const [platform, spec] of Object.entries(PLATFORM_SPECS)) {
        const filename = `${sourceName}_${platform}_${uuidv4().slice(0, 8)}.jpg`;
        const outputPath = path.join(GENERATED_DIR, filename);

        try {
            await sharp(sourceImagePath)
                .resize({
                    width: spec.width,
                    height: spec.height,
                    fit: spec.fit,
                    position: spec.position,
                    withoutEnlargement: false
                })
                .jpeg({ quality: 85, progressive: true })
                .toFile(outputPath);

            variants[platform] = {
                path: outputPath,
                url: `${baseUrl}/images/generated/${filename}`,
                width: spec.width,
                height: spec.height,
                aspectRatio: spec.aspectRatio
            };

            console.log(`✅ Generated ${platform} variant: ${filename}`);
        } catch (error) {
            console.error(`❌ Failed to generate ${platform} variant:`, error.message);
            throw error;
        }
    }

    return variants;
}

/**
 * Get image specs for a platform
 * @param {string} platform - Platform name
 * @returns {Object} - Platform specs
 */
function getPlatformSpecs(platform) {
    if (platform) {
        return PLATFORM_SPECS[platform] || null;
    }
    return PLATFORM_SPECS;
}

/**
 * Check if image dimensions match platform specs
 * @param {string} imagePath - Path to image
 * @param {string} platform - Platform name
 * @returns {Promise<boolean>} - True if matches
 */
async function validateVariant(imagePath, platform) {
    const spec = PLATFORM_SPECS[platform];
    if (!spec) return false;

    try {
        const metadata = await sharp(imagePath).metadata();
        return metadata.width === spec.width && metadata.height === spec.height;
    } catch (error) {
        console.error('Error validating variant:', error.message);
        return false;
    }
}

/**
 * Generate a placeholder image if none provided
 * @param {string} title - Title for the image
 * @returns {Promise<string>} - Path to generated placeholder
 */
async function generatePlaceholder(title) {
    const filename = `placeholder_${uuidv4().slice(0, 8)}.jpg`;
    const outputPath = path.join(GENERATED_DIR, filename);

    // Create a simple colored placeholder with text
    const width = 1200;
    const height = 800;
    const svg = `
        <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
            <rect width="100%" height="100%" fill="#4a90d9"/>
            <text x="50%" y="45%" font-size="48" font-family="Arial" fill="white" text-anchor="middle" dominant-baseline="central">
                📝 Blog Image
            </text>
            <text x="50%" y="60%" font-size="24" font-family="Arial" fill="rgba(255,255,255,0.8)" text-anchor="middle" dominant-baseline="central">
                ${title || 'Social Studio'}
            </text>
        </svg>
    `;

    await sharp(Buffer.from(svg))
        .jpeg({ quality: 85 })
        .toFile(outputPath);

    return outputPath;
}

module.exports = {
    generateVariants,
    getPlatformSpecs,
    validateVariant,
    generatePlaceholder,
    PLATFORM_SPECS
};
