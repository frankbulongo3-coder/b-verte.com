import type { Post, Profile } from './types';

/**
 * Offline demo content used when no Supabase backend is configured
 * (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY absent). Mirrors the seeded
 * demo rows — fictional authors, generated imagery. No real user content.
 */
const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString();

export const demoProfiles: Record<string, Profile> = {
  '11111111-1111-4111-8111-111111111111': {
    id: '11111111-1111-4111-8111-111111111111',
    display_name: 'Club RFI Beni',
    avatar_path: null,
    bio: 'Club RFI Beni — actions environnementales et assainissement à Beni.',
    created_at: daysAgo(180),
  },
  '22222222-2222-4222-8222-222222222222': {
    id: '22222222-2222-4222-8222-222222222222',
    display_name: 'Nicole BAHATI',
    avatar_path: null,
    bio: "Protection de l'environnement et actions communautaires à Bukavu.",
    created_at: daysAgo(150),
  },
  '33333333-3333-4333-8333-333333333333': {
    id: '33333333-3333-4333-8333-333333333333',
    display_name: 'Alain Pro',
    avatar_path: null,
    bio: 'Sensibilisation contre la pollution plastique.',
    created_at: daysAgo(120),
  },
  '44444444-4444-4444-8444-444444444444': {
    id: '44444444-4444-4444-8444-444444444444',
    display_name: 'Kwetu Nature',
    avatar_path: null,
    bio: 'Structure environnementale — Mégaphones de la Nature.',
    created_at: daysAgo(90),
  },
  '55555555-5555-4555-8555-555555555555': {
    id: '55555555-5555-4555-8555-555555555555',
    display_name: 'Club RFI Bukavu',
    avatar_path: null,
    bio: 'Club RFI Bukavu — environnement et engagement jeunesse au Sud-Kivu.',
    created_at: daysAgo(160),
  },
  '66666666-6666-4666-8666-666666666666': {
    id: '66666666-6666-4666-8666-666666666666',
    display_name: 'Aline MUGISHA',
    avatar_path: null,
    bio: 'Reboisement et éducation environnementale, Bukavu.',
    created_at: daysAgo(140),
  },
  "77777777-7777-4777-8777-777777777777": {
    id: "77777777-7777-4777-8777-777777777777",
    display_name: "John",
    avatar_path: null,
    bio: "Membre B-VERTE — Club RFI Beni.",
    created_at: daysAgo(200),
  },
  "88888888-8888-4888-8888-888888888888": {
    id: "88888888-8888-4888-8888-888888888888",
    display_name: "Roland BULAMBO",
    avatar_path: null,
    bio: "Membre B-VERTE.",
    created_at: daysAgo(200),
  },
  "a1111111-1111-4111-8111-111111111111": {
    id: "a1111111-1111-4111-8111-111111111111",
    display_name: "Benoît Kalonji",
    avatar_path: null,
    bio: "Membre B-VERTE.",
    created_at: daysAgo(200),
  },
  "a2222222-2222-4222-8222-222222222222": {
    id: "a2222222-2222-4222-8222-222222222222",
    display_name: "OSCAR NYAKASANE",
    avatar_path: null,
    bio: "Membre B-VERTE.",
    created_at: daysAgo(200),
  },
  "a3333333-3333-4333-8333-333333333333": {
    id: "a3333333-3333-4333-8333-333333333333",
    display_name: "Kikurusi Blair Sadji",
    avatar_path: null,
    bio: "Membre B-VERTE.",
    created_at: daysAgo(200),
  },
  "a4444444-4444-4444-8444-444444444444": {
    id: "a4444444-4444-4444-8444-444444444444",
    display_name: "Kasereka kaniki junior",
    avatar_path: null,
    bio: "Membre B-VERTE.",
    created_at: daysAgo(200),
  },
  "a5555555-5555-4555-8555-555555555555": {
    id: "a5555555-5555-4555-8555-555555555555",
    display_name: "Chérubin NTALE",
    avatar_path: null,
    bio: "Membre B-VERTE.",
    created_at: daysAgo(200),
  },
  "a6666666-6666-4666-8666-666666666666": {
    id: "a6666666-6666-4666-8666-666666666666",
    display_name: "MUSA ABEMA",
    avatar_path: null,
    bio: "Membre B-VERTE.",
    created_at: daysAgo(200),
  },
  "a7777777-7777-4777-8777-777777777777": {
    id: "a7777777-7777-4777-8777-777777777777",
    display_name: "Elonga Buyimbi",
    avatar_path: null,
    bio: "Membre B-VERTE.",
    created_at: daysAgo(200),
  },
};

export const demoPosts: Post[] = [];
