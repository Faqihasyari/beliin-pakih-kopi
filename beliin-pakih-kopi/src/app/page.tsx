import Header from "@/components/Header";
import TipForm from "@/components/TipForm";
import OwnerPanel from "@/components/OwnerPanel";
import GuestbookList from "@/components/GuestbookList";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#FAF7F2]">
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-7 px-4 py-8 sm:px-6 sm:py-12">
        <Header />
        <TipForm />
        <OwnerPanel />
        <GuestbookList />
        <footer className="border-t border-amber-200/80 pt-5 text-center text-xs text-stone-600">
          Berjalan di jaringan Ethereum Sepolia Testnet (Chain ID 11155111).
        </footer>
      </main>
    </div>
  );
}
