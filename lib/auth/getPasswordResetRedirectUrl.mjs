export function getPasswordResetRedirectUrl(
    baseUrl = process.env.BETTER_AUTH_URL,
    environment = process.env.NODE_ENV
) {
    let url;

    try {
        url = new URL(baseUrl);
    } catch {
        throw new Error("BETTER_AUTH_URL ist ungültig oder fehlt.");
    }

    const isLocalhost = [
        "localhost",
        "127.0.0.1",
        "[::1]"
    ].includes(url.hostname);

    const isDevelopment = (
        environment === "development" ||
        environment === "test"
    );

    const hasAllowedProtocol =
        url.protocol === "https:" ||
        (
            isDevelopment &&
            isLocalhost &&
            url.protocol === "http:"
        );

    if (
        !hasAllowedProtocol ||
        url.username ||
        url.password ||
        url.pathname !== "/" ||
        url.search ||
        url.hash
    ) {
        throw new Error("BETTER_AUTH_URL ist ungültig.");
    }

    return new URL("/reset-password", url).href;
}