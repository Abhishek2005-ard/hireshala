import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

process.env.NODE_ENV = "test";
process.env.SKIP_DB_CONNECTION = "true";
process.env.JWT_SECRET = "test-secret";

const { default: env, resolveMongoUri } = await import(
  "../src/config/env.config.js"
);
const { default: connectDB } = await import("../src/config/db.config.js");

test("Mongo URI defaults to local Mongo only in development", () => {
  assert.equal(
    resolveMongoUri(undefined, "development"),
    "mongodb://127.0.0.1:27017/hireshala"
  );
  assert.equal(
    resolveMongoUri(" mongodb://db.example/hireshala ", "development"),
    "mongodb://db.example/hireshala"
  );
  assert.equal(resolveMongoUri(undefined, "production"), undefined);
});

test("connectDB reports a missing URI before calling Mongoose", async () => {
  const originalUri = env.MONGODB_URI;
  const originalConnect = mongoose.connect;
  let attemptedConnection = false;

  env.MONGODB_URI = undefined;
  mongoose.connect = async () => {
    attemptedConnection = true;
  };

  try {
    await assert.rejects(
      connectDB(),
      /MONGODB_URI is required to connect to MongoDB/
    );
    assert.equal(attemptedConnection, false);
  } finally {
    env.MONGODB_URI = originalUri;
    mongoose.connect = originalConnect;
  }
});
