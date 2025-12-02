import { Test, TestingModule } from "@nestjs/testing";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import * as request from "supertest";
import { AppModule } from "../src/app.module";

describe("Users E2E Tests", () => {
  let app: INestApplication;
  let createdUserId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    app.setGlobalPrefix("api");
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      })
    );

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe("/api/users (POST)", () => {
    it("should create a new user", () => {
      return request(app.getHttpServer())
        .post("/api/users")
        .send({
          full_name: "E2E Test User",
          email: "e2e@example.com",
          phone: "081234567890",
        })
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty("id");
          expect(res.body).toHaveProperty("message");
          createdUserId = res.body.id;
        });
    });

    it("should return 409 when email already exists", () => {
      return request(app.getHttpServer())
        .post("/api/users")
        .send({
          full_name: "Duplicate User",
          email: "e2e@example.com",
          phone: "081234567890",
        })
        .expect(409);
    });

    it("should return 400 for invalid email", () => {
      return request(app.getHttpServer())
        .post("/api/users")
        .send({
          full_name: "Invalid Email User",
          email: "invalid-email",
          phone: "081234567890",
        })
        .expect(400);
    });

    it("should return 400 for invalid phone number", () => {
      return request(app.getHttpServer())
        .post("/api/users")
        .send({
          full_name: "Invalid Phone User",
          email: "phone@example.com",
          phone: "123",
        })
        .expect(400);
    });
  });

  describe("/api/users/:id (GET)", () => {
    it("should get user by id (basic)", () => {
      return request(app.getHttpServer())
        .get(`/api/users/${createdUserId}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty("id");
          expect(res.body).toHaveProperty("full_name");
          expect(res.body).toHaveProperty("email");
          expect(res.body).not.toHaveProperty("address");
          expect(res.body).not.toHaveProperty("roles");
        });
    });

    it("should get user with address when includeAddress=true", () => {
      return request(app.getHttpServer())
        .get(`/api/users/${createdUserId}?includeAddress=true`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty("id");
          expect(res.body).toHaveProperty("full_name");
          expect(res.body).toHaveProperty("email");
        });
    });

    it("should get user with roles when includeRoles=true", () => {
      return request(app.getHttpServer())
        .get(`/api/users/${createdUserId}?includeRoles=true`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty("id");
          expect(res.body).toHaveProperty("full_name");
          expect(res.body).toHaveProperty("email");
          expect(res.body).toHaveProperty("roles");
          expect(Array.isArray(res.body.roles)).toBe(true);
        });
    });

    it("should return 404 for non-existent user", () => {
      return request(app.getHttpServer())
        .get("/api/users/123e4567-e89b-12d3-a456-426614174999")
        .expect(404);
    });

    it("should return 400 for invalid UUID", () => {
      return request(app.getHttpServer())
        .get("/api/users/invalid-uuid")
        .expect(400);
    });
  });

  describe("/api/users (GET)", () => {
    it("should get paginated list of users", () => {
      return request(app.getHttpServer())
        .get("/api/users?page=1&limit=10")
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty("data");
          expect(res.body).toHaveProperty("meta");
          expect(Array.isArray(res.body.data)).toBe(true);
          expect(res.body.meta).toHaveProperty("page");
          expect(res.body.meta).toHaveProperty("limit");
          expect(res.body.meta).toHaveProperty("total");
        });
    });

    it("should use default pagination when no params provided", () => {
      return request(app.getHttpServer())
        .get("/api/users")
        .expect(200)
        .expect((res) => {
          expect(res.body.meta.page).toBe(1);
          expect(res.body.meta.limit).toBe(10);
        });
    });
  });

  describe("/api/users/:id (PUT)", () => {
    it("should update user", () => {
      return request(app.getHttpServer())
        .put(`/api/users/${createdUserId}`)
        .send({
          full_name: "Updated E2E User",
          email: "updated-e2e@example.com",
        })
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty("message");
          expect(res.body.message).toContain("success");
        });
    });

    it("should return 404 when updating non-existent user", () => {
      return request(app.getHttpServer())
        .put("/api/users/123e4567-e89b-12d3-a456-426614174999")
        .send({
          full_name: "Non Existent User",
        })
        .expect(404);
    });

    it("should return 400 for invalid update data", () => {
      return request(app.getHttpServer())
        .put(`/api/users/${createdUserId}`)
        .send({
          email: "invalid-email-format",
        })
        .expect(400);
    });
  });

  describe("/api/users/:id (DELETE)", () => {
    it("should soft delete user", () => {
      return request(app.getHttpServer())
        .delete(`/api/users/${createdUserId}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty("message");
          expect(res.body.message).toContain("success");
        });
    });

    it("should return 404 when deleting already deleted user", () => {
      return request(app.getHttpServer())
        .delete(`/api/users/${createdUserId}`)
        .expect(404);
    });

    it("should return 404 when deleting non-existent user", () => {
      return request(app.getHttpServer())
        .delete("/api/users/123e4567-e89b-12d3-a456-426614174999")
        .expect(404);
    });
  });

  describe("/api/health (GET)", () => {
    it("should return health status", () => {
      return request(app.getHttpServer())
        .get("/api/health")
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty("status");
          expect(res.body.status).toBe("ok");
        });
    });
  });
});
