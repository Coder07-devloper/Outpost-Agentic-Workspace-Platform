
import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import AppShell from "@/components/AppShell";
import { ClerkProvider } from "@clerk/nextjs";
import { ui } from "@clerk/ui";
import { dark } from "@clerk/ui/themes";
import { UpgradeDialogProvider } from "@/components/UpgradeDialog";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Outpost: Agentic Workspace",
  description: "An AI agent that draws and writes alongside you and your team, live",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  interactiveWidget: "resizes-content",
};

export default function RootLayout({
  children,
}: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${bricolage.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <ClerkProvider
          ui={ui}
          appearance={{
            theme: dark,
            variables: {
              colorPrimary: "oklch(0.74 0.16 55)",
            },
          }}
        >
          <TooltipProvider>

            <UpgradeDialogProvider>
                <AppShell>{children}</AppShell>
            </UpgradeDialogProvider>
          
          </TooltipProvider>

          <Toaster richColors />
        </ClerkProvider>
      </body>
    </html>
  );
}
