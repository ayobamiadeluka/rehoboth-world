"use client";

import { useEffect, useState } from "react";

type Enquiry = {
  id: string;
  name: string;
  email: string;
  service_type: string;
  message: string;
  status: "new" | "contacted" | "closed";
  created_at: string;
};

export default function ConsultancyEnquiriesManager() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState("");
  const [message, setMessage] = useState("");

  async function loadEnquiries() {
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch("/api/admin/consultancy/enquiries", {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not load enquiries.");
      }

      setEnquiries(result.enquiries || []);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEnquiries();
  }, []);

  async function updateStatus(id: string, status: Enquiry["status"]) {
    setUpdating(id);
    setMessage("");

    try {
      const response = await fetch("/api/admin/consultancy/enquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not update enquiry.");
      }

      setEnquiries((previous) =>
        previous.map((item) => (item.id === id ? result.item : item))
      );

      setMessage("Enquiry status updated.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setUpdating("");
    }
  }

  const newCount = enquiries.filter((item) => item.status === "new").length;

  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#321039]">
            Consultancy enquiries
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Review messages submitted through the public consultancy page.
          </p>
        </div>

        <button
          type="button"
          onClick={loadEnquiries}
          disabled={loading}
          className="rounded-lg border border-purple-200 px-4 py-2 text-sm font-semibold text-purple-800 disabled:opacity-50"
        >
          {loading ? "Refreshing..." : "Refresh enquiries"}
        </button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-purple-50 p-4">
          <p className="text-sm text-gray-600">Total enquiries</p>
          <p className="mt-1 text-2xl font-bold text-[#321039]">
            {enquiries.length}
          </p>
        </div>

        <div className="rounded-xl bg-amber-50 p-4">
          <p className="text-sm text-gray-600">New enquiries</p>
          <p className="mt-1 text-2xl font-bold text-[#321039]">
            {newCount}
          </p>
        </div>

        <div className="rounded-xl bg-green-50 p-4">
          <p className="text-sm text-gray-600">Closed enquiries</p>
          <p className="mt-1 text-2xl font-bold text-[#321039]">
            {enquiries.filter((item) => item.status === "closed").length}
          </p>
        </div>
      </div>

      {message && (
        <p className="mt-4 text-sm text-purple-800">{message}</p>
      )}

      {loading ? (
        <p className="mt-6 text-sm text-gray-500">Loading enquiries...</p>
      ) : enquiries.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-gray-300 p-8 text-center">
          <p className="font-semibold text-gray-700">
            No consultancy enquiries yet.
          </p>
          <p className="mt-2 text-sm text-gray-500">
            New submissions will appear here.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {enquiries.map((item) => (
            <article
              key={item.id}
              className="rounded-xl border border-gray-200 p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h3 className="font-bold text-[#321039]">{item.name}</h3>
                  <a
                    href={`mailto:${item.email}`}
                    className="mt-1 block text-sm text-purple-700 underline"
                  >
                    {item.email}
                  </a>
                  <p className="mt-2 text-sm font-semibold text-gray-700">
                    {item.service_type}
                  </p>
                </div>

                <div className="min-w-36">
                  <label className="mb-1 block text-xs font-semibold text-gray-500">
                    Enquiry status
                  </label>
                  <select
                    value={item.status}
                    disabled={updating === item.id}
                    onChange={(event) =>
                      updateStatus(
                        item.id,
                        event.target.value as Enquiry["status"]
                      )
                    }
                    className="w-full rounded-lg border border-gray-200 p-2 text-sm"
                  >
                    <option value="new">New</option>
                    <option value="contacted">Contacted</option>
                    <option value="closed">Closed</option>
                  </select>
                  {updating === item.id && (
                    <p className="mt-1 text-xs text-purple-700">Updating...</p>
                  )}
                </div>
              </div>

              <div className="mt-4 rounded-lg bg-gray-50 p-4">
                <p className="whitespace-pre-wrap text-sm leading-6 text-gray-700">
                  {item.message}
                </p>
              </div>

              <p className="mt-3 text-xs text-gray-400">
                Submitted: {new Date(item.created_at).toLocaleString()}
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}