import { sendMail } from './send.ts'

const signature = '\n\nSi vous n’êtes pas à l’origine de cette demande, répondez à ce message.\n\nGotham Check'

export const confirmDataExport = (to: string, pseudo: string, format: string) =>
  sendMail({
    to,
    subject: 'Vos données ont été exportées',
    text: `Bonjour ${pseudo},\n\nUn export de vos données personnelles au format ${format.toUpperCase()} vient d’être téléchargé depuis votre compte.${signature}`,
  })

export const confirmAccountDeletion = (to: string, pseudo: string) =>
  sendMail({
    to,
    subject: 'Votre compte a été supprimé',
    text: `Bonjour ${pseudo},\n\nVotre compte Gotham Check a été supprimé. Votre profil, vos messages et votre liste d’amis sont effacés. Vos parties classées restent visibles de vos adversaires sous un nom anonyme.${signature}`,
  })
