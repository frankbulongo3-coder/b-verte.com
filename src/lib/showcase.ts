/**
 * Showcase demo data for the BVERTE social experience (communities,
 * VERTER courses, alerts, conversations, notifications, projects/events).
 * This is interactive-prototype content: names are fictional/demo and the
 * state lives in the browser. Real posts/profiles come from Supabase.
 */

export interface Community {
  id: string;
  name: string;
  handle: string;
  description: string;
  members: string;
  category: string;
  cover: string;
  verified: boolean;
  about: string;
}

export const communities: Community[] = [
  { id: 'climat-afrique', name: 'Action Climat Afrique', handle: '@ActionClimatAfrique', description: 'Ensemble pour la protection de notre planète.', members: '12.5k', category: 'Climat', cover: '/demo/reforestation.jpg', verified: true, about: 'Une communauté engagée pour lutter contre le changement climatique : reboisement, sensibilisation et actions de terrain dans toute l’Afrique.' },
  { id: 'energie-rdc', name: 'Énergie Solaire RDC', handle: '@EnergieSolaireRDC', description: 'Accélérer la transition énergétique en RDC.', members: '8.7k', category: 'Énergie', cover: '/demo/solar-panels.jpg', verified: true, about: 'Partage de projets solaires, de microréseaux villageois et de formations techniques pour électrifier les communautés rurales.' },
  { id: 'sante-tous', name: 'Santé pour Tous', handle: '@SantePourTous', description: 'Eau propre, air pur, communautés en bonne santé.', members: '15.3k', category: 'Santé', cover: '/demo/clean-water.jpg', verified: true, about: 'Sensibilisation à la santé environnementale : eau potable, assainissement et prévention des maladies liées à l’environnement.' },
  { id: 'agriculture', name: 'Agriculture Durable', handle: '@AgriDurable', description: 'Cultiver mieux, nourrir durablement.', members: '7.1k', category: 'Agriculture', cover: '/demo/tree-nursery.jpg', verified: false, about: 'Agroécologie, semences locales et techniques résilientes face au climat pour les agriculteurs de la région.' },
  { id: 'jeunesse-verte', name: 'Jeunesse Verte', handle: '@JeunesseVerte', description: 'Les jeunes au cœur de l’action verte.', members: '10.8k', category: 'Climat', cover: '/demo/salongo.jpg', verified: false, about: 'Le réseau des jeunes bénévoles : salongo, clubs environnement et campagnes de sensibilisation en milieu scolaire.' },
  { id: 'innovation', name: 'Innovation Énergétique', handle: '@InnovationVerte', description: 'Technologies vertes et entrepreneuriat durable.', members: '6.2k', category: 'Innovation', cover: '/demo/river-cleanup.jpg', verified: false, about: 'Startups et innovateurs : applications citoyennes, énergie propre et solutions numériques pour l’environnement.' },
  { id: 'biodiversite', name: 'Protection de la Biodiversité', handle: '@BiodiversiteRDC', description: 'Protéger les forêts et la faune du Bassin du Congo.', members: '4.9k', category: 'Environnement', cover: '/demo/reforestation.jpg', verified: true, about: 'Observation, protection des habitats et plaidoyer pour les forêts du Bassin du Congo.' },
  { id: 'green-entrepreneurs', name: 'Green Entrepreneurs Africa', handle: '@GreenEntrepreneurs', description: 'Entreprendre pour une Afrique durable.', members: '5.4k', category: 'Innovation', cover: '/demo/solar-panels.jpg', verified: false, about: 'Entrepreneurs verts : recyclage, énergie renouvelable et modèles économiques durables.' },
];

export interface Course {
  id: string;
  title: string;
  instructor: string;
  category: string;
  duration: string;
  level: string;
  image: string;
  rating: string;
  progress: number;
}

export const courses: Course[] = [
  { id: 'c1', title: 'Changement climatique : les bases', instructor: 'Dr Amina L.', category: 'Climat', duration: '12 min', level: 'Débutant', image: '/demo/reforestation.jpg', rating: '4.8', progress: 70 },
  { id: 'c2', title: 'Énergie solaire : les bases', instructor: 'Ing. Patrick M.', category: 'Énergie', duration: '15 min', level: 'Débutant', image: '/demo/solar-panels.jpg', rating: '4.9', progress: 35 },
  { id: 'c3', title: 'Santé environnementale', instructor: 'Dr Grâce N.', category: 'Santé', duration: '10 min', level: 'Facile', image: '/demo/clean-water.jpg', rating: '4.7', progress: 0 },
  { id: 'c4', title: 'Protéger nos forêts', instructor: 'Chérubin NT.', category: 'Environnement', duration: '18 min', level: 'Intermédiaire', image: '/demo/tree-nursery.jpg', rating: '4.8', progress: 0 },
  { id: 'c5', title: 'Agriculture durable & climat', instructor: 'Aline M.', category: 'Agriculture', duration: '14 min', level: 'Facile', image: '/demo/salongo.jpg', rating: '4.6', progress: 100 },
  { id: 'c6', title: 'Entrepreneuriat vert', instructor: 'Équipe BVERTE', category: 'Innovation', duration: '11 min', level: 'Débutant', image: '/demo/river-cleanup.jpg', rating: '4.7', progress: 0 },
];

export const courseCategories = ['Tout', 'Climat', 'Énergie', 'Santé', 'Environnement', 'Agriculture', 'Innovation'];

export interface AlertItem {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: 'Haute' | 'Moyenne' | 'Info';
  verified: boolean;
  source: string;
  location: string;
  time: string;
  action: string;
  created_at?: string;
  created_by?: string | null;
}

export const alerts: AlertItem[] = [
  { id: 'a1', title: 'Alerte inondation', description: 'Risque d’inondation le long de la rivière cette fin de semaine suite aux fortes pluies annoncées.', category: 'Climat', priority: 'Haute', verified: true, source: 'Météo RDC, bulletin officiel', location: 'Beni, Nord Kivu', time: 'il y a 1 h', action: 'Évitez les abords de la rivière et suivez les consignes locales.' },
  { id: 'a2', title: 'Campagne de vaccination', description: 'Campagne de vaccination lancée cette semaine dans les centres de santé de la ville.', category: 'Santé', priority: 'Moyenne', verified: true, source: 'Ministère de la Santé', location: 'Bukavu, Sud Kivu', time: 'il y a 3 h', action: 'Présentez vous au centre de santé le plus proche avec votre carnet.' },
  { id: 'a3', title: 'Avis qualité de l’eau', description: 'Des habitants signalent une eau trouble après les pluies. Une analyse est en cours.', category: 'Santé', priority: 'Moyenne', verified: false, source: 'Signalement communautaire (à vérifier)', location: 'Quartier Nyawera', time: 'il y a 5 h', action: 'Faites bouillir l’eau avant consommation en attendant les résultats officiels.' },
  { id: 'a4', title: 'Coupure de courant prévue', description: 'Travaux sur le réseau : coupure programmée demain de 9h à 14h dans plusieurs quartiers.', category: 'Énergie', priority: 'Info', verified: true, source: 'Société d’électricité, communiqué', location: 'Goma', time: 'hier', action: 'Chargez vos appareils et privilégiez l’énergie solaire/groupe pour l’essentiel.' },
  { id: 'a5', title: 'Conseil vert du jour', description: 'Réduisez votre consommation d’eau : réparez les fuites et réutilisez l’eau de rinçage pour les plantes.', category: 'Environnement', priority: 'Info', verified: true, source: 'Équipe BVERTE', location: 'Partout', time: 'hier', action: 'Petit geste quotidien, grand impact collectif.' },
  { id: 'a6', title: 'Signalement de déboisement', description: 'Des coupes d’arbres signalées en lisière de forêt. Vérification communautaire en cours.', category: 'Environnement', priority: 'Haute', verified: false, source: 'Signalement communautaire (à vérifier)', location: 'Lisière, Bassin du Congo', time: 'il y a 2 j', action: 'Ne vous y rendez pas seul ; transmettez toute information à la communauté.' },
];

export interface Conversation {
  id: string;
  name: string;
  role: string;
  lastMessage: string;
  time: string;
  unread: number;
  online: boolean;
  lastSeen: string;
  messages: { from: 'me' | 'them'; text: string; time: string }[];
}

export const conversations: Conversation[] = [
  { id: 'conv-marie', name: 'Marie Ndala', role: 'Bénévole salongo', lastMessage: 'Merci pour cette info !', time: '2 min', unread: 1, online: true, lastSeen: 'à l’instant', messages: [
    { from: 'them', text: 'Bonjour ! Tu viens au salongo de samedi ?', time: '09:12' },
    { from: 'me', text: 'Oui, j’apporte les gants et les sacs.', time: '09:20' },
    { from: 'them', text: 'Parfait, merci pour cette info !', time: '09:24' },
  ]},
  { id: 'conv-climat', name: 'Climate RDC', role: 'Organisation', lastMessage: 'Nouvelles initiatives cette semaine', time: '15 min', unread: 0, online: false, lastSeen: 'il y a 15 min', messages: [
    { from: 'them', text: 'Bonjour, voici les nouvelles initiatives de la semaine dans la région.', time: '08:40' },
    { from: 'me', text: 'Merci, je partage dans la communauté.', time: '08:52' },
  ]},
  { id: 'conv-mushi', name: 'Dr Mushi', role: 'Santé publique', lastMessage: 'Très bien, continuons ainsi', time: '1 h', unread: 0, online: true, lastSeen: 'à l’instant', messages: [
    { from: 'them', text: 'La campagne d’assainissement avance bien dans les écoles.', time: 'Hier' },
    { from: 'me', text: 'Super, on continue samedi.', time: 'Hier' },
    { from: 'them', text: 'Très bien, continuons ainsi.', time: 'Hier' },
  ]},
  { id: 'conv-jeunesse', name: 'Jeunesse Verte', role: 'Communauté', lastMessage: 'Rejoignez notre événement !', time: '2 h', unread: 3, online: false, lastSeen: 'il y a 2 h', messages: [
    { from: 'them', text: 'Rejoignez notre événement de plantation de cette fin de semaine !', time: '07:30' },
  ]},
  { id: 'conv-energie', name: 'Énergie Durable', role: 'Projet solaire', lastMessage: 'Super projet !', time: '3 h', unread: 0, online: false, lastSeen: 'hier à 18:02', messages: [
    { from: 'them', text: 'Le microréseau solaire est installé, merci à tous !', time: 'Hier' },
    { from: 'me', text: 'Super projet !', time: 'Hier' },
  ]},
  { id: 'conv-club-beni', name: 'Club RFI Beni', role: 'Partenaire', lastMessage: 'Rendez vous samedi 7h au rond point', time: 'hier', unread: 0, online: true, lastSeen: 'à l’instant', messages: [
    { from: 'them', text: 'Rendez vous samedi 7h au rond point pour le salongo spécial.', time: 'Hier' },
  ]},
];

export interface NotifItem {
  id: string;
  type: 'like' | 'follow' | 'comment' | 'mention' | 'message' | 'community' | 'course' | 'alert';
  text: string;
  time: string;
  group: "Aujourd'hui" | 'Hier';
  unread: boolean;
}

export const notifications: NotifItem[] = [
  { id: 'n1', type: 'alert', text: 'Alerte vérifiée : risque d’inondation à Beni cette fin de semaine.', time: 'il y a 1 h', group: "Aujourd'hui", unread: true },
  { id: 'n2', type: 'like', text: 'Marie Ndala et 24 autres personnes ont aimé votre publication.', time: 'il y a 2 h', group: "Aujourd'hui", unread: true },
  { id: 'n3', type: 'follow', text: 'Jeunesse Verte a commencé à vous suivre.', time: 'il y a 4 h', group: "Aujourd'hui", unread: true },
  { id: 'n4', type: 'comment', text: 'Dr Mushi a commenté : « Très belle initiative ! »', time: 'il y a 6 h', group: "Aujourd'hui", unread: false },
  { id: 'n5', type: 'community', text: 'Action Climat Afrique vous invite à rejoindre la communauté.', time: 'hier', group: 'Hier', unread: false },
  { id: 'n6', type: 'course', text: 'Nouvelle formation VERTER : « Énergie solaire : les bases ».', time: 'hier', group: 'Hier', unread: false },
  { id: 'n7', type: 'mention', text: 'Club RFI Bukavu vous a mentionné dans une publication.', time: 'hier', group: 'Hier', unread: false },
  { id: 'n8', type: 'message', text: 'Vous avez un nouveau message de Climate RDC.', time: 'hier', group: 'Hier', unread: false },
];

export interface Project {
  id: string;
  title: string;
  org: string;
  location: string;
  description: string;
  image: string;
  progress: number;
  participants: string;
  category: string;
}

export const projects: Project[] = [
  { id: 'p1', title: 'Microréseau solaire de Bukavu', org: 'Énergie Solaire RDC', location: 'Bukavu, Sud Kivu', description: 'Alimenter 300 foyers en électricité propre grâce à un réseau solaire communautaire.', image: '/demo/solar-panels.jpg', progress: 72, participants: '412', category: 'Énergie' },
  { id: 'p2', title: '1 000 arbres pour Beni', org: 'Club RFI Beni', location: 'Beni, Nord Kivu', description: 'Reboiser les collines et les abords des rivières avec les jeunes de la ville.', image: '/demo/reforestation.jpg', progress: 45, participants: '860', category: 'Climat' },
  { id: 'p3', title: 'Eau potable pour tous', org: 'Santé pour Tous', location: 'Uvira, Sud Kivu', description: 'Installer des points d’eau propre et sensibiliser à l’hygiène dans 8 quartiers.', image: '/demo/clean-water.jpg', progress: 58, participants: '640', category: 'Santé' },
  { id: 'p4', title: 'Salongo numérique', org: 'Innovation Énergétique', location: 'Kinshasa', description: 'Une application pour signaler les dépôts sauvages et organiser les nettoyages.', image: '/demo/river-cleanup.jpg', progress: 30, participants: '275', category: 'Innovation' },
];

export interface EventItem {
  id: string;
  title: string;
  date: string;
  location: string;
  image: string;
  participants: string;
  category: string;
}

export const events: EventItem[] = [
  { id: 'e1', title: 'Grand salongo de Beni', date: 'Sam. 9h00', location: 'Rond point, Beni', image: '/demo/salongo.jpg', participants: '128', category: 'Climat' },
  { id: 'e2', title: 'Plantation communautaire', date: 'Dim. 8h00', location: 'Collines de Bukavu', image: '/demo/tree-nursery.jpg', participants: '94', category: 'Climat' },
  { id: 'e3', title: 'Forum énergie propre', date: 'Ven. 14h00', location: 'En ligne', image: '/demo/solar-panels.jpg', participants: '320', category: 'Énergie' },
  { id: 'e4', title: 'Campagne eau potable', date: 'Lun. 10h00', location: 'Uvira', image: '/demo/clean-water.jpg', participants: '76', category: 'Santé' },
];
