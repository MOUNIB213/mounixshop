
import { DemoProvider } from "./demo";
import { GoodKeyProvider } from "./goodkey";
import type { ProviderAdapter } from "./types";

/**
 * Provider registry — add future suppliers here (one import + one entry).
 * The first configured provider serves the catalog; demo is the fallback
 * so the storefront always renders.
 */
const providers: ProviderAdapter[] = [new GoodKeyProvider(), new DemoProvider()];
export function activeProvider(): ProviderAdapter {
  return providers.find((p) => p.isConfigured()) ?? providers[providers.length - 1];
}
export function providerById(id: string): ProviderAdapter | undefined {
  return providers.find((p) => p.id === id);
}
export function allProviders(): { id: string; name: string; configured: boolean }[] {
  return providers.map((p) => ({ id: p.id, name: p.name, configured: p.isConfigured() }));
}
