import { Link } from "react-router-dom";
import { Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#EFF5FF] flex items-center justify-center p-8">
      <div className="border-2 p-10 text-center max-w-sm w-full">
        <div className="w-16 h-16 bg-[#024BAB] border-2 border-black flex items-center justify-center mx-auto mb-4">
          <span className="text-white font-display font-bold text-2xl">
            404
          </span>
        </div>
        <h1 className="font-display font-bold text-2xl text-black mb-2">
          Page not found
        </h1>
        <p className="text-sm text-muted-foreground mb-6">
          The page you're looking for doesn't exist.
        </p>
        <Link
          to="/"
          className="border-2 bg-[#024BAB] text-white px-6 py-2.5 text-sm inline-flex items-center gap-2"
        >
          <Home className="w-4 h-4" />
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
}
