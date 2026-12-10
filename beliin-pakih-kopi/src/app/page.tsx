import Header from "@/components/Header";
import TipForm from "@/components/TipForm";
import OwnerPanel from "@/components/OwnerPanel";
import GuestbookList from "@/components/GuestbookList";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#FFFDF5] text-black">
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-8 sm:px-6 sm:py-12">
        <Header />
        <TipForm />
        <OwnerPanel />
        <GuestbookList />
        <footer className="border-t-[3px] border-black pt-5 text-center font-mono text-xs font-bold uppercase tracking-wide text-black">
          Berjalan di jaringan Ethereum Sepolia Testnet (Chain ID 11155111).
        </footer>
      </main>
    </div>
  );
}
