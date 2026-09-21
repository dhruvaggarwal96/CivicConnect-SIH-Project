# CivicConnect mobile app

Expo/React Native citizen app for the CivicConnect Django API.

## Run the complete stack

1. Start Django in a first terminal:

    ```powershell
    cd ..\backend
    py -m pip install -r requirements.txt
    py manage.py migrate
    py manage.py runserver 0.0.0.0:8000
    ```

2. Start Expo in a second terminal:

    ```powershell
    cd ..\mobile-app
    npm install
    npm start
    ```

For a phone on the same Wi-Fi, Expo development normally derives your computer's LAN IP automatically. If it cannot, copy `.env.example` to `.env.local`, set `EXPO_PUBLIC_API_URL` to your computer's LAN address (for example `http://192.168.1.5:8000`), then restart Expo. Do not use `localhost` on a physical phone.

## Connected features

- Secure persistent Django token session: sign-up, login, logout.
- GPS-backed local feed, live upvotes, post details, and public reporter profiles.
- Camera-only reporting, reverse-geocoded city/PIN, 5-metre duplicate detection, and multipart photo upload.
- Google Places-backed location search and nearby reports. Set `GOOGLE_MAPS_API_KEY` on Django to enable this server-side feature.
- Live citizen, city, and problem leaderboards.
- Editable profile and live personal report history.

The backend accepts Expo web origins on ports 8081 and 19006 in addition to the municipal portal. For a deployed web app, set `DJANGO_CORS_ORIGINS` to its exact origin.
