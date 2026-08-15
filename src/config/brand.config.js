// Brand template configuration
const BRAND_CONFIG = {
    default: {
        name: 'My Brand',
        logoPath: null, // '/images/logo.png'
        colors: {
            primary: '#4a90d9',
            secondary: '#2c3e50'
        },
        safeZone: {
            top: 10,
            bottom: 10,
            left: 10,
            right: 10
        },
        overlay: {
            enabled: false,
            position: 'bottom-right',
            opacity: 0.8,
            size: 150
        }
    },
    'test-tenant-1': {
        name: 'Test Brand',
        logoPath: null,
        colors: {
            primary: '#e74c3c',
            secondary: '#34495e'
        },
        safeZone: {
            top: 15,
            bottom: 15,
            left: 15,
            right: 15
        },
        overlay: {
            enabled: true,
            position: 'bottom-right',
            opacity: 0.9,
            size: 120
        }
    }
};

function getBrandConfig(tenantId = 'default') {
    return BRAND_CONFIG[tenantId] || BRAND_CONFIG.default;
}

function updateBrandConfig(tenantId, config) {
    BRAND_CONFIG[tenantId] = { ...BRAND_CONFIG.default, ...config };
    return BRAND_CONFIG[tenantId];
}

module.exports = {
    getBrandConfig,
    updateBrandConfig,
    BRAND_CONFIG
};
