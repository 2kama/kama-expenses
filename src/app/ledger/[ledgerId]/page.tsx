import { LedgerScreen } from "./ledger-screen";

export default async function LedgerPage({
  params,
}: {
  params: Promise<{ ledgerId: string }>;
}) {
  const { ledgerId } = await params;

  return <LedgerScreen ledgerId={ledgerId} />;
}
