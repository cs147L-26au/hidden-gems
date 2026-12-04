# CS 147L final project starter

A minimal Expo SDK 58 + TypeScript app with Expo Router.

## Start with Expo Go

Use **Node.js 22.23.3** and npm. In this directory, run:

```sh
npm install
npm start
```

Make sure you have an **SDK 58-compatible Expo Go** app installed on your phone.
Scan the QR code with your phone and edit `src/app/index.tsx`. Keep the computer
and phone on the same network. If the network blocks local connections, try
`npm start -- --tunnel` and follow any CLI setup prompts.

## The two application files

```text
src/app/_layout.tsx    Router outlet; replace it with your own navigation layout
src/app/index.tsx      Initial screen; replace it with your own UI
```

Route files go in `src/app/`. Put reusable components, helpers, and API/database
code outside that directory.

## Move to your group's development build

**Before shared or EAS builds, the teaching team must configure your group.**
The `com.example.cs147lfinalstarter` identifiers in `app.json` are placeholders
for local native builds. The teaching team will push a commit that replaces both `ios.bundleIdentifier` and
`android.package` with your group's unique identifiers and sets the Expo owner,
EAS project ID (`extra.eas.projectId`), slug, and URL scheme. Do not register the
placeholder identifiers for your group's app.

After that configuration, one build leader installs the development client:

```sh
npx expo install expo-dev-client
```

Commit both `package.json` and `package-lock.json`. Teammates pull those changes
and run `npm ci`. Build and install the matching development app as described
below, then start its server:

```sh
npm run start:dev
```

Scan the QR code to open your installed development app. 

## For build leaders: generate builds

After the teaching team configures your EAS project and you have installed
`expo-dev-client`, sign in with **your own invited Expo account**:

```sh
npx eas-cli@latest login
npx eas-cli@latest whoami
npx eas-cli@latest project:info
```

Confirm that the owner and project are your assigned group. Run only the command
for the platform and kind of build you need:

```sh
# Development app for a physical device; loads code from a development server.
npx eas-cli@latest build --profile development --platform ios
npx eas-cli@latest build --profile development --platform android

# Standalone preview; bundles the current code for independent testing.
npx eas-cli@latest build --profile preview --platform ios
npx eas-cli@latest build --profile preview --platform android
```

Share the resulting installation link. Physical iOS devices must be registered
in the class Apple Developer account's provisioning profile, which the teaching team will contact you about.

**One app identity:** The profiles use the same app identifiers. Installing a
preview replaces the development app on that device. Reinstall the development
app before returning to `npm run start:dev`.

### Development builds for simulators

An iPhone build cannot run in an iOS Simulator. For a simulator development app,
use the separate profile, then install the completed simulator build:

```sh
npx eas-cli@latest build --profile development-simulator --platform ios
npx eas-cli@latest build:run --platform ios
```

Select the simulator build when prompted, then use `npm run start:dev` and press
`i`. For Android, install the development APK on your emulator and press `a`.

Alternatively, with the native development tools installed and your group's
configuration ready, build and install locally:

```sh
npx expo run:ios
npx expo run:android
```

These commands compile native apps. They differ from `npm run ios` and
`npm run android`, which open Expo Go. Rebuild your development app after adding
native libraries or changing native configuration.

## Replace the placeholder branding

Change `expo.name` in `app.json`. Replace `assets/icon.png`,
`assets/adaptive-icon.png`, and `assets/splash-icon.png` with your own PNGs. The
included images are all 1024 x 1024; the app icon is opaque and the adaptive/splash
images have transparent backgrounds. Adjust the splash plugin's background color
and image width in `app.json` as needed.

Verify the installed icon and splash screen in a **preview build**. Rebuild after
changing these native assets.

## Checks and credentials

```sh
npm run typecheck
npx expo install --check
npx expo-doctor@latest
```

Keep passwords, signing files, and server-side keys out of the repository.

## Supabase gem edits and photos

Apply [`supabase/migrations/20261203160000_remote_gem_edits_and_photos.sql`](./supabase/migrations/20261203160000_remote_gem_edits_and_photos.sql)
in the Supabase SQL Editor before testing remote edits or photo uploads. It creates
a private `gem-photos` bucket and owner/collector access policies for gems and
photos. The app uploads each photo under the current user's folder; only the gem
owner or a user who collected it can get a signed original-photo URL. The
`get_visible_gems` and `collect_gem` functions use `SECURITY DEFINER` to enforce
map visibility and collection rules while direct table reads remain limited to
owners and collectors.

After creating `public.profiles` with `id`, `username`, `avatar_path`, and
`created_at`, apply
[`supabase/migrations/20261203162000_profiles_for_gem_authors.sql`](./supabase/migrations/20261203162000_profiles_for_gem_authors.sql).
It adds profile access policies and changes `get_visible_gems` to return the
author's profile username. Account creation adds or updates the profile row
using the Auth user's UUID.

Apply
[`supabase/migrations/20261203163000_link_auth_profiles_and_gems.sql`](./supabase/migrations/20261203163000_link_auth_profiles_and_gems.sql)
to add the Auth-to-profile and profile-to-gem foreign keys. They are added as
`NOT VALID` so older rows without profiles don't block the migration; new writes
are still checked. Backfill old profiles and gems, then validate the constraints.

Apply
[`supabase/migrations/20261204025000_enforce_unique_gem_ids.sql`](./supabase/migrations/20261204025000_enforce_unique_gem_ids.sql)
to ensure `gems.id` is non-null and unique. It stops with a clear error if
existing rows have duplicate or null IDs.

Apply
[`supabase/migrations/20261204051000_global_gem_map_visibility.sql`](./supabase/migrations/20261204051000_global_gem_map_visibility.sql)
to show all gems on every signed-in user's map and feed. Exact locations are
visible globally; descriptions remain hidden and original photos remain private
until the viewer owns or collects the gem. Collection still requires being
within the existing proximity radius.

Apply
[`supabase/migrations/20261204153000_remote_gem_audio_and_song.sql`](./supabase/migrations/20261204153000_remote_gem_audio_and_song.sql)
to sync picked iTunes song metadata and voice memos. It adds song/audio metadata
to `gems` and creates a private `gem-audio` bucket. Voice memo files are stored
under `<author UUID>/<gem UUID>/<filename>` and are only readable by the owner
or users who collected the gem. The map RPC only returns song and voice memo
metadata to those same users. Voice memos are limited to 5 MB.
Previously created gems that only have device-local songs or memos can be opened
by their owner and saved once to upload that existing media.

## Private blurred previews for locked gems

Apply
[`supabase/migrations/20261204033000_private_gem_previews.sql`](./supabase/migrations/20261204033000_private_gem_previews.sql)
in the Supabase SQL Editor. It adds `gems.preview_photo_path` and creates a
private `gem-previews` bucket with no client read policy.

In Supabase Dashboard → Edge Functions → Secrets, set
`GEM_PREVIEW_SERVICE_ROLE_KEY` to the project's service-role key. Keep this key
server-side; never add it to an `EXPO_PUBLIC_` variable or the app. Link this
repository to your Supabase project with the Supabase CLI, then deploy:

```sh
supabase functions deploy gem-previews
```

Keep JWT verification enabled for the function. The app generates a strongly
blurred JPEG preview on upload and photo replacement. Existing gems without a
preview are generated when their owner opens the updated app. The preview
function checks visibility through `get_visible_gems` before issuing a short-lived
signed preview URL. Original photos remain in the private `gem-photos` bucket
and readable only by their owner or a user who collected the gem. Preview
generation accepts photos up to 15 MB and 24 megapixels.
For gems inserted directly in Supabase, store the original photo under
`<author UUID>/<gem UUID>/<filename>` in `gem-photos`; the owner must open the
updated app once to generate the private preview.

## Email/password accounts and profile photos

Keep `profiles` limited to the Auth user ID, username, avatar Storage path, and
creation time. Supabase Auth stores email addresses and passwords; do not add
email or password columns to `profiles`. The app upgrades an existing anonymous
session in place when its user creates an account, preserving that user's ID and
gems. Signing into a different existing account does not transfer guest-owned
gems.

Apply
[`supabase/migrations/20261203170000_profile_avatars.sql`](./supabase/migrations/20261203170000_profile_avatars.sql)
after the earlier migrations. It creates a public `profile-avatars` bucket with
owner-only uploads/deletes and updates `get_visible_gems` to return avatar paths.
Profile photos are required to finish account creation and are publicly viewable.

Then apply
[`supabase/migrations/20261203182000_scope_gem_photo_restrictive_policies.sql`](./supabase/migrations/20261203182000_scope_gem_photo_restrictive_policies.sql).
It scopes the existing restrictive gem-photo Storage policies to the `gem-photos`
bucket so they don't block uploads to other buckets such as `profile-avatars`.

If profile inserts or updates are rejected by row-level security, apply
[`supabase/migrations/20261203181000_profiles_auth_policies.sql`](./supabase/migrations/20261203181000_profiles_auth_policies.sql)
to reapply the policies that allow authenticated users to create and edit only
their own profile.

In Supabase Auth, enable the Email provider and turn off email confirmation for
this first version of the app. Also enable manual identity linking so existing
anonymous users can attach an email while keeping their Auth UUID. The signup
flow expects an immediate Auth session. The app requires a signed-in
email/password account before opening the main screens; new users can create an
account or existing users can log in.

## Reference

- [Expo CLI launch targets](https://docs.expo.dev/more/expo-cli/)
- [Start developing and Expo Go sign-in](https://docs.expo.dev/get-started/start-developing/)
- [SDK 58 release notes and tunnels](https://expo.dev/changelog/sdk-58)
- [Expo Router setup](https://docs.expo.dev/router/installation/)
- [Development builds](https://docs.expo.dev/develop/development-builds/introduction/)
- [Build profiles](https://docs.expo.dev/build/eas-json/)
- [iOS Simulator builds](https://docs.expo.dev/build-reference/simulators/)
- [Internal distribution](https://docs.expo.dev/build/internal-distribution/)
- [Splash screen and app icon](https://docs.expo.dev/develop/user-interface/splash-screen-and-app-icon/)
- [Environment variables](https://docs.expo.dev/guides/environment-variables/)
