import { Footer, PublicHeader, card } from '../components/ui'

const pages = {
  privacy: {
    title: 'Privacy Policy',
    updated: '9 décembre 2026',
    sections: [
      ['Données collectées', 'Pseudo, adresse email, mot de passe (stocké haché et salé, jamais en clair), avatar si vous en ajoutez un, parties jouées, messages du chat et liste d’amis.'],
      ['Utilisation', 'Ces données servent uniquement à faire fonctionner le club : connexion, profil, classement ELO, historique des parties, amis et discussions. Aucune publicité, aucune revente.'],
      ['Visibilité', 'Votre pseudo, avatar, classement et historique sont visibles par les autres membres. Votre email et vos messages privés ne le sont pas.'],
      ['Conservation', 'Les données sont conservées tant que votre compte existe. À la suppression du compte, elles sont effacées sous 30 jours ; les parties restent anonymisées pour ne pas fausser le classement des adversaires.'],
      ['Sécurité', 'Toutes les connexions passent par HTTPS. Les secrets du serveur ne sont jamais exposés au navigateur.'],
      ['Vos droits', 'Vous pouvez consulter, corriger, exporter ou supprimer vos données depuis votre profil, ou en écrivant à l’équipe du projet.'],
      ['Cookies', 'Un seul cookie technique maintient votre session. Aucun traceur tiers.'],
    ],
  },
  terms: {
    title: 'Terms of Service',
    updated: '9 décembre 2026',
    sections: [
      ['Objet', '64 est un club d’échecs en ligne gratuit, créé dans le cadre du cursus 42. En créant un compte, vous acceptez ces conditions.'],
      ['Compte', 'Un compte par personne. Vous êtes responsable de la confidentialité de votre mot de passe. Le pseudo ne doit pas usurper l’identité d’autrui ni être offensant.'],
      ['Fair-play', 'Aucune assistance extérieure (moteur, autre joueur, base de données) pendant une partie contre un joueur. Les parties contre l’IA sont libres.'],
      ['Comportement', 'Respectez les autres joueurs dans le chat. Insultes, harcèlement et spam entraînent un blocage ou la suppression du compte.'],
      ['Disponibilité', 'Le service est fourni tel quel, sans garantie de disponibilité. Une partie interrompue par une panne peut être annulée.'],
      ['Résiliation', 'Vous pouvez supprimer votre compte à tout moment. L’équipe peut suspendre un compte qui ne respecte pas ces conditions.'],
    ],
  },
}

export default function Legal({ page }: { page: keyof typeof pages }) {
  const p = pages[page]
  return (
    <div className="flex min-h-dvh flex-col">
      <PublicHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-16 sm:px-8">
        <h1 className="text-5xl font-bold tracking-tight">{p.title}</h1>
        <p className="mt-3 text-sm text-lilac-muted">Dernière mise à jour : {p.updated}</p>
        <div className={`${card} mt-10 grid gap-8 p-8 sm:p-10`}>
          {p.sections.map(([h, t]) => (
            <section key={h}>
              <h2 className="text-xl font-bold">{h}</h2>
              <p className="mt-2 leading-relaxed text-lilac-muted">{t}</p>
            </section>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  )
}
