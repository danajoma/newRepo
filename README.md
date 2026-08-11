# Internship Management Backend

## Description

This project is a backend REST API for managing an internship system.
It provides authentication, user management, projects, tasks, submissions,
feedback, and role-based authorization.

## Technologies Used

- Node.js
- Express.js
- PostgreSQL
- Prisma
- JWT
- bcrypt
- Zod
- Jest
- Supertest
- Swagger
- Postman

## Author

Dana Jomaa

## Database Setup

This project uses PostgreSQL and Prisma.

### 1. Install dependencies

```bash
npm install
```

### 2. Create environment file

Create a `.env` file in the project root and add:

```env
DATABASE_URL=
TEST_DATABASE_URL=
JWT_SECRET=
PORT=3000
```

Do not commit the `.env` file to GitHub.

### 3. Setup Prisma

Run the database migrations:

```bash
npx prisma migrate dev
```

### 4. Generate Prisma Client

```bash
npx prisma generate
```

### 5. Seed the database

```bash
node prisma/seed.js
```

### 6. Run the server

```bash
node app.js
```

The server runs on:

```text
http://localhost:3000
```

### 7. Run tests

```bash
npm test
```

The automated tests use the test database configured in `TEST_DATABASE_URL`.

## API Documentation

The API is documented using Swagger/OpenAPI.

Swagger documentation describes the available API endpoints,
request parameters, request bodies, authentication requirements,
and API responses.

## API Testing

Postman is used to test the backend API.

The Postman collection contains requests for:

- Authentication
- Users
- Supervisors
- Interns
- Projects
- Tasks
- Submissions
- Feedbacks

## Automated Testing

Automated API tests are implemented using Jest and Supertest.

The test suite covers:

- Authentication
- Authorization
- User management
- Project management
- Task management
- Validation
- Pagination
- Search
- Error handling

## Continuous Integration

GitHub Actions is configured to automatically run the backend tests
when changes are pushed to the `main` branch or when a pull request
is opened against the `main` branch.

The workflow:

1. Gets the project from the repository.
2. Sets up Node.js.
3. Installs dependencies.
4. Runs the automated tests.

## Environment Variables

The project uses the following environment variables:

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL database connection |
| `TEST_DATABASE_URL` | PostgreSQL test database connection |
| `JWT_SECRET` | Secret key used for JWT authentication |
| `PORT` | Port used by the backend server |

## Security

Sensitive environment variables are stored in the `.env` file.

The `.env` file should not be committed to GitHub.

A `.env.example` file is provided as a template showing
the required environment variables without exposing their actual values.

## Project Structure

The main project folders include:

- `routes/` - API routes
- `middleware/` - Authentication and authorization middleware
- `validation/` - Request validation schemas
- `tests/` - Automated API tests
- `prisma/` - Prisma schema, migrations, and seed
- `lib/` - Shared application code
- `generated/` - Generated Prisma Client