const MAX_BIGINT = 9223372036854775807n;

export default function isValidSiteId(siteId) {
    if (typeof siteId !== "string") {
        return false;
    }

    if (!/^[1-9]\d{0,18}$/.test(siteId)) {
        return false;
    }

    return BigInt(siteId) <= MAX_BIGINT;
}