# Publishing BVERTE to Google Play

## Why this is the fix for Play Protect

Play Protect scans apps installed from outside the Play Store. It can warn about
or block a sideloaded APK even when the APK is signed correctly. A code change
cannot remove that warning for people who share the APK directly.

For clients, distribute BVERTE through **Google Play**. Installs from the Play
Store do not show the "unknown source" Play Protect warning.

A signed release APK is useful for your own testing, but if you send it to
someone, their phone may still warn about it.

## What is already prepared

- Upload key: `android/bverte-upload.jks`
- Key credentials: `android/keystore.properties` (both gitignored)
- Package: `com.bverte.app`
- Version: `1.0.1` (`versionCode 2`)
- Minimum Android: 6.0 (API 23)
- Target SDK: 35
- Build the releases with:

  ```bash
  npm run android:release
  ```

- Upload file: `android/app/build/outputs/bundle/release/app-release.aab`
- Testing APK: `android/app/build/outputs/apk/release/app-release.apk`

Keep the upload key and its passwords in a safe backup. Losing them blocks
future updates. Do not commit either file.

## Play Console steps

1. Create a Google Play Console developer account and pay the one-time fee.
2. **Create app** with package `com.bverte.app`, default language French, app
   type Game/App → App, paid/free.
3. Upload the AAB under **Production** or first under **Internal testing**.
   Use **Play App Signing**; the keystore above is your upload key.
4. Complete the **App content** section:
   - Privacy policy URL (required).
   - Data safety form. BVERTE handles account email, display name, posts and
     uploaded images/videos, likes and reports through Supabase; guest data can
     remain on the device.
   - Content rating questionnaire.
   - Target audience and news/health declarations where applicable.
   - User-generated content declaration. The app has a **Signaler** action and
     admin moderation/reporting tools; keep those working.
   - App access instructions. The main feed works in guest mode; reviewers do
     not need an account to browse, but explain this in the access section.
   - Ads: the current app has no ads.
5. Store listing:
   - App name and short/full descriptions.
   - 512×512 icon (use `public/icons/icon-512.png`).
   - Feature graphic (1024×500) and at least two phone screenshots.
   - Category, contact email, privacy policy URL.
6. Roll out to **Internal testing** first, install through the Play Store link
   on a real phone, then promote to Production.

## Before promoting to Production

- Apply the Supabase migrations (`0002`, `0003`, `0004`, `0005`) and set
  `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` before building.
- Verify Google sign-in on a real device with `bverte://login` in Supabase
  redirect URLs.
- Verify video upload and camera capture on a real phone.
- Test notification permission and an admin-pushed alert.
- Make sure the privacy policy URL is live and the contact email is monitored.
- Never give clients the debug APK or the upload key.
