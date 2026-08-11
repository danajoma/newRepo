const request = require("supertest");
const app = require("../app");

describe("Authentication", () => {

    
    // HEALTH
   

    test("GET /health should return server status", async () => {

        const res = await request(app)
            .get("/health");

        expect(res.statusCode).toBe(200);

        expect(res.body).toEqual({
            status: "Server is running"
        });

    });


    // REGISTER
  

    test("POST /auth/register should create a user", async () => {

        const res = await request(app)
            .post("/auth/register")
            .send({
                name: "Test Register User",
                email: "register.unique.test@example.com",
                password: "Test@123",
                role: "ADMIN"
            });
console.log("REGISTER RESPONSE:", res.statusCode, res.body);
        expect(res.statusCode).toBe(200);

        expect(res.body.message)
            .toBe("User created successfully");

    });


    test("POST /auth/register should reject existing email", async () => {

        const res = await request(app)
            .post("/auth/register")
            .send({
                name: "Another User",
                email: "admin@test.com",
                password: "Test@123",
                role: "INTERN"
            });

        expect(res.statusCode).toBe(400);

        expect(res.body.message)
            .toBe("Email already exists");

    });


   
    // LOGIN


    test("POST /auth/login should login user successfully", async () => {

        const res = await request(app)
            .post("/auth/login")
            .send({
                email: "admin@test.com",
                password: "Test@123"
            });

        expect(res.statusCode).toBe(200);

        expect(res.body.message)
            .toBe("Login successful");

        expect(res.body.token)
            .toBeDefined();

    });


    test("POST /auth/login should reject wrong password", async () => {

        const res = await request(app)
            .post("/auth/login")
            .send({
                email: "admin@test.com",
                password: "Wrong@123"
            });

        expect(res.statusCode).toBe(401);

        expect(res.body.message)
            .toBe("Wrong password");

    });


   
    // AUTH ME
   

    test("GET /auth/me should reject request without token", async () => {

        const res = await request(app)
            .get("/auth/me");

        expect(res.statusCode).toBe(401);

    });


    test("GET /auth/me should accept valid token", async () => {

        const loginRes = await request(app)
            .post("/auth/login")
            .send({
                email: "admin@test.com",
                password: "Test@123"
            });

        expect(loginRes.statusCode).toBe(200);

        const token = loginRes.body.token;

        const res = await request(app)
            .get("/auth/me")
            .set("Authorization", `Bearer ${token}`);

        expect(res.statusCode).toBe(200);

        expect(res.body.message)
            .toBe("Current user");

    });


   
    // USERS - ADMIN
   

    test("GET /users should allow admin user", async () => {

        const loginRes = await request(app)
            .post("/auth/login")
            .send({
                email: "admin@test.com",
                password: "Test@123"
            });

        expect(loginRes.statusCode).toBe(200);

        const token = loginRes.body.token;

        const res = await request(app)
            .get("/users")
            .set("Authorization", `Bearer ${token}`);

        expect(res.statusCode).toBe(200);

    });


   
    // USERS - SUPERVISOR
   

    test("GET /users should reject supervisor user", async () => {

        const loginRes = await request(app)
            .post("/auth/login")
            .send({
                email: "supervisor@test.com",
                password: "Test@123"
            });

        expect(loginRes.statusCode).toBe(200);

        const token = loginRes.body.token;

        const res = await request(app)
            .get("/users")
            .set("Authorization", `Bearer ${token}`);

        expect(res.statusCode).toBe(403);

        expect(res.body.message)
            .toBe("Access denied");

    });


    
    // USERS - INTERN

    test("GET /users should reject intern user", async () => {

        const loginRes = await request(app)
            .post("/auth/login")
            .send({
                email: "intern@test.com",
                password: "Test@123"
            });

        expect(loginRes.statusCode).toBe(200);

        const token = loginRes.body.token;

        const res = await request(app)
            .get("/users")
            .set("Authorization", `Bearer ${token}`);

        expect(res.statusCode).toBe(403);

        expect(res.body.message)
            .toBe("Access denied");

    });


    // USERS - NO TOKEN

    test("GET /users should reject request without token", async () => {

        const res = await request(app)
            .get("/users");

        expect(res.statusCode).toBe(401);

    });


    // CREATE USER
   

    test("POST /users should allow admin to create user", async () => {

        const loginRes = await request(app)
            .post("/auth/login")
            .send({
                email: "admin@test.com",
                password: "Test@123"
            });

        expect(loginRes.statusCode).toBe(200);

        const token = loginRes.body.token;

        const res = await request(app)
            .post("/users")
            .set("Authorization", `Bearer ${token}`)
            .send({
                name: "CRUD Test User",
                email: "crud.unique.test@example.com",
                password: "Test@123",
                role: "INTERN"
            });

        expect(res.statusCode).toBe(200);

        expect(res.body.message)
            .toBe("User created successfully");

    });


    
    // GET USER BY ID
   

    test("GET /users/:id should allow admin to get user", async () => {

        const loginRes = await request(app)
            .post("/auth/login")
            .send({
                email: "admin@test.com",
                password: "Test@123"
            });

        expect(loginRes.statusCode).toBe(200);

        const token = loginRes.body.token;

        const res = await request(app)
            .get("/users/2")
            .set("Authorization", `Bearer ${token}`);

        expect(res.statusCode).toBe(200);

    });

});


describe("Projects API", () => {

    // ===========================================
    // GET ALL PROJECTS
    // ===========================================

    test("GET /projects should allow admin", async () => {

        const loginRes = await request(app)
            .post("/auth/login")
            .send({
                email: "admin@test.com",
                password: "Test@123"
            });

        expect(loginRes.statusCode).toBe(200);

        const token = loginRes.body.token;

        const res = await request(app)
            .get("/projects")
            .set("Authorization", `Bearer ${token}`);

        expect(res.statusCode).toBe(200);

        expect(res.body).toHaveProperty("projects");
        expect(Array.isArray(res.body.projects)).toBe(true);

    });


    // ===========================================
    // GET PROJECT BY ID
    // ===========================================

    test("GET /projects/:id should return project", async () => {

        const loginRes = await request(app)
            .post("/auth/login")
            .send({
                email: "admin@test.com",
                password: "Test@123"
            });

        expect(loginRes.statusCode).toBe(200);

        const token = loginRes.body.token;

        const res = await request(app)
            .get("/projects/1")
            .set("Authorization", `Bearer ${token}`);

        expect(res.statusCode).toBe(200);

        expect(res.body).toHaveProperty("id");

    });


    // ===========================================
    // PROJECT NOT FOUND
    // ===========================================

    test("GET /projects/:id should return 404 if project does not exist", async () => {

        const loginRes = await request(app)
            .post("/auth/login")
            .send({
                email: "admin@test.com",
                password: "Test@123"
            });

        expect(loginRes.statusCode).toBe(200);

        const token = loginRes.body.token;

        const res = await request(app)
            .get("/projects/999999")
            .set("Authorization", `Bearer ${token}`);

        expect(res.statusCode).toBe(404);

        expect(res.body.error)
            .toBe("Project not found");

    });


    // ===========================================
    // CREATE PROJECT - SUCCESS
    // ===========================================

    test("POST /projects should allow admin to create project", async () => {

        const loginRes = await request(app)
            .post("/auth/login")
            .send({
                email: "admin@test.com",
                password: "Test@123"
            });

        expect(loginRes.statusCode).toBe(200);

        const token = loginRes.body.token;

        const res = await request(app)
            .post("/projects")
            .set("Authorization", `Bearer ${token}`)
            .send({
                supervisor_id: 3,
                title: "Test Project",
                description: "Project created for testing",
                start_date: "2026-08-10",
                end_date: "2026-09-10"
            });
            console.log("CREATE PROJECT:", res.statusCode, res.body);

        expect(res.statusCode).toBe(200);

        expect(res.body).toHaveProperty("id");
        expect(res.body.title).toBe("Test Project");

    });


    

    test("POST /projects should reject invalid project data", async () => {

        const loginRes = await request(app)
            .post("/auth/login")
            .send({
                email: "admin@test.com",
                password: "Test@123"
            });

        expect(loginRes.statusCode).toBe(200);

        const token = loginRes.body.token;

        const res = await request(app)
            .post("/projects")
            .set("Authorization", `Bearer ${token}`)
            .send({
                supervisor_id: 3,
                title: "",
                description: "",
                start_date: "2026-08-10",
                end_date: "2026-09-10"
            });

        expect(res.statusCode).toBe(400);

    });


  

    test("POST /projects should reject end date before start date", async () => {

        const loginRes = await request(app)
            .post("/auth/login")
            .send({
                email: "admin@test.com",
                password: "Test@123"
            });

        expect(loginRes.statusCode).toBe(200);

        const token = loginRes.body.token;

        const res = await request(app)
            .post("/projects")
            .set("Authorization", `Bearer ${token}`)
            .send({
                supervisor_id: 3,
                title: "Invalid Dates Project",
                description: "Testing invalid dates",
                start_date: "2026-09-10",
                end_date: "2026-08-10"
            });
            console.log("INVALID DATES:", res.statusCode, res.body);

        expect(res.statusCode).toBe(400);

        expect(res.body.message)
            .toBe("End date must be after start date");

    });


    

    test("POST /projects should reject non-existing supervisor", async () => {

        const loginRes = await request(app)
            .post("/auth/login")
            .send({
                email: "admin@test.com",
                password: "Test@123"
            });

        expect(loginRes.statusCode).toBe(200);

        const token = loginRes.body.token;

        const res = await request(app)
            .post("/projects")
            .set("Authorization", `Bearer ${token}`)
            .send({
                supervisor_id: 999999,
                title: "Test Project",
                description: "Testing supervisor validation",
                start_date: "2026-08-10",
                end_date: "2026-09-10"
            });
            console.log("SUPERVISOR NOT FOUND:", res.statusCode, res.body);

        expect(res.statusCode).toBe(400);

        expect(res.body.message)
            .toBe("Supervisor not found");

    });


  

    test("POST /projects should reject supervisor creating project", async () => {

        const loginRes = await request(app)
            .post("/auth/login")
            .send({
                email: "supervisor@test.com",
                password: "Test@123"
            });

        expect(loginRes.statusCode).toBe(200);

        const token = loginRes.body.token;

        const res = await request(app)
            .post("/projects")
            .set("Authorization", `Bearer ${token}`)
            .send({
                supervisor_id: 3,
                title: "Supervisor Project",
                description: "Should not be created",
                start_date: "2026-08-10",
                end_date: "2026-09-10"
            });

        expect(res.statusCode).toBe(403);

        expect(res.body.message)
            .toBe("Access denied");

    });


  

    test("PUT /projects/:id should allow admin to update project", async () => {

        const loginRes = await request(app)
            .post("/auth/login")
            .send({
                email: "admin@test.com",
                password: "Test@123"
            });

        expect(loginRes.statusCode).toBe(200);

        const token = loginRes.body.token;

        const res = await request(app)
            .put("/projects/1")
            .set("Authorization", `Bearer ${token}`)
            .send({
                title: "Updated Project",
                description: "Updated description",
                start_date: "2026-08-10",
                end_date: "2026-10-10"
            });

        expect(res.statusCode).toBe(200);

        expect(res.body.title)
            .toBe("Updated Project");

    });


  

    test("DELETE /projects/:id should allow admin to delete project", async () => {

        const loginRes = await request(app)
            .post("/auth/login")
            .send({
                email: "admin@test.com",
                password: "Test@123"
            });

        expect(loginRes.statusCode).toBe(200);

        const token = loginRes.body.token;

        // أولاً ننشئ Project خاص للحذف
        const createRes = await request(app)
            .post("/projects")
            .set("Authorization", `Bearer ${token}`)
            .send({
                supervisor_id: 3,
                title: "Project To Delete",
                description: "Temporary project",
                start_date: "2026-08-10",
                end_date: "2026-09-10"
            });

        expect(createRes.statusCode).toBe(200);

        const projectId = createRes.body.id;

        const res = await request(app)
            .delete(`/projects/${projectId}`)
            .set("Authorization", `Bearer ${token}`);

        expect(res.statusCode).toBe(200);

        expect(res.body.message)
            .toBe("Project deleted successfully");

    });



test("GET /projects should support pagination", async () => {

    const loginRes = await request(app)
        .post("/auth/login")
        .send({
            email: "admin@test.com",
            password: "Test@123"
        });

    expect(loginRes.statusCode).toBe(200);

    const token = loginRes.body.token;

    const res = await request(app)
        .get("/projects?page=1&limit=2")
        .set("Authorization", `Bearer ${token}`);

    expect(res.statusCode).toBe(200);

    expect(res.body.page).toBe(1);
    expect(res.body.limit).toBe(2);

    expect(res.body).toHaveProperty("projects");
    expect(Array.isArray(res.body.projects)).toBe(true);

});



test("GET /projects should support search", async () => {

    const loginRes = await request(app)
        .post("/auth/login")
        .send({
            email: "admin@test.com",
            password: "Test@123"
        });

    expect(loginRes.statusCode).toBe(200);

    const token = loginRes.body.token;

    const res = await request(app)
        .get("/projects?search=Test")
        .set("Authorization", `Bearer ${token}`);

    expect(res.statusCode).toBe(200);

    expect(res.body).toHaveProperty("projects");
    expect(Array.isArray(res.body.projects)).toBe(true);

});


});