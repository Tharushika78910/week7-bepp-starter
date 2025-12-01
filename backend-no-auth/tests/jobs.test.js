const mongoose = require("mongoose");
const supertest = require("supertest");
const app = require("../app"); // Express app (already connects to DB)
const api = supertest(app);
const Job = require("../models/jobModel");

// Seed data for tests
const jobs = [
    {
        title: "Data Analyst",
        company: {
            name: "Aurora Insights Ltd.",
            contactEmail: "info@aurorainsights.com",
            contactPhone: "+47 123 456 789"
        },
        salary: "68000",
        location: "Oslo, Norway",
        type: "Full-time",
        description: "Analyze business data, generate insights, and support decision-making through dashboards, visualizations, and performance reports.",
        requirements: [
            "2+ years of experience in data analysis",
            "Proficiency in SQL, Python, and Excel",
            "Experience with BI tools such as Tableau or Power BI",
            "Strong analytical and communication skills"
        ],
        benefits: [
            "Remote-friendly work environment",
            "Professional development budget",
            "Health & wellness programs",
            "Paid annual travel allowance"
        ]
    },


    {
        title: "Backend Engineer",
        company: {
            name: "Baltic Cloud Services",
            contactEmail: "contact@balticcloudservices.com",
            contactPhone: "+371 555 12345"
        },
        salary: "82000",
        location: "Riga, Latvia",
        type: "Full-time",
        description: "Design and implement scalable backend systems, optimize API performance, and collaborate with cross-functional teams.",
        requirements: [
            "3+ years of backend development experience",
            "Proficiency in Node.js, Python, or Go",
            "Experience with SQL/NoSQL databases",
            "Familiarity with cloud platforms such as AWS or GCP"
        ],
        benefits: [
            "Competitive salary package",
            "Hybrid work flexibility",
            "Annual training budget",
            "Private medical insurance"
        ]
    },
];

// Reset the jobs collection before each test
beforeEach(async () => {
    await Job.deleteMany({});
    await Job.insertMany(jobs);
});

// ---------------- GET ----------------
describe("GET /api/jobs", () => {
    it("should return all jobs as JSON", async () => {
        const response = await api
            .get("/api/jobs")
            .expect(200)
            .expect("Content-Type", /application\/json/);

        expect(response.body).toHaveLength(jobs.length);
        expect(response.body[0].title).toBe(jobs[0].title);
    });
});

describe("GET /api/jobs/:id", () => {
    it("should return one job by ID", async () => {
        const job = await Job.findOne();
        const response = await api
            .get(`/api/jobs/${job._id}`)
            .expect(200)
            .expect("Content-Type", /application\/json/);

        expect(response.body.title).toBe(job.title);
    });

    it("should return 404 for a non-existing job ID", async () => {
        const nonExistentId = new mongoose.Types.ObjectId();
        await api.get(`/api/jobs/${nonExistentId}`).expect(404);
    });
});


// Close DB connection once after all tests in this file
afterAll(async () => {
    await mongoose.connection.close();
});
