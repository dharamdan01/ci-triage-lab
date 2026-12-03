const { DatadogTestOptimizer } = require('datadog-test-optimization');

// Load environment variables from .env file if exists
require('dotenv').config();

const optimizer = new DatadogTestOptimizer({
  apiKey: process.env.DATADOG_API_KEY,
  appName: 'ci-triage-lab',
  testPatterns: ['dist/test/**/*.test.js'], // Matches your existing test pattern
  excludePatterns: ['node_modules/**', 'dist/**'], // Exclude build artifacts and modules
  framework: 'jest', // Specify Jest as the test framework
});

// Configure the test optimizer
optimizer.configureTestRunner();

// Export for use in test setup
module.exports = optimizer;