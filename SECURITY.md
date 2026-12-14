# Security Policy

## Supported Versions

Security updates are applied to the latest state of the `main` branch.

| Branch | Supported |
| --- | --- |
| `main` | Yes |

## Reporting a Vulnerability

If you discover a security vulnerability in **Airnest (DjangoBnB)**, please **do not** open a public GitHub issue.

Instead, report it privately using [GitHub Private Vulnerability Reporting](https://github.com/Sagun4/Djangobnb/security/advisories/new) with:

- A clear description of the issue and its potential impact
- Steps to reproduce or a minimal proof of concept
- Any suggested fix or mitigation (optional)

We will acknowledge your report and work on a fix before any public disclosure.

## Self-Hosting Security Checklist

When deploying your own instance of Airnest (DjangoBnB):

- Set `DEBUG=False` in production.
- Use strong, unique values for `SECRET_KEY` and `JWT_SIGNING_KEY`.
- Set `CORS_ALLOW_ALL_ORIGINS=False` and configure `DJANGO_ALLOWED_HOSTS` / `FRONTEND_URL` explicitly.
- Never commit `.env` or `.env.local` files containing database credentials, Cloudinary API secrets, or signing keys.
- Serve both the frontend and backend over HTTPS (`https://` and `wss://`) so HTTP-only JWT cookies remain protected with `Secure` enabled.
