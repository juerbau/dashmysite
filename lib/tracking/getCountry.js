import countryCodes from "@/lib/tracking/countryCodes.json" with { type: "json" };

export default function getCountry(request) {
    const country = request.headers
        .get("x-dashmysite-country")
        ?.trim()
        .toUpperCase();

    if (!country || !/^[A-Z]{2}$/.test(country)) {
        return null;
    }

    if (!countryCodes.includes(country)) {
        return null;
    }

    return country;
}