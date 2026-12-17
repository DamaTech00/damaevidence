# Privacy and access control

## Who can see what
Every project route checks membership (`app/core/access.py`):

| Role | Read | Screen / extract / resolve conflicts | Import, members, invitations, delete |
|---|---|---|---|
| observer | yes | no | no |
| reviewer | yes | yes | no |
| pi | yes | yes | yes |

A non-member gets **404** (the project's existence is not revealed); a member with too low a role gets **403**.
Article, conflict and extraction lookups are always scoped to the project in the URL.

## Fixed in this release
- Screening, import and article routes had no membership check (any signed-in user could read/write any project by UUID).
- Full-text images were served without sign-in. They now need a short-lived HMAC-signed link (`SIGNED_URL_TTL_SECONDS`) and the path is checked to stay inside the image folder.
- The server refuses to start outside development with the default `SECRET_KEY` or without `DATA_ENCRYPTION_KEY`.

## Teams
PIs invite by email (`POST /projects/{id}/invitations`, role reviewer/observer; never PI). The response is identical whether or not the address already has an account, so it cannot be used to discover who is registered. The invited person signs in with a magic link using that address and lands in the project. Sign-up stays closed for everyone else.

## Account data (LGPD / GDPR)
- `GET /account/export` — everything stored about the user, as JSON.
- `DELETE /account` — removes AI connections, watched congresses, login tokens and invitations; the user row is kept only as an anonymised "Deleted user" so other members' screening decisions stay consistent. Blocked (409) while the user is PI of a project that still has other members, and for sole projects unless `delete_sole_projects=true`.

## Stored secrets
AI provider keys are encrypted with Fernet (`DATA_ENCRYPTION_KEY`), never returned by the API, never logged.

## Not covered yet
- Blind mode: counts in screening stats may reveal that the other reviewer has decided. Needs review.
- No audit log of who exported what.
