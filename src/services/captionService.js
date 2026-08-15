const { v4: uuidv4 } = require('uuid');

const BRAND_VOICES = {
    professional: {
        tone: 'professional, authoritative, value-driven',
        style: 'clear, concise, thought leadership'
    },
    casual: {
        tone: 'friendly, enthusiastic, conversational',
        style: 'engaging, relatable, use emojis'
    }
};

const PLATFORM_RULES = {
    instagram: {
        maxLength: 2200,
        voice: 'casual',
        style: 'Use emojis, hashtags (3-5), and @mentions. Keep it visually descriptive and engaging.',
        hashtags: ['#blog', '#content', '#socialmedia']
    },
    x: {
        maxLength: 280,
        voice: 'casual',
        style: 'Short, punchy hook. Use 1-2 relevant hashtags. Keep it under 280 characters.',
        hashtags: ['#blog']
    },
    linkedin: {
        maxLength: 3000,
        voice: 'professional',
        style: 'Thought leadership. Ask a question to engage the audience. Provide value upfront.',
        hashtags: ['#blog', '#professional', '#insights']
    }
};

function composeCaption({ title, excerpt, platform, url, tone = 'casual', customPrompt = null }) {
    const rules = PLATFORM_RULES[platform];
    if (!rules) {
        throw new Error(`Unknown platform: ${platform}`);
    }

    const brandVoice = BRAND_VOICES[tone] || BRAND_VOICES.casual;
    const hashtags = rules.hashtags.join(' ');

    let caption = '';

    switch (platform) {
        case 'instagram':
            caption = composeInstagramCaption({ title, excerpt, url, brandVoice, rules, hashtags });
            break;
        case 'x':
            caption = composeXCaption({ title, excerpt, url, brandVoice, rules, hashtags });
            break;
        case 'linkedin':
            caption = composeLinkedInCaption({ title, excerpt, url, brandVoice, rules, hashtags });
            break;
        default:
            caption = composeDefaultCaption({ title, excerpt, url, brandVoice, rules, hashtags });
    }

    if (caption.length > rules.maxLength) {
        caption = caption.slice(0, rules.maxLength - 20) + '...';
    }

    return caption;
}

function composeInstagramCaption({ title, excerpt, url, brandVoice, rules, hashtags }) {
    return `
📝 ${title}

${excerpt || 'Check out our latest blog post!'}

${brandVoice.tone.includes('friendly') ? '💡 ' : ''}Read the full article here:
${url}

${hashtags}
    `.trim().replace(/\s+/g, ' ');
}

function composeXCaption({ title, excerpt, url, brandVoice, rules, hashtags }) {
    const shortExcerpt = excerpt ? excerpt.slice(0, 100) + '...' : 'Check out our latest post!';
    return `${title} — ${shortExcerpt}

${url}

${hashtags}`.trim();
}

function composeLinkedInCaption({ title, excerpt, url, brandVoice, rules, hashtags }) {
    return `
📢 ${title}

${excerpt || 'Read our latest insights!'}

${brandVoice.tone.includes('professional') ? '💡 Key takeaway: ' : ''}${excerpt ? excerpt.slice(0, 150) : ''}

🔗 Read more: ${url}

What are your thoughts? Share in the comments below! 👇

${hashtags}
    `.trim().replace(/\s+/g, ' ');
}

function composeDefaultCaption({ title, excerpt, url, brandVoice, rules, hashtags }) {
    return `${title}: ${excerpt || ''} ${url}`.trim();
}

function generateAllCaptions({ title, excerpt, url, tone = 'casual' }) {
    const platforms = ['instagram', 'x', 'linkedin'];
    const captions = {};

    for (const platform of platforms) {
        captions[platform] = composeCaption({
            title,
            excerpt,
            platform,
            url,
            tone
        });
    }

    return captions;
}

async function generateAICaption({ title, excerpt, platform, url, llmClient }) {
    if (!llmClient) {
        return composeCaption({ title, excerpt, platform, url });
    }

    const rules = PLATFORM_RULES[platform];
    const prompt = `
You are a social media copywriter. Write a ${rules.voice} caption for ${platform} about:

Title: ${title}
Excerpt: ${excerpt || 'New blog post'}
URL: ${url}

Rules:
- Max ${rules.maxLength} characters
- ${rules.style}
- Include 2-3 relevant hashtags

Return ONLY the caption text. No extra text.`;

    try {
        const response = await llmClient(prompt);
        let caption = response.trim();

        if (caption.length > rules.maxLength) {
            caption = caption.slice(0, rules.maxLength - 20) + '...';
        }

        return caption;
    } catch (error) {
        console.error('AI caption generation failed:', error.message);
        return composeCaption({ title, excerpt, platform, url });
    }
}

module.exports = {
    composeCaption,
    generateAllCaptions,
    generateAICaption,
    PLATFORM_RULES,
    BRAND_VOICES
};
