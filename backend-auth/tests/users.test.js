const mongoose = require("mongoose");
const supertest = require("supertest");
const app = require("../app");
const api = supertest(app);
const User = require("../models/userModel");

// Reset DB before every test
beforeEach(async () => {
    await User.deleteMany({});
});

describe("User Routes", () => {

    // ---------------------- SIGNUP TESTS ----------------------
    describe("POST /api/users/signup", () => {

        it("should signup a user with valid details", async () => {
            const userData = {
                name: "John Doe",
                gender: "Male",
                email: "test1@example.com",
                password: "Strong123!",
                phone_number: "09-123-45678",
                date_of_birth: "1990-01-01",
                membership_status: "Active",
            };


            const res = await api.post("/api/users/signup").send(userData);

            expect(res.status).toBe(201);
            expect(res.body).toHaveProperty("token");
            expect(res.body).not.toHaveProperty("password");

            const saved = await User.findOne({ email: userData.email });
            expect(saved).not.toBeNull();
        });

        it("should return 400 for missing email", async () => {
            const res = await api.post("/api/users/signup").send({
                password: "Strong123!",
            });

            expect(res.status).toBe(400);
        });

        it("should return 400 for invalid email format", async () => {
            const res = await api.post("/api/users/signup").send({
                email: "INVALID_EMAIL",
                password: "Strong123!",
            });

            expect(res.status).toBe(400);
        });

        it("should return 400 for short password", async () => {
            const res = await api.post("/api/users/signup").send({
                email: "abc@example.com",
                password: "123",
            });

            expect(res.status).toBe(400);
        });

        it("should return 400 when email already exists", async () => {
            const user = {
                email: "duplicate@example.com",
                password: "Strong123!",
            };

            // First signup
            await api.post("/api/users/signup").send(user);
            // Duplicate signup
            const res = await api.post("/api/users/signup").send(user);

            expect(res.status).toBe(400);
        });
    });

    // ---------------------- LOGIN TESTS ----------------------
    describe("POST /api/users/login", () => {

        it("should login successfully with valid credentials", async () => {
            // First SIGNUP with ALL required fields
            const signupUser = {
                name: "John Doe",
                gender: "Male",
                email: "login@test.com",
                password: "Strong123!",
                phone_number: "09-123-45678",
                date_of_birth: "1990-01-01",
                membership_status: "Active",
            };

            await api.post("/api/users/signup").send(signupUser);

            // LOGIN using only email + password
            const res = await api.post("/api/users/login").send({
                email: signupUser.email,
                password: signupUser.password,
            });

            expect(res.status).toBe(200);        // backend returns 200
            expect(res.body).toHaveProperty("token");
        });

        it("should return 400 for incorrect password", async () => {
            const signupUser = {
                name: "John Doe",
                gender: "Male",
                email: "wrongpass@test.com",
                password: "Strong123!",
                phone_number: "09-123-45678",
                date_of_birth: "1990-01-01",
                membership_status: "Active",
            };

            await api.post("/api/users/signup").send(signupUser);

            // Wrong password (login only needs email + password)
            const res = await api.post("/api/users/login").send({
                email: signupUser.email,
                password: "WrongPassword",
            });

            expect(res.status).toBe(400);        // backend returns 400
        });

        it("should return 400 if email does not exist", async () => {
            const res = await api.post("/api/users/login").send({
                email: "noacc@test.com",
                password: "Strong123!",
            });

            expect(res.status).toBe(400);        // backend returns 400
        });

        it("should return 400 if missing email or password", async () => {
            const res = await api.post("/api/users/login").send({
                email: "missing@test.com",
            });

            expect(res.status).toBe(400);        // backend returns 400
        });

    });

});

// Close DB connection after all tests
afterAll(async () => {
    await mongoose.connection.close();
});
