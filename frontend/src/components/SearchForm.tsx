import { Search } from "lucide-react";
import { useState } from "react";

interface Props {
  onSubmit: (query: string) => void;
  loading: boolean;
}

export default function SearchForm({ onSubmit, loading }: Props) {
  const [query, setQuery] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedQuery = query.trim();

    if (!trimmedQuery || loading) return;

    onSubmit(trimmedQuery);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 sm:flex-row">
      <input
        type="text"
        value={query}
        disabled={loading}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Enter query..."
        className="
          flex-1
          rounded-xl
          border
          border-gray-300
          px-4
          py-3
          outline-none
          transition
          focus:border-blue-500
          focus:ring-2
          focus:ring-blue-200
          disabled:cursor-not-allowed
          disabled:bg-gray-100
        "
      />

      <button
        type="submit"
        disabled={loading || !query.trim()}
        className="
          flex
          items-center
          justify-center
          gap-2
          rounded-xl
          bg-blue-600
          px-6
          py-3
          font-medium
          text-white
          transition
          hover:bg-blue-700
          disabled:cursor-not-allowed
          disabled:bg-gray-400
        "
      >
        <Search size={18} />

        {loading ? "Classifying..." : "Classify"}
      </button>
    </form>
  );
}

