# Colinko

## Account pages

Run `npm run dev` from the repository root. Open `/register` to create an account, then enter the six-digit code sent to your email. Existing unverified users can open `/login`, enter their credentials, and request a new code. Vite forwards `/api` requests to `SERVER_URI` from `Client/.env`, which defaults to `http://127.0.0.1:5000`. For a deployed client, serve `/api` on the same origin through a reverse proxy to the backend.

The sign-in page keeps the access token in memory and uses it to load the account from `/api/users/me`. Reloading the page or choosing **Sign out** ends the browser session.

Use [DESIGN.md](DESIGN.md) as the visual reference for future screens.

## User API

Set `MONGO_URI`, `JWT_SECRET`, and the SMTP credentials below in `Server/.env`. Generate a separate JWT secret for each environment with `openssl rand -hex 32`. Start the server with `cd Server && npm start`.

| Method | Route | Request body | Access |
| --- | --- | --- | --- |
| `POST` | `/api/users/register` | `name`, `email`, `password` | Public |
| `POST` | `/api/users/login` | `email`, `password` | Public |
| `POST` | `/api/users/verify-email` | `code` as a six-digit string | Verification bearer token |
| `POST` | `/api/users/resend-verification` |  | Verification bearer token |
| `GET` | `/api/users/me` |  | Verified account access token |
| `PATCH` | `/api/users/me/name` | `name` | Verified account access token |

Registration accepts passwords of at least 12 characters and at most 72 UTF-8 bytes. Each new account starts with the `freeUser` role and receives a verification email. Codes expire after 10 minutes and allow five attempts. Users can request a new code once a minute.

Registration returns a `verificationToken` and a `codeSent` flag. Sign-in with valid credentials for an unverified account returns `403` with `EMAIL_VERIFICATION_REQUIRED` and a `verificationToken`. Send the verification token as `Authorization: Bearer <token>` to verify or resend. Successful verification and verified sign-in return an access `token` valid for one hour. Send it as `Authorization: Bearer <token>` on account requests.

For future role-restricted routes, pass `authenticate` followed by `authorizeRoles("admin")` before the route handler. `authorizeRoles` accepts multiple roles and grants access when the user currently has any of them.

## Gmail SMTP

Set `SMTP_USER` to the full Google email address and `SMTP_PASS` to a Google App Password in `Server/.env`. App passwords require Google 2-Step Verification. [Google App Password setup](https://support.google.com/accounts/answer/185833)

The default host is `smtp.gmail.com`. Set `SMTP_PORT` to `587` for STARTTLS or `465` for implicit TLS. If you omit the port, `SMTP_ENCRYPTION=ssl` selects `465` and the default is `587`. `SMTP_FROM` defaults to the authenticated email address. [Nodemailer SMTP options](https://nodemailer.com/smtp.html)

Import `sendMail` from `Server/config/mailer.js` for server-side email workflows. It accepts `{ to, subject, text, html }`. From `Server`, run this command to check the connection and credentials without sending a message.

```sh
node --env-file=.env --input-type=module -e 'import { verifyMailer } from "./config/mailer.js"; await verifyMailer(); console.log("SMTP connection verified")'
```
