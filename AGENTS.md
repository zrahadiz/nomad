# Nomad - Project Instructions

## Project Overview

Nomad is a personal finance mobile application built with React Native, Expo, TypeScript, Supabase, and Zustand.

The goal is to help users manage their finances across different workspaces and currencies, with a warm, minimalist user experience.

## Technology Stack

- React Native
- Expo SDK 58
- Expo Router
- TypeScript
- React 19
- Supabase
- Zustand
- i18next
- EAS Build

## Architecture

- `src/app/`: Expo Router screens and navigation.
- `src/components/`: Reusable UI components.
- `src/stores/`: Zustand state management.
- `src/lib/`: Business logic and utilities.
- `src/constants/`: Theme and shared constants.
- Supabase: Authentication, database, and backend services.

Inspect the actual repository before assuming specific file names or APIs.

## Important Business Rules

1. Every account in a workspace must use that workspace's currency.
2. Transactions do not have their own currency field. Their amounts use the associated account/workspace currency.
3. Transfers can involve different workspaces and currencies.
4. Budgets are monthly and do not roll over.
5. Budget warnings should appear at 80%, with over-budget status at 100%.
6. Resetting all data must preserve authentication, profile, and preferences.
7. Negative account balances are supported.
8. Transaction amount validation should remain separate from account balance validation.

## Financial Calculations

- Store monetary values in minor units (integers).
- IDR, JPY, and KRW use zero decimal places.
- MYR, USD, AUD, SGD, EUR, GBP, and CAD use two decimal places.
- KWD, BHD, and OMR use three decimal places.
- Do not use floating-point arithmetic for monetary calculations when integer arithmetic is appropriate.

## UI and Design

Use the existing theme tokens instead of hardcoding colors or spacing.

Existing visual direction:

- Warm minimalist design.
- Primary green: #245C45.
- Background: #F8F7F2.
- White surfaces.
- Clear typography and restrained use of color.

Preserve existing UI patterns and reusable components.

## Development Guidelines

- Use TypeScript and preserve existing types.
- Follow the existing project architecture.
- Prefer reusable components and utilities.
- Avoid unnecessary dependencies.
- Avoid duplicating data-fetching logic.
- Preserve cached data during background refreshes.
- Handle loading, empty, and error states correctly.
- Do not change database schemas or migrations without explicit approval.
- Do not change authentication, financial calculations, or business rules without explaining the impact first.
- Never expose environment variables, Supabase keys, or credentials.
- Do not overwrite existing work without inspecting it first.

## Working Style

Before implementing a task:

1. Inspect the relevant files and existing implementation.
2. Explain the root cause or proposed approach.
3. Identify affected files.
4. Present a concise implementation plan.

After implementation:

1. Run relevant TypeScript checks and tests.
2. Report the files changed.
3. Explain what changed and why.
4. Report any remaining warnings or issues.

Do not commit, push, deploy, or modify external services without explicit approval.
