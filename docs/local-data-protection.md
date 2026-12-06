# Local data protection

KidsCare encrypts child-profile records and queued child-profile writes before storing them in IndexedDB. AES-GCM uses a random 256-bit, non-extractable Web Crypto key stored by the browser alongside the database. Existing plaintext child rows and queue payloads are upgraded before the signed-in family area is shown.

The family membership cache remains the gate for reading cached profiles, and a successful online membership refresh removes revoked memberships for that account. The sync queue is partitioned by Supabase user ID.

This is protection against casual inspection or export of IndexedDB contents, not a defense against same-origin script execution: application JavaScript can ask Web Crypto to use the local key. Clearing browser storage or losing the browser profile also loses the key and makes encrypted offline data unrecoverable. KidsCare does not log profile payloads or send local health data to telemetry services.

Other declared health-entry stores do not yet have repository write paths. Any feature that begins persisting those records must encrypt them before use, following the child-profile path.
