import { SiteShell } from "@/components/site-shell"

export default function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <div className="flex min-h-svh flex-col">
      <SiteShell>{children}</SiteShell>
    </div>
  )
}
