import { describe, expect, it } from "vitest";
import { findMatch } from "@/lib/ingest/match";
import { providerNameFromSlug, slugify, titleTokens, toBool, toNumber } from "@/lib/ingest/normalize";
import { csvToListings, parseCsv } from "@/lib/ingest/sources/csv";

describe("normalize", () => {
  it("slugifies titles", () => {
    expect(slugify("Royal Enfield Classic 350!")).toBe("royal-enfield-classic-350");
    expect(slugify("  Kolhapur  Rides ")).toBe("kolhapur-rides");
  });
  it("drops filler words when tokenising", () => {
    expect(titleTokens("The Honda Activa for rent in Kolhapur")).toEqual(["honda", "activa"]);
  });
  it("parses numbers and booleans", () => {
    expect(toNumber("₹1,250")).toBe(1250);
    expect(toNumber("abc", 7)).toBe(7);
    expect(toBool("Yes")).toBe(true);
    expect(toBool("no")).toBe(false);
  });
  it("names providers", () => {
    expect(providerNameFromSlug("google-places")).toBe("Google Maps");
    expect(providerNameFromSlug("kolhapur-rides")).toBe("Kolhapur Rides");
  });
});

describe("findMatch", () => {
  const existing = [
    { id: "1", title: "Royal Enfield Classic 350", categorySlug: "bikes-scooters" },
    { id: "2", title: "Honda Activa 6G", categorySlug: "bikes-scooters" },
    { id: "3", title: "Honda Activa 6G", categorySlug: "hotels-homestays" },
  ];
  it("matches the same title with extra words", () => {
    expect(findMatch("Royal Enfield Classic 350 Kolhapur", "bikes-scooters", existing)?.id).toBe("1");
  });
  it("only matches within the same category", () => {
    expect(findMatch("Honda Activa 6G", "hotels-homestays", existing)?.id).toBe("3");
  });
  it("returns null when nothing is close", () => {
    expect(findMatch("Tesla Model 3", "bikes-scooters", existing)).toBeNull();
  });
});

describe("csv", () => {
  it("parses quoted fields and CRLF", () => {
    const rows = parseCsv('title,description\r\n"Bike, red","He said ""hi"""\r\n');
    expect(rows).toEqual([{ title: "Bike, red", description: 'He said "hi"' }]);
  });
  it("accepts a valid row", () => {
    const { rows, errors } = csvToListings(
      "title,category,url,base_price,taxes_and_fees,free_cancellation\nActiva,bikes-scooters,https://x.test/a,399,20,true\n",
      "my-vendor"
    );
    expect(errors).toEqual([]);
    expect(rows[0].price).toMatchObject({ base: 399, taxes: 20, freeCancellation: true });
    expect(rows[0].source).toBe("my-vendor");
  });
  it("rejects bad category, url and price", () => {
    const { rows, errors } = csvToListings(
      "title,category,url,base_price\nA,nope,https://x.test,10\nB,bikes-scooters,ftp://x,10\nC,bikes-scooters,https://x.test,0\n",
      "v"
    );
    expect(rows).toHaveLength(0);
    expect(errors).toHaveLength(3);
  });
});
