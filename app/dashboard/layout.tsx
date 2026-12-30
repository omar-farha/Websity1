import ThemeRegistry from "./ThemeRegistry";

export const metadata = {
  title: { absolute: "Dashboard — Websity" },
  robots: { index: false },
};

export default function DashboardRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ThemeRegistry>{children}</ThemeRegistry>;
}
