import { FullConfig } from '@playwright/test';

async function globalSetup(config: FullConfig) {
  console.log('\n=== Global Setup ===');
  console.log('Note: Demo accounts must be seeded manually at /admin/demo-seed before running tests');
  console.log('Or set environment variable SKIP_DEMO_TESTS=true to skip demo-dependent tests\n');
}

export default globalSetup;
