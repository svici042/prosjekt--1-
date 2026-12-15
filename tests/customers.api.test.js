import { beforeEach, describe, expect, test, vi } from "vitest";
import request from "supertest";

let app;

beforeEach(async () => {
    // Reload the app so each test starts with the original store and ID counter.
    vi.resetModules();
    ({ default: app } = await import("../src/app.js"));
});

describe("GET /api/customers", () => {
    test("responds with HTTP 200", async () => {
        const response = await request(app).get("/api/customers");

        expect(response.status).toBe(200);
    });

    test("returns JSON with a data property", async () => {
        const response = await request(app).get("/api/customers");

        expect(response.type).toBe("application/json");
        expect(response.body).toHaveProperty("data");
    });

    test("returns data as an array", async () => {
        const response = await request(app).get("/api/customers");

        expect(Array.isArray(response.body.data)).toBe(true);
    });

    test("starts with exactly two customers", async () => {
        const response = await request(app).get("/api/customers");

        expect(response.body.data).toHaveLength(2);
    });

    test("returns complete details for both original customers", async () => {
        const response = await request(app).get("/api/customers");

        expect(response.body.data).toStrictEqual([
            {
                id: 1,
                name: "Ola Nordmann",
                email: "ola@example.com"
            },
            {
                id: 2,
                name: "Kari Nordmann",
                email: "kari@example.com"
            }
        ]);
    });
});

describe("GET /api/customers/:id", () => {
    test.each([
        { id: 1, name: "Ola Nordmann", email: "ola@example.com" },
        { id: 2, name: "Kari Nordmann", email: "kari@example.com" }
    ])("returns only the customer with ID $id", async customer => {
        const response = await request(app).get(`/api/customers/${customer.id}`);

        expect(response.status).toBe(200);
        expect(response.type).toBe("application/json");
        expect(response.body).toStrictEqual({ data: customer });
    });

    test("returns a JSON error for an unknown customer", async () => {
        const response = await request(app).get("/api/customers/999");

        expect(response.status).toBe(404);
        expect(response.type).toBe("application/json");
        expect(response.body).toStrictEqual({ error: "Customer not found." });
    });

    test.each(["abc", "1.5", "0", "-1", "1abc"])(
        "rejects invalid ID %s",
        async id => {
            const response = await request(app).get(`/api/customers/${id}`);

            expect(response.status).toBe(400);
            expect(response.type).toBe("application/json");
            expect(response.body).toStrictEqual({ error: "Invalid customer ID." });
        }
    );
});

describe("POST /api/customers", () => {
    const url = "/api/customers";
    const per = { name: "Per Hansen", email: "per@example.com" };
    const createdPer = { id: 3, name: "Per Hansen", email: "per@example.com" };
    const originals = [
        { id: 1, name: "Ola Nordmann", email: "ola@example.com" },
        { id: 2, name: "Kari Nordmann", email: "kari@example.com" }
    ];

    test("returns the created customer and confirmation", async () => {
        const response = await request(app).post(url).send(per);

        expect(response.status).toBe(201);
        expect(response.type).toBe("application/json");
        expect(response.body).toStrictEqual({
            data: createdPer,
            message: "Created new user."
        });
    });

    test("adds the customer after the original two", async () => {
        await request(app).post(url).send(per).expect(201);
        const list = await request(app).get(url).expect(200);

        expect(list.body.data).toStrictEqual([...originals, createdPer]);
    });

    test("makes the new customer available by ID", async () => {
        await request(app).post(url).send(per).expect(201);
        const response = await request(app).get("/api/customers/3").expect(200);

        expect(response.type).toBe("application/json");
        expect(response.body).toStrictEqual({ data: createdPer });
    });

    test("assigns unique sequential IDs across registrations", async () => {
        const registrations = [
            per,
            { name: "Liv Berg", email: "liv@example.com" },
            { name: "Jan Dahl", email: "jan@example.com" }
        ];
        const ids = [];

        // Register in order so each response has a predictable ID.
        for (const customer of registrations) {
            const response = await request(app).post(url).send(customer).expect(201);
            ids.push(response.body.data.id);
        }

        expect(ids).toStrictEqual([3, 4, 5]);
        expect(new Set(ids).size).toBe(3);

        const list = await request(app).get(url).expect(200);
        expect(list.body.data).toHaveLength(5);
    });

    test("trims the returned and stored name and email", async () => {
        const response = await request(app).post(url).send({
            name: "  Per Hansen  ",
            email: "  per@example.com  "
        }).expect(201);

        expect(response.body.data).toStrictEqual(createdPer);
        const stored = await request(app).get("/api/customers/3").expect(200);
        expect(stored.body.data).toStrictEqual(createdPer);
    });

    function expectInvalidCustomer(response) {
        expect(response.status).toBe(400);
        expect(response.type).toBe("application/json");
        expect(response.body).toStrictEqual({ message: "Invalid customer data" });
    }

    test.each([
        ["missing name", { email: "per@example.com" }],
        ["empty name", { name: "", email: "per@example.com" }],
        ["whitespace-only name", { name: "   ", email: "per@example.com" }],
        ["missing email", { name: "Per Hansen" }],
        ["email without @", { name: "Per Hansen", email: "perexample.com" }],
        ["numeric name", { name: 123, email: "per@example.com" }],
        ["numeric email", { name: "Per Hansen", email: 123 }],
        ["empty object", {}]
    ])("rejects invalid data (%s)", async (_, customer) => {
        const response = await request(app).post(url).send(customer);
        expectInvalidCustomer(response);
    });

    test("rejects a request without a body", async () => {
        const response = await request(app).post(url);
        expectInvalidCustomer(response);
    });

    test("a rejected registration leaves the list and next ID unchanged", async () => {
        await request(app).post(url).send({ name: "Per Hansen" }).expect(400);

        const list = await request(app).get(url).expect(200);
        expect(list.body.data).toStrictEqual(originals);

        const accepted = await request(app).post(url).send(per).expect(201);
        expect(accepted.body.data.id).toBe(3);
    });
});
