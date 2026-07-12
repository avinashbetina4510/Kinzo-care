import { describe, it, expect } from "vitest";
import { toCsv } from "./csv";

describe("toCsv", () => {
  it("quotes every field", () => {
    const csv = toCsv(["Name", "City"], [["Priya", "Hyderabad"]]);
    expect(csv).toBe('"Name","City"\n"Priya","Hyderabad"');
  });

  it("escapes a comma embedded in a field without corrupting columns (the bug this file fixed)", () => {
    // The old per-route builders left fields like `location` unquoted; a
    // value containing a comma would have silently split into an extra
    // column. Every field is now always quoted, so this is safe.
    const csv = toCsv(["Location"], [["Road No. 12, Green Park, Hyderabad"]]);
    const rows = csv.split("\n");
    expect(rows[1]).toBe('"Road No. 12, Green Park, Hyderabad"');
  });

  it("escapes an internal quote character by doubling it (RFC 4180)", () => {
    const csv = toCsv(["Location"], [[`Road No. 12, "Green Park", Hyderabad`]]);
    const rows = csv.split("\n");
    expect(rows[1]).toBe('"Road No. 12, ""Green Park"", Hyderabad"');
  });

  it("renders null/undefined as an empty quoted field", () => {
    const csv = toCsv(["A", "B"], [[null, undefined]]);
    expect(csv.split("\n")[1]).toBe('"",""');
  });

  it("stringifies numbers", () => {
    const csv = toCsv(["Count"], [[42]]);
    expect(csv.split("\n")[1]).toBe('"42"');
  });
});
