import "./globals.css";

export const metadata = {
  title: "Julia — Le rouge à fleur de peau",
  description: "Julia, un nouvel extrait de parfum. Une présence lumineuse, une signature qui s’attarde. Sortie dans deux mois.",
};

export default function RootLayout({ children }) {
  return <html lang="fr"><body>{children}</body></html>;
}