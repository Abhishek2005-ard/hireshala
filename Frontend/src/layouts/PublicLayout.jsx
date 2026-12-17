import Navbar from "../components/layout/Navbar/Navbar";
import Footer from "../components/layout/Footer/Footer";
import SuspenseOutlet from "../components/Common_ui/SuspenseOutlet";

export default function PublicLayout() {
  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />

      <main className="grow pt-0 bg-[#F5F9FD]">
        <SuspenseOutlet className="flex min-h-[60vh] w-full items-center justify-center" />
      </main>

      <Footer />
    </div>
  );
}