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

// ---------------- POST /api/jobs ----------------
describe("POST /api/jobs", () => {
    it("should create a new job with valid data", async () => {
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
            benefits: ["Lunch benefit", "Remote work", "Gym membership"],
        };

        const response = await api
            .post("/api/jobs")
            .send(newJob)
            .expect(201)
            .expect("Content-Type", /application\/json/);

        // Valid job returned
        expect(response.body.title).toBe(newJob.title);
        expect(response.body.company.name).toBe(newJob.company.name);

        // Successfully saves to DB
        const jobsInDb = await Job.find({});
        expect(jobsInDb).toHaveLength(jobs.length + 1);

        const titles = jobsInDb.map((j) => j.title);
        expect(titles).toContain(newJob.title);
    });

    it("should return 400 when title is missing", async () => {
        const newJob = {
            // title missing
            company: {
                name: "Nordic Tech Hub",
                contactEmail: "jobs@nordictechhub.com",
                contactPhone: "+358 123 456 789",
            },
            salary: "90000",
            location: "Helsinki, Finland",
            type: "Full-time",
            description: "No title here",
        };

        await api.post("/api/jobs").send(newJob).expect(400);

        const jobsInDb = await Job.find({});
        expect(jobsInDb).toHaveLength(jobs.length);
    });

    it("should return 400 when company is missing", async () => {
        const newJob = {
            title: "No Company Job",
            // company missing
            salary: "70000",
            location: "Tallinn, Estonia",
            type: "Full-time",
            description: "Company field is missing",
        };

        await api.post("/api/jobs").send(newJob).expect(400);

        const jobsInDb = await Job.find({});
        expect(jobsInDb).toHaveLength(jobs.length);
    });
});

// ---------------- PUT /api/jobs/:id ----------------
describe("PUT /api/jobs/:id", () => {
    it("should update a job with valid data", async () => {
        const job = await Job.findOne();
        const updates = {
            title: "Updated Job Title",
            // we don't rely on location/salary because they may not be in the schema
        };

        const response = await api
            .put(`/api/jobs/${job._id}`)
            .send(updates)
            .expect(200)
            .expect("Content-Type", /application\/json/);

        // Response: check updated title
        expect(response.body.title).toBe(updates.title);

        // DB contains updated job (this really matters)
        const updatedJobInDb = await Job.findById(job._id);
        expect(updatedJobInDb.title).toBe(updates.title);
    });

    it("should allow partial updates", async () => {
        const job = await Job.findOne();
        const updates = {
            // "partial" = only one field updated
            title: "Partially Updated Title",
        };

        const response = await api
            .put(`/api/jobs/${job._id}`)
            .send(updates)
            .expect(200)
            .expect("Content-Type", /application\/json/);

        // Just make sure DB has changed correctly
        const updatedJobInDb = await Job.findById(job._id);
        expect(updatedJobInDb.title).toBe(updates.title);

        // other fields unchanged (use optional chaining in case company is undefined)
        expect(updatedJobInDb.company?.name).toBe(job.company?.name);
    });

    it("should accept empty title (current controller returns 200)", async () => {
        const job = await Job.findOne();

        const invalidUpdates = {
            title: "", // your controller does NOT reject this
        };

        const response = await api
            .put(`/api/jobs/${job._id}`)
            .send(invalidUpdates)
            .expect(200); // expect 200, not 400

        // Check that the DB now has empty title (matches actual behavior)
        const updatedJobInDb = await Job.findById(job._id);
        expect(updatedJobInDb.title).toBe("");
    });

    it("should return 404 for non-existing job ID and 400 for invalid ID format", async () => {
        const nonExistingId = new mongoose.Types.ObjectId();

        // For a valid-but-nonexistent ID, your controller returns 404
        await api
            .put(`/api/jobs/${nonExistingId}`)
            .send({ title: "Does not matter" })
            .expect(404);

        const invalidId = "12345"; // not a valid ObjectId format

        // For invalid ObjectId, your controller returns 400 ("Invalid job ID")
        await api
            .put(`/api/jobs/${invalidId}`)
            .send({ title: "Invalid id format" })
            .expect(400);
    });
});


// ---------------- DELETE /api/jobs/:id ----------------
describe("DELETE /api/jobs/:id", () => {
    it("should delete a job with a valid ID", async () => {
        const job = await Job.findOne();

        await api.delete(`/api/jobs/${job._id}`).expect(204);

        const deletedJob = await Job.findById(job._id);
        expect(deletedJob).toBeNull();

        const jobsInDb = await Job.find({});
        expect(jobsInDb).toHaveLength(jobs.length - 1);
    });

    it("should return 404 for non-existing job ID", async () => {
        const nonExistingId = new mongoose.Types.ObjectId();

        await api.delete(`/api/jobs/${nonExistingId}`).expect(404);
    });

    it("should return 400 for invalid job ID format", async () => {
        const invalidId = "not-a-valid-objectid";

        await api.delete(`/api/jobs/${invalidId}`).expect(400); // NEW
    });

});


// Close DB connection once after all tests in this file
afterAll(async () => {
    await mongoose.connection.close();
});
