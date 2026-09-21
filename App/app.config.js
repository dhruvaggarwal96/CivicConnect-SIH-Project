const staticConfig = require("./app.json");
const { withAndroidManifest } = require("@expo/config-plugins");

module.exports = ({ config }) => {
    const googleMapsApiKey =
        process.env.EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_API_KEY || "";

    const resolvedConfig = {
        ...staticConfig.expo,
        ...config,
        android: {
            ...staticConfig.expo.android,
            ...config.android,
            config: {
                ...staticConfig.expo.android.config,
                ...config.android?.config,
                googleMaps: {
                    ...staticConfig.expo.android.config.googleMaps,
                    ...config.android?.config?.googleMaps,
                    apiKey: googleMapsApiKey,
                },
            },
        },
        extra: {
            ...staticConfig.expo.extra,
            ...config.extra,
            googleMapsAndroidConfigured: Boolean(googleMapsApiKey),
        },
    };

    return withAndroidManifest(resolvedConfig, (configWithManifest) => {
        const application =
            configWithManifest.modResults.manifest.application?.[0];
        if (!application || !googleMapsApiKey) return configWithManifest;

        application["meta-data"] = application["meta-data"] || [];
        const existing = application["meta-data"].find(
            (item) =>
                item.$?.["android:name"] === "com.google.android.geo.API_KEY",
        );
        const metadata = {
            $: {
                "android:name": "com.google.android.geo.API_KEY",
                "android:value": googleMapsApiKey,
            },
        };
        if (existing) Object.assign(existing, metadata);
        else application["meta-data"].push(metadata);
        return configWithManifest;
    });
};
