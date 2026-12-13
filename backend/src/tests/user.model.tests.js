import bcrypt from "bcrypt";
import { describe, expect, it } from "@jest/globals";
import User from "../models/user.model.js";

describe("User model", () => {
  it("hashes passwords when a user is saved", async () => {
    const user = await User.create({
      name: "Test User",
      email: "hash@example.com",
      password: "Password123!",
    });

    expect(user.password).not.toBe("Password123!");
    expect(await bcrypt.compare("Password123!", user.password)).toBe(true);
  });

  it("stores email addresses in lowercase", async () => {
    const user = await User.create({
      name: "Test User",
      email: "Mixed.Case@Example.COM",
      password: "Password123!",
    });

    expect(user.email).toBe("mixed.case@example.com");
  });

  it("rejects duplicate emails through the unique index", async () => {
    await User.init();

    await User.create({
      name: "First User",
      email: "duplicate@example.com",
      password: "Password123!",
    });

    await expect(
      User.create({
        name: "Second User",
        email: "duplicate@example.com",
        password: "Password123!",
      }),
    ).rejects.toMatchObject({ code: 11000 });
  });

  it("defaults the role to user", async () => {
    const user = await User.create({
      name: "Test User",
      email: "role@example.com",
      password: "Password123!",
    });

    expect(user.role).toBe("user");
  });

  it("does not return password data in JSON", async () => {
    const user = await User.create({
      name: "Test User",
      email: "serialization@example.com",
      password: "Password123!",
    });

    expect(user.toJSON()).not.toHaveProperty("password");
  });
});
