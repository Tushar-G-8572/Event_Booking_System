module.exports = {
  testEnvironment: "jsdom",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.js"],
  testTimeout: 15000,
  transform: {
    "^.+\\.(js|jsx|mjs)$": "babel-jest",
  },
  moduleNameMapper: {
    "\\.(css|less|scss)$": "<rootDir>/src/test/styleMock.js",
  },
  transformIgnorePatterns: [
    "/node_modules/(?!(react-router|@remix-run/route-pattern|cookie-es)/)",
  ],
};
