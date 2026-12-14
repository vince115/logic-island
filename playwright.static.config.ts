import { defineConfig } from '@playwright/test';
import base from './playwright.config';

/** INFRA-CF-01: the same suite against a static site that is already served (docs/planning/INFRA_CF_01.md). It starts no server. */
const baseURL = process.env.E2E_BASE_URL;
if (!baseURL) throw new Error('E2E_BASE_URL is the address of the served site');
export default defineConfig({ ...base, webServer: undefined, use: { ...base.use, baseURL } });
