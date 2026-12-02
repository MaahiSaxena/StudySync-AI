
require("dotenv").config({
  path: require("path").join(__dirname, "..", ".env")
});

jest.setTimeout(120000);

const request = require("supertest");
const mongoose = require("mongoose");

const app = require("../app");
const User = require("../models/userModel");

beforeAll(async () => {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is missing from backend/.env");
  }

  process.env.JWT_SECRET = process.env.JWT_SECRET || "test_secret_key";

  // Use a separate database exclusively for automated tests.
  await mongoose.connect(process.env.MONGO_URI, {
    dbName: "studysync_test"
  });
});

afterAll(async () => {
  // Only clean up the dedicated test database.
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
  }
});

beforeEach(async () => {
  await User.deleteMany({});
});


const testUser = {
  name: "Test User",
  email: "test@example.com",
  password: "Test1234",
  branch: "CSE",
  semester: 3
};

const registerAndLogin = async () => {
  await request(app)
    .post("/api/auth/register")
    .send(testUser);

  const response = await request(app)
    .post("/api/auth/login")
    .send({
      email: testUser.email,
      password: testUser.password
    });

  return response.body.token;
};

describe("User Registration API", () => {
  test("should register a new user successfully", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send(testUser);

    expect(response.statusCode).toBe(201);
    expect(response.body.user.email).toBe(testUser.email);
    expect(response.body.user).not.toHaveProperty("password");
  });

  test("should reject missing required fields", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({ name: "Test User" });

    expect(response.statusCode).toBe(400);
  });

  test("should reject duplicate email registration", async () => {
    await request(app).post("/api/auth/register").send(testUser);

    const response = await request(app)
      .post("/api/auth/register")
      .send(testUser);

    expect(response.statusCode).toBe(400);
  });
});

describe("User Login API", () => {
  test("should login with valid credentials", async () => {
    await request(app).post("/api/auth/register").send(testUser);

    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: testUser.email,
        password: testUser.password
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.token).toBeDefined();
    expect(response.body.user.email).toBe(testUser.email);
    expect(response.body.user).not.toHaveProperty("password");
  });

  test("should reject incorrect password", async () => {
    await request(app).post("/api/auth/register").send(testUser);

    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: testUser.email,
        password: "WrongPassword"
      });

    expect(response.statusCode).toBe(401);
  });

  test("should reject missing login credentials", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: testUser.email });

    expect(response.statusCode).toBe(400);
  });
});

describe("User Profile API", () => {
  test("should retrieve profile with a valid token", async () => {
    const token = await registerAndLogin();

    const response = await request(app)
      .get("/api/auth/profile")
      .set("Authorization", `Bearer ${token}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.user.email).toBe(testUser.email);
    expect(response.body.user).not.toHaveProperty("password");
  });

  test("should reject profile access without a token", async () => {
    const response = await request(app)
      .get("/api/auth/profile");

    expect(response.statusCode).toBe(401);
  });

  test("should update profile successfully", async () => {
    const token = await registerAndLogin();

    const response = await request(app)
      .put("/api/auth/profile")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Updated User",
        branch: "ECE",
        semester: 4
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.user.name).toBe("Updated User");
    expect(response.body.user.branch).toBe("ECE");
    expect(response.body.user.semester).toBe(4);
  });

  test("should reject an invalid semester", async () => {
    const token = await registerAndLogin();

    const response = await request(app)
      .put("/api/auth/profile")
      .set("Authorization", `Bearer ${token}`)
      .send({ semester: 15 });

    expect(response.statusCode).toBe(400);
  });

  test("should reject profile updates without authentication", async () => {
    const response = await request(app)
      .put("/api/auth/profile")
      .send({ name: "Updated User" });

    expect(response.statusCode).toBe(401);
  });

describe("Additional Registration Validation", () => {
  test("should reject an invalid email address", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        ...testUser,
        email: "invalid-email"
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Please provide a valid email address"
    );
  });

  test("should reject a password shorter than 8 characters", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        ...testUser,
        password: "12345"
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Password must be at least 8 characters long"
    );
  });

  test("should reject an invalid semester during registration", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        ...testUser,
        semester: 15
      });

    expect(response.statusCode).toBe(400);
  });

  test("should normalize email addresses to lowercase", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        ...testUser,
        email: "TEST@EXAMPLE.COM"
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.user.email).toBe("test@example.com");
  });
});


describe("Authentication Middleware", () => {
  test("should reject an invalid token", async () => {
    const response = await request(app)
      .get("/api/auth/profile")
      .set("Authorization", "Bearer invalid.token.value");

    expect(response.statusCode).toBe(401);
  });

  test("should reject an empty bearer token", async () => {
    const response = await request(app)
      .get("/api/auth/profile")
      .set("Authorization", "Bearer ");

    expect(response.statusCode).toBe(401);
  });

  test("should reject a token belonging to a nonexistent user", async () => {
    const jwt = require("jsonwebtoken");

    const token = jwt.sign(
      { userId: "507f1f77bcf86cd799439011" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    const response = await request(app)
      .get("/api/auth/profile")
      .set("Authorization", `Bearer ${token}`);

    expect(response.statusCode).toBe(401);
  });
});

});
