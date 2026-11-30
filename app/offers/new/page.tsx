"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, ChevronDown, Search } from "lucide-react";
import Link from "next/link";
import { getCreatedOfferId } from "@/lib/offers/created-offer-reference";

const countries = [
  "Afghanistan", "Albania", "Algeria", "Andorra", "Angola", "Antigua and Barbuda", "Argentina", "Armenia", "Australia", "Austria", "Azerbaijan",
  "Bahamas", "Bahrain", "Bangladesh", "Barbados", "Belarus", "Belgium", "Belize", "Benin", "Bhutan", "Bolivia", "Bosnia and Herzegovina", "Botswana", "Brazil", "Brunei", "Bulgaria", "Burkina Faso", "Burundi",
  "Cabo Verde", "Cambodia", "Cameroon", "Canada", "Central African Republic", "Chad", "Chile", "China", "Colombia", "Comoros", "Congo", "Costa Rica", "Croatia", "Cuba", "Cyprus", "Czechia",
  "Democratic Republic of the Congo", "Denmark", "Djibouti", "Dominica", "Dominican Republic", "Ecuador", "Egypt", "El Salvador", "Equatorial Guinea", "Eritrea", "Estonia", "Eswatini", "Ethiopia",
  "Fiji", "Finland", "France", "Gabon", "Gambia", "Georgia", "Germany", "Ghana", "Greece", "Grenada", "Guatemala", "Guinea", "Guinea-Bissau", "Guyana",
  "Haiti", "Honduras", "Hungary", "Iceland", "India", "Indonesia", "Iran", "Iraq", "Ireland", "Israel", "Italy", "Ivory Coast", "Jamaica", "Japan", "Jordan",
  "Kazakhstan", "Kenya", "Kiribati", "Kuwait", "Kyrgyzstan", "Laos", "Latvia", "Lebanon", "Lesotho", "Liberia", "Libya", "Liechtenstein", "Lithuania", "Luxembourg",
  "Madagascar", "Malawi", "Malaysia", "Maldives", "Mali", "Malta", "Marshall Islands", "Mauritania", "Mauritius", "Mexico", "Micronesia", "Moldova", "Monaco", "Mongolia", "Montenegro", "Morocco", "Mozambique", "Myanmar",
  "Namibia", "Nauru", "Nepal", "Netherlands", "New Zealand", "Nicaragua", "Niger", "Nigeria", "North Korea", "North Macedonia", "Norway", "Oman", "Pakistan", "Palau", "Palestine", "Panama", "Papua New Guinea", "Paraguay", "Peru", "Philippines", "Poland", "Portugal",
  "Qatar", "Romania", "Russia", "Rwanda", "Saint Kitts and Nevis", "Saint Lucia", "Saint Vincent and the Grenadines", "Samoa", "San Marino", "Sao Tome and Principe", "Saudi Arabia", "Senegal", "Serbia", "Seychelles", "Sierra Leone", "Singapore", "Slovakia", "Slovenia", "Solomon Islands", "Somalia", "South Africa", "South Korea", "South Sudan", "Spain", "Sri Lanka", "Sudan", "Suriname", "Sweden", "Switzerland", "Syria",
  "Taiwan", "Tajikistan", "Tanzania", "Thailand", "Timor-Leste", "Togo", "Tonga", "Trinidad and Tobago", "Tunisia", "Turkey", "Turkmenistan", "Tuvalu", "Uganda", "Ukraine", "United Arab Emirates", "United Kingdom", "United States", "Uruguay", "Uzbekistan", "Vanuatu", "Vatican City", "Venezuela", "Vietnam", "Yemen", "Zambia", "Zimbabwe",
];

const commercialTerms = [
  "FOB", "CIF", "CFR", "EXW", "FCA", "DDP", "Payment in Advance", "Letter of Credit", "Negotiable",
];

const documentationOptions = [
  "Commercial Invoice", "Packing List", "Certificate of Origin", "Certificate of Analysis", "Inspection Certificate", "Technical Datasheet", "CE / Conformity", "Other",
];

const regionToCountry: Record<string, string> = {
  KR: "South Korea", MA: "Morocco", FR: "France", US: "United States", CA: "Canada", GB: "United Kingdom", DE: "Germany", ES: "Spain", IT: "Italy", BE: "Belgium", NL: "Netherlands", CH: "Switzerland", AE: "United Arab Emirates", SA: "Saudi Arabia", TR: "Turkey", JP: "Japan", CN: "China", IN: "India", AU: "Australia", BR: "Brazil",
};

function CountrySelect({
  id,
  name,
  label,
  value,
  onChange,
  placeholder,
  allowInternational = false,
  error,
}: {
  id: string;
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  allowInternational?: boolean;
  error?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const triggerRef = useRef<HTMLButtonElement>(null);

  const filteredCountries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return countries.filter((country) => country.toLowerCase().includes(q));
  }, [query]);

  function close() {
    setQuery("");
    setOpen(false);
    triggerRef.current?.focus();
  }

  function choose(country: string) {
    onChange(country);
    close();
  }

  return (
    <div
      className="relative"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          close();
        }
      }}
    >
      <label className="text-sm font-bold text-slate-800" htmlFor={id}>{label}</label>
      <input type="hidden" name={name} value={value} readOnly />
      <button
        id={id}
        ref={triggerRef}
        type="button"
        aria-label={`${label}: ${value || placeholder}`}
        aria-expanded={open}
        aria-controls={open ? `${id}-options` : undefined}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        onClick={() => (open ? close() : setOpen(true))}
        className="mt-2 flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-sm"
      >
        <span className={value ? "text-slate-800" : "text-slate-400"}>{value || placeholder}</span>
        <ChevronDown size={17} className="text-slate-400" />
      </button>
      {error && (
        <p id={`${id}-error`} role="alert" aria-live="assertive" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {open && (
        <div className="absolute z-30 mt-2 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="border-b border-slate-100 p-2">
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-3">
              <Search size={15} className="text-slate-400" />
              <input
                autoFocus
                aria-label="Search countries"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search country..."
                className="w-full border-0 px-1 py-2.5 text-sm outline-none"
              />
            </div>
          </div>
          <div id={`${id}-options`} className="max-h-64 overflow-y-auto p-1" role="group" aria-label={`${label} options`}>
            {allowInternational && (
              <button
                type="button"
                aria-pressed={value === "International Market"}
                onClick={() => choose("International Market")}
                className={`w-full rounded-lg px-3 py-2.5 text-left text-sm font-bold hover:bg-orange-50 ${value === "International Market" ? "bg-orange-50 text-orange-600" : "text-slate-700"}`}
              >
                International Market
              </button>
            )}
            {filteredCountries.map((country) => (
              <button
                type="button"
                key={country}
                aria-pressed={value === country}
                onClick={() => choose(country)}
                className={`w-full rounded-lg px-3 py-2.5 text-left text-sm hover:bg-orange-50 ${value === country ? "bg-orange-50 font-bold text-orange-600" : "text-slate-700"}`}
              >
                {country}
              </button>
            ))}
            {filteredCountries.length === 0 && <p role="status" aria-live="polite" className="px-3 py-4 text-sm text-slate-400">No country found.</p>}
          </div>
        </div>
      )}
    </div>
  );
}

export default function NewOfferPage() {
  const [selectedTerms, setSelectedTerms] = useState<string[]>([]);
  const [selectedDocs, setSelectedDocs] = useState<string[]>([]);
  const [commercialOther, setCommercialOther] = useState("");
  const [documentationOther, setDocumentationOther] = useState("");
  const [market, setMarket] = useState("");
  const [geography, setGeography] = useState("");
  const [marketError, setMarketError] = useState<string | null>(null);
  const [geographyError, setGeographyError] = useState<string | null>(null);
  const [createdOfferId, setCreatedOfferId] = useState<string | null>(null);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const createdId = getCreatedOfferId(window.location.search);
    if (createdId) setCreatedOfferId(createdId);

    let region: string | undefined;
    try {
      region = new Intl.Locale(navigator.language).region;
    } catch {
      // Browser locale metadata is external input; retain the safe market default.
      region = undefined;
    }
    setGeography(regionToCountry[region || ""] || "South Korea");
  }, []);

  function toggleTerm(term: string) {
    setSelectedTerms((current) => current.includes(term) ? current.filter((item) => item !== term) : [...current, term]);
  }

  function toggleDoc(doc: string) {
    setSelectedDocs((current) => current.includes(doc) ? current.filter((item) => item !== doc) : [...current, doc]);
  }

  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    if (!market) {
      setMarketError("Select a target market.");
      setGeographyError(null);
      document.getElementById("market")?.focus();
      return;
    }
    if (!geography) {
      setMarketError(null);
      setGeographyError("Select supplier geography.");
      document.getElementById("geography")?.focus();
      return;
    }

    setMarketError(null);
    setGeographyError(null);
    setSubmissionError(null);
    setIsSubmitting(true);

    try {
      const form = event.currentTarget;
      const response = await fetch(form.action, {
        method: form.method.toUpperCase(),
        headers: { Accept: "application/json" },
        body: new FormData(form),
        credentials: "same-origin",
      });

      if (!response.ok) {
        setSubmissionError("We couldn't submit your offer. Please try again.");
        return;
      }

      const responseBody: unknown = await response.json().catch(() => null);
      const createdId =
        responseBody !== null &&
        typeof responseBody === "object" &&
        "id" in responseBody &&
        typeof responseBody.id === "string"
          ? getCreatedOfferId(`?created=${encodeURIComponent(responseBody.id)}`)
          : null;

      if (!createdId) {
        setSubmissionError("We couldn't submit your offer. Please try again.");
        return;
      }

      window.location.assign(
        new URL(`/offers/new?created=${createdId}`, window.location.origin).toString(),
      );
    } catch {
      setSubmissionError("We couldn't submit your offer. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const commercialValue = [...selectedTerms, ...(commercialOther.trim() ? [`Other: ${commercialOther.trim()}`] : [])].join(", ");
  const documentationValue = [...selectedDocs.filter((doc) => doc !== "Other"), ...(selectedDocs.includes("Other") && documentationOther.trim() ? [`Other: ${documentationOther.trim()}`] : [])].join(", ");

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-10 sm:px-8">
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-orange-600"><ArrowLeft size={16} /> Back</Link>
        <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-orange-600">QimaTrade · Supplier</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950">Create a new offer</h1>
          <p className="mt-3 text-sm leading-6 text-slate-500">Start a supplier offer independently. Product classification and buyer matching come later.</p>

          {createdOfferId ? (
            <div role="status" aria-live="polite" className="mt-8 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-800">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600 text-white"><Check size={18} /></div>
                <div>
                  <h2 className="font-bold">Draft submission received</h2>
                  <p className="mt-1 text-sm text-emerald-700">Keep this reference ID for your records.</p>
                  <p className="mt-2 break-all text-xs font-medium">Offer reference: {createdOfferId}</p>
                </div>
              </div>
              <Link href="/offers/new" onClick={() => setCreatedOfferId(null)} className="mt-5 inline-flex rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-sm font-bold text-emerald-800">
                Create another offer
              </Link>
            </div>
          ) : (
          <form action="/api/offers" method="post" onSubmit={submitForm} data-no-loading="true" aria-busy={isSubmitting} className="mt-8 space-y-5">
            {submissionError && (
              <p role="alert" aria-live="assertive" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                {submissionError}
              </p>
            )}
            <div>
              <label className="text-sm font-bold text-slate-800" htmlFor="name">Offer name</label>
              <input id="name" name="name" required placeholder="e.g. Used CNC Vertical Machining Center" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm" />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div><label className="text-sm font-bold" htmlFor="quantity">Quantity</label><input id="quantity" name="quantity" required type="number" min="0.000001" step="any" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm" /></div>
              <div><label className="text-sm font-bold" htmlFor="price">Price</label><input id="price" name="price" type="number" min="0" step="any" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm" /></div>
              <div><label className="text-sm font-bold" htmlFor="currency">Currency</label><select id="currency" name="currency" defaultValue="USD" className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"><option>USD</option><option>EUR</option><option>KRW</option><option>MAD</option><option>CNY</option></select></div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <CountrySelect
                id="market"
                name="market"
                label="Target market"
                value={market}
                onChange={(value) => { setMarket(value); setMarketError(null); }}
                placeholder="Select a target market"
                allowInternational
                error={marketError}
              />
              <CountrySelect
                id="geography"
                name="geography"
                label="Supplier geography"
                value={geography}
                onChange={(value) => { setGeography(value); setGeographyError(null); }}
                placeholder="Select supplier geography"
                error={geographyError}
              />
            </div>

            <fieldset className="min-w-0">
              <legend className="text-sm font-bold text-slate-800">Commercial terms</legend>
              <input name="conditions" type="hidden" value={commercialValue} readOnly />
              <div className="mt-2 flex flex-wrap gap-2 rounded-xl border border-slate-200 p-3">
                {commercialTerms.map((term) => {
                  const selected = selectedTerms.includes(term);
                  return <button key={term} type="button" aria-pressed={selected} onClick={() => toggleTerm(term)} className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-bold transition-colors ${selected ? "border-orange-500 bg-orange-500 text-white" : "border-slate-200 bg-white text-slate-700 hover:border-orange-300 hover:text-orange-600"}`}>{selected && <Check size={14} strokeWidth={3} />}{term}</button>;
                })}
                <button type="button" onClick={() => document.getElementById("commercial-other")?.focus()} className={`rounded-lg border px-3 py-2 text-sm font-bold ${commercialOther ? "border-orange-500 bg-orange-500 text-white" : "border-slate-200 bg-white text-slate-700 hover:border-orange-300 hover:text-orange-600"}`}>Other</button>
              </div>
              <label className="sr-only" htmlFor="commercial-other">Other commercial term</label>
              <input id="commercial-other" value={commercialOther} onChange={(event) => setCommercialOther(event.target.value)} placeholder="Other commercial term..." className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm" />
            </fieldset>

            <fieldset className="min-w-0">
              <legend className="text-sm font-bold text-slate-800">Documentation available</legend>
              <input name="documentation" type="hidden" value={documentationValue} readOnly />
              <div className="mt-2 flex flex-wrap gap-2 rounded-xl border border-slate-200 p-3">
                {documentationOptions.map((doc) => {
                  const selected = selectedDocs.includes(doc);
                  return <button key={doc} type="button" aria-pressed={selected} onClick={() => toggleDoc(doc)} className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-bold transition-colors ${selected ? "border-orange-500 bg-orange-500 text-white" : "border-slate-200 bg-white text-slate-700 hover:border-orange-300 hover:text-orange-600"}`}>{selected && <Check size={14} strokeWidth={3} />}{doc}</button>;
                })}
              </div>
              {selectedDocs.includes("Other") && <>
                <label className="sr-only" htmlFor="documentation-other">Other documentation</label>
                <input id="documentation-other" value={documentationOther} onChange={(event) => setDocumentationOther(event.target.value)} placeholder="Other documentation..." className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm" />
              </>}
            </fieldset>

            <button type="submit" disabled={isSubmitting} className="rounded-xl bg-orange-500 px-6 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">{isSubmitting ? "Creating..." : "Create offer"}</button>
          </form>
          )}
        </section>
      </div>
    </main>
  );
}
