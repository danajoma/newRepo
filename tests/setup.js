require("dotenv").config();

process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;

console.log("TEST DATABASE URL:", process.env.DATABASE_URL);

const { execSync } = require("child_process");

beforeAll(() => {
    console.log("Preparing TEST database...");

    execSync("npx prisma migrate reset --force", {
        stdio: "inherit",
        env: process.env
    });

    execSync("node prisma/seed.js", {
        stdio: "inherit",
        env: process.env
    });

    console.log("TEST database is ready.");
});

afterAll(() => {
    console.log("Cleaning up TEST database...");

    execSync("npx prisma migrate reset --force", {
        stdio: "inherit",
        env: process.env
    });

    console.log("TEST database cleaned.");
});