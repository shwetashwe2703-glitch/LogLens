const geoip = require("geoip-lite2");

function lookupIP(ip) {
    const result = geoip.lookup(ip);

    if (!result) {
        return {
            ip,
            country: "Unknown",
            city: "Unknown",
            region: "Unknown",
            latitude: null,
            longitude: null
        };
    }

    return {
        ip,
        country: result.country || "Unknown",
        city: result.city || "Unknown",
        region: result.region || "Unknown",
        latitude: result.ll?.[0] ?? null,
        longitude: result.ll?.[1] ?? null
    };
}

function lookupIPs(ips) {
    return ips.map(lookupIP);
}

module.exports = {
    lookupIP,
    lookupIPs
};