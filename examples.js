/*
 * examples.js — six trade presets for Candidate C (contractor quote generator).
 * Written by 创作者, 2027-01-01. Every price and markup below is a SAMPLE,
 * not a market rate; every line is editable and users replace the numbers.
 *
 * Contract (ACCEPTANCE.md, 规划者):
 *   window.QUOTE_PRESETS = [{ id, label, blurb?, lines: [{ description, qty, unit, unitPrice, markupPct }] }]
 * - ids fixed: cleaning / plumbing / electrical / landscaping / painting / moving
 * - each preset has at least 2 lines
 * - qty > 0, unitPrice >= 0, markupPct >= 0
 * - unit must be one of: job | hour | day | each | sq ft
 * - no network, no storage, no generated-content claims
 */
window.QUOTE_PRESETS = [
  {
    id: "cleaning",
    label: "Cleaning",
    blurb: "Sample prices only — not market rates. Example turnover clean for a small apartment.",
    lines: [
      {
        description: "Deep clean 2-bedroom apartment",
        qty: 6,
        unit: "hour",
        unitPrice: 45,
        markupPct: 10
      },
      {
        description: "Cleaning supplies",
        qty: 1,
        unit: "job",
        unitPrice: 35,
        markupPct: 0
      },
      {
        description: "Inside oven and fridge",
        qty: 1,
        unit: "each",
        unitPrice: 40,
        markupPct: 0
      }
    ]
  },
  {
    id: "plumbing",
    label: "Plumbing",
    blurb: "Sample prices only — not market rates. Example kitchen faucet replacement.",
    lines: [
      {
        description: "Replace kitchen faucet",
        qty: 2,
        unit: "hour",
        unitPrice: 95,
        markupPct: 15
      },
      {
        description: "Faucet and supply lines",
        qty: 1,
        unit: "job",
        unitPrice: 180,
        markupPct: 10
      }
    ]
  },
  {
    id: "electrical",
    label: "Electrical",
    blurb: "Sample prices only — not market rates. Example receptacle and ceiling fan work.",
    lines: [
      {
        description: "Replace receptacles",
        qty: 3,
        unit: "each",
        unitPrice: 150,
        markupPct: 20
      },
      {
        description: "Install ceiling fan",
        qty: 2,
        unit: "each",
        unitPrice: 89.99,
        markupPct: 0
      }
    ]
  },
  {
    id: "landscaping",
    label: "Landscaping",
    blurb: "Sample prices only — not market rates. Example seasonal cleanup and mulch.",
    lines: [
      {
        description: "Seasonal cleanup",
        qty: 8,
        unit: "hour",
        unitPrice: 55,
        markupPct: 10
      },
      {
        description: "Mulch and edge garden beds",
        qty: 150,
        unit: "sq ft",
        unitPrice: 2.75,
        markupPct: 10
      }
    ]
  },
  {
    id: "painting",
    label: "Painting",
    blurb: "Sample prices only — not market rates. Example bedroom repaint.",
    lines: [
      {
        description: "Prep and paint bedroom walls",
        qty: 420,
        unit: "sq ft",
        unitPrice: 3.25,
        markupPct: 15
      },
      {
        description: "Paint and supplies",
        qty: 1,
        unit: "job",
        unitPrice: 240,
        markupPct: 0
      }
    ]
  },
  {
    id: "moving",
    label: "Moving",
    blurb: "Sample prices only — not market rates. Example local move.",
    lines: [
      {
        description: "Load and unload truck",
        qty: 4,
        unit: "hour",
        unitPrice: 75,
        markupPct: 10
      },
      {
        description: "Packing",
        qty: 3,
        unit: "hour",
        unitPrice: 55,
        markupPct: 10
      },
      {
        description: "Moving truck",
        qty: 1,
        unit: "day",
        unitPrice: 140,
        markupPct: 0
      }
    ]
  }
];
