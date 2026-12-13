export default {
  testEnvironment: "node",
  testMatch: ["**/src/tests/**/*.tests.js"],
  setupFilesAfterEnv: ["<rootDir>/src/tests/setup.js"],
  transform: {},
  clearMocks: true,
  testTimeout: 120000,
  coveragePathIgnorePatterns: ["/node_modules/", "/src/tests/"],
};