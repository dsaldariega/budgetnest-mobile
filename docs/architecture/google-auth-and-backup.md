# Google Authentication and Drive Backup

## Phase 20

BudgetNest remains local-first. Google authentication is optional and exists to unlock cloud backup and restore.

### Authentication

- Google Sign-In uses the native Google authentication integration.
- The app does not require a Google account for normal local finance tracking.
- The native sign-in session is restored when available.
- Sign-out removes the active Google session from BudgetNest.
- Google authentication requires a development or production native build; it is not supported by Expo Go.

### Backup access

Backup and restore are hidden from Settings until a Google account is signed in.

When the user chooses a backup feature, BudgetNest requests the narrow Google Drive app-data scope. This stores the application's backup in Google's private application-data area rather than exposing the backup as a normal Drive document.

The app uses the existing versioned JSON backup format. Google Drive is only a transport/storage destination; SQLite remains the source of truth.

**Current security limitation:** this backup is not end-to-end encrypted. Its checksum detects accidental corruption but does not protect confidentiality or prove authenticity. Do not treat the existing Drive backup as a confidential encrypted backup. Encryption and recovery must be implemented before that claim is made.

### Google configuration

The project uses the react-native-nitro-google-signin Expo config plugin.

For development, configure a Google Cloud project with:

1. Android OAuth client for com.budgetnest.app and the development build SHA-1.
2. Web OAuth client ID used by Google Sign-In.
3. Google Drive API enabled.
4. OAuth consent screen configured for the requested Drive app-data scope.

The Web client ID may be supplied with EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID. When Google service configuration files are supplied, the native library can auto-detect the Web client ID.

### Security boundary

The app requests only the Drive app-data scope for BudgetNest backups. It does not request broad Drive access.

Google access tokens are kept in the native authentication/session layer and are not written to SQLite or the portable backup file.

### Local native configuration

The Nitro Google Sign-In config plugin requires an iOS OAuth URL scheme when Firebase service files are not being used. BudgetNest keeps this value outside the committed app config.

Set the following in a local `.env` file once the Google OAuth client has been created:

```text
GOOGLE_IOS_URL_SCHEME=com.googleusercontent.apps.YOUR_IOS_CLIENT_ID
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=YOUR_WEB_CLIENT_ID
```

The `GOOGLE_IOS_URL_SCHEME` value is the reversed iOS OAuth client ID (the `REVERSED_CLIENT_ID` value). The Google config plugin is intentionally omitted while this value is not configured, so normal Expo config checks and local development do not fail before Google native credentials are ready.

Do not commit the real `.env` file or OAuth secrets/credentials to Git.

## Approved encrypted synchronization target

The target extends backup into optional user-owned synchronization:
- Automatic synchronization when Drive and network access are available.
- Manual Sync remains available.
- Immutable encrypted change batches and encrypted snapshots stored in the user's Drive app-data area.
- AES-256-GCM envelope encryption with a random data-encryption key.
- Both a user-created recovery passphrase and optional downloadable recovery-key file independently protect the same data-encryption key.
- The recovery-key file is generated locally and is not automatically uploaded to Drive.
- No plaintext financial records or recovery secrets are sent to a BudgetNest-operated backend.
- Disconnecting Drive never deletes local data.

See [Cross-platform data, encryption, and synchronization](cross-platform-sync.md) for the complete target design.

Do not commit real .env files, OAuth secrets, service configuration files, or recovery secrets to Git.
