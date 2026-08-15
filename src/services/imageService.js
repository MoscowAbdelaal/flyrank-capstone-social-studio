const sharp = require('sharp');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

const IMAGES_DIR = path.join(__dirname, '../../images');
const GENERATED_DIR = path.join(IMAGES_DIR, 'generated');

if (!fs.existsSync(GENERATED_DIR)) {
    fs.mkdirSync(GENERATED_DIR, { recursive: true });
}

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
    },
    linkedin: {
        width: 1200,
        height: 627,
        aspectRatio: '1.91:1',
        fit: 'cover',
        position: 'center'
    }
};

async function generateVariants(sourceImagePath, campaignId, baseUrl = '') {
    const variants = {};
    const sourceExt = path.extname(sourceImagePath);
    const sourceName = path.basename(sourceImagePath, sourceExt);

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

function getPlatformSpecs(platform) {
    if (platform) {
        return PLATFORM_SPECS[platform] || null;
    }
    return PLATFORM_SPECS;
}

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

async function generatePlaceholder(title) {
    const filename = `placeholder_${uuidv4().slice(0, 8)}.jpg`;
    const outputPath = path.join(GENERATED_DIR, filename);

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
