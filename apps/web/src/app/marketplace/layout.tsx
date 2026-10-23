import type { ReactNode } from "react";

export default function MarketplaceLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="marketplace-shell">
      <main className="marketplace-main pb-24 md:pb-8">{children}</main>
    </div>
  );
}
