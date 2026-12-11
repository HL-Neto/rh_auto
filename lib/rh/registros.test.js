import { Timestamp } from "firebase-admin/firestore";
import { describe, expect, it } from "vitest";

import { serializarDocumento } from "./registros.js";

describe("serializarDocumento", () => {
  it("converte Timestamps do Firestore em texto ISO, inclusive aninhados", () => {
    const quando = Timestamp.fromDate(new Date("2026-03-15T12:30:00Z"));

    expect(
      serializarDocumento("doc1", {
        carimbo_data_hora: quando,
        "Qual seu departamento?": "Vendas",
        extra: { data: quando, lista: [quando, 3] },
      })
    ).toEqual({
      id: "doc1",
      carimbo_data_hora: "2026-03-15T12:30:00.000Z",
      "Qual seu departamento?": "Vendas",
      extra: { data: "2026-03-15T12:30:00.000Z", lista: ["2026-03-15T12:30:00.000Z", 3] },
    });
  });

  it("documento vazio vira só o id", () => {
    expect(serializarDocumento("x", undefined)).toEqual({ id: "x" });
  });
});
