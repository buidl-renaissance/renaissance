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

export interface RegistryBlockMember {
  slug: string;
  name: string;
  websiteUrl: string;
  logoUrl: string | null;
}

export interface RegistryBlock {
  slug: string;
  name: string;
  members: RegistryBlockMember[];
}

export const RUSSELL_INDUSTRIAL_CENTER_SLUG = 'russell-industrial-center';

const REGISTRY_URL =
  process.env.EXPO_PUBLIC_REGISTRY_URL || 'https://registry.builddetroit.xyz';

const BLOCK_MEMBER_COLOR = '#2A2A2A';
const BLOCK_MEMBER_ICON = '🏢';

export async function fetchRegistryCatalog(): Promise<CatalogSection[]> {
  const response = await fetch(`${REGISTRY_URL}/api/registry/catalog`);
  if (!response.ok) {
    throw new Error(`Registry catalog failed: ${response.status}`);
  }
  const data = await response.json();
  return Array.isArray(data.sections) ? data.sections : [];
}

export async function fetchRegistryBlock(slug: string): Promise<RegistryBlock> {
  const response = await fetch(
    `${REGISTRY_URL}/api/registry/blocks/${encodeURIComponent(slug)}`,
  );
  if (!response.ok) {
    throw new Error(`Registry block failed: ${response.status}`);
  }
  const data = await response.json();
  return parseRegistryBlock(data?.block, slug);
}

export function registryBlockToCatalogSection(
  block: RegistryBlock,
): CatalogSection | null {
  if (!block.members.length) return null;

  return {
    id: block.slug,
    title: block.name,
    data: block.members.map((member) => ({
      id: `${block.slug}:${member.slug}`,
      slug: member.slug,
      name: member.name,
      description: '',
      url: member.websiteUrl,
      icon: BLOCK_MEMBER_ICON,
      iconUrl: member.logoUrl,
      color: BLOCK_MEMBER_COLOR,
      category: 'other',
      integrationLevel: 'website',
      featured: false,
    })),
  };
}

function parseRegistryBlock(block: unknown, slug: string): RegistryBlock {
  if (!block || typeof block !== 'object') {
    throw new Error('Registry block response was invalid');
  }

  const record = block as Record<string, unknown>;
  const name = typeof record.name === 'string' ? record.name.trim() : '';
  const blockSlug = typeof record.slug === 'string' ? record.slug.trim() : slug;
  if (!name || !Array.isArray(record.members)) {
    throw new Error('Registry block response was invalid');
  }

  return {
    slug: blockSlug,
    name,
    members: record.members.flatMap(parseRegistryBlockMember),
  };
}

function parseRegistryBlockMember(member: unknown): RegistryBlockMember[] {
  if (!member || typeof member !== 'object') return [];

  const record = member as Record<string, unknown>;
  const name = typeof record.name === 'string' ? record.name.trim() : '';
  const websiteUrl =
    typeof record.websiteUrl === 'string' ? record.websiteUrl.trim() : '';
  if (!name || !websiteUrl) return [];

  const slug =
    typeof record.slug === 'string' && record.slug.trim()
      ? record.slug.trim()
      : name;
  const logoUrl =
    typeof record.logoUrl === 'string' && record.logoUrl.trim()
      ? record.logoUrl.trim()
      : null;

  return [{ slug, name, websiteUrl, logoUrl }];
}
