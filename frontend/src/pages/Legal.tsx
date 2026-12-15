import AppShell from '../components/AppShell'
import { PageTitle } from '../components/ui'

// Both pages are required by the subject and checked at evaluation. Keep them true to what the site does.
const pages = {
  privacy: {
    title: 'Privacy Policy',
    updated: '15 décembre 2026',
    sections: [
      ['Données enregistrées', 'Votre pseudo, votre adresse email, votre mot de passe sous forme hachée et salée (jamais en clair), votre photo de profil si vous en envoyez une, vos parties classées avec leurs coups, votre liste d’amis et vos inscriptions aux tournois.'],
      ['Ce qui n’est pas enregistré', 'Les parties contre GothamChess se jouent dans votre navigateur et ne sont pas envoyées au serveur. Les messages du chat d’une partie sont effacés quand elle se termine. Un invité sans compte ne laisse aucune donnée.'],
      ['Utilisation', 'Ces données servent à faire fonctionner le site : connexion, profil, classement ELO, historique des parties, amis et tournois. Elles ne sont ni vendues ni transmises à des tiers, et le site n’affiche pas de publicité.'],
      ['Ce que voient les autres joueurs', 'Votre pseudo, votre photo, votre ELO et votre statut en ligne sont visibles par les joueurs connectés. Votre adresse email n’est visible que par vous.'],
      ['Cookies', 'Le site dépose un seul cookie, qui maintient votre session pendant sept jours. Il n’est lisible que par le serveur et aucun traceur tiers n’est utilisé.'],
      ['Sécurité', 'Les échanges avec le serveur passent par HTTPS. Changer de mot de passe ferme vos sessions ouvertes sur d’autres appareils.'],
      ['Vos droits', 'Vous pouvez modifier votre pseudo, votre email, votre mot de passe et votre photo depuis votre profil. Pour obtenir une copie de vos données ou faire supprimer votre compte, adressez-vous à l’équipe du projet.'],
    ],
  },
  terms: {
    title: 'Terms of Service',
    updated: '15 décembre 2026',
    sections: [
      ['Objet', 'Gotham Check est un site d’échecs en ligne gratuit. En créant un compte, vous acceptez ces conditions.'],
      ['Compte', 'Un compte par personne. Vous êtes responsable de votre mot de passe. Votre pseudo ne doit pas usurper l’identité de quelqu’un d’autre ni être insultant.'],
      ['Fair-play', 'Pendant une partie contre un autre joueur, vous jouez seul : pas de moteur d’échecs, pas d’aide d’une autre personne. Les notes de coups et la barre d’évaluation ne s’affichent qu’une fois la partie terminée pour cette raison.'],
      ['Parties classées et tournois', 'Les parties en ligne et les matchs de tournoi modifient votre ELO. Quitter une partie ne l’arrête pas : votre pendule continue de tourner et vous pouvez revenir. Dans un tournoi, un match nul est rejoué.'],
      ['Comportement', 'Restez correct dans le chat. Les insultes, le harcèlement et le spam peuvent entraîner la suppression du compte.'],
      ['GothamChess', 'L’adversaire GothamChess est une parodie. Ses répliques sont écrites par l’équipe du site et ne sont pas des propos de la personne dont il s’inspire.'],
      ['Disponibilité', 'Le site est fourni tel quel, sans garantie de disponibilité. Une partie interrompue par une panne du serveur est perdue et ne compte pas pour le classement.'],
    ],
  },
}

export default function Legal({ page }: { page: keyof typeof pages }) {
  const p = pages[page]
  return (
    <AppShell>
      <PageTitle title={p.title}>Dernière mise à jour : {p.updated}</PageTitle>
      {p.sections.map(([heading, text]) => (
        <section key={heading} className="border-b border-line py-5">
          <h2 className="font-semibold">{heading}</h2>
          <p className="mt-1.5 leading-relaxed text-mute">{text}</p>
        </section>
      ))}
    </AppShell>
  )
}
