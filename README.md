# Colinko

## Account pages

Start the server, then run `npm run dev` in `Client`. Open `/register` to create an account or `/login` to sign in. Vite forwards `/api` requests to `SERVER_URI` from `Client/.env`, which defaults to `http://127.0.0.1:5000`. For a deployed client, serve `/api` on the same origin through a reverse proxy to the backend.

The sign-in page keeps the access token in memory and uses it to load the account from `/api/users/me`. Reloading the page or choosing **Sign out** ends the browser session.

Use [DESIGN.md](DESIGN.md) as the visual reference for future screens.

## User API

Set `MONGO_URI` and `JWT_SECRET` in `Server/.env`. Generate a separate JWT secret for each environment with `openssl rand -hex 32`. Start the server with `cd Server && npm start`.

| Method | Route | Request body | Access |
| --- | --- | --- | --- |
| `POST` | `/api/users/register` | `name`, `email`, `password` | Public |
| `POST` | `/api/users/login` | `email`, `password` | Public |
| `GET` | `/api/users/me` |  | Bearer token |
| `PATCH` | `/api/users/me/name` | `name` | Bearer token |

Registration accepts passwords of at least 12 characters and at most 72 UTF-8 bytes. Each new account starts with the `freeUser` role. Registration and login return a `token` that expires after one hour. Send it as `Authorization: Bearer <token>` on protected requests.

For future role-restricted routes, pass `authenticate` followed by `authorizeRoles("admin")` before the route handler. `authorizeRoles` accepts multiple roles and grants access when the user currently has any of them.

## Gmail SMTP

Set `SMTP_USER` to the full Google email address and `SMTP_PASS` to a Google App Password in `Server/.env`. App passwords require Google 2-Step Verification. [Google App Password setup](https://support.google.com/accounts/answer/185833)

The default host is `smtp.gmail.com`. Set `SMTP_PORT` to `587` for STARTTLS or `465` for implicit TLS. If you omit the port, `SMTP_ENCRYPTION=ssl` selects `465` and the default is `587`. `SMTP_FROM` defaults to the authenticated email address. [Nodemailer SMTP options](https://nodemailer.com/smtp.html)

Import `sendMail` from `Server/config/mailer.js` for server-side email workflows. It accepts `{ to, subject, text, html }`. From `Server`, run this command to check the connection and credentials without sending a message.

```sh
node --env-file=.env --input-type=module -e 'import { verifyMailer } from "./config/mailer.js"; await verifyMailer(); console.log("SMTP connection verified")'
```
