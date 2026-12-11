import "./globals.css";

export const metadata = {
  title: "Webpage Summarizer",
  description: "Get a short summary of a public webpage.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
