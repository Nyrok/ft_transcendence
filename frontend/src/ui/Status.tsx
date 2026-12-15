export function Status({ error, done }: { error?: string; done?: string }) {
  if (error)
    return (
      <p role="alert" className="text-danger">
        {error}
      </p>
    )
  return done ? (
    <p role="status" className="text-ok">
      {done}
    </p>
  ) : null
}
