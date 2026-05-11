import "./globals.css";

export const metadata = {
  title: "Personalized Learning Engine",
  description: "Generate week-by-week study plans tailored to real-time job requirements.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
