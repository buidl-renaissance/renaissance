export type RegistryCategory =
  | 'events'
  | 'community'
  | 'arts'
  | 'music'
  | 'games'
  | 'food'
  | 'fitness'
  | 'tools'
  | 'other';

export type IntegrationLevel = 'website' | 'claimed' | 'connected';

export interface CatalogApp {
  id: string;
  slug: string;
  name: string;
  description: string;
  url: string;
  icon: string;
  iconUrl: string | null;
  color: string;
  category: RegistryCategory;
  integrationLevel: IntegrationLevel;
  featured: boolean;
}

export interface CatalogSection {
  id: string;
  title: string;
  data: CatalogApp[];
}

const REGISTRY_URL =
  process.env.EXPO_PUBLIC_REGISTRY_URL || 'https://registry.builddetroit.xyz';

export async function fetchRegistryCatalog(): Promise<CatalogSection[]> {
  const response = await fetch(`${REGISTRY_URL}/api/registry/catalog`);
  if (!response.ok) {
    throw new Error(`Registry catalog failed: ${response.status}`);
  }
  const data = await response.json();
  return Array.isArray(data.sections) ? data.sections : [];
}
