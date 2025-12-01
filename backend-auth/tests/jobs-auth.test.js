const mongoose = require("mongoose");
const supertest = require("supertest");
const app = require("../app"); // Express app (already connects to DB)
const api = supertest(app);
const Job = require("../models/jobModel");
const User = require("../models/userModel");

// Seed data
const jobs = [
  {
    title: "Data Analyst",
    company: {
      name: "Aurora Insights Ltd.",
      contactEmail: "info@aurorainsights.com",
      contactPhone: "+47 123 456 789",
    },
    salary: "68000",
    location: "Oslo, Norway",
    type: "Full-time",
    description:
      "Analyze business data, generate insights, and support decision-making through dashboards, visualizations, and performance reports.",
    requirements: [
      "2+ years of experience in data analysis",
      "Proficiency in SQL, Python, and Excel",
    ],
    benefits: ["Remote-friendly work environment"],
  },
  {
    title: "Backend Engineer",
    company: {
      name: "Baltic Cloud Services",
      contactEmail: "contact@balticcloudservices.com",
      contactPhone: "+371 555 12345",
    },
    salary: "82000",
    location: "Riga, Latvia",
    type: "Full-time",
    description:
      "Design and implement scalable backend systems, optimize API performance, and collaborate with cross-functional teams.",
    requirements: ["3+ years of backend development experience"],
    benefits: ["Private medical insurance"],
  },
];

let token = null;

// Create a user and get a token before all tests
beforeAll(async () => {
  await User.deleteMany({});

  const result = await api.post("/api/users/signup").send({
    name: "John Doe",
    email: "john.jobs@example.com",
    password: "R3g5T7#gh",
    phone_number: "1234567890",
    gender: "Male",
    date_of_birth: "1990-01-01",
    membership_status: "Inactive",
  });

  token = result.body.token;
});

describe("Protected Job Routes", () => {
  beforeEach(async () => {
    await Job.deleteMany({});

    // seed jobs through the protected POST endpoint
    await Promise.all([
      api
        .post("/api/jobs")
        .set("Authorization", "Bearer " + token)
        .send(jobs[0]),
      api
        .post("/api/jobs")
        .set("Authorization", "Bearer " + token)
        .send(jobs[1]),
    ]);
  });

  // ---------- WITHOUT TOKEN (401) ----------

  it("should return 401 when POST /api/jobs is called without token", async () => {
    const newJob = {
      title: "Fullstack Developer",
      company: { name: "Nordic Tech Hub" },
      description: "Some description",
    };

    await api.post("/api/jobs").send(newJob).expect(401);
  });

  it("should return 401 when PUT /api/jobs/:id is called without token", async () => {
    const job = await Job.findOne();

    await api
      .put(`/api/jobs/${job._id}`)
      .send({ title: "Updated Without Token" })
      .expect(401);
  });

  it("should return 401 when DELETE /api/jobs/:id is called without token", async () => {
    const job = await Job.findOne();

    await api.delete(`/api/jobs/${job._id}`).expect(401);
  });

  it("should return 401 with invalid token format", async () => {
    const newJob = {
      title: "Frontend Developer",
      company: { name: "Invalid Token Co" },
      description: "Whatever",
    };

    await api
      .post("/api/jobs")
      .set("Authorization", "Bearer invalid.token.here")
      .send(newJob)
      .expect(401);
  });

  
  // ---------- WITH VALID TOKEN (success) ----------

  it("should create a new job with valid token (POST /api/jobs)", async () => {
    const newJob = {
      title: "Fullstack Developer",
      company: {
        name: "Nordic Tech Hub",
        contactEmail: "jobs@nordictechhub.com",
        contactPhone: "+358 123 456 789",
      },
      salary: "90000",
      location: "Helsinki, Finland",
      type: "Full-time",
      description: "End-to-end product development with React and Node.",
      requirements: ["3+ years fullstack experience"],
      benefits: ["Lunch benefit", "Remote work"],
    };

    const response = await api
      .post("/api/jobs")
      .set("Authorization", "Bearer " + token)
      .send(newJob)
      .expect(201)
      .expect("Content-Type", /application\/json/);

    expect(response.body.title).toBe(newJob.title);

    
    const jobsInDb = await Job.find({});
    expect(jobsInDb.length).toBe(3); 
  });

  it("should update a job with valid token (PUT /api/jobs/:id)", async () => {
    const job = await Job.findOne();
    const updates = { title: "Updated Job Title (auth)" };

    const response = await api
      .put(`/api/jobs/${job._id}`)
      .set("Authorization", "Bearer " + token)
      .send(updates)
      .expect(200)
      .expect("Content-Type", /application\/json/);

    expect(response.body.title).toBe(updates.title);

    const updatedJobInDb = await Job.findById(job._id);
    expect(updatedJobInDb.title).toBe(updates.title);
  });

  it("should delete a job with valid token (DELETE /api/jobs/:id)", async () => {
    const job = await Job.findOne();

    await api
      .delete(`/api/jobs/${job._id}`)
      .set("Authorization", "Bearer " + token)
      .expect(204);

    const jobCheck = await Job.findById(job._id);
    expect(jobCheck).toBeNull();
  });
});

// Close DB connection once after all tests
afterAll(async () => {
  await mongoose.connection.close();
});
