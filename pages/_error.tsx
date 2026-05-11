import NextError from "next/error"

export default function ErrorPage({ statusCode }: { statusCode?: number }) {
  return <NextError statusCode={statusCode ?? 500} />
}
