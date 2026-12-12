'use client';

export function PrintProposalButton() {
  return (
    <button type="button" className="btn ghost" onClick={() => window.print()}>
      Cetak / PDF
    </button>
  );
}
