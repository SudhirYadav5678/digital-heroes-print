import type { Metadata, Viewport } from "next";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/space-grotesk";
import "@/style.css";
import "@/design.css";
import "@/mobile.css";
import "@/theme.css";
import { getPublicBootstrap } from "@/lib/catalog";
import { AppProvider } from "@/providers/app-provider";
import { SiteShell } from "@/components/site-shell";
import { ThemeProvider } from "@/providers/theme-provider";
import { themeInitializationScript } from "@/lib/theme";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: {
    default: "Digital Heroes — Your ideas, beautifully printed",
    template: "%s · Digital Heroes",
  },
  description:
    "Custom labels, race bibs, number boards, stamps, trophies and precision-cut signage. Design your print, review your proof and make it real.",
  applicationName: "Digital Heroes",
  icons: { icon: "/icon.svg" },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#152b49",
};
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const initial = await getPublicBootstrap();
  // The head script sets the theme before hydration; extensions may add body attributes.
  // Tolerance stays on those root elements; page contents retain hydration checks.
  return (
    <html lang="en-GB" suppressHydrationWarning>
      <head>
        <script
          id="dh-theme-init"
          dangerouslySetInnerHTML={{ __html: themeInitializationScript }}
        />
      </head>
      <body suppressHydrationWarning>
        <ThemeProvider>
          <AppProvider initial={initial}>
            <SiteShell>{children}</SiteShell>
          </AppProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
