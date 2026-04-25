# Claims Management System

Technical assessment project built with **NestJS**, **Angular**, and **MongoDB**.

## Overview

This application allows managing claims with multiple associated damages.

Main features:
- Create claims.
- View claims list.
- View claim details.
- Add damages to a claim.
- Update damages.
- Delete damages.
- Change claim status.
- Automatic total amount calculation.
- Business rules validation.
- Unit tests with high coverage.

## Tech Stack

### Backend

- NestJS.
- TypeScript.
- MongoDB.
- Mongose.
- Jest

### Frontend

- Angular.
- TypeScript.
- SCSS.

## Business Rules Implemented

- Damages can only be managed when claim status is `Pending`.
- Claims with high severity damages require a long description before being marked as `Finished`.
- Status transitions are validated using Strategy Pattern.
- Claim total amount is recalculated automatically after every damage operation.

## Project Structure

```txt
backend/
frontend/
```

## Run Backend

```bash
cd backend
npm install
npm run start:dev
```

Backend runs on: `http://localhost:3000`

## Run Frontend

```bash
cd frontend
npm install
npm start
```

Frontend runs on: `http://localhost:4200`

## Run Tests

```bash
cd backend
npm run test
npm run test:cov
```

## Test Coverage

Main metrics achieved:

- Statements: 100%.
- Functions: 100%
- Lines: 100%.

## Architecture Notes

Backend follows a modular architecture using:

- Controllers.
- Services.
- DTOs.
- Schemas.
- Strategy Pattern.

## Author
Marc López PUlido.
