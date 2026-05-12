const state = {
    dbConnected: false,
    demoMode: String(process.env.DEMO_MODE).toLowerCase() === 'true'
};

function isPlaceholder(value) {
    if (!value) {
        return true;
    }

    const normalized = String(value).trim().toLowerCase();

    return normalized.includes('your_google_maps_api_key')
        || normalized.includes('replace-with-your')
        || normalized.includes('changeme');
}

function setDbConnected(value) {
    state.dbConnected = Boolean(value);
}

function enableDemoMode(reason) {
    if (!state.demoMode) {
        state.demoMode = true;

        if (reason) {
            console.log(`Demo mode enabled: ${reason}`);
        }
    }
}

function isDemoMode() {
    return state.demoMode;
}

function shouldUseMockMaps() {
    return isDemoMode() || isPlaceholder(process.env.GOOGLE_MAPS_API);
}

module.exports = {
    enableDemoMode,
    isDemoMode,
    isPlaceholder,
    setDbConnected,
    shouldUseMockMaps
};
