const crypto = require('crypto');

// Stable hash to consistently select variant A or B for a given post
function getVariant(postId, platform) {
    const hash = crypto.createHash('md5').update(`${postId}:${platform}`).digest('hex');
    const hashNum = parseInt(hash.slice(0, 8), 16);
    return hashNum % 2 === 0 ? 'A' : 'B';
}

function generateABCaptions({ title, excerpt, url, platform, postId }) {
    const variant = getVariant(postId, platform);
    const isA = variant === 'A';

    let caption;

    switch (platform) {
        case 'instagram':
            caption = isA ? generateInstagramA({ title, excerpt, url }) : generateInstagramB({ title, excerpt, url });
            break;
        case 'x':
            caption = isA ? generateXA({ title, excerpt, url }) : generateXB({ title, excerpt, url });
            break;
        case 'linkedin':
            caption = isA ? generateLinkedInA({ title, excerpt, url }) : generateLinkedInB({ title, excerpt, url });
            break;
        default:
            caption = `${title}: ${excerpt || ''} ${url}`;
    }

    return { variant, caption };
}

function generateInstagramA({ title, excerpt, url }) {
    return `📝 ${title}

${excerpt || 'Check out our latest blog post!'}

💡 Read the full article here:
${url}

#blog #content #socialmedia #marketing #tips`;
}

function generateInstagramB({ title, excerpt, url }) {
    return `✨ ${title}

${excerpt || 'New post just dropped!'}

🔗 Tap the link to read more:
${url}

#blog #socialmedia #contentmarketing #growth`;
}

function generateXA({ title, excerpt, url }) {
    return `${title} — ${excerpt ? excerpt.slice(0, 80) + '...' : 'Check it out!'}

${url}

#blog #socialmedia`;
}

function generateXB({ title, excerpt, url }) {
    return `📢 ${title}

${excerpt ? excerpt.slice(0, 60) + '...' : 'New post!'}

${url}`;
}

function generateLinkedInA({ title, excerpt, url }) {
    return `
📢 ${title}

${excerpt || 'Read our latest insights!'}

💡 Key takeaway: ${excerpt ? excerpt.slice(0, 150) : 'Valuable insights for professionals'}

🔗 Read more: ${url}

What are your thoughts? Share in the comments below! 👇

#blog #professional #insights #leadership #growth`;
}

function generateLinkedInB({ title, excerpt, url }) {
    return `
🚀 ${title}

${excerpt || 'New article published!'}

${excerpt ? excerpt.slice(0, 120) + '...' : 'Check out the full article'}

📖 Full article: ${url}

Would love to hear your perspective on this! 💬

#blog #career #productivity #innovation #learning`;
}

module.exports = {
    getVariant,
    generateABCaptions
};
