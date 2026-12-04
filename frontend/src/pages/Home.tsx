import { useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";

import SearchForm from "../components/SearchForm";
import ResultCard from "../components/ResultCard";

import { classifyQuery } from "../services/classification.service";

import type { ClassificationResponse } from "../types/classification";

export default function Home() {
  const [result, setResult] = useState<ClassificationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [useScraping, setUseScraping] = useState(true);

  const handleSearch = async (query: string) => {
    // Clear old result immediately
    setResult(null);

    try {
      setLoading(true);

      const data = await classifyQuery(query, useScraping);

      // Guard against malformed/partial payloads (e.g. a stale cache entry from
      // the old build) so a missing field can't crash the render tree.
      if (
        !data ||
        typeof data.confidence_score !== "number" ||
        !data.selected_protocol
      ) {
        throw new Error("Received an unexpected response from the server.");
      }

      setResult(data);

      if (data.warnings && Array.isArray(data.warnings) && data.warnings.length > 0) {
        data.warnings.forEach((warning: string) => {
          toast.error(warning, { duration: 5000 });
        });
      }

      if (data.validation?.status === "failed") {
        toast.error(
          data.validation.message ??
            "Gemini failed to validate — showing local result.",
        );
      } else {
        toast.success("Classification completed");
      }
    } catch (error) {
      console.error("Classification Error:", error);

      // Ensure no stale result remains visible
      setResult(null);

      if (axios.isAxiosError(error)) {
        const message =
          error.response?.data?.message ||
          error.response?.data?.error ||
          error.message ||
          "Failed to classify query";

        toast.error(message);
      } else if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error("Something went wrong");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-5xl px-4 py-12">
        {/* Header */}
        <div className="mb-10 text-center">
          <h1 className="text-4xl font-bold text-gray-900">
            ThoughtForm
          </h1>

          <p className="mt-3 text-gray-600">
            Classify any query using contextual web analysis.
          </p>
        </div>

        {/* Search Card */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <SearchForm onSubmit={handleSearch} loading={loading} />
          
          <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-4">
            <div>
              <p className="text-sm font-medium text-gray-700">Enable Web Context (Serper API)</p>
              <p className="text-xs text-gray-500">Scrape the web to give the classifier context for obscure queries.</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={useScraping}
              onClick={() => setUseScraping(!useScraping)}
              className={`${
                useScraping ? 'bg-blue-600' : 'bg-gray-200'
              } relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2`}
            >
              <span className="sr-only">Use Scraping</span>
              <span
                aria-hidden="true"
                className={`${
                  useScraping ? 'translate-x-5' : 'translate-x-0'
                } pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out`}
              />
            </button>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="mt-8 rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
            <div className="flex items-center justify-center gap-3">
              <div className="h-6 w-6 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />

              <span className="font-medium text-gray-700">
                Classifying query...
              </span>
            </div>
          </div>
        )}

        {/* Result */}
        {!loading && result && <ResultCard data={result} />}

        {/* Empty State */}
        {!loading && !result && (
          <div className="mt-8 rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
            <h2 className="text-lg font-semibold text-gray-800">
              No Results Yet
            </h2>

            <p className="mt-2 text-gray-500">
              Enter a query above and start classifying.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
// import { useState } from "react";
// import SearchForm from "../components/SearchForm";
// import ResultCard from "../components/ResultCard";
// import { classifyQuery } from "../services/classification.service";
// import type { ClassificationResponse } from "../types/classification";

// export default function Home() {
//   const [result, setResult] = useState<ClassificationResponse | null>(null);

//   const [loading, setLoading] = useState(false);

//   const handleSearch = async (query: string) => {
//     try {
//       setLoading(true);

//       const data: ClassificationResponse = await classifyQuery(query);

//       setResult(data);
//     } catch (error) {
//       console.error("Classification Error:", error);
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <div>
//       <h1>Semantic Classifier</h1>

//       <SearchForm onSubmit={handleSearch} />

//       {loading && <p>Loading...</p>}

//       {result && <ResultCard data={result} />}
//     </div>
//   );
// }
