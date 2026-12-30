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
};

export const demoPosts: Post[] = [
  {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
    author_id: '11111111-1111-4111-8111-111111111111',
    body: 'Salongo du samedi : autorités, partenaires et citoyens unis pour une ville propre à Beni. Merci à toutes et à tous pour la mobilisation ! #ClubRFIBeni #RDC',
    media_path: '/demo/salongo.jpg',
    category: 'Vert',
    created_at: daysAgo(2),
    author: demoProfiles['11111111-1111-4111-8111-111111111111'],
    like_count: 24,
    liked_by_me: false,
  },
  {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2',
    author_id: '22222222-2222-4222-8222-222222222222',
    body: "Sensibiliser les jeunes enfants sur la protection de l'environnement tout en leur offrant un kit pour la rentrée scolaire. Notre action du jour à Bukavu.",
    media_path: '/demo/reforestation.jpg',
    category: 'Vert',
    created_at: daysAgo(5),
    author: demoProfiles['22222222-2222-4222-8222-222222222222'],
    like_count: 18,
    liked_by_me: false,
  },
  {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3',
    author_id: '33333333-3333-4333-8333-333333333333',
    body: 'On ne résout pas une fuite en essuyant le sol. Réduire la production de plastique à la source est indispensable. 🌱',
    media_path: '/demo/plastic-awareness.jpg',
    category: 'Vert',
    created_at: daysAgo(9),
    author: demoProfiles['33333333-3333-4333-8333-333333333333'],
    like_count: 41,
    liked_by_me: false,
  },
  {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4',
    author_id: '44444444-4444-4444-8444-444444444444',
    body: "Retour en images : lancement de la communauté des Mégaphones de la Nature, de la Mairie de Beni jusqu'au Petit Marché Mabakanga. Assainissement couplé à une sensibilisation.",
    media_path: '/demo/salongo.jpg',
    category: 'Vert',
    created_at: daysAgo(14),
    author: demoProfiles['44444444-4444-4444-8444-444444444444'],
    like_count: 12,
    liked_by_me: false,
  },
  {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa5',
    author_id: '11111111-1111-4111-8111-111111111111',
    body: "🌍 Protéger la nature à Beni, c'est protéger nos vies ! #ClubRFIBeni #RDC",
    media_path: null,
    category: 'Vert',
    created_at: daysAgo(21),
    author: demoProfiles['11111111-1111-4111-8111-111111111111'],
    like_count: 9,
    liked_by_me: false,
  },
];
