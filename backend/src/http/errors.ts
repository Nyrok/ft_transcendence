export class HttpError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

const error = (status: number) => (message: string) => new HttpError(status, message)

export const badRequest = error(400)
export const unauthorized = () => new HttpError(401, 'Connexion requise')
export const forbidden = error(403)
export const notFound = error(404)
export const conflict = error(409)
export const unsupportedMedia = error(415)
