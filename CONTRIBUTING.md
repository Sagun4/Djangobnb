# Contributing to Airnest (DjangoBnB)

Thank you for considering contributing to **Airnest (DjangoBnB)**! Whether you are fixing a bug, improving documentation, or proposing a new feature, your help is welcome.

## Getting Started

1. Fork the repository and clone your fork locally:
   ```bash
   git clone https://github.com/<your-username>/Djangobnb.git
   cd Djangobnb
   ```
2. Create a descriptive branch from `main`:
   ```bash
   git checkout -b feat/short-description
   ```
3. Follow the [Local Development](./README.md#local-development) guide in the README to set up the Django backend and Next.js frontend.

## Development Guidelines

- **Trailing Slashes**: `djangobnb/next.config.ts` sets `trailingSlash: true`. Keep Next.js routes and Django API paths terminated with a trailing slash (e.g., `/api/properties/`, `/inbox/`).
- **Environment Secrets**: Never commit `.env`, `.env.local`, API keys, or credentials. Update `.env.example` whenever you introduce a new configuration variable.
- **Database Migrations**: When modifying Django models, generate and include the corresponding migration files (`python manage.py makemigrations`).
- **Commit Messages**: Follow [Conventional Commits](https://www.conventionalcommits.org/) (e.g., `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`).

## Verification Before Submitting a PR

Please run the relevant checks locally before opening a pull request:

### Backend (Django)
```bash
cd backend/djangobnb_backend
python manage.py check
python manage.py test properties chat useraccount -v 2
```

### Frontend (Next.js)
```bash
cd djangobnb
npx tsc --noEmit
npm run lint
npm run build
```

## Submitting a Pull Request

1. Push your branch to your fork and open a pull request against `main`.
2. Fill out the PR template clearly, linking any related issues (`Closes #<number>`).
3. Include before/after screenshots or short recordings for UI changes.
4. Ensure all GitHub Actions CI checks pass.
