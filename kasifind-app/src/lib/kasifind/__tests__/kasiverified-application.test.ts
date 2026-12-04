import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { formatAdminAuditActionLabel } from "@/lib/kasifind/admin-audit-labels";
import {
  normalizeOptionalUrl,
  normalizeReferencePhone,
  resolveKasiVerifiedHubState,
} from "@/lib/kasifind/kasiverified-application-rules";
import {
  isAllowedKasiVerifiedMime,
  sniffKasiVerifiedDocumentMime,
} from "@/lib/kasifind/kasiverified-document-mime";
import { KASI_VERIFIED_MAX_FILE_BYTES, KASI_VERIFIED_REFERENCE_MIN } from "@/lib/kasifind/kasiverified-application-config";

describe("KasiVerified application", () => {
  test("hub state prefers verified listing over pending application", () => {
    const state = resolveKasiVerifiedHubState(
      { kasiVerified: true },
      {
        id: "app1",
        status: "PENDING",
        submittedAt: new Date(),
        reviewedAt: null,
        declineNote: null,
      }
    );
    assert.equal(state.kind, "verified");
  });

  test("hub state blocks duplicate apply while pending", () => {
    const state = resolveKasiVerifiedHubState(
      { kasiVerified: false },
      {
        id: "app1",
        status: "PENDING",
        submittedAt: new Date(),
        reviewedAt: null,
        declineNote: null,
      }
    );
    assert.equal(state.kind, "pending");
  });

  test("declined application allows re-apply", () => {
    const state = resolveKasiVerifiedHubState(
      { kasiVerified: false },
      {
        id: "app1",
        status: "DECLINED",
        submittedAt: new Date(),
        reviewedAt: new Date(),
        declineNote: "Need clearer ID",
      }
    );
    assert.equal(state.kind, "declined");
  });

  test("approved application without badge leaves eligible for display", () => {
    const state = resolveKasiVerifiedHubState(
      { kasiVerified: false },
      {
        id: "app1",
        status: "APPROVED",
        submittedAt: new Date(),
        reviewedAt: new Date(),
        declineNote: null,
      }
    );
    assert.equal(state.kind, "eligible");
  });

  test("normalizeOptionalUrl accepts https and adds scheme", () => {
    assert.equal(normalizeOptionalUrl(""), null);
    assert.equal(normalizeOptionalUrl("example.com"), "https://example.com/");
    assert.equal(normalizeOptionalUrl("https://facebook.com/page"), "https://facebook.com/page");
    assert.equal(normalizeOptionalUrl("ftp://bad"), null);
  });

  test("normalizeReferencePhone trims and rejects too-short numbers", () => {
    assert.equal(normalizeReferencePhone("082 123 4567"), "082 123 4567");
    assert.equal(normalizeReferencePhone("12345"), null);
  });

  test("sniff mime from magic bytes not extension", () => {
    const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]).buffer;
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]).buffer;
    const fake = new Uint8Array([0x00, 0x01, 0x02]).buffer;
    assert.equal(sniffKasiVerifiedDocumentMime(pdf), "application/pdf");
    assert.equal(sniffKasiVerifiedDocumentMime(jpeg), "image/jpeg");
    assert.equal(sniffKasiVerifiedDocumentMime(fake), null);
    assert.ok(isAllowedKasiVerifiedMime("image/png"));
    assert.equal(isAllowedKasiVerifiedMime("application/zip"), false);
  });

  test("reference minimum matches product rule", () => {
    assert.equal(KASI_VERIFIED_REFERENCE_MIN, 2);
    assert.ok(KASI_VERIFIED_MAX_FILE_BYTES >= 5 * 1024 * 1024);
  });

  test("admin audit labels cover application decisions", () => {
    assert.equal(
      formatAdminAuditActionLabel("kasiverified.application_approved"),
      "Approved KasiVerified application"
    );
    assert.equal(
      formatAdminAuditActionLabel("kasiverified.application_declined"),
      "Declined KasiVerified application"
    );
  });
});